import { Router } from 'express';
import { requireAdmin, requireLogin } from '../auth.js';
import { db, transaction } from '../db.js';

export const orderRoutes = Router();
export const adminRoutes = Router();

orderRoutes.use(requireLogin);
adminRoutes.use(requireLogin, requireAdmin);

// The steps an order may take. Anything not listed here is refused.
const NEXT_STATUS = {
  placed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

class OrderError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

const itemsOf = db.prepare(`
  SELECT order_items.product_id AS productId, order_items.name, order_items.price, order_items.quantity,
         products.image, products.color
  FROM order_items JOIN products ON products.id = order_items.product_id
  WHERE order_id = ? ORDER BY order_items.id
`);
const withItems = (order) => ({ ...order, items: itemsOf.all(order.id), nextStatuses: NEXT_STATUS[order.status] });

const findOrder = (id) =>
  /^\d{1,9}$/.test(id) ? db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(id)) : undefined;

function readAddress(body) {
  const read = (key) => (typeof body?.[key] === 'string' ? body[key].trim() : '');
  const address = {
    name: read('name'),
    phone: read('phone').replace(/[\s-]/g, ''),
    address: read('address'),
    city: read('city'),
    pincode: read('pincode').replace(/\s/g, ''),
  };
  const fields = {};
  if (!address.name || address.name.length > 80) fields.name = 'Enter the name of the person receiving the order.';
  if (!/^[6-9]\d{9}$/.test(address.phone)) fields.phone = 'Enter a 10-digit mobile number.';
  if (address.address.length < 5 || address.address.length > 300) fields.address = 'Enter your house number and street.';
  if (!address.city || address.city.length > 80) fields.city = 'Enter your city.';
  if (!/^[1-9]\d{5}$/.test(address.pincode)) fields.pincode = 'Enter a 6-digit PIN code.';
  if (Object.keys(fields).length) throw new OrderError(400, 'Check the highlighted fields.', { fields });
  return address;
}

function readItems(body) {
  const items = Array.isArray(body?.items) ? body.items : [];
  if (!items.length) throw new OrderError(400, 'Your cart is empty.');

  const quantities = new Map();
  for (const item of items) {
    const { productId, quantity } = item ?? {};
    if (!Number.isSafeInteger(productId) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000) {
      throw new OrderError(400, 'Something in your cart is not valid. Open your cart and try again.');
    }
    quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
  }
  return quantities;
}

// Place an order. Prices and stock always come from the database, never from the browser.
orderRoutes.post('/', (req, res) => {
  const quantities = readItems(req.body);
  const address = readAddress(req.body);

  const orderId = transaction(() => {
    const lines = [...quantities].map(([productId, quantity]) => {
      const product = db.prepare('SELECT id, name, price, stock FROM products WHERE id = ?').get(productId);
      if (!product) throw new OrderError(409, 'A product in your cart is no longer sold. Open your cart to review it.');
      if (product.stock < quantity) {
        throw new OrderError(409, product.stock === 0
          ? `${product.name} has sold out. Open your cart to remove it.`
          : `Only ${product.stock} of ${product.name} left. Open your cart to change the quantity.`);
      }
      return { product, quantity };
    });

    const total = lines.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
    const { lastInsertRowid } = db
      .prepare(`
        INSERT INTO orders (user_id, total, name, phone, address, city, pincode)
        VALUES (:userId, :total, :name, :phone, :address, :city, :pincode)
      `)
      .run({ userId: req.user.id, total, ...address });

    const addItem = db.prepare('INSERT INTO order_items (order_id, product_id, name, price, quantity) VALUES (?, ?, ?, ?, ?)');
    const takeStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
    for (const { product, quantity } of lines) {
      addItem.run(lastInsertRowid, product.id, product.name, product.price, quantity);
      takeStock.run(quantity, product.id);
    }
    return lastInsertRowid;
  });

  res.status(201).json({ order: withItems(findOrder(String(orderId))) });
});

orderRoutes.get('/', (req, res) => {
  const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(req.user.id);
  res.json({ orders: orders.map(withItems) });
});

// Another customer's order gets the same answer as an order that does not exist.
function findOwnOrder(req) {
  const order = findOrder(req.params.id);
  if (!order || order.user_id !== req.user.id) throw new OrderError(404, 'Order not found.');
  return order;
}

orderRoutes.get('/:id', (req, res) => {
  res.json({ order: withItems(findOwnOrder(req)) });
});

orderRoutes.post('/:id/cancel', (req, res) => {
  const order = findOwnOrder(req);
  if (order.status !== 'placed') throw new OrderError(409, `This order is already ${order.status} and cannot be cancelled.`);
  res.json({ order: changeStatus(order, 'cancelled') });
});

function changeStatus(order, status) {
  transaction(() => {
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, order.id);
    if (status === 'cancelled') {
      const giveBack = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
      for (const item of itemsOf.all(order.id)) giveBack.run(item.quantity, item.productId);
    }
  });
  return withItems(findOrder(String(order.id)));
}

// ---- Admin ----

adminRoutes.get('/orders', (req, res) => {
  const orders = db
    .prepare('SELECT orders.*, users.email FROM orders JOIN users ON users.id = orders.user_id ORDER BY orders.id DESC')
    .all();
  res.json({ orders: orders.map(withItems) });
});

adminRoutes.patch('/orders/:id', (req, res) => {
  const order = findOrder(req.params.id);
  if (!order) throw new OrderError(404, 'Order not found.');
  const status = req.body?.status;
  if (!NEXT_STATUS[order.status].includes(status)) {
    throw new OrderError(409, `Order ${order.id} is ${order.status}, so that change is not allowed.`);
  }
  res.json({ order: changeStatus(order, status) });
});

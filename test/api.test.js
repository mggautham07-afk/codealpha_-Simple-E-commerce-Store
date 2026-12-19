import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

process.env.DB_PATH = ':memory:'; // never touch the real store while testing
const { app } = await import('../server/app.js');
const { db } = await import('../server/db.js');

let server;
let base;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}/api`;
});
after(() => server.close());

/** A pretend browser that remembers its login cookie. */
function browser() {
  let cookie = '';
  return async (method, path, body) => {
    const response = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', cookie },
      body: body && JSON.stringify(body),
    });
    const setCookie = response.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return { status: response.status, body: await response.json().catch(() => null), setCookie };
  };
}

const address = { name: 'Asha Rao', phone: '98765 43210', address: '12 Lake Road', city: 'Pune', pincode: '411001' };
const stockOf = (id) => db.prepare('SELECT stock FROM products WHERE id = ?').get(id).stock;

async function customer(email) {
  const call = browser();
  const { status } = await call('POST', '/auth/register', { name: 'Asha Rao', email, password: 'correct horse' });
  assert.equal(status, 201);
  return call;
}

test('lists, searches, filters and sorts products', async () => {
  const call = browser();
  assert.equal((await call('GET', '/products')).body.products.length, 12);

  const found = (await call('GET', '/products?search=umbrella')).body.products;
  assert.deepEqual(found.map((p) => p.name), ['Monsoon Umbrella']);
  assert.equal((await call('GET', '/products?search=%25')).body.products.length, 0, 'a % sign is plain text, not a wildcard');

  const desk = (await call('GET', '/products?category=Desk&sort=price-low')).body.products;
  assert.deepEqual(desk.map((p) => p.price), [120, 249, 899, 1499]);

  const bad = await call('GET', '/products?sort=id;DROP TABLE products');
  assert.equal(bad.body.products.length, 12, 'an unknown sort falls back to the default');
});

test('shows one product, or 404', async () => {
  const call = browser();
  assert.equal((await call('GET', '/products/1')).body.product.name, 'Three-Tier Tiffin');
  assert.equal((await call('GET', '/products/999')).status, 404);
  assert.equal((await call('GET', '/products/abc')).status, 404);
});

test('registers, logs out and logs in', async () => {
  const call = browser();
  const weak = await call('POST', '/auth/register', { name: '', email: 'nope', password: 'short' });
  assert.equal(weak.status, 400);
  assert.deepEqual(Object.keys(weak.body.fields), ['name', 'email', 'password']);

  const created = await call('POST', '/auth/register', { name: 'Ravi', email: 'Ravi@Example.com', password: 'correct horse' });
  assert.equal(created.status, 201);
  assert.match(created.setCookie, /HttpOnly/);
  assert.equal((await call('GET', '/auth/me')).body.user.email, 'ravi@example.com');

  const saved = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('ravi@example.com');
  assert.ok(!saved.password_hash.includes('correct horse'), 'the password itself is never stored');

  assert.equal((await call('POST', '/auth/logout')).status, 204);
  assert.equal((await call('GET', '/auth/me')).body.user, null);

  assert.equal((await call('POST', '/auth/register', { name: 'R', email: 'ravi@example.com', password: 'another pass' })).status, 409);
  assert.equal((await call('POST', '/auth/login', { email: 'ravi@example.com', password: 'wrong' })).status, 401);
  assert.equal((await call('POST', '/auth/login', { email: 'RAVI@example.com', password: 'correct horse' })).status, 200);
});

test('places an order using database prices and takes stock', async () => {
  const call = await customer('order@example.com');
  const before = stockOf(1);
  const { status, body } = await call('POST', '/orders', {
    ...address,
    total: 1,
    items: [{ productId: 1, quantity: 2, price: 1 }, { productId: 7, quantity: 1 }],
  });
  assert.equal(status, 201);
  assert.equal(body.order.total, 849 * 2 + 120, 'prices sent by the browser are ignored');
  assert.equal(body.order.status, 'placed');
  assert.equal(body.order.items.length, 2);
  assert.equal(stockOf(1), before - 2);
  assert.equal((await call('GET', '/orders')).body.orders.length, 1);
});

test('refuses bad orders and leaves stock alone', async () => {
  const guest = browser();
  assert.equal((await guest('POST', '/orders', { ...address, items: [{ productId: 1, quantity: 1 }] })).status, 401);

  const call = await customer('bad@example.com');
  const before = stockOf(1);
  const order = (items, extra) => call('POST', '/orders', { ...address, ...extra, items });

  assert.equal((await order([])).status, 400);
  assert.equal((await order([{ productId: 1, quantity: -5 }])).status, 400);
  assert.equal((await order([{ productId: 1, quantity: 1.5 }])).status, 400);
  assert.equal((await order([{ productId: 999, quantity: 1 }])).status, 409);
  assert.equal((await order([{ productId: 10, quantity: 1 }])).status, 409, 'sold out');
  // Product 8 has 3 in stock. Asking in two lines must not get around the limit.
  assert.equal((await order([{ productId: 1, quantity: 1 }, { productId: 8, quantity: 2 }, { productId: 8, quantity: 2 }])).status, 409);

  const badAddress = await order([{ productId: 1, quantity: 1 }], { phone: '123', pincode: 'abc' });
  assert.equal(badAddress.status, 400);
  assert.deepEqual(Object.keys(badAddress.body.fields), ['phone', 'pincode']);

  assert.equal(stockOf(1), before);
  assert.equal((await call('GET', '/orders')).body.orders.length, 0);
});

test('keeps orders private and returns stock on cancel', async () => {
  const owner = await customer('owner@example.com');
  const other = await customer('other@example.com');
  const before = stockOf(5);
  const { id } = (await owner('POST', '/orders', { ...address, items: [{ productId: 5, quantity: 4 }] })).body.order;
  assert.equal(stockOf(5), before - 4);

  assert.equal((await other('GET', `/orders/${id}`)).status, 404);
  assert.equal((await other('POST', `/orders/${id}/cancel`)).status, 404);

  assert.equal((await owner('POST', `/orders/${id}/cancel`)).body.order.status, 'cancelled');
  assert.equal(stockOf(5), before);
  assert.equal((await owner('POST', `/orders/${id}/cancel`)).status, 409, 'stock cannot be returned twice');
  assert.equal(stockOf(5), before);
});

test('lets only an admin move an order forward, one step at a time', async () => {
  const buyer = await customer('buyer@example.com');
  const admin = await customer('admin@example.com');
  const { id } = (await buyer('POST', '/orders', { ...address, items: [{ productId: 3, quantity: 1 }] })).body.order;

  assert.equal((await buyer('GET', '/admin/orders')).status, 403);
  assert.equal((await buyer('PATCH', `/admin/orders/${id}`, { status: 'delivered' })).status, 403);

  db.prepare('UPDATE users SET is_admin = 1 WHERE email = ?').run('admin@example.com');
  assert.ok((await admin('GET', '/admin/orders')).body.orders.some((order) => order.id === id));
  assert.equal((await admin('PATCH', `/admin/orders/${id}`, { status: 'delivered' })).status, 409, 'steps cannot be skipped');

  for (const status of ['processing', 'shipped', 'delivered']) {
    assert.equal((await admin('PATCH', `/admin/orders/${id}`, { status })).body.order.status, status);
  }
  assert.equal((await buyer('POST', `/orders/${id}/cancel`)).status, 409);
});

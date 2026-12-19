import { Router } from 'express';
import { db } from '../db.js';

export const productRoutes = Router();

const SORTS = {
  featured: 'id',
  'price-low': 'price, id',
  'price-high': 'price DESC, id',
  name: 'name',
};

const text = (value) => (typeof value === 'string' ? value.trim() : '');

// GET /api/products?search=&category=&sort=&ids=1,2
productRoutes.get('/', (req, res) => {
  const where = [];
  const values = [];

  const search = text(req.query.search);
  if (search) {
    const like = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
    where.push(`(name LIKE ? ESCAPE '\\' OR summary LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\')`);
    values.push(like, like, like);
  }

  const category = text(req.query.category);
  if (category) {
    where.push('category = ?');
    values.push(category);
  }

  const ids = text(req.query.ids).split(',').filter((id) => /^\d{1,9}$/.test(id)).map(Number).slice(0, 100);
  if (ids.length) {
    where.push(`id IN (${ids.map(() => '?').join(',')})`);
    values.push(...ids);
  }

  // The sort text comes from the fixed list above, never straight from the URL.
  const sort = Object.hasOwn(SORTS, text(req.query.sort)) ? SORTS[req.query.sort] : SORTS.featured;
  const products = db
    .prepare(`SELECT * FROM products ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY ${sort}`)
    .all(...values);
  const categories = db.prepare('SELECT category AS name, COUNT(*) AS count FROM products GROUP BY category').all();

  res.json({ products, categories });
});

productRoutes.get('/:id', (req, res) => {
  const product = /^\d{1,9}$/.test(req.params.id) &&
    db.prepare('SELECT * FROM products WHERE id = ?').get(Number(req.params.id));
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  res.json({ product });
});

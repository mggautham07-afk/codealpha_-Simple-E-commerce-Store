import express from 'express';
import { join } from 'node:path';
import { loadUser } from './auth.js';
import { authRoutes } from './routes/auth.js';
import { adminRoutes, orderRoutes } from './routes/orders.js';
import { productRoutes } from './routes/products.js';

const publicFolder = join(import.meta.dirname, '..', 'public');

export const app = express();
app.disable('x-powered-by');

// "extensions" lets /cart open cart.html.
app.use(express.static(publicFolder, { extensions: ['html'] }));

app.use('/api', express.json({ limit: '50kb' }), loadUser);
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

app.use((req, res) => res.status(404).sendFile(join(publicFolder, '404.html')));

// Errors with a 4xx status carry a message for the user. Anything else is logged and kept private.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message, ...err.extra });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
});

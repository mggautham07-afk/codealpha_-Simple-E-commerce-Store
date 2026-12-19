import { Router } from 'express';
import { checkPassword, endSession, hashPassword, startSession } from '../auth.js';
import { db } from '../db.js';

export const authRoutes = Router();

const text = (value) => (typeof value === 'string' ? value : '');
const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, isAdmin: Boolean(user.isAdmin) });
const findByEmail = db.prepare('SELECT *, is_admin AS isAdmin FROM users WHERE email = ?');

// Checked when the email is unknown, so that case takes as long as a wrong password.
const dummyHash = await hashPassword('no such user');

authRoutes.post('/register', async (req, res) => {
  const name = text(req.body?.name).trim();
  const email = text(req.body?.email).trim().toLowerCase();
  const password = text(req.body?.password);

  const fields = {};
  if (!name || name.length > 80) fields.name = 'Enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) fields.email = 'Enter a valid email address.';
  if (password.length < 8 || password.length > 200) fields.password = 'Use at least 8 characters.';
  if (Object.keys(fields).length) return res.status(400).json({ error: 'Check the highlighted fields.', fields });

  const hash = await hashPassword(password);
  if (findByEmail.get(email)) {
    const message = 'An account with this email already exists.';
    return res.status(409).json({ error: message, fields: { email: message } });
  }
  const { lastInsertRowid } = db
    .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
    .run(name, email, hash);

  startSession(res, lastInsertRowid);
  res.status(201).json({ user: publicUser({ id: lastInsertRowid, name, email }) });
});

authRoutes.post('/login', async (req, res) => {
  const user = findByEmail.get(text(req.body?.email).trim());
  const matches = await checkPassword(text(req.body?.password).slice(0, 200), user?.password_hash ?? dummyHash);
  if (!user || !matches) return res.status(401).json({ error: 'Email or password is incorrect.' });

  startSession(res, user.id);
  res.json({ user: publicUser(user) });
});

authRoutes.post('/logout', (req, res) => {
  endSession(req, res);
  res.status(204).end();
});

authRoutes.get('/me', (req, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null });
});

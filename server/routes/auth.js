import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { w, need, err } from '../middleware/auth.js';

const r = Router();
const sign = u => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = u => ({ id: u._id, name: u.name, email: u.email, role: u.role });

r.post('/register', w(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !/^\S+@\S+\.\S+$/.test(email || '')) throw err(400, 'Enter your name and a valid email.');
  if ((password || '').length < 6) throw err(400, 'Password must be at least 6 characters.');
  if (await User.findOne({ email: email.toLowerCase() })) throw err(409, 'This email is already registered.');
  const u = await User.create({ name, email, password: await bcrypt.hash(password, 10), role: 'scorer' });
  res.status(201).json({ token: sign(u), user: pub(u) });
}));

r.post('/login', w(async (req, res) => {
  const { email = '', password = '' } = req.body;
  const u = await User.findOne({ email: email.toLowerCase() });
  if (!u || !(await bcrypt.compare(password, u.password))) throw err(401, 'Wrong email or password.');
  if (!u.active) throw err(403, 'This account is not active.');
  res.json({ token: sign(u), user: pub(u) });
}));

r.get('/me', need(), (req, res) => res.json(pub(req.user)));

// user management (admin only)
r.get('/users', need('admin'), w(async (req, res) => res.json(await User.find().select('-password').sort('name').lean())));
r.patch('/users/:id', need('admin'), w(async (req, res) => {
  const { role, active } = req.body, set = {};
  if (['admin', 'scorer'].includes(role)) set.role = role;
  if (typeof active === 'boolean') set.active = active;
  if (String(req.user._id) === req.params.id) throw err(400, 'You cannot change your own access.');
  const u = await User.findByIdAndUpdate(req.params.id, set, { new: true }).select('-password');
  if (!u) throw err(404, 'User not found.');
  res.json(u);
}));
export default r;

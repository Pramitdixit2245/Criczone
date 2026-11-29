import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { w, need, err } from '../middleware/auth.js';

const r = Router();
const sign = u => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = u => ({ id: u._id, name: u.name, email: u.email, role: u.role });

r.post('/register', w(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = req.body?.password;

  if (!name || !/^\S+@\S+\.\S+$/.test(email))
    throw err(400, 'Enter your name and a valid email.');
  if (typeof password !== 'string' || password.length < 6)
    throw err(400, 'Password must be at least 6 characters.');

  if (await User.findOne({ email }))
    throw err(409, 'This email is already registered.');

  const u = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 10),
    role: 'fan'
  });

  res.status(201).json({ token: sign(u), user: pub(u) });
}));

r.post('/login', w(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  const u = await User.findOne({ email });
  if (!u || !(await bcrypt.compare(password, u.password)))
    throw err(401, 'Wrong email or password.');
  if (!u.active)
    throw err(403, 'This account is not active.');

  res.json({ token: sign(u), user: pub(u) });
}));

r.get('/me', need(), (req, res) => res.json(pub(req.user)));

r.get('/users', need('admin'), w(async (req, res) =>
  res.json(await User.find().select('-password').sort('name').lean())
));

r.patch('/users/:id', need('admin'), w(async (req, res) => {
  const { role, active } = req.body || {};
  const set = {};

  if (role !== undefined) {
    if (!['admin', 'host', 'scorer', 'fan'].includes(role))
      throw err(400, 'Invalid role.');
    set.role = role;
  }

  if (active !== undefined) {
    if (typeof active !== 'boolean')
      throw err(400, 'Active must be true or false.');
    set.active = active;
  }

  if (!Object.keys(set).length)
    throw err(400, 'Provide a valid role or active status.');

  if (String(req.user._id) === req.params.id)
    throw err(400, 'You cannot change your own access.');

  const target = await User.findById(req.params.id);
  if (!target) throw err(404, 'User not found.');

  const removingAdmin = target.role === 'admin' &&
    (set.role !== undefined && set.role !== 'admin' ||
     set.active === false);

  if (removingAdmin && target.active) {
    const activeAdmins = await User.countDocuments({ role: 'admin', active: true });
    if (activeAdmins <= 1)
      throw err(400, 'Cannot remove or deactivate the last active admin.');
  }

  Object.assign(target, set);
  await target.save();
  res.json(target.toObject({ transform: (doc, ret) => {
    delete ret.password;
    return ret;
  } }));
}));

export default r;

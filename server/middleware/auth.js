import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export const err = (status, message) => Object.assign(new Error(message), { status });
export const w = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// need() = any signed-in user, need('admin') = admins only, need('admin','scorer') = either role
export const need = (...roles) => w(async (req, res, next) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) throw err(401, 'Please sign in.');
  let p;
  try { p = jwt.verify(h.slice(7), process.env.JWT_SECRET); } catch { throw err(401, 'Session expired. Sign in again.'); }
  const u = await User.findById(p.id).select('-password');
  if (!u || !u.active) throw err(403, 'This account is not active.');
  if (roles.length && !roles.includes(u.role)) throw err(403, 'You do not have permission for this action.');
  req.user = u;
  next();
});

import { Router } from 'express';
import { w, need, err } from '../middleware/auth.js';

// Generic REST resource: public read, admin-only writes.
export default (M, { pop, sort = 'name' } = {}) => {
  const r = Router();
  const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const allowedFields = Object.keys(M.schema.paths).filter(key =>
    !['_id', '__v', 'createdAt', 'updatedAt'].includes(key) &&
    !key.includes('.')
  );

  const cleanBody = body => {
    if (!body || typeof body !== 'object' || Array.isArray(body))
      throw err(400, 'A valid JSON object is required.');

    const clean = {};
    for (const key of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(body, key))
        clean[key] = body[key];
    }

    if (!Object.keys(clean).length)
      throw err(400, 'No valid fields provided.');

    return clean;
  };

  r.get('/', w(async (req, res) => {
    const { q, ...f } = req.query;
    if (q) f.name = new RegExp(esc(q), 'i');
    let qy = M.find(f).sort(sort);
    if (pop) qy = qy.populate(pop);
    res.json(await qy.lean());
  }));

  r.get('/:id', w(async (req, res) => {
    let qy = M.findById(req.params.id);
    if (pop) qy = qy.populate(pop);
    const d = await qy.lean();
    if (!d) throw err(404, 'Not found.');
    res.json(d);
  }));

  r.post('/', need('admin'), w(async (req, res) => {
    const data = cleanBody(req.body);
    res.status(201).json(await M.create(data));
  }));

  r.put('/:id', need('admin'), w(async (req, res) => {
    const data = cleanBody(req.body);
    const d = await M.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true
    });
    if (!d) throw err(404, 'Not found.');
    res.json(d);
  }));

  r.delete('/:id', need('admin'), w(async (req, res) => {
    if (!(await M.findByIdAndDelete(req.params.id)))
      throw err(404, 'Not found.');
    res.json({ deleted: true });
  }));

  return r;
};

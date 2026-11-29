import { Router } from 'express';
import { w, need, err } from '../middleware/auth.js';

// Generic REST resource: anyone can read, only admins can write.
export default (M, { pop, sort = 'name' } = {}) => {
  const r = Router(), esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
  r.post('/', need('admin'), w(async (req, res) => res.status(201).json(await M.create(req.body))));
  r.put('/:id', need('admin'), w(async (req, res) => {
    const d = await M.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!d) throw err(404, 'Not found.');
    res.json(d);
  }));
  r.delete('/:id', need('admin'), w(async (req, res) => {
    if (!(await M.findByIdAndDelete(req.params.id))) throw err(404, 'Not found.');
    res.json({ deleted: true });
  }));
  return r;
};

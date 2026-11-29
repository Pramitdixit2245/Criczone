import { Router } from 'express';
import { HostApplication, User } from '../models/index.js';
import { need, w, err } from '../middleware/auth.js';

const r = Router();

// Fan submits Host application
r.post('/', need(), w(async (req, res) => {
  if (req.user.role !== 'fan')
    throw err(403, 'Only Fan users can apply for Host.');

  const organization = String(req.body?.organization || '').trim();
  const tournamentName = String(req.body?.tournamentName || '').trim();
  const city = String(req.body?.city || '').trim();

  if (!organization || !tournamentName || !city)
    throw err(400, 'Organization, tournament name and city are required.');

  const existing = await HostApplication.findOne({
    user: req.user._id,
    status: 'pending'
  });

  if (existing)
    throw err(409, 'You already have a pending Host application.');

  const application = await HostApplication.create({
    user: req.user._id,
    organization,
    tournamentName,
    city,
    experience: String(req.body?.experience || '').trim(),
    contact: String(req.body?.contact || '').trim(),
    message: String(req.body?.message || '').trim()
  });

  res.status(201).json({
    message: 'Host application submitted successfully.',
    application
  });
}));

// Current user's latest application
r.get('/me', need(), w(async (req, res) => {
  const application = await HostApplication.findOne({ user: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  res.json(application);
}));

// Admin: list applications
r.get('/', need('admin'), w(async (req, res) => {
  const filter = {};
  if (['pending', 'approved', 'rejected'].includes(req.query.status))
    filter.status = req.query.status;

  const applications = await HostApplication.find(filter)
    .populate('user', 'name email role active')
    .populate('reviewedBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  res.json(applications);
}));

// Admin: approve or reject application
r.patch('/:id', need('admin'), w(async (req, res) => {
  const status = req.body?.status;

  if (!['approved', 'rejected'].includes(status))
    throw err(400, 'Status must be approved or rejected.');

  const application = await HostApplication.findById(req.params.id);
  if (!application)
    throw err(404, 'Host application not found.');

  if (application.status !== 'pending')
    throw err(400, 'This application has already been reviewed.');

  const user = await User.findById(application.user);
  if (!user)
    throw err(404, 'Applicant user not found.');

  if (status === 'approved') {
    user.role = 'host';
    await user.save();
  }

  application.status = status;
  application.reviewedBy = req.user._id;
  application.reviewedAt = new Date();
  await application.save();

  res.json({
    message: status === 'approved'
      ? 'Application approved. User is now a Host.'
      : 'Application rejected.',
    application,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
}));

export default r;

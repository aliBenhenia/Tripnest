const express = require('express');
const mongoose = require('mongoose');
const { clearCacheByPrefix } = require('../utils/cache');
const catchAsync = require('../utils/catchAsync');
const pick = require('../utils/pick');

const TripStop = mongoose.model('TripStop', new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 200 },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  description: { type: String, required: true, maxlength: 2000 },
  images: [{ type: String, maxlength: 1000, match: [/^(https?:\/\/|\/)/, 'Images must be web addresses'] }],
  category: { type: String, enum: ['Sightseeing', 'Historical', 'Relaxation'], required: true },
  rating: { type: Number, default: 4.5, min: 0, max: 5 },
  duration: { type: Number, required: true, min: 0.5 }, // in hours
  location: { type: String, required: true, maxlength: 300 },
  startDate: { type: Date, required: true },
  position: { type: Number, default: 0 }, // the person's own order
}, { timestamps: true }));

const FIELDS = ['name', 'description', 'images', 'category', 'rating', 'duration', 'location', 'startDate'];
const router = express.Router();

router.use((req, res, next) => {
  if (req.method !== 'GET') {
    res.on('finish', () => res.statusCode < 400 && clearCacheByPrefix(`stops:${req.user.id}:`));
  }
  next();
});

router.param('id', (req, res, next, value) => {
  if (!mongoose.isObjectIdOrHexString(value)) return res.status(400).json({ message: `Invalid id: ${value}` });
  next();
});

const mine = (req) => TripStop.findOne({ _id: req.params.id, userId: req.user.id });
const missing = (res) => res.status(404).json({ message: 'Stop not found or not yours' });

router.get('/', catchAsync(async (req, res) => {
  res.json(await TripStop.find({ userId: req.user.id }).sort({ position: 1, _id: 1 }));
}));

router.post('/', catchAsync(async (req, res) => {
  const last = await TripStop.findOne({ userId: req.user.id }).sort({ position: -1 });
  res.status(201).json(await TripStop.create({
    ...pick(req.body, FIELDS), userId: req.user.id, position: (last?.position ?? 0) + 1,
  }));
}));

// Keeps the order after dragging: { ids: [first, second, ...] }
router.put('/order', catchAsync(async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter((id) => mongoose.isObjectIdOrHexString(id)) : [];
  if (ids.length) {
    await TripStop.bulkWrite(ids.slice(0, 1000).map((id, position) => ({
      updateOne: { filter: { _id: id, userId: req.user.id }, update: { position } },
    })));
  }
  res.json({ message: 'Order saved' });
}));

router.get('/:id', catchAsync(async (req, res) => {
  const stop = await mine(req);
  return stop ? res.json(stop) : missing(res);
}));

router.put('/:id', catchAsync(async (req, res) => {
  const stop = await mine(req);
  return stop ? res.json(await stop.set(pick(req.body, FIELDS)).save()) : missing(res);
}));

router.delete('/:id', catchAsync(async (req, res) => {
  const stop = await mine(req);
  if (!stop) return missing(res);
  await stop.deleteOne();
  return res.json({ message: 'Stop deleted successfully' });
}));

module.exports = router;

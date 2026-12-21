const express = require('express');
const mongoose = require('mongoose');
const { clearCacheByPrefix } = require('../utils/cache');
const catchAsync = require('../utils/catchAsync');
const pick = require('../utils/pick');

const saveSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  activityId: { type: String, required: true, maxlength: 200 },
  name: { type: String, maxlength: 300 },
  description: { type: String, maxlength: 3000 },
  imageUrl: { type: String, maxlength: 1000, match: [/^($|https?:\/\/|\/)/, 'The image must be a web address'] },
  type: { type: String, maxlength: 60 },
  latitude: Number,
  longitude: Number,
  createdAt: { type: Date, default: Date.now },
});
// An item can be saved once per person.
saveSchema.index({ userId: 1, activityId: 1 }, { unique: true });
const SaveItem = mongoose.model('SaveItem', saveSchema);

const FIELDS = ['activityId', 'name', 'description', 'imageUrl', 'type', 'latitude', 'longitude'];
const router = express.Router();

router.use((req, res, next) => {
  if (req.method !== 'GET') {
    res.on('finish', () => res.statusCode < 400 && clearCacheByPrefix(`saves:${req.user.id}:`));
  }
  next();
});

router.param('id', (req, res, next, value) => {
  if (!mongoose.isObjectIdOrHexString(value)) return res.status(400).json({ message: `Invalid id: ${value}` });
  next();
});

router.get('/', catchAsync(async (req, res) => {
  res.json(await SaveItem.find({ userId: req.user.id }).sort({ createdAt: -1 }));
}));

router.post('/', catchAsync(async (req, res) => {
  try {
    res.status(201).json(await SaveItem.create({ ...pick(req.body, FIELDS), userId: req.user.id }));
  } catch (error) {
    if (error.code !== 11000) throw error;
    res.status(409).json({ message: 'Item already saved' });
  }
}));

router.delete('/:id', catchAsync(async (req, res) => {
  const { deletedCount } = await SaveItem.deleteOne({ _id: req.params.id, userId: req.user.id });
  if (!deletedCount) return res.status(404).json({ message: 'Item not found or unauthorized' });
  return res.json({ message: 'Item deleted successfully' });
}));

module.exports = router;

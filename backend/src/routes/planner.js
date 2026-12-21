const express = require('express');
const mongoose = require('mongoose');
const { clearCacheByPrefix } = require('../utils/cache');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const pick = require('../utils/pick');

const { ObjectId } = mongoose.Schema.Types;
const text = (max, extra = {}) => ({ type: String, trim: true, maxlength: max, ...extra });
const need = { required: true };
const owner = {
  userId: { type: ObjectId, ref: 'User', required: true, index: true },
  tripId: { type: ObjectId, ref: 'Trip', required: true, index: true },
};

const tripSchema = new mongoose.Schema({
  name: text(120, need),
  checkIn: { type: Date, default: null },
  checkOut: {
    type: Date,
    default: null,
    validate: {
      validator(value) { return !value || !this.checkIn || value >= this.checkIn; },
      message: 'Check-out must be after check-in',
    },
  },
  destinations: text(500, need),
  userId: { type: ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, enum: ['planning', 'confirmed', 'in-progress'], default: 'planning' },
}, { timestamps: true });

const Trip = mongoose.model('Trip', tripSchema);

// Lists that belong to a trip: [address, model, name in messages, fields, order]
const LISTS = [
  ['packing-items', mongoose.model('PackingItem', new mongoose.Schema({
    name: text(200, need),
    packed: { type: Boolean, default: false },
    ...owner,
  })), 'Packing item', ['name', 'packed'], { _id: 1 }],

  ['expenses', mongoose.model('Expense', new mongoose.Schema({
    category: text(60, need),
    amount: { type: Number, required: true, min: 0, max: 1e9 },
    description: text(300, { default: '' }),
    ...owner,
  })), 'Expense', ['category', 'amount', 'description'], { _id: 1 }],

  ['companions', mongoose.model('Companion', new mongoose.Schema({
    name: text(100, need),
    role: text(60, need),
    sharedExpenses: { type: Number, default: 0 },
    ...owner,
  })), 'Companion', ['name', 'role', 'sharedExpenses'], { _id: 1 }],

  ['documents', mongoose.model('Document', new mongoose.Schema({
    name: text(200, need),
    type: text(60, need),
    date: { type: Date, default: Date.now },
    ...owner,
  })), 'Document', ['name', 'type', 'date'], { _id: 1 }],

  ['activities', mongoose.model('Activity', new mongoose.Schema({
    time: text(10, need),
    activity: text(300, need),
    notes: text(2000, { default: '' }),
    location: text(300, { default: '' }),
    day: { type: Number, required: true, min: 1, max: 1000 },
    ...owner,
  })), 'Activity', ['time', 'activity', 'notes', 'location', 'day'], { day: 1, time: 1 }],
];

const TRIP_FIELDS = ['name', 'checkIn', 'checkOut', 'destinations', 'status'];
const router = express.Router();

router.use((req, res, next) => {
  if (req.method !== 'GET') {
    res.on('finish', () => res.statusCode < 400 && clearCacheByPrefix(`planner:${req.user.id}:`));
  }
  next();
});

const validId = (req, res, next, value, name) => {
  if (!mongoose.isObjectIdOrHexString(value)) return res.status(400).json({ message: `Invalid ${name}: ${value}` });
  next();
};
router.param('id', validId);
router.param('tripId', validId);

/** The document when it belongs to the signed-in user, otherwise a 404. */
const mine = async (Model, id, req, label) => {
  const found = await Model.findOne({ _id: id, userId: req.user.id });
  if (!found) throw new AppError(`${label} not found or unauthorized`, 404);
  return found;
};

router.get('/trips', catchAsync(async (req, res) => {
  res.json(await Trip.find({ userId: req.user.id }).sort({ createdAt: -1 }));
}));

router.post('/trips', catchAsync(async (req, res) => {
  res.status(201).json(await Trip.create({ ...pick(req.body, TRIP_FIELDS), userId: req.user.id }));
}));

router.get('/trips/:id', catchAsync(async (req, res) => {
  res.json(await mine(Trip, req.params.id, req, 'Trip'));
}));

router.put('/trips/:id', catchAsync(async (req, res) => {
  const trip = await mine(Trip, req.params.id, req, 'Trip');
  res.json(await trip.set(pick(req.body, TRIP_FIELDS)).save());
}));

router.delete('/trips/:id', catchAsync(async (req, res) => {
  const trip = await mine(Trip, req.params.id, req, 'Trip');
  await Promise.all(LISTS.map(([, Model]) => Model.deleteMany({ tripId: trip.id, userId: req.user.id })));
  await trip.deleteOne();
  res.json({ message: 'Trip deleted successfully' });
}));

for (const [address, Model, label, fields, order] of LISTS) {
  router.get(`/trips/:tripId/${address}`, catchAsync(async (req, res) => {
    const trip = await mine(Trip, req.params.tripId, req, 'Trip');
    res.json(await Model.find({ tripId: trip.id, userId: req.user.id }).sort(order));
  }));

  router.post(`/trips/:tripId/${address}`, catchAsync(async (req, res) => {
    const trip = await mine(Trip, req.params.tripId, req, 'Trip');
    res.status(201).json(await Model.create({ ...pick(req.body, fields), tripId: trip.id, userId: req.user.id }));
  }));

  router.put(`/${address}/:id`, catchAsync(async (req, res) => {
    const item = await mine(Model, req.params.id, req, label);
    res.json(await item.set(pick(req.body, fields)).save());
  }));

  router.delete(`/${address}/:id`, catchAsync(async (req, res) => {
    const item = await mine(Model, req.params.id, req, label);
    await item.deleteOne();
    res.json({ message: `${label} deleted successfully` });
  }));
}

module.exports = router;

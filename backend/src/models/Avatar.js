const mongoose = require('mongoose');

// Profile pictures live in the database: the hosting has no permanent disk.
const avatarSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  contentType: { type: String, required: true },
  data: { type: Buffer, required: true },
});

module.exports = mongoose.model('Avatar', avatarSchema);

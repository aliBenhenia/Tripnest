const crypto = require('crypto');
const mongoose = require('mongoose');
const multer = require('multer');
const AppError = require('../utils/AppError');
const Avatar = require('../models/Avatar');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 3 * 1024 * 1024, files: 1 } });

/** The real type of a picture, from its first bytes and not from what the sender says. */
const pictureType = (b) => {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['image/jpeg', 'jpg'];
  if (b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return ['image/png', 'png'];
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return ['image/webp', 'webp'];
  return null;
};

/** Stores the picture and returns its address. */
const saveAvatar = async (userId, file) => {
  const type = pictureType(file.buffer);
  if (!type) throw new AppError('Please choose a JPG, PNG or WebP picture.', 400);
  const name = `${crypto.randomUUID()}.${type[1]}`;
  await Avatar.create({ name, userId, contentType: type[0], data: file.buffer });
  await Avatar.deleteMany({ userId, name: mongoose.trusted({ $ne: name }) });
  return `/uploads/${name}`;
};

const sendAvatar = async (req, res) => {
  const avatar = await Avatar.findOne({ name: String(req.params.name) });
  if (!avatar) return res.status(404).json({ message: 'Picture not found' });
  res.set({
    'Content-Type': avatar.contentType,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(avatar.data);
};

module.exports = { uploadAvatar: upload.single('avatar'), saveAvatar, sendAvatar };

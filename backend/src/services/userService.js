const mongoose = require('mongoose');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const OWNED = ['Trip', 'PackingItem', 'Expense', 'Companion', 'Document', 'Activity', 'TripStop', 'SaveItem', 'Avatar'];

class UserService {
  countTrips(userId) {
    return mongoose.model('Trip').countDocuments({ userId });
  }

  async updateUser(userId, changes) {
    const user = await User.findById(userId);
    if (!user) throw new AppError('User not found', 404);
    if (changes.username && changes.username !== user.username && (await User.exists({ username: changes.username }))) {
      throw new AppError('This username is already taken.', 409);
    }
    user.set(changes);
    return user.save();
  }

  async checkPassword(userId, password, message) {
    const user = await User.findById(userId).select('+password');
    if (!user) throw new AppError('User not found', 404);
    if (!(await user.comparePassword(password))) throw new AppError(message, 400);
    return user;
  }

  async updatePassword(userId, oldPassword, newPassword) {
    const user = await this.checkPassword(userId, oldPassword, 'Current password is incorrect');
    user.password = newPassword;
    return user.save();
  }

  /** Removes the account and everything that belongs to it. */
  async deleteUser(userId, password) {
    await this.checkPassword(userId, password, 'Password is incorrect');
    await Promise.all(OWNED.map((name) => mongoose.model(name).deleteMany({ userId })));
    await User.deleteOne({ _id: userId });
  }
}

module.exports = new UserService();

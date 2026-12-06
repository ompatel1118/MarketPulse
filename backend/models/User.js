const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false
    },
    company: {
      type: String,
      trim: true,
      maxlength: 160
    },
    tokenVersion: {
      type: Number,
      default: 0,
      select: false
    },
    passwordResetTokenHash: {
      type: String,
      select: false
    },
    passwordResetExpires: {
      type: Date,
      select: false
    },
    preferences: {
      emailNotifications: { type: Boolean, default: true },
      inAppNotifications: { type: Boolean, default: true },
      timezone: { type: String, default: 'UTC', maxlength: 64 }
    },
    role: {
      type: String,
      enum: ['admin', 'sales_manager', 'sales_rep', 'marketing_manager'],
      default: 'sales_rep'
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);

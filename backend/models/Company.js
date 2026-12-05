const mongoose = require('mongoose');

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    website: String,
    industry: {
      type: String,
      index: true
    },
    location: {
      type: String,
      index: true
    },
    employeeCount: {
      type: Number,
      min: 0
    },
    annualRevenue: {
      type: Number,
      min: 0
    },
    size: {
      type: String,
      enum: ['Small', 'Medium', 'Large'],
      default: 'Small'
    },
    status: {
      type: String,
      enum: ['Prospect', 'Customer', 'Inactive'],
      default: 'Prospect'
    },
    intentScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
      index: true
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    isArchived: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

companySchema.index({ name: 'text' });

module.exports = mongoose.model('Company', companySchema);

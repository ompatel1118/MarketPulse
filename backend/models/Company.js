const mongoose = require('mongoose');

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    website: String,
    description: { type: String, maxlength: 2000 },
    companySize: { type: String, enum: ['1-10', '11-50', '51-200', '201-500', '501-1,000', '1,001+'] },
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
      enum: ['Active', 'Prospect', 'Inactive', 'Customer'],
      default: 'Prospect'
    },
    intentScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
      index: true
    },
    intentScoreUpdatedAt: Date,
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
companySchema.index({ isArchived: 1, assignedTo: 1, intentScore: -1 });
companySchema.index({ isArchived: 1, industry: 1, location: 1, name: 1 });

module.exports = mongoose.model('Company', companySchema);

const mongoose = require('mongoose');

const campaignHistorySchema = new mongoose.Schema({
  action: { type: String, required: true, maxlength: 180 },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  changedAt: { type: Date, default: Date.now }
}, { _id: true });

const campaignSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    description: String,
    targetIndustry: String,
    targetLocation: String,
    targetSizes: [
      {
        type: String,
        enum: ['Small', 'Medium', 'Large']
      }
    ],
    minIntentScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    startDate: Date,
    endDate: Date,
    status: {
      type: String,
      enum: ['Draft', 'Active', 'Completed'],
      default: 'Draft',
      index: true
    },
    isArchived: {
      type: Boolean,
      default: false
    },
    history: { type: [campaignHistorySchema], default: [] },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { timestamps: true }
);

campaignSchema.index({ isArchived: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Campaign', campaignSchema);

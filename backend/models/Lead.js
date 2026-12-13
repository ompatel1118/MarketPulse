const mongoose = require('mongoose');

const leadNoteSchema = new mongoose.Schema(
  {
    text: String,
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const leadStatusSchema = new mongoose.Schema({
  status: { type: String, enum: ['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted', 'Lost'], required: true },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  changedAt: { type: Date, default: Date.now }
}, { _id: true });

const leadSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true
    },
    description: { type: String, maxlength: 2000 },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true
    },
    contactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact'
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true
    },
    status: {
      type: String,
      enum: ['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted', 'Lost'],
      default: 'New',
      index: true
    },
    estimatedValue: {
      type: Number,
      min: 0,
      default: 0
    },
    source: {
      type: String,
      enum: ['Manual', 'Website', 'Campaign'],
      default: 'Manual'
    },
    notes: [leadNoteSchema],
    statusHistory: { type: [leadStatusSchema], default: [] },
    followUpDate: Date,
    convertedAt: Date,
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  { timestamps: true }
);

leadSchema.index({ assignedTo: 1, status: 1, createdAt: -1 });
leadSchema.index({ companyId: 1, source: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Lead', leadSchema);

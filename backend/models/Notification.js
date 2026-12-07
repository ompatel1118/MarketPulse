const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    type: {
      type: String,
      enum: [
        'high_intent_company',
        'lead_assigned',
        'task_due_soon',
        'task_assigned',
        'task_completed',
        'lead_status_changed',
        'campaign_target_reached'
      ]
    },
    message: {
      type: String,
      required: true
    },
    link: String,
    isRead: {
      type: Boolean,
      default: false
    },
    relatedCompany: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company'
    },
    relatedLead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead'
    },
    relatedTask: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
    dedupeKey: { type: String, unique: true, sparse: true }
  },
  { timestamps: true }
);

// Supports per-user notification reads ordered by newest first; the userId prefix
// also supports equality-only filters that previously used a standalone index.
notificationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);

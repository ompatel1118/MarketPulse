const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true
    },
    visitorId: String,
    eventType: {
      type: String,
      enum: [
        'homepage_visit',
        'product_visit',
        'pricing_visit',
        'brochure_download',
        'contact_form_submission',
        'repeated_visit'
      ],
      required: true
    },
    page: String,
    sessionId: {
      type: String,
      index: true
    },
    eventKey: {
      type: String,
      unique: true,
      sparse: true
    },
    scoringKey: { type: String, unique: true, sparse: true, select: false },
    scoreAwarded: {
      type: Number,
      default: 0
    },
    metadata: mongoose.Schema.Types.Mixed,
    occurredAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

activitySchema.index({ companyId: 1, occurredAt: -1 });
activitySchema.index({ companyId: 1, eventType: 1, visitorId: 1, occurredAt: 1 });

module.exports = mongoose.model('Activity', activitySchema);

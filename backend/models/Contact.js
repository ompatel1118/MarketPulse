const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true
    },
    lastName: {
      type: String,
      required: true
    },
    email: {
      type: String,
      lowercase: true,
      trim: true
    },
    phone: String,
    designation: String,
    jobTitle: { type: String, trim: true, maxlength: 120 },
    location: { type: String, trim: true, maxlength: 160 },
    status: { type: String, enum: ['Active', 'New', 'Inactive'], default: 'Active' },
    notes: { type: String, maxlength: 1000 },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true
    }
  },
  { timestamps: true }
);

contactSchema.index({ firstName: 'text', lastName: 'text' });
contactSchema.index({ companyId: 1, status: 1, firstName: 1 });
contactSchema.index({ location: 1, status: 1, lastName: 1 });

module.exports = mongoose.model('Contact', contactSchema);

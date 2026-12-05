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

module.exports = mongoose.model('Contact', contactSchema);

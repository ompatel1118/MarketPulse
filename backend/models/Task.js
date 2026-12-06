const mongoose = require('mongoose');

const taskHistorySchema = new mongoose.Schema({
  action: { type: String, required: true, maxlength: 160 },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  changedAt: { type: Date, default: Date.now },
  details: { type: String, maxlength: 500 }
}, { _id: true });

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true
    },
    description: String,
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company'
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead'
    },
    contactId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contact' },
    campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign' },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    dueDate: {
      type: Date,
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Completed'],
      default: 'Pending'
    },
    completedAt: Date,
    history: { type: [taskHistorySchema], default: [] }
  },
  { timestamps: true }
);

taskSchema.virtual('isOverdue').get(function isOverdue() {
  return this.status !== 'Completed' && this.dueDate < new Date();
});
taskSchema.set('toJSON', { virtuals: true });
taskSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Task', taskSchema);

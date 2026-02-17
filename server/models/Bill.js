const mongoose = require('mongoose');

const billSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Bill title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  platform: {
    type: String,
    required: [true, 'Platform/service name is required'],
    trim: true
  },
  category: {
    type: String,
    enum: ['streaming', 'utilities', 'software', 'telecom', 'insurance', 'rent', 'subscription', 'other'],
    default: 'other'
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0, 'Amount cannot be negative']
  },
  currency: {
    type: String,
    default: 'USD',
    maxlength: 3
  },
  dueDate: {
    type: Date,
    required: [true, 'Due date is required']
  },
  billingCycle: {
    type: String,
    enum: ['one-time', 'weekly', 'monthly', 'quarterly', 'annually'],
    default: 'monthly'
  },
  status: {
    type: String,
    enum: ['pending', 'paid', 'overdue', 'cancelled'],
    default: 'pending'
  },
  invoiceFiles: [{
    originalName: String,
    filename: String,
    path: String,
    mimetype: String,
    size: Number,
    uploadedAt: { type: Date, default: Date.now }
  }],
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  tags: [String],
  color: {
    type: String,
    default: '#6366f1'
  },
  icon: {
    type: String,
    default: 'receipt'
  },
  assignedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  paidAt: Date,
  paidAmount: Number,
  paidBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  nextDueDate: Date,
  notificationSent: {
    type: Boolean,
    default: false
  },
  notificationHistory: [{
    sentAt: Date,
    type: { type: String, enum: ['email', 'push', 'sms'] },
    recipients: [String]
  }],
  isRecurring: {
    type: Boolean,
    default: false
  },
  autoRenew: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Auto-update status based on due date
billSchema.pre('save', function(next) {
  if (this.status !== 'paid' && this.status !== 'cancelled') {
    const now = new Date();
    if (this.dueDate < now) {
      this.status = 'overdue';
    }
  }
  next();
});

// Calculate next due date for recurring bills
billSchema.methods.calculateNextDueDate = function() {
  if (!this.isRecurring || !this.billingCycle || this.billingCycle === 'one-time') return null;
  
  const nextDate = new Date(this.dueDate);
  switch(this.billingCycle) {
    case 'weekly': nextDate.setDate(nextDate.getDate() + 7); break;
    case 'monthly': nextDate.setMonth(nextDate.getMonth() + 1); break;
    case 'quarterly': nextDate.setMonth(nextDate.getMonth() + 3); break;
    case 'annually': nextDate.setFullYear(nextDate.getFullYear() + 1); break;
  }
  return nextDate;
};

// Index for efficient querying
billSchema.index({ dueDate: 1, status: 1 });
billSchema.index({ assignedUsers: 1 });
billSchema.index({ createdBy: 1 });

module.exports = mongoose.model('Bill', billSchema);

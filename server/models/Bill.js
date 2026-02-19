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
  },
  
  // ══════════════════════════════════════════════
  // NEW: Per-Bill Reminder Settings
  // ══════════════════════════════════════════════
  reminderSettings: {
    enabled: {
      type: Boolean,
      default: true
    },
    // Days before due date to send reminders (e.g., [1, 3, 7, 14])
    reminderDays: {
      type: [Number],
      default: [1, 3, 7, 14],
      validate: {
        validator: function(arr) {
          return arr.every(n => n > 0 && n <= 90);
        },
        message: 'Reminder days must be between 1 and 90'
      }
    },
    // Time of day to send reminder (24-hour format, e.g., "08:00", "14:30")
    reminderTime: {
      type: String,
      default: '08:00',
      validate: {
        validator: function(v) {
          return /^([01]\d|2[0-3]):([0-5]\d)$/.test(v);
        },
        message: 'Reminder time must be in HH:MM format (24-hour)'
      }
    },
    // Send reminder on the due date itself
    remindOnDueDate: {
      type: Boolean,
      default: true
    },
    // Send overdue reminders
    sendOverdueReminders: {
      type: Boolean,
      default: true
    },
    // How often to send overdue reminders (in hours)
    overdueReminderFrequency: {
      type: Number,
      default: 24, // Once per day
      min: 1,
      max: 168 // Max once per week
    },
    // Snooze until (used when user clicks "remind me later")
    snoozedUntil: {
      type: Date,
      default: null
    },
    // Track which reminder days have already been sent for this bill cycle
    sentReminders: [{
      daysBeforeDue: Number,
      sentAt: Date
    }],
    // Last time an overdue reminder was sent
    lastOverdueReminderSent: Date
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

// Check if reminder should be sent for this bill
billSchema.methods.shouldSendReminder = function(daysBeforeDue) {
  // Check if reminders are enabled
  if (!this.reminderSettings.enabled) return false;
  
  // Check if snoozed
  if (this.reminderSettings.snoozedUntil && new Date() < this.reminderSettings.snoozedUntil) {
    return false;
  }
  
  // Check if this reminder day has already been sent
  const alreadySent = this.reminderSettings.sentReminders.some(
    r => r.daysBeforeDue === daysBeforeDue
  );
  if (alreadySent) return false;
  
  // Check if this day is in the reminder schedule
  return this.reminderSettings.reminderDays.includes(daysBeforeDue);
};

// Mark reminder as sent
billSchema.methods.markReminderSent = function(daysBeforeDue) {
  this.reminderSettings.sentReminders.push({
    daysBeforeDue,
    sentAt: new Date()
  });
  return this.save();
};

// Reset sent reminders (used when bill is paid or when moving to next billing cycle)
billSchema.methods.resetReminders = function() {
  this.reminderSettings.sentReminders = [];
  this.reminderSettings.snoozedUntil = null;
  this.reminderSettings.lastOverdueReminderSent = null;
  return this.save();
};

// Index for efficient querying
billSchema.index({ dueDate: 1, status: 1 });
billSchema.index({ assignedUsers: 1 });
billSchema.index({ createdBy: 1 });
billSchema.index({ 'reminderSettings.enabled': 1, status: 1 });

module.exports = mongoose.model('Bill', billSchema);
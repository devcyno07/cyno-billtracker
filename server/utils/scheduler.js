const cron = require('node-cron');
const Bill = require('../models/Bill');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { sendBulkReminders } = require('./emailService');

const checkAndSendReminders = async () => {
  try {
    console.log('🔍 Checking for bills with custom reminder schedules...');
    const now = new Date();
    const billsToRemind = [];

    // Get all pending bills with reminders enabled
    const bills = await Bill.find({
      status: 'pending',
      'reminderSettings.enabled': true
    }).populate('assignedUsers', 'name email notificationPreferences');

    for (const bill of bills) {
      // Skip if bill is snoozed
      if (bill.reminderSettings.snoozedUntil && now < bill.reminderSettings.snoozedUntil) {
        continue;
      }

      // Calculate days until due
      const daysUntilDue = Math.ceil((bill.dueDate - now) / (1000 * 60 * 60 * 24));

      // Check if today is a reminder day for this bill
      if (daysUntilDue > 0 && bill.reminderSettings.reminderDays.includes(daysUntilDue)) {
        // Check if we've already sent this reminder
        if (bill.shouldSendReminder(daysUntilDue)) {
          // Check if current time matches the bill's reminder time
          const currentHour = now.getHours();
          const currentMinute = now.getMinutes();
          const [reminderHour, reminderMinute] = bill.reminderSettings.reminderTime.split(':').map(Number);

          // Send if we're within 1 hour of the scheduled time
          if (Math.abs(currentHour - reminderHour) <= 1 || 
              (currentHour === reminderHour && Math.abs(currentMinute - reminderMinute) <= 30)) {
            
            if (bill.assignedUsers && bill.assignedUsers.length > 0) {
              billsToRemind.push({
                bill,
                users: bill.assignedUsers,
                type: 'due_reminder',
                daysUntilDue
              });

              // Mark as sent
              await bill.markReminderSent(daysUntilDue);

              // Create in-app notifications
              for (const user of bill.assignedUsers) {
                await Notification.create({
                  user: user._id,
                  bill: bill._id,
                  type: 'due_reminder',
                  title: `Bill Due in ${daysUntilDue} Day${daysUntilDue > 1 ? 's' : ''}`,
                  message: `${bill.title} (${bill.platform}) - ${bill.currency} ${bill.amount} is due on ${new Date(bill.dueDate).toLocaleDateString()}`,
                  priority: daysUntilDue <= 3 ? 'high' : 'medium',
                  metadata: {
                    daysUntilDue,
                    amount: bill.amount,
                    platform: bill.platform,
                    currency: bill.currency
                  }
                });
              }
            }
          }
        }
      }

      // Send reminder on due date itself if enabled
      if (daysUntilDue === 0 && bill.reminderSettings.remindOnDueDate) {
        const alreadySentToday = bill.reminderSettings.sentReminders.some(r => {
          const sentDate = new Date(r.sentAt);
          return sentDate.toDateString() === now.toDateString() && r.daysBeforeDue === 0;
        });

        if (!alreadySentToday && bill.assignedUsers && bill.assignedUsers.length > 0) {
          billsToRemind.push({
            bill,
            users: bill.assignedUsers,
            type: 'due_reminder',
            daysUntilDue: 0
          });

          await bill.markReminderSent(0);

          for (const user of bill.assignedUsers) {
            await Notification.create({
              user: user._id,
              bill: bill._id,
              type: 'due_reminder',
              title: '🔔 Bill Due Today',
              message: `${bill.title} (${bill.platform}) - ${bill.currency} ${bill.amount} is due TODAY!`,
              priority: 'urgent',
              metadata: {
                daysUntilDue: 0,
                amount: bill.amount,
                platform: bill.platform,
                currency: bill.currency
              }
            });
          }
        }
      }
    }

    // Check for overdue bills with custom reminder settings
    const overdueBills = await Bill.find({
      dueDate: { $lt: now },
      status: { $in: ['pending', 'overdue'] },
      'reminderSettings.enabled': true,
      'reminderSettings.sendOverdueReminders': true
    }).populate('assignedUsers', 'name email notificationPreferences');

    // Update status to overdue
    const pendingOverdueIds = overdueBills.filter(b => b.status === 'pending').map(b => b._id);
    if (pendingOverdueIds.length > 0) {
      await Bill.updateMany({ _id: { $in: pendingOverdueIds } }, { status: 'overdue' });
    }

    for (const bill of overdueBills) {
      // Check if enough time has passed since last overdue reminder
      const hoursSinceLastReminder = bill.reminderSettings.lastOverdueReminderSent
        ? (now - bill.reminderSettings.lastOverdueReminderSent) / (1000 * 60 * 60)
        : Infinity;

      if (hoursSinceLastReminder >= bill.reminderSettings.overdueReminderFrequency) {
        if (bill.assignedUsers && bill.assignedUsers.length > 0) {
          billsToRemind.push({
            bill,
            users: bill.assignedUsers,
            type: 'overdue_alert'
          });

          // Update last sent time
          bill.reminderSettings.lastOverdueReminderSent = now;
          await bill.save();

          for (const user of bill.assignedUsers) {
            const daysOverdue = Math.ceil((now - bill.dueDate) / (1000 * 60 * 60 * 24));
            
            await Notification.create({
              user: user._id,
              bill: bill._id,
              type: 'overdue_alert',
              title: '🚨 Bill Overdue',
              message: `${bill.title} (${bill.platform}) - ${bill.currency} ${bill.amount} is ${daysOverdue} day${daysOverdue > 1 ? 's' : ''} OVERDUE! Please pay immediately.`,
              priority: 'urgent',
              metadata: {
                daysOverdue,
                amount: bill.amount,
                platform: bill.platform,
                currency: bill.currency
              }
            });
          }
        }
      }
    }

    if (billsToRemind.length > 0) {
      const emailResults = await sendBulkReminders(billsToRemind);
      console.log(`✅ Processed ${billsToRemind.length} bills, sent ${emailResults.filter(r => r.success).length} emails`);
    } else {
      console.log('✅ No bills require reminders at this time');
    }
  } catch (error) {
    console.error('❌ Scheduler error:', error.message);
  }
};

const startScheduler = () => {
  // Run every 30 minutes to check custom reminder schedules
  cron.schedule('*/30 * * * *', async () => {
    console.log('⏰ Running scheduled bill reminder check...');
    await checkAndSendReminders();
  });

  // Run every hour to catch overdue bills quickly
  cron.schedule('0 * * * *', async () => {
    const now = new Date();
    const overdueBills = await Bill.find({
      dueDate: { $lt: now },
      status: 'pending'
    });
    
    if (overdueBills.length > 0) {
      const overdueIds = overdueBills.map(b => b._id);
      await Bill.updateMany({ _id: { $in: overdueIds } }, { status: 'overdue' });
      console.log(`⚠️  Updated ${overdueBills.length} bills to overdue status`);
    }
  });

  console.log('📅 Scheduler initialized: Checking reminders every 30 minutes, status updates hourly');
};

module.exports = { startScheduler, checkAndSendReminders };
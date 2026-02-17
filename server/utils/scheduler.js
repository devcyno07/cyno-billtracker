const cron = require('node-cron');
const Bill = require('../models/Bill');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { sendBulkReminders } = require('./emailService');

const checkAndSendReminders = async () => {
  try {
    console.log('🔍 Checking for upcoming bills...');
    const now = new Date();

    // Find bills due in next 1, 3, 7, 14 days that aren't paid
    const reminderWindows = [1, 3, 7, 14];
    const billsToRemind = [];

    for (const days of reminderWindows) {
      const targetDate = new Date(now);
      targetDate.setDate(targetDate.getDate() + days);
      
      const startOfDay = new Date(targetDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(targetDate);
      endOfDay.setHours(23, 59, 59, 999);

      const bills = await Bill.find({
        dueDate: { $gte: startOfDay, $lte: endOfDay },
        status: { $in: ['pending'] }
      }).populate('assignedUsers', 'name email notificationPreferences');

      for (const bill of bills) {
        if (bill.assignedUsers && bill.assignedUsers.length > 0) {
          billsToRemind.push({
            bill,
            users: bill.assignedUsers,
            type: 'due_reminder',
            daysUntilDue: days
          });

          // Create in-app notifications
          for (const user of bill.assignedUsers) {
            const existingNotification = await Notification.findOne({
              user: user._id,
              bill: bill._id,
              type: 'due_reminder',
              createdAt: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
            });

            if (!existingNotification) {
              await Notification.create({
                user: user._id,
                bill: bill._id,
                type: 'due_reminder',
                title: `Bill Due in ${days} Day${days > 1 ? 's' : ''}`,
                message: `${bill.title} (${bill.platform}) - $${bill.amount} is due on ${new Date(bill.dueDate).toLocaleDateString()}`,
                priority: days <= 3 ? 'high' : 'medium',
                metadata: {
                  daysUntilDue: days,
                  amount: bill.amount,
                  platform: bill.platform
                }
              });
            }
          }
        }
      }
    }

    // Check for overdue bills
    const overdueBills = await Bill.find({
      dueDate: { $lt: now },
      status: 'pending'
    }).populate('assignedUsers', 'name email notificationPreferences');

    // Update status to overdue
    const overdueIds = overdueBills.map(b => b._id);
    if (overdueIds.length > 0) {
      await Bill.updateMany({ _id: { $in: overdueIds } }, { status: 'overdue' });
    }

    for (const bill of overdueBills) {
      if (bill.assignedUsers && bill.assignedUsers.length > 0) {
        billsToRemind.push({
          bill,
          users: bill.assignedUsers,
          type: 'overdue_alert'
        });

        for (const user of bill.assignedUsers) {
          const existingOverdue = await Notification.findOne({
            user: user._id,
            bill: bill._id,
            type: 'overdue_alert',
            createdAt: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
          });

          if (!existingOverdue) {
            await Notification.create({
              user: user._id,
              bill: bill._id,
              type: 'overdue_alert',
              title: '🚨 Bill Overdue',
              message: `${bill.title} (${bill.platform}) - $${bill.amount} is OVERDUE! Please pay immediately.`,
              priority: 'urgent',
              metadata: {
                daysUntilDue: Math.ceil((bill.dueDate - now) / (1000 * 60 * 60 * 24)),
                amount: bill.amount,
                platform: bill.platform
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
  // Run every day at 8:00 AM
  cron.schedule('0 8 * * *', async () => {
    console.log('⏰ Running daily bill reminder check...');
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

  console.log('📅 Scheduler initialized: Daily reminders at 8 AM, hourly status checks');
};

module.exports = { startScheduler, checkAndSendReminders };

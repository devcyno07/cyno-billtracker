const express = require('express');
const Bill = require('../models/Bill');
const Notification = require('../models/Notification');
const { authenticate, requireAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { sendEmail } = require('../utils/emailService');
const User = require('../models/User');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// GET /api/bills - Get all bills (admin: all, user: assigned only)
router.get('/', authenticate, async (req, res) => {
  try {
    const { status, category, platform, page = 1, limit = 20, sort = '-createdAt', search } = req.query;
    
    let query = {};
    
    if (req.user.role !== 'admin') {
      query.assignedUsers = req.user._id;
    }
    
    if (status) query.status = status;
    if (category) query.category = category;
    if (platform) query.platform = { $regex: platform, $options: 'i' };
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { platform: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Bill.countDocuments(query);
    
    const bills = await Bill.find(query)
      .populate('assignedUsers', 'name email avatar')
      .populate('createdBy', 'name email')
      .populate('paidBy', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      bills,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch bills', error: error.message });
  }
});

// GET /api/bills/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id)
      .populate('assignedUsers', 'name email avatar')
      .populate('createdBy', 'name email')
      .populate('paidBy', 'name email');

    if (!bill) return res.status(404).json({ message: 'Bill not found' });

    if (req.user.role !== 'admin' && !bill.assignedUsers.some(u => u._id.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ bill });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch bill', error: error.message });
  }
});

// POST /api/bills - Create bill (admin only)
router.post('/', authenticate, requireAdmin, upload.array('invoices', 5), async (req, res) => {
  try {
    const {
      title, platform, category, amount, currency, dueDate,
      billingCycle, description, tags, color, icon, assignedUsers,
      isRecurring, autoRenew
    } = req.body;

    const invoiceFiles = req.files ? req.files.map(file => ({
      originalName: file.originalname,
      filename: file.filename,
      path: file.path,
      mimetype: file.mimetype,
      size: file.size
    })) : [];

    const parsedAssignedUsers = assignedUsers 
      ? (Array.isArray(assignedUsers) ? assignedUsers : JSON.parse(assignedUsers))
      : [];

    // Parse reminder settings if provided
    const reminderSettings = req.body.reminderSettings 
      ? JSON.parse(req.body.reminderSettings)
      : undefined;

    const bill = await Bill.create({
      title, platform, category, amount: parseFloat(amount),
      currency: currency || 'USD',
      dueDate: new Date(dueDate),
      billingCycle: billingCycle || 'monthly',
      description, 
      tags: tags ? (Array.isArray(tags) ? tags : JSON.parse(tags)) : [],
      color: color || '#6366f1',
      icon: icon || 'receipt',
      assignedUsers: parsedAssignedUsers,
      invoiceFiles,
      createdBy: req.user._id,
      isRecurring: isRecurring === 'true' || isRecurring === true,
      autoRenew: autoRenew === 'true' || autoRenew === true,
      reminderSettings
    });

    // Create notifications for assigned users
    if (parsedAssignedUsers.length > 0) {
      const users = await User.find({ _id: { $in: parsedAssignedUsers } });
      const daysUntilDue = Math.ceil((new Date(dueDate) - new Date()) / (1000 * 60 * 60 * 24));
      
      for (const user of users) {
        await Notification.create({
          user: user._id,
          bill: bill._id,
          type: 'bill_assigned',
          title: 'New Bill Assigned',
          message: `${title} (${platform}) - ${currency || 'USD'} ${amount} has been assigned to you. Due: ${new Date(dueDate).toLocaleDateString()}`,
          priority: daysUntilDue <= 7 ? 'high' : 'medium',
          metadata: { daysUntilDue, amount: parseFloat(amount), platform }
        });

        // Send email notification
        if (user.notificationPreferences?.email) {
          await sendEmail({
            to: user.email,
            type: 'due_reminder',
            data: {
              userName: user.name,
              billTitle: title,
              platform,
              amount,
              currency: currency || 'USD',
              dueDate: new Date(dueDate).toLocaleDateString('en-US', { 
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
              }),
              daysUntilDue,
              billId: bill._id
            }
          });
        }
      }
    }

    const populatedBill = await Bill.findById(bill._id)
      .populate('assignedUsers', 'name email avatar')
      .populate('createdBy', 'name email');

    res.status(201).json({ message: 'Bill created successfully', bill: populatedBill });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    res.status(500).json({ message: 'Failed to create bill', error: error.message });
  }
});

// PUT /api/bills/:id - Update bill
router.put('/:id', authenticate, upload.array('invoices', 5), async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: 'Bill not found' });

    if (req.user.role !== 'admin') {
      const { status, paidAmount } = req.body;
      if (status === 'paid') {
        bill.status = 'paid';
        bill.paidAt = new Date();
        bill.paidBy = req.user._id;
        bill.paidAmount = paidAmount || bill.amount;
        await bill.save();

        const admins = await User.find({ role: 'admin' });
        for (const admin of admins) {
          await Notification.create({
            user: admin._id,
            bill: bill._id,
            type: 'payment_confirmed',
            title: 'Payment Confirmed',
            message: `${bill.title} has been marked as paid by ${req.user.name}`,
            priority: 'low'
          });
        }
        return res.json({ message: 'Bill marked as paid', bill });
      }
      return res.status(403).json({ message: 'Permission denied' });
    }

    const updates = { ...req.body };
    if (req.files && req.files.length > 0) {
      const newFiles = req.files.map(file => ({
        originalName: file.originalname,
        filename: file.filename,
        path: file.path,
        mimetype: file.mimetype,
        size: file.size
      }));
      updates.invoiceFiles = [...(bill.invoiceFiles || []), ...newFiles];
    }

    if (updates.assignedUsers && typeof updates.assignedUsers === 'string') {
      updates.assignedUsers = JSON.parse(updates.assignedUsers);
    }
    
    if (updates.reminderSettings && typeof updates.reminderSettings === 'string') {
      updates.reminderSettings = JSON.parse(updates.reminderSettings);
    }
    
    if (updates.amount) updates.amount = parseFloat(updates.amount);
    if (updates.dueDate) updates.dueDate = new Date(updates.dueDate);

    const updatedBill = await Bill.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('assignedUsers', 'name email avatar').populate('createdBy', 'name email');

    res.json({ message: 'Bill updated successfully', bill: updatedBill });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update bill', error: error.message });
  }
});

// DELETE /api/bills/:id
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const bill = await Bill.findByIdAndDelete(req.params.id);
    if (!bill) return res.status(404).json({ message: 'Bill not found' });

    if (bill.invoiceFiles && bill.invoiceFiles.length > 0) {
      for (const file of bill.invoiceFiles) {
        if (file.path && fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      }
    }

    await Notification.deleteMany({ bill: req.params.id });
    res.json({ message: 'Bill deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete bill', error: error.message });
  }
});

// POST /api/bills/:id/mark-paid
router.post('/:id/mark-paid', authenticate, async (req, res) => {
  try {
    const { paidAmount } = req.body;
    const bill = await Bill.findById(req.params.id);
    
    if (!bill) return res.status(404).json({ message: 'Bill not found' });
    
    if (req.user.role !== 'admin' && !bill.assignedUsers.includes(req.user._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    bill.status = 'paid';
    bill.paidAt = new Date();
    bill.paidBy = req.user._id;
    bill.paidAmount = paidAmount || bill.amount;
    
    if (bill.isRecurring && bill.billingCycle !== 'one-time') {
      const nextDue = bill.calculateNextDueDate();
      bill.nextDueDate = nextDue;
    }
    
    // Reset reminder tracking when bill is paid
    if (bill.reminderSettings) {
      await bill.resetReminders();
    }
    
    await bill.save();

    // Send confirmation emails with correct currency
    const users = await User.find({ _id: { $in: bill.assignedUsers } });
    for (const user of users) {
      if (user.notificationPreferences?.email) {
        await sendEmail({
          to: user.email,
          type: 'payment_confirmed',
          data: {
            userName: user.name,
            billTitle: bill.title,
            platform: bill.platform,
            amount: bill.paidAmount,
            currency: bill.currency || 'USD',
            paidDate: new Date().toLocaleDateString()
          }
        });
      }
    }

    res.json({ message: 'Bill marked as paid', bill });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update bill status', error: error.message });
  }
});

// DELETE /api/bills/:id/invoice/:fileId
router.delete('/:id/invoice/:fileId', authenticate, requireAdmin, async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: 'Bill not found' });

    const fileIndex = bill.invoiceFiles.findIndex(f => f._id.toString() === req.params.fileId);
    if (fileIndex === -1) return res.status(404).json({ message: 'File not found' });

    const file = bill.invoiceFiles[fileIndex];
    if (file.path && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }

    bill.invoiceFiles.splice(fileIndex, 1);
    await bill.save();

    res.json({ message: 'Invoice deleted successfully', bill });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete invoice', error: error.message });
  }
});

module.exports = router;
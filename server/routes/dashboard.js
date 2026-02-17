const express = require('express');
const Bill = require('../models/Bill');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard/stats
router.get('/stats', authenticate, async (req, res) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const userId = req.user._id;

    const baseQuery = isAdmin ? {} : { assignedUsers: userId };

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const next30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const [
      totalBills,
      pendingBills,
      paidBills,
      overdueBills,
      totalAmount,
      paidAmount,
      upcomingNext7Days,
      upcomingNext30Days,
      totalUsers,
      categoryBreakdown,
      monthlyTrend,
      platformBreakdown,
      statusBreakdown,
      recentBills
    ] = await Promise.all([
      Bill.countDocuments(baseQuery),
      Bill.countDocuments({ ...baseQuery, status: 'pending' }),
      Bill.countDocuments({ ...baseQuery, status: 'paid' }),
      Bill.countDocuments({ ...baseQuery, status: 'overdue' }),
      Bill.aggregate([
        { $match: baseQuery },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Bill.aggregate([
        { $match: { ...baseQuery, status: 'paid' } },
        { $group: { _id: null, total: { $sum: '$paidAmount' } } }
      ]),
      Bill.countDocuments({ ...baseQuery, status: { $in: ['pending'] }, dueDate: { $gte: now, $lte: next7Days } }),
      Bill.countDocuments({ ...baseQuery, status: { $in: ['pending'] }, dueDate: { $gte: now, $lte: next30Days } }),
      isAdmin ? User.countDocuments() : null,
      Bill.aggregate([
        { $match: baseQuery },
        { $group: { _id: '$category', count: { $sum: 1 }, totalAmount: { $sum: '$amount' } } },
        { $sort: { count: -1 } }
      ]),
      Bill.aggregate([
        {
          $match: {
            ...baseQuery,
            createdAt: { $gte: new Date(now.getFullYear(), now.getMonth() - 5, 1) }
          }
        },
        {
          $group: {
            _id: { year: { $year: '$dueDate' }, month: { $month: '$dueDate' } },
            totalAmount: { $sum: '$amount' },
            paidAmount: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$paidAmount', 0] } },
            count: { $sum: 1 },
            paid: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, 1, 0] } },
            pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
            overdue: { $sum: { $cond: [{ $eq: ['$status', 'overdue'] }, 1, 0] } }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]),
      Bill.aggregate([
        { $match: baseQuery },
        { $group: { _id: '$platform', count: { $sum: 1 }, totalAmount: { $sum: '$amount' } } },
        { $sort: { totalAmount: -1 } },
        { $limit: 10 }
      ]),
      Bill.aggregate([
        { $match: baseQuery },
        { $group: { _id: '$status', count: { $sum: 1 }, totalAmount: { $sum: '$amount' } } }
      ]),
      Bill.find({ ...baseQuery, dueDate: { $gte: now } })
        .sort('dueDate')
        .limit(5)
        .populate('assignedUsers', 'name avatar')
    ]);

    // Format monthly trend
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedMonthlyTrend = monthlyTrend.map(item => ({
      month: `${months[item._id.month - 1]} ${item._id.year}`,
      totalAmount: Math.round(item.totalAmount * 100) / 100,
      paidAmount: Math.round(item.paidAmount * 100) / 100,
      count: item.count,
      paid: item.paid,
      pending: item.pending,
      overdue: item.overdue
    }));

    res.json({
      overview: {
        totalBills,
        pendingBills,
        paidBills,
        overdueBills,
        totalAmount: totalAmount[0]?.total || 0,
        paidAmount: paidAmount[0]?.total || 0,
        pendingAmount: (totalAmount[0]?.total || 0) - (paidAmount[0]?.total || 0),
        upcomingNext7Days,
        upcomingNext30Days,
        ...(isAdmin && { totalUsers })
      },
      charts: {
        categoryBreakdown,
        monthlyTrend: formattedMonthlyTrend,
        platformBreakdown,
        statusBreakdown
      },
      recentBills
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard stats', error: error.message });
  }
});

// GET /api/dashboard/upcoming
router.get('/upcoming', authenticate, async (req, res) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const baseQuery = isAdmin ? {} : { assignedUsers: req.user._id };
    const now = new Date();
    const next30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const upcomingBills = await Bill.find({
      ...baseQuery,
      dueDate: { $gte: now, $lte: next30Days },
      status: { $in: ['pending', 'overdue'] }
    })
      .sort('dueDate')
      .limit(10)
      .populate('assignedUsers', 'name email avatar');

    res.json({ bills: upcomingBills });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch upcoming bills' });
  }
});

module.exports = router;

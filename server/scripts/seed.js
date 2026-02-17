const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Bill = require('../models/Bill');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/billtracker');
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Bill.deleteMany({});

    // Create admin user
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@billtracker.com',
      password: 'admin123',
      role: 'admin',
      notificationPreferences: { email: true, daysBeforeDue: 7, reminderFrequency: 'weekly' }
    });

    // Create regular users
    const user1 = await User.create({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      password: 'password123',
      role: 'user',
      notificationPreferences: { email: true, daysBeforeDue: 7 }
    });

    const user2 = await User.create({
      name: 'Bob Smith',
      email: 'bob@example.com',
      password: 'password123',
      role: 'user',
      notificationPreferences: { email: true, daysBeforeDue: 3 }
    });

    console.log('✅ Users created');

    // Create sample bills
    const now = new Date();
    const futureDate = (days) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    const pastDate = (days) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    const bills = [
      {
        title: 'Netflix Premium Plan',
        platform: 'Netflix',
        category: 'streaming',
        amount: 22.99,
        currency: 'USD',
        dueDate: futureDate(5),
        billingCycle: 'monthly',
        status: 'pending',
        color: '#e50914',
        description: 'UHD streaming, 4 screens',
        assignedUsers: [user1._id, user2._id],
        createdBy: admin._id,
        isRecurring: true
      },
      {
        title: 'AWS Cloud Services',
        platform: 'Amazon Web Services',
        category: 'software',
        amount: 847.32,
        currency: 'USD',
        dueDate: futureDate(12),
        billingCycle: 'monthly',
        status: 'pending',
        color: '#ff9900',
        description: 'EC2, S3, RDS hosting',
        assignedUsers: [admin._id, user1._id],
        createdBy: admin._id,
        isRecurring: true
      },
      {
        title: 'Spotify Family Plan',
        platform: 'Spotify',
        category: 'streaming',
        amount: 16.99,
        currency: 'USD',
        dueDate: futureDate(3),
        billingCycle: 'monthly',
        status: 'pending',
        color: '#1db954',
        description: 'Music for the team',
        assignedUsers: [user2._id],
        createdBy: admin._id,
        isRecurring: true
      },
      {
        title: 'Office 365 Business',
        platform: 'Microsoft',
        category: 'software',
        amount: 299.99,
        currency: 'USD',
        dueDate: futureDate(18),
        billingCycle: 'annually',
        status: 'pending',
        color: '#0078d4',
        description: '10 licenses, full suite',
        assignedUsers: [admin._id],
        createdBy: admin._id,
        isRecurring: true
      },
      {
        title: 'Google Workspace',
        platform: 'Google',
        category: 'software',
        amount: 144.00,
        currency: 'USD',
        dueDate: pastDate(3),
        billingCycle: 'monthly',
        status: 'overdue',
        color: '#4285f4',
        description: 'Business email & Drive',
        assignedUsers: [admin._id, user1._id, user2._id],
        createdBy: admin._id,
        isRecurring: true
      },
      {
        title: 'Slack Business+',
        platform: 'Slack',
        category: 'software',
        amount: 87.50,
        currency: 'USD',
        dueDate: futureDate(25),
        billingCycle: 'monthly',
        status: 'pending',
        color: '#4a154b',
        description: 'Team communication',
        assignedUsers: [admin._id, user1._id],
        createdBy: admin._id,
        isRecurring: true
      },
      {
        title: 'Server Electricity Bill',
        platform: 'City Power Co.',
        category: 'utilities',
        amount: 320.00,
        currency: 'USD',
        dueDate: futureDate(7),
        billingCycle: 'monthly',
        status: 'pending',
        color: '#f59e0b',
        description: 'Data center power bill',
        assignedUsers: [admin._id],
        createdBy: admin._id
      },
      {
        title: 'Adobe Creative Cloud',
        platform: 'Adobe',
        category: 'software',
        amount: 599.88,
        currency: 'USD',
        dueDate: pastDate(30),
        billingCycle: 'annually',
        status: 'paid',
        paidAt: pastDate(30),
        paidAmount: 599.88,
        color: '#ff0000',
        description: 'All apps annual license',
        assignedUsers: [user1._id],
        createdBy: admin._id,
        isRecurring: true
      }
    ];

    for (const billData of bills) {
      await Bill.create(billData);
    }

    console.log('✅ Sample bills created');
    console.log('\n🎉 Database seeded successfully!\n');
    console.log('Login credentials:');
    console.log('  Admin: admin@billtracker.com / admin123');
    console.log('  User1: alice@example.com / password123');
    console.log('  User2: bob@example.com / password123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
};

seed();

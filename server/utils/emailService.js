const nodemailer = require('nodemailer');

// Format amount with proper currency symbol and locale
const formatCurrency = (amount, currency = 'USD') => {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  } catch (e) {
    return `${currency} ${parseFloat(amount).toFixed(2)}`;
  }
};

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    },
    tls: { rejectUnauthorized: false }
  });
};

const getEmailTemplate = (type, data) => {
  const baseStyle = `
    font-family: 'Segoe UI', Arial, sans-serif;
    max-width: 600px;
    margin: 0 auto;
    background: #0f0f1a;
    color: #e2e8f0;
    border-radius: 16px;
    overflow: hidden;
  `;
  const headerStyle = `
    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #06b6d4 100%);
    padding: 32px 40px;
    text-align: center;
  `;

  const templates = {
    due_reminder: {
      subject: `⏰ Bill Due Soon: ${data.billTitle} - ${formatCurrency(data.amount, data.currency)}`,
      html: `
        <div style="${baseStyle}">
          <div style="${headerStyle}">
            <h1 style="margin:0;color:white;font-size:28px;font-weight:700;">💳 Cyno BillTracker</h1>
            <p style="margin:8px 0 0;color:rgba(255,255,255,0.85);font-size:14px;">Bill Due Reminder</p>
          </div>
          <div style="padding:32px 40px;">
            <h2 style="color:#a78bfa;margin-top:0;">Payment Due Soon</h2>
            <p style="color:#94a3b8;font-size:16px;">Hello ${data.userName},</p>
            <p style="color:#cbd5e1;font-size:15px;">You have a bill coming up that requires your attention:</p>
            
            <div style="background:#1e1b4b;border:1px solid #4338ca;border-radius:12px;padding:24px;margin:20px 0;">
              <table style="width:100%;border-collapse:collapse;">
                <tr>
                  <td style="padding:8px 0;color:#94a3b8;font-size:14px;">Platform</td>
                  <td style="padding:8px 0;color:#e2e8f0;font-size:14px;font-weight:600;text-align:right;">${data.platform}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;color:#94a3b8;font-size:14px;">Bill</td>
                  <td style="padding:8px 0;color:#e2e8f0;font-size:14px;font-weight:600;text-align:right;">${data.billTitle}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;color:#94a3b8;font-size:14px;">Currency</td>
                  <td style="padding:8px 0;color:#e2e8f0;font-size:14px;font-weight:600;text-align:right;">${data.currency || 'USD'}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;color:#94a3b8;font-size:14px;">Amount</td>
                  <td style="padding:8px 0;color:#34d399;font-size:20px;font-weight:700;text-align:right;">${formatCurrency(data.amount, data.currency)}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;color:#94a3b8;font-size:14px;">Due Date</td>
                  <td style="padding:8px 0;color:#fbbf24;font-size:14px;font-weight:600;text-align:right;">${data.dueDate}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;color:#94a3b8;font-size:14px;">Days Remaining</td>
                  <td style="padding:8px 0;color:#f87171;font-size:16px;font-weight:700;text-align:right;">${data.daysUntilDue} day${data.daysUntilDue === 1 ? '' : 's'}</td>
                </tr>
              </table>
            </div>
            
            <div style="text-align:center;margin:28px 0;">
              <a href="${process.env.CLIENT_URL || 'http://localhost:3000'}/bills/${data.billId}" 
                 style="display:inline-block;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:white;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;">
                View Bill Details →
              </a>
            </div>
            
            <p style="color:#64748b;font-size:13px;text-align:center;margin-top:24px;">
              You're receiving this because you have email notifications enabled.<br>
              <a href="${process.env.CLIENT_URL}/settings" style="color:#6366f1;">Manage notification preferences</a>
            </p>
          </div>
          <div style="background:#0a0a14;padding:16px 40px;text-align:center;">
            <p style="color:#475569;font-size:12px;margin:0;">© 2024 BillTracker Pro. All rights reserved.</p>
          </div>
        </div>
      `
    },
    overdue_alert: {
      subject: `🚨 OVERDUE: ${data.billTitle} - ${formatCurrency(data.amount, data.currency)} PAST DUE`,
      html: `
        <div style="${baseStyle}">
          <div style="background:linear-gradient(135deg,#dc2626,#991b1b);padding:32px 40px;text-align:center;">
            <h1 style="margin:0;color:white;font-size:28px;font-weight:700;">💳 BillTracker Pro</h1>
            <p style="margin:8px 0 0;color:rgba(255,255,255,0.85);font-size:14px;">⚠️ Overdue Alert</p>
          </div>
          <div style="padding:32px 40px;">
            <h2 style="color:#f87171;margin-top:0;">Payment Overdue!</h2>
            <p style="color:#94a3b8;">Hello ${data.userName}, your bill is now overdue:</p>
            <div style="background:#1f1f1f;border:2px solid #dc2626;border-radius:12px;padding:24px;margin:20px 0;">
              <p style="color:#f87171;font-size:18px;font-weight:700;margin:0 0 16px;">${data.billTitle} — ${formatCurrency(data.amount, data.currency)}</p>
              <p style="color:#94a3b8;margin:0;">Currency: <strong style="color:#e2e8f0;">${data.currency || 'USD'}</strong></p>
              <p style="color:#94a3b8;margin:6px 0 0;">Was due: <strong style="color:#fbbf24;">${data.dueDate}</strong></p>
              <p style="color:#94a3b8;margin:4px 0 0;">Days overdue: <strong style="color:#f87171;">${Math.abs(data.daysUntilDue)}</strong></p>
            </div>
            <div style="text-align:center;margin:28px 0;">
              <a href="${process.env.CLIENT_URL || 'http://localhost:3000'}/bills/${data.billId}" 
                 style="display:inline-block;background:linear-gradient(135deg,#dc2626,#991b1b);color:white;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;">
                Mark as Paid Now →
              </a>
            </div>
          </div>
        </div>
      `
    },
    payment_confirmed: {
      subject: `✅ Payment Confirmed: ${data.billTitle} — ${formatCurrency(data.amount, data.currency)}`,
      html: `
        <div style="${baseStyle}">
          <div style="background:linear-gradient(135deg,#059669,#10b981);padding:32px 40px;text-align:center;">
            <h1 style="margin:0;color:white;font-size:28px;font-weight:700;">💳 BillTracker Pro</h1>
            <p style="margin:8px 0 0;color:rgba(255,255,255,0.85);">✅ Payment Confirmed</p>
          </div>
          <div style="padding:32px 40px;">
            <h2 style="color:#34d399;">Payment Recorded!</h2>
            <p style="color:#94a3b8;">Hello ${data.userName}, your payment has been recorded successfully:</p>
            <div style="background:#0a2a1a;border:1px solid #059669;border-radius:12px;padding:24px;margin:20px 0;text-align:center;">
              <p style="color:#34d399;font-size:36px;font-weight:700;margin:0;">${formatCurrency(data.amount, data.currency)}</p>
              <p style="color:#94a3b8;margin:6px 0 0;font-size:13px;">${data.currency || 'USD'}</p>
              <p style="color:#94a3b8;margin:8px 0 0;">${data.billTitle} • ${data.platform}</p>
              <p style="color:#64748b;margin:4px 0 0;font-size:13px;">Paid on ${data.paidDate}</p>
            </div>
          </div>
        </div>
      `
    }
  };

  return templates[type] || templates.due_reminder;
};

const sendEmail = async ({ to, type, data }) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log('📧 Email not configured. Would send:', { to, type, subject: getEmailTemplate(type, data).subject });
      return { success: false, message: 'Email not configured' };
    }

    const transporter = createTransporter();
    const template = getEmailTemplate(type, data);

    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || `BillTracker Pro <${process.env.EMAIL_USER}>`,
      to,
      subject: template.subject,
      html: template.html
    });

    console.log(`📧 Email sent: ${info.messageId} to ${to}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Email sending failed:', error.message);
    return { success: false, error: error.message };
  }
};

const sendBulkReminders = async (bills) => {
  const results = [];
  for (const { bill, users, type } of bills) {
    for (const user of users) {
      if (user.notificationPreferences?.email) {
        const result = await sendEmail({
          to: user.email,
          type,
          data: {
            userName: user.name,
            billTitle: bill.title,
            platform: bill.platform,
            amount: bill.amount,
            currency: bill.currency || 'USD',
            dueDate: new Date(bill.dueDate).toLocaleDateString('en-US', { 
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
            }),
            daysUntilDue: Math.ceil((new Date(bill.dueDate) - new Date()) / (1000 * 60 * 60 * 24)),
            billId: bill._id
          }
        });
        results.push({ userId: user._id, billId: bill._id, ...result });
      }
    }
  }
  return results;
};

module.exports = { sendEmail, sendBulkReminders };
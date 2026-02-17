# 💳 BillTracker Pro

A full-stack **MERN** (MongoDB, Express, React, Node.js) bill management and reminder application with real-time notifications, multi-user support, invoice upload, and a modern dark-themed dashboard.

---

## ✨ Features

### 🔐 Authentication & Users
- **Multi-user login** with JWT-based authentication
- **Admin & User roles** — first registered user becomes Admin
- Admin can create, edit, activate/deactivate users
- Secure password hashing with bcrypt

### 📋 Bill Management (Admin)
- Create bills with details: title, platform, amount, due date, category, billing cycle
- **Upload invoices/bills** (JPEG, PNG, PDF — up to 5 per bill, max 10MB each)
- Assign bills to multiple users
- Mark bills as paid with audit trail
- Recurring bill support with auto-next-date calculation
- Color-coded bills per platform

### 📧 Email Notifications (Automated)
- **Daily cron job** runs at 8:00 AM checking upcoming bills
- Email alerts at: 1, 3, 7, 14 days before due date
- **Overdue alerts** sent automatically when bills pass their due date
- Payment confirmation emails
- Beautiful HTML email templates with bill details
- In-app notifications with priority levels

### 📊 Dashboard & Analytics
- Summary cards: total bills, amounts, pending, paid, overdue
- **Monthly trend chart** — area chart showing billing over 6 months
- **Status distribution** — animated donut/pie chart
- **Category breakdown** — horizontal bar chart
- **Platform spending** — top platforms by total cost
- Upcoming bills list with color-coded due dates

### 🔔 Notification Center
- In-app notification feed with read/unread status
- Priority levels: Urgent, High, Medium, Low
- Filter by unread, bulk mark-as-read
- Linked to specific bills for quick access

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router v6, Recharts |
| Styling | Custom CSS with CSS Variables (Dark Theme) |
| Backend | Node.js, Express.js |
| Database | MongoDB with Mongoose |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Email | Nodemailer (Gmail SMTP) |
| Scheduler | node-cron (daily reminders) |
| File Upload | Multer (disk storage) |
| Notifications | react-hot-toast |
| Animations | Framer Motion |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or MongoDB Atlas)
- Gmail account (for email notifications)

### 1. Clone & Install
```bash
git clone <repo-url>
cd billtracker
npm install
npm run install-all
```

### 2. Configure Server Environment
```bash
cp server/.env.example server/.env
```

Edit `server/.env`:
```env
MONGODB_URI=mongodb://localhost:27017/billtracker
JWT_SECRET=your_secret_key_here
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_gmail_app_password
CLIENT_URL=http://localhost:3000
```

> 📧 **Gmail App Password**: Go to Google Account → Security → 2-Step Verification → App Passwords → Generate for "Mail"

### 3. Seed Demo Data (Optional)
```bash
npm run seed
```
Creates: `admin@billtracker.com / admin123` and two sample users with 8 demo bills.

### 4. Start Development
```bash
npm run dev
```
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

---

## 📁 Project Structure

```
billtracker/
├── server/
│   ├── models/
│   │   ├── User.js          # User schema
│   │   ├── Bill.js          # Bill + invoices schema
│   │   └── Notification.js  # Notification schema
│   ├── routes/
│   │   ├── auth.js          # Login, register, profile
│   │   ├── bills.js         # CRUD + file upload
│   │   ├── users.js         # User management
│   │   ├── dashboard.js     # Analytics aggregations
│   │   └── notifications.js # In-app notifications
│   ├── middleware/
│   │   ├── auth.js          # JWT authentication
│   │   └── upload.js        # Multer file handler
│   ├── utils/
│   │   ├── emailService.js  # Nodemailer + HTML templates
│   │   └── scheduler.js     # Cron jobs
│   ├── scripts/
│   │   └── seed.js          # Demo data seeder
│   └── index.js             # Express entry point
│
├── client/src/
│   ├── components/
│   │   ├── Layout/          # Sidebar, Header, LoadingScreen
│   │   └── Bills/           # BillModal
│   ├── context/
│   │   └── AuthContext.js   # Global auth state
│   ├── pages/
│   │   ├── Login.js         # Login page
│   │   ├── Register.js      # Register page
│   │   ├── Dashboard.js     # Charts & analytics
│   │   ├── Bills.js         # Bill list with filters
│   │   ├── BillDetail.js    # Individual bill view
│   │   ├── Notifications.js # Notification center
│   │   ├── Users.js         # Admin user management
│   │   └── Settings.js      # Profile & preferences
│   └── utils/
│       ├── api.js           # Axios instance
│       └── helpers.js       # Formatting utilities
│
└── package.json             # Root scripts
```

---

## 🔑 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/me` | Update profile |
| PUT | `/api/auth/change-password` | Change password |

### Bills
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bills` | List bills (filtered) |
| POST | `/api/bills` | Create bill + upload invoices |
| GET | `/api/bills/:id` | Get bill details |
| PUT | `/api/bills/:id` | Update bill |
| DELETE | `/api/bills/:id` | Delete bill |
| POST | `/api/bills/:id/mark-paid` | Mark as paid |
| DELETE | `/api/bills/:id/invoice/:fileId` | Remove invoice |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | All analytics data |
| GET | `/api/dashboard/upcoming` | Next 30 days bills |

### Users (Admin)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List all users |
| POST | `/api/users` | Create user |
| PUT | `/api/users/:id` | Update user |
| DELETE | `/api/users/:id` | Delete user |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notifications` | Get notifications |
| PUT | `/api/notifications/:id/read` | Mark read |
| PUT | `/api/notifications/read-all` | Mark all read |
| DELETE | `/api/notifications/:id` | Delete |
| DELETE | `/api/notifications` | Clear all |

---

## 🎨 Design System

- **Color Palette**: Deep space dark theme with violet/purple/cyan accents
- **Typography**: Outfit (UI) + Space Mono (numbers/code)
- **Animations**: Fade-in cards, smooth sidebar transitions, hover effects
- **Status Colors**: Green (paid), Yellow (pending), Red (overdue)
- **Responsive**: Mobile-first, collapses gracefully on small screens

---

## 🔒 Security Features

- JWT tokens with 7-day expiry
- bcrypt password hashing (12 rounds)
- Role-based route protection
- File type validation (whitelist approach)
- File size limits enforced
- CORS configured for specific origins

---

## 📝 License

MIT — Free to use and modify.

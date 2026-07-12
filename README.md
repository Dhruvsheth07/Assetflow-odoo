# AssetFlow — Enterprise Asset & Resource Management System

A full-stack ERP module for managing equipment, furniture, vehicles, and shared spaces across any organization.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + TypeScript + Tailwind CSS |
| Backend | Node.js + Express.js + TypeScript |
| Database | MongoDB (Mongoose) |
| Auth | JWT + Role-Based Access Control |
| File Uploads | Multer (local disk) |
| Scheduled Jobs | node-cron |
| Charts | Recharts |

---

## Prerequisites

- **Node.js** 18+
- **MongoDB** (local or Atlas)
- **npm** 8+

---

## Environment Variables

Copy `.env.example` to `.env` in the `server/` directory:

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/assetflow
JWT_SECRET=your_secret_key_here
JWT_EXPIRES_IN=7d
NODE_ENV=development
CLIENT_URL=http://localhost:5173
UPLOAD_DIR=uploads
```

---

## Installation

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

---

## Running the App

Open **two terminals**:

### Terminal 1 — Backend Server
```bash
cd server
npm run dev
```
Server starts at: `http://localhost:5000`

### Terminal 2 — Frontend Dev Server
```bash
cd client
npm run dev
```
Frontend starts at: `http://localhost:5173`

---

## Seed the Database

```bash
cd server
npm run seed
```

This creates:
- **4 Departments**: Engineering, Human Resources, Operations, Sales
- **8 Users** across all roles
- **20 Assets** (laptops, phones, rooms, vehicles, furniture)
- **Sample allocations** (active, overdue, returned)
- **Sample bookings** for upcoming dates
- **Sample maintenance requests** in various workflow states

### Demo Login Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@assetflow.com | password123 |
| Asset Manager | manager@assetflow.com | password123 |
| Dept Head | depthead@assetflow.com | password123 |
| Dept Head 2 | depthead2@assetflow.com | password123 |
| Employee | sam@assetflow.com | password123 |
| Employee | jordan@assetflow.com | password123 |
| Employee | taylor@assetflow.com | password123 |
| Employee | casey@assetflow.com | password123 |

---

## Key Demo Moments

### 1. Double-Allocation Block (Critical Demo)
1. Log in as **Asset Manager**
2. Go to **Allocations** → click **Allocate Asset**
3. Select asset `AF-0001` (MacBook Pro — already allocated to Sam Employee)
4. Select any other employee
5. ✅ **API returns 409** with "currently held by Sam Employee" message
6. The UI shows a conflict panel with a **Request Transfer** button
7. Click Request Transfer → transfer request is created

### 2. Booking Overlap Rejection (Critical Demo)
1. Go to **Bookings** → click **Book Resource**
2. Select **Conference Room A**
3. Pick tomorrow's date, time **09:00–10:30** (overlaps with seed booking 09:00–11:00)
4. ✅ **API returns 409** with the exact conflicting slot shown in the UI
5. Try booking **11:00–12:00** (back-to-back) → ✅ succeeds

---

## Business Rules (Backend-Enforced)

| Rule | How Enforced |
|---|---|
| Signup always creates Employee role | `POST /api/auth/signup` hardcodes `role: 'Employee'` |
| No double-allocation | `POST /api/allocations` checks for active allocation before insert |
| No overlapping bookings | `POST /api/bookings` uses `startTime < end AND endTime > start` query |
| Maintenance approved before asset flips | Status transition check in controller |
| Only Asset Manager approves maintenance/transfers | `allowRoles('AssetManager')` middleware |
| Only Admin can promote roles | `allowRoles('Admin')` on `PATCH /api/users/:id/role` |
| Overdue auto-detection | node-cron runs every 5 minutes |

---

## Project Structure

```
assetflow/
├── client/                 # React frontend
│   ├── src/
│   │   ├── api/            # Axios + API services
│   │   ├── components/     # Reusable UI components
│   │   │   ├── layout/     # AppShell, Sidebar, Topbar, ProtectedRoute
│   │   │   └── ui/         # StatusBadge, KpiCard, Modal, Pagination
│   │   ├── context/        # AuthContext
│   │   ├── pages/          # Feature pages
│   │   │   ├── auth/       # Login, Signup, ForgotPassword
│   │   │   ├── dashboard/  # Dashboard
│   │   │   ├── org/        # OrgSetup (Dept/Category/Employee tabs)
│   │   │   ├── assets/     # AssetDirectory, AssetRegister, AssetDetail
│   │   │   ├── allocation/ # AllocationPanel (with conflict detection)
│   │   │   ├── booking/    # ResourceBooking (with overlap detection)
│   │   │   ├── maintenance/# MaintenancePage
│   │   │   ├── audit/      # AuditPage
│   │   │   ├── reports/    # ReportsPage (Recharts)
│   │   │   └── activity/   # ActivityLogPage
│   │   └── index.css       # Global design system
│   └── vite.config.ts
│
└── server/                 # Express backend
    └── src/
        ├── config/         # DB + env config
        ├── controllers/    # Business logic (13 controllers)
        ├── jobs/           # node-cron overdue checker
        ├── middleware/      # auth.ts, upload.ts
        ├── models/         # 12 Mongoose schemas
        ├── routes/         # Express routers (13 route files)
        ├── utils/          # assetTag, activityLogger, notifier
        ├── index.ts        # App entry
        └── seed.ts         # Demo data seeder
```

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | /api/auth/signup | Public | Create Employee account |
| POST | /api/auth/login | Public | Login + get JWT |
| GET | /api/auth/me | Any | Get current user |
| GET | /api/assets | Any | List/search assets |
| POST | /api/assets | AssetManager+ | Register asset |
| GET | /api/assets/dashboard-stats | Any | KPI counts |
| POST | /api/allocations | AssetManager+ | Allocate (conflict check) |
| PATCH | /api/allocations/:id/return | Any | Return asset |
| POST | /api/bookings | Any | Book resource (overlap check) |
| PATCH | /api/maintenance/:id/approve | AssetManager+ | Approve → UnderMaintenance |
| PATCH | /api/maintenance/:id/status | AssetManager+ | Workflow transitions |
| PATCH | /api/users/:id/role | Admin only | Promote role |
| GET | /api/reports/export?type=assets | Manager+ | CSV export |

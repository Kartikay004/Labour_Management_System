# ShramikPro (श्रमिक प्रो) — Labour Management & Wage Calculation System

**ShramikPro** is a production-ready, full-stack Labour Management System engineered for construction contractors, factory site supervisors, and enterprise labour contractors. It automates site attendance, daily wage tracking, cash & UPI advance settlements, and maintains an unalterable chronological passbook ledger for every worker.

---

## 🌟 Key Features

### 1. Daily Site Attendance & Wage Engine
- **Multi-Status Roster**: Real-time attendance marking with `Present (1.0)`, `Half Day (0.5)`, and `Absent (0.0)` day multipliers.
- **Wage Snapshots**: Captures the exact daily wage rate on the day of work, protecting historical earnings from subsequent wage rate updates.
- **1-Click Bulk Attendance**: Instant "Mark All Present" or "Mark All Absent" shortcuts for fast morning roll calls.
- **Overtime & Supervisor Remarks**: Note weather delays, site transfers, or overtime hours directly per worker.

### 2. Financial Ledger & Passbook
- **Chronological Running Balance**: Maintains continuous financial running balances ($Balance = Opening + Credits - Debits$).
- **Advances Tracking**: Record instant cash, UPI, or bank transfer advances given to workers for emergencies or groceries.
- **Wage Settlements**: One-click settlement button that calculates exact net payable wages and writes a settlement transaction.
- **Company vs Worker Status**: Clear visual indicators:
  - **Company Payable** (Green): Net wages owed by company to worker.
  - **Advance Due** (Amber): Excess advance drawn by worker beyond earned wages.
  - **Settled** (Slate): Net ₹0 balance.

### 3. Consolidated Master Payroll Sheet
- **Periodic Aggregation**: Generate master wage sheets for This Week, This Month, or Custom Date Ranges.
- **Comprehensive Columns**: Worker ID, Name, Standard Rate, Full Days, Half Days, Absent Days, Total Payable Days, Gross Wages, Advances Deducted, Wage Payments, and Net Payable.
- **One-Click CSV Export**: Download audit-ready CSV spreadsheets for payroll disbursements.
- **Printable Passbooks**: Worker-friendly passbook statements ready for physical distribution or dispute resolution.

### 4. Workforce Directory & Data Integrity Protection
- **Sequential Worker IDs**: Auto-generated sequential IDs (`LAB-0001`, `LAB-0002`, ...).
- **Safe Deletion Check**: Built-in protection that strictly prevents accidental deletion of workers who have existing attendance or transaction history. Recommends **Archiving** to maintain unbroken audit compliance.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend API** | Node.js (v20+), Express.js (ES Modules), Mongoose 8 |
| **Database** | MongoDB (with automatic embedded In-Memory fallback for zero-friction setup) |
| **Security & Auth**| JWT (`jsonwebtoken`), Bcrypt.js, Helmet, CORS, Express-Validator |
| **Frontend SPA** | React 18, Vite 6, Tailwind CSS, React Router v7, Lucide Icons, Recharts |

---

## 🚀 Quick Start Guide

### 1. Manager Credentials Setup
Configure your manager login credentials in `backend/.env` (or your hosting provider's environment variables):
- `ADMIN_NAME` (optional, defaults to `Head Site Manager`)
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`

When starting with a fresh database, the server automatically creates the manager account from those environment variables. Alternatively, you can create the first manager via `POST /api/auth/setup-initial`.

---

### 2. Starting the Backend Server
```bash
cd backend
npm run dev
# or: node src/server.js
```
The backend starts on `http://localhost:5000`.
- If an external MongoDB is configured in `.env` (`MONGODB_URI`), it will connect to it.
- If no external MongoDB is running, it automatically spins up an embedded In-Memory MongoDB with a clean database (only the default manager account is created).

---

### 3. Starting the Frontend UI
```bash
cd frontend
npm run dev
```
The Vite development server runs on `http://localhost:3000` with automatic API proxying to `http://localhost:5000`.

---

## 🧪 Running Automated Tests
The backend includes a comprehensive test suite testing wage formulas, attendance multipliers, passbook running balances, and deletion safety checks:
```bash
cd backend
npm test
```
All tests use Node's native test runner (`node --test`).

---

## 📡 API Reference Overview

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/auth/login` | POST | Manager authentication |
| `/api/auth/me` | GET | Current session details |
| `/api/dashboard` | GET | System KPIs, attendance trends, and financial cashflow |
| `/api/labourers` | GET | Workforce roster with live calculated balances |
| `/api/labourers` | POST | Register new labourer |
| `/api/labourers/:id/deletion-check` | GET | Audit check whether labourer can be safely deleted |
| `/api/labourers/:id/archive` | PATCH | Soft delete / archive labourer |
| `/api/attendance/bulk` | POST | Bulk record daily attendance for site roster |
| `/api/attendance/date/:date` | GET | Attendance roster for specific date |
| `/api/transactions` | GET / POST | Query or record Advances, Payments, and Credits |
| `/api/ledger/labourer/:id` | GET | Individual worker chronological passbook |
| `/api/ledger/payroll-summary` | GET | Consolidated master payroll sheet |
| `/api/ledger/settle/:id` | POST | One-click payout settlement of net balance |
| `/api/export/payroll` | GET | Download master payroll CSV |
| `/api/export/ledger/:id` | GET | Download worker passbook CSV |
| `/api/export/transactions` | GET | Download transactions CSV |

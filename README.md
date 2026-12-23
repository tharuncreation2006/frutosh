# FRUTOSH CAFÉ — Online Food Ordering & Shop Management System

**Tagline:** *Freshness with Personal Touch*  
**Theme:** Premium Black & Metallic Gold  
**Currency:** Indian Rupees (₹)

## Project Architecture

```text
frutosh-cafe/
├── backend/         # Centralized FastAPI + SQLAlchemy + WebSockets + JWT API (Port 8000)
├── customer-app/    # React + Vite + Tailwind CSS Customer Ordering App (Port 5173)
├── shop-admin/      # React + Vite + Tailwind CSS Shop Owner Admin Dashboard (Port 5174)
└── README.md
```

## Quick Start

### 1. Backend API (FastAPI)
```powershell
cd backend
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000
```
- API Docs: http://127.0.0.1:8000/docs
- Automatically seeds all **12 categories**, **61 menu items** (with Ice Creams flagged for admin pricing before enabling), default coupons (`FRUTOSH10`, `WELCOME50`), shop settings, and demo accounts.

### 2. Customer Application
```powershell
cd customer-app
npm install
npm run dev
```
- Open http://localhost:5173
- Demo Customer: `9876543210` / `Frutosh@123` (or register / OTP login / guest checkout).

### 3. Shop Admin Application
```powershell
cd shop-admin
npm install
npm run dev
```
- Open http://localhost:5174
- Shop Admin Login: User ID `Pavitosh` / Password `frutosh@1226`

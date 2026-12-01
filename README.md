# Teachflow — Smart Tuition & Fee Management Platform

> **Tagline:** *Teach with passion. Manage fees with ease.*

**Teachflow** is a full-stack web application built for Indian home tutors, coaching batches, and their students. It cleanly separates **Student Login (`/`)** and **Tutor Admin Login (`/tutor`)**, combining a **Student Portal** (daily class syllabus, subject performance reports, pending fee dues, verified receipts, and official PhonePe / GPay / Paytm / Razorpay UPI payments) with a **Tutor Admin Suite** (what-to-teach-today schedule, student syllabus & performance grading, invoicing, fee collection verification, expenses, 30/60/90-day cash flow forecasting, What-If late-payment simulation, reports, and Teachflow AI).

---

## Live Portal Phases

- **Student Portal (`/`)**: Students only see Student Sign In / Sign Up — Tutor login is completely hidden from student sessions.
- **Tutor Admin Portal (`/tutor`)**: Isolated Admin login for Tutor Usha Sri with full financial controls, payment verification, syllabus planning, and student performance tracking.

---

## Architecture

- **Frontend:** React 18, TypeScript, Tailwind CSS, Recharts, Lucide Icons, `qrcode.react`, Vite
- **Backend:** Node.js, Express, TypeScript (`compression`, `HMAC-SHA256` signed HTTP-only cookies, async `scrypt` hashing)
- **Database:** SQLite (`sql.js`) persisted asynchronously on disk (`server/data/feesaathi.db`), auto-initialized & indexed on startup
- **Payments:** Official Razorpay Online UPI Gateway (`HMAC-SHA256` signature & webhook verification) + tracked PhonePe, Google Pay, Paytm, and scannable UPI QR orders
- **Production Serving:** Express serves both `/api/*` REST endpoints and the compiled Vite bundle (`dist/`) from a single port (`PORT=3000`).

---

## Key REST API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Server and SQLite database health check |
| `POST` | `/api/auth/login` | Private login for Student or Tutor session |
| `POST` | `/api/auth/register` | Student self-registration |
| `GET` | `/api/bootstrap` | Role-scoped tuition data (financial, syllabus, performance, payment orders & claims) |
| `POST` | `/api/payments/gateway/create-order` | Create official Razorpay / tracked PhonePe / UPI payment order |
| `POST` | `/api/payments/gateway/verify` | Verify Razorpay HMAC-SHA256 signature and issue official receipt |
| `POST` | `/api/payments/gateway/webhook` | Signed Razorpay `payment.captured` webhook handler |
| `POST` | `/api/payment-claims` | Submit student UPI UTR payment claim for Tutor verification |
| `POST` | `/api/payment-claims/:id/approve` | Admin/Tutor approves claim & issues official receipt |
| `POST` | `/api/syllabus` / `PATCH /api/syllabus/:id` | Manage per-student, per-day, per-subject syllabus plan |
| `POST` | `/api/performance` | Manage subject scores, attendance %, and teacher remarks |
| `POST` | `/api/students`, `/api/invoices`, `/api/expenses` | Admin/Tutor CRUD operations |

---

## Local Development

```bash
# Install dependencies
npm install

# Run frontend (port 3000 with /api proxy) + backend API (port 4000)
npm run dev
```

## Production Build & Publish

```bash
# 1. Type-check client and server
npm run typecheck

# 2. Build client (dist/) and server (dist-server/)
npm run build

# 3. Start full-stack production server
npm start
```

### Environment Variables (`.env`)

Copy `.env.example` to `.env`:

```env
PORT=3000
NODE_ENV=production
DATABASE_PATH=./server/data/feesaathi.db
CORS_ORIGIN=*

# Official Online UPI Payment Gateway (Razorpay — supports PhonePe, GPay, Paytm, UPI QR)
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

### Deploy Options
- **Render:** Included [`render.yaml`](render.yaml) with `/api/health` check.
- **Docker:** Included [`Dockerfile`](Dockerfile) and [`.dockerignore`](.dockerignore):
  ```bash
  docker build -t teachflow .
  docker run -p 3000:3000 teachflow
  ```

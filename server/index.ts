import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import cors from 'cors';
import compression from 'compression';
import fs from 'fs';
import path from 'path';
import {
  getDb,
  saveDatabase,
  flushDatabaseSync,
  queryAll,
  queryOne,
  mapProfileRow,
  mapStudentRow,
  mapInvoiceRow,
  mapPaymentRow,
  mapExpenseRow,
  mapReminderRow,
  mapUserRow,
  mapPaymentClaimRow,
  mapSyllabusRow,
  mapPerformanceRow,
  seedStudentLearningDefaults,
} from './db.js';
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  getSessionFromRequest,
  setSessionCookie,
  clearSessionCookie,
  requireAuth,
  requireTutor,
  type AuthenticatedRequest,
} from './auth.js';
import type { Invoice } from './types.js';

const app = express();
const PORT = Number(process.env.PORT || (process.env.NODE_ENV === 'production' ? 3000 : 4000));
const CORS_ORIGIN = process.env.CORS_ORIGIN || true;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const GOOGLE_CALLBACK_URL = process.env.GOOGLE_CALLBACK_URL || `http://localhost:${PORT}/api/auth/google/callback`;
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || '';

app.disable('x-powered-by');
app.use(compression({ threshold: 1024 }));
app.use(cors({ origin: CORS_ORIGIN, credentials: true }));
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      (req as Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
);

// Security headers
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

function computeInvoiceAmounts(
  tuitionFee: number,
  additionalCharges = 0,
  discount = 0,
  paidAmount = 0,
  dueDate?: string
): { finalAmount: number; paidAmount: number; balanceDue: number; status: Invoice['status'] } {
  const finalAmount = Math.max(0, Math.round(tuitionFee + additionalCharges - discount));
  const cleanPaid = Math.max(0, Math.min(finalAmount, Math.round(paidAmount)));
  const balanceDue = Math.max(0, finalAmount - cleanPaid);
  const todayStr = new Date().toISOString().split('T')[0];

  let status: Invoice['status'] = 'unpaid';
  if (balanceDue === 0 && finalAmount > 0) {
    status = 'paid';
  } else if (cleanPaid > 0 && balanceDue > 0) {
    status = 'partially_paid';
  } else if (dueDate && dueDate < todayStr) {
    status = 'overdue';
  }

  return { finalAmount, paidAmount: cleanPaid, balanceDue, status };
}

// Health check
app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    await getDb();
    res.json({ status: 'ok', database: 'sqlite-connected', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ status: 'error', message: (err as Error).message });
  }
});

function getDefaultFeeByGrade(grade: string): number {
  if (grade.includes('12')) return 3500;
  if (grade.includes('11')) return 3000;
  if (grade.includes('10')) return 2500;
  if (grade.includes('9')) return 2200;
  return 2000;
}

function enrollNewStudentInDb(
  db: Awaited<ReturnType<typeof getDb>>,
  params: { name: string; parentName?: string; phone?: string; grade?: string; subjects?: string[] }
): string {
  const palette = ['bg-emerald-500', 'bg-blue-500', 'bg-purple-500', 'bg-amber-500', 'bg-teal-500', 'bg-rose-500', 'bg-indigo-500'];
  const studentId = `std-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
  const grade = params.grade || 'Class 10';
  const monthlyFee = getDefaultFeeByGrade(grade);
  const subjects = Array.isArray(params.subjects) && params.subjects.length ? params.subjects : ['Mathematics', 'Science'];
  const today = new Date();
  const issueDate = today.toISOString().split('T')[0];
  const dueDateObj = new Date(today.getFullYear(), today.getMonth(), 5);
  if (dueDateObj < today) {
    dueDateObj.setDate(today.getDate() + 5);
  }
  const dueDate = dueDateObj.toISOString().split('T')[0];
  const billingMonth = today.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const color = palette[Math.floor(Math.random() * palette.length)];

  db.run(
    `INSERT INTO students (id, name, parent_name, phone, grade, subjects, monthly_fee, joining_date, fee_due_day, notes, active, avatar_color)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      studentId,
      params.name,
      params.parentName || 'Parent / Guardian',
      params.phone || '+91 98000 00000',
      grade,
      JSON.stringify(subjects),
      monthlyFee,
      issueDate,
      5,
      'Enrolled privately via Teachflow Student Portal',
      color,
    ]
  );

  const invId = `inv-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const invNum = `INV-${issueDate.substring(0, 7).replace('-', '')}-${String(Math.floor(100 + Math.random() * 900))}`;
  db.run(
    `INSERT INTO invoices (id, invoice_number, student_id, billing_month, issue_date, due_date, tuition_fee, additional_charges, discount, final_amount, paid_amount, balance_due, status, notes, reminder_sent_count, last_reminder_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 0, ?, 'unpaid', ?, 0, NULL)`,
    [invId, invNum, studentId, billingMonth, issueDate, dueDate, monthlyFee, monthlyFee, monthlyFee, `Monthly tuition fee for ${billingMonth}`]
  );

  seedStudentLearningDefaults(db, studentId, subjects);

  return studentId;
}

// Auth Configuration
app.get('/api/auth/config', (_req: Request, res: Response) => {
  res.json({
    googleOAuthEnabled: Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET),
  });
});

// Current Authenticated User
app.get('/api/auth/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = getSessionFromRequest(req);
    if (!session) {
      res.json({ user: null });
      return;
    }
    const db = await getDb();
    const userRow = queryOne(db, 'SELECT * FROM users WHERE id = ?', [session.userId]);
    if (!userRow) {
      clearSessionCookie(res);
      res.json({ user: null });
      return;
    }
    res.json({ user: mapUserRow(userRow) });
  } catch (err) {
    next(err);
  }
});

// Private Registration (Student or Tutor)
app.post('/api/auth/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const { name, email, password, parentName, phone, grade, subjects } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({ error: 'Name, email, and password are required.' });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!cleanEmail.includes('@')) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    if (String(password).length < 4) {
      res.status(400).json({ error: 'Passcode / password must be at least 4 characters.' });
      return;
    }

    const existing = queryOne(db, 'SELECT id FROM users WHERE LOWER(email) = ?', [cleanEmail]);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    // Only students may self-register; Tutor/Admin is a protected role
    const userRole = 'student' as const;
    const cleanPhone = phone ? String(phone).replace(/[^0-9]/g, '').slice(-10) : null;
    const studentId = enrollNewStudentInDb(db, {
      name: String(name).trim(),
      parentName: parentName ? String(parentName).trim() : undefined,
      phone: phone ? String(phone).trim() : undefined,
      grade: grade ? String(grade) : 'Class 10',
      subjects: Array.isArray(subjects) ? subjects : undefined,
    });

    const userId = `usr-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
    const now = new Date().toISOString();
    const pwHash = await hashPassword(String(password));

    db.run(
      `INSERT INTO users (id, name, email, phone, password_hash, role, student_id, google_id, avatar_url, auth_provider, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, 'email', ?)`,
      [userId, String(name).trim(), cleanEmail, cleanPhone, pwHash, userRole, studentId, now]
    );

    saveDatabase();
    const createdRow = queryOne(db, 'SELECT * FROM users WHERE id = ?', [userId]);
    const user = mapUserRow(createdRow!);
    const token = signSessionToken(user.id, user.role);
    setSessionCookie(res, token);

    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

// Private Login (Email or 10-digit Phone + Password/Passcode)
app.post('/api/auth/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const identifier = String(req.body.identifier || req.body.email || '').trim();
    const password = String(req.body.password || '');
    const expectedRole = req.body.role as 'student' | 'tutor' | undefined;

    if (!identifier || !password) {
      res.status(400).json({ error: 'Email or phone number and passcode are required.' });
      return;
    }

    const cleanEmail = identifier.toLowerCase();
    const cleanPhone = identifier.replace(/[^0-9]/g, '').slice(-10);

    let userRow = queryOne(db, 'SELECT * FROM users WHERE LOWER(email) = ?', [cleanEmail]);
    if (!userRow && cleanPhone.length === 10) {
      userRow = queryOne(db, 'SELECT * FROM users WHERE phone = ?', [cleanPhone]);
    }

    if (!userRow) {
      res.status(401).json({ error: 'Invalid credentials. Please check your details.' });
      return;
    }

    if (expectedRole && String(userRow.role) !== expectedRole) {
      res.status(403).json({
        error:
          expectedRole === 'tutor'
            ? 'This account is a Student account.'
            : 'Please sign in through the private Tutor portal.',
      });
      return;
    }

    const storedHash = userRow.password_hash ? String(userRow.password_hash) : '';
    const isPasswordValid = storedHash ? await verifyPassword(password, storedHash) : false;
    if (!isPasswordValid) {
      res.status(401).json({ error: 'Invalid credentials. Please check your passcode.' });
      return;
    }

    const user = mapUserRow(userRow);
    const token = signSessionToken(user.id, user.role);
    setSessionCookie(res, token);

    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// Logout / Lock Privacy Screen
app.post('/api/auth/logout', (_req: Request, res: Response) => {
  clearSessionCookie(res);
  res.json({ loggedOut: true });
});

// Google OAuth 2.0 Redirect
app.get('/api/auth/google', (_req: Request, res: Response) => {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    res.redirect('/?auth_error=google_not_configured');
    return;
  }

  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: GOOGLE_CALLBACK_URL,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'online',
    prompt: 'select_account',
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

// Google OAuth 2.0 Callback
app.get('/api/auth/google/callback', async (req: Request, res: Response) => {
  try {
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
      res.redirect('/?auth_error=google_not_configured');
      return;
    }

    const code = String(req.query.code || '');
    if (!code) {
      res.redirect('/?auth_error=google_cancelled');
      return;
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: GOOGLE_CALLBACK_URL,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenRes.ok || !tokenData.access_token) {
      res.redirect('/?auth_error=google_token_failed');
      return;
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    };

    if (!profile.email) {
      res.redirect('/?auth_error=google_no_email');
      return;
    }

    const db = await getDb();
    const cleanEmail = profile.email.toLowerCase();
    let userRow = queryOne(db, 'SELECT * FROM users WHERE google_id = ? OR LOWER(email) = ?', [
      profile.sub || '',
      cleanEmail,
    ]);

    if (!userRow) {
      const userId = `usr-g-${Date.now().toString(36)}`;
      const now = new Date().toISOString();
      const studentId = enrollNewStudentInDb(db, { name: profile.name || cleanEmail.split('@')[0] });

      db.run(
        `INSERT INTO users (id, name, email, phone, password_hash, role, student_id, google_id, avatar_url, auth_provider, created_at)
         VALUES (?, ?, ?, NULL, NULL, 'student', ?, ?, ?, 'google', ?)`,
        [
          userId,
          profile.name || cleanEmail.split('@')[0],
          cleanEmail,
          studentId,
          profile.sub || null,
          profile.picture || null,
          now,
        ]
      );
      saveDatabase();
      userRow = queryOne(db, 'SELECT * FROM users WHERE id = ?', [userId]);
    } else if (profile.sub && !userRow.google_id) {
      db.run('UPDATE users SET google_id = ?, avatar_url = COALESCE(avatar_url, ?), auth_provider = ? WHERE id = ?', [
        profile.sub,
        profile.picture || null,
        'google',
        String(userRow.id),
      ]);
      saveDatabase();
      userRow = queryOne(db, 'SELECT * FROM users WHERE id = ?', [String(userRow.id)]);
    }

    const user = mapUserRow(userRow!);
    const sessionToken = signSessionToken(user.id, user.role);
    setSessionCookie(res, sessionToken);
    res.redirect('/');
  } catch (err) {
    console.error('[Google OAuth Error]', err);
    res.redirect('/?auth_error=google_failed');
  }
});

// Enforce private authentication on all /api data endpoints (allow health, auth & signed gateway webhook)
app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  if (
    req.path === '/health' ||
    req.path.startsWith('/auth') ||
    req.path === '/payments/gateway/webhook'
  ) {
    next();
    return;
  }
  requireAuth(req as AuthenticatedRequest, res, next);
});

// Bootstrap tuition data (privacy-filtered by role)
app.get('/api/bootstrap', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const profileRow = queryOne(db, 'SELECT * FROM tutor_profile WHERE id = 1');
    const tutorProfile = profileRow ? mapProfileRow(profileRow) : null;

    if (req.authUser?.role === 'student') {
      const userRow = queryOne(db, 'SELECT student_id FROM users WHERE id = ?', [req.authUser.userId]);
      const studentId = userRow?.student_id ? String(userRow.student_id) : '';

      const studentRows = studentId
        ? queryAll(db, 'SELECT * FROM students WHERE id = ?', [studentId])
        : [];
      const invoiceRows = studentId
        ? queryAll(db, 'SELECT * FROM invoices WHERE student_id = ? ORDER BY issue_date DESC, invoice_number DESC', [studentId])
        : [];
      const paymentRows = studentId
        ? queryAll(db, 'SELECT * FROM payments WHERE student_id = ? ORDER BY date DESC, receipt_number DESC', [studentId])
        : [];
      const reminderRows = studentId
        ? queryAll(db, 'SELECT * FROM reminders WHERE student_id = ? ORDER BY sent_at DESC', [studentId])
        : [];
      const claimRows = studentId
        ? queryAll(db, 'SELECT * FROM payment_claims WHERE student_id = ? ORDER BY submitted_at DESC', [studentId])
        : [];
      const syllabusRows = studentId
        ? queryAll(db, 'SELECT * FROM syllabus_items WHERE student_id = ? ORDER BY updated_at DESC', [studentId])
        : [];
      const performanceRows = studentId
        ? queryAll(db, 'SELECT * FROM student_performance WHERE student_id = ? ORDER BY assessed_date DESC', [studentId])
        : [];

      const publicTutorProfile = tutorProfile
        ? {
            ...tutorProfile,
            bankName: '',
            accountNumber: '',
            ifscCode: '',
            startingCashBalance: 0,
          }
        : null;

      res.json({
        tutorProfile: publicTutorProfile,
        students: studentRows.map(mapStudentRow),
        invoices: invoiceRows.map(mapInvoiceRow),
        payments: paymentRows.map(mapPaymentRow),
        expenses: [],
        reminders: reminderRows.map(mapReminderRow),
        paymentClaims: claimRows.map(mapPaymentClaimRow),
        syllabusItems: syllabusRows.map(mapSyllabusRow),
        performanceRecords: performanceRows.map(mapPerformanceRow),
      });
      return;
    }

    const studentRows = queryAll(db, 'SELECT * FROM students ORDER BY name ASC');
    const invoiceRows = queryAll(db, 'SELECT * FROM invoices ORDER BY issue_date DESC, invoice_number DESC');
    const paymentRows = queryAll(db, 'SELECT * FROM payments ORDER BY date DESC, receipt_number DESC');
    const expenseRows = queryAll(db, 'SELECT * FROM expenses ORDER BY date DESC');
    const reminderRows = queryAll(db, 'SELECT * FROM reminders ORDER BY sent_at DESC');
    const claimRows = queryAll(db, 'SELECT * FROM payment_claims ORDER BY submitted_at DESC');
    const syllabusRows = queryAll(db, 'SELECT * FROM syllabus_items ORDER BY updated_at DESC');
    const performanceRows = queryAll(db, 'SELECT * FROM student_performance ORDER BY assessed_date DESC');

    res.json({
      tutorProfile,
      students: studentRows.map(mapStudentRow),
      invoices: invoiceRows.map(mapInvoiceRow),
      payments: paymentRows.map(mapPaymentRow),
      expenses: expenseRows.map(mapExpenseRow),
      reminders: reminderRows.map(mapReminderRow),
      paymentClaims: claimRows.map(mapPaymentClaimRow),
      syllabusItems: syllabusRows.map(mapSyllabusRow),
      performanceRecords: performanceRows.map(mapPerformanceRow),
    });
  } catch (err) {
    next(err);
  }
});

// Update Tutor Profile (Tutor only)
app.put('/api/profile', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const currentRow = queryOne(db, 'SELECT * FROM tutor_profile WHERE id = 1');
    if (!currentRow) {
      res.status(404).json({ error: 'Tutor profile not found' });
      return;
    }

    const current = mapProfileRow(currentRow);
    const updated = { ...current, ...req.body };

    db.run(
      `UPDATE tutor_profile
       SET name = ?, tuition_name = ?, tagline = ?, subjects = ?, phone = ?, email = ?, upi_id = ?, address = ?, bank_name = ?, account_number = ?, ifsc_code = ?, currency_symbol = ?, starting_cash_balance = ?, default_notes = ?
       WHERE id = 1`,
      [
        updated.name,
        updated.tuitionName,
        updated.tagline,
        JSON.stringify(updated.subjects),
        updated.phone,
        updated.email,
        updated.upiId,
        updated.address,
        updated.bankName,
        updated.accountNumber,
        updated.ifscCode,
        updated.currencySymbol || '₹',
        Math.round(Number(updated.startingCashBalance) || 0),
        updated.defaultNotes || '',
      ]
    );
    saveDatabase();
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// Students CRUD (Tutor only)
app.post('/api/students', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const {
      name,
      parentName,
      phone,
      grade,
      subjects,
      monthlyFee,
      joiningDate,
      feeDueDay,
      notes,
      active = true,
      avatarColor,
    } = req.body;

    if (!name || !parentName || !phone || !grade) {
      res.status(400).json({ error: 'name, parentName, phone, and grade are required.' });
      return;
    }

    const palette = ['bg-emerald-500', 'bg-blue-500', 'bg-purple-500', 'bg-amber-500', 'bg-teal-500', 'bg-rose-500', 'bg-indigo-500'];
    const id = `std-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
    const color = avatarColor || palette[Math.floor(Math.random() * palette.length)];

    const cleanSubjects = Array.isArray(subjects) && subjects.length ? subjects : ['Mathematics'];

    db.run(
      `INSERT INTO students (id, name, parent_name, phone, grade, subjects, monthly_fee, joining_date, fee_due_day, notes, active, avatar_color)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        String(name).trim(),
        String(parentName).trim(),
        String(phone).trim(),
        String(grade),
        JSON.stringify(cleanSubjects),
        Math.max(0, Math.round(Number(monthlyFee) || 0)),
        joiningDate || new Date().toISOString().split('T')[0],
        Math.min(28, Math.max(1, Math.round(Number(feeDueDay) || 5))),
        notes ? String(notes).trim() : null,
        active ? 1 : 0,
        color,
      ]
    );

    seedStudentLearningDefaults(db, id, cleanSubjects);

    saveDatabase();
    const created = queryOne(db, 'SELECT * FROM students WHERE id = ?', [id]);
    res.status(201).json(mapStudentRow(created!));
  } catch (err) {
    next(err);
  }
});

app.put('/api/students/:id', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const id = String(req.params.id);
    const existingRow = queryOne(db, 'SELECT * FROM students WHERE id = ?', [id]);
    if (!existingRow) {
      res.status(404).json({ error: 'Student not found' });
      return;
    }

    const existing = mapStudentRow(existingRow);
    const updated = { ...existing, ...req.body };

    db.run(
      `UPDATE students
       SET name = ?, parent_name = ?, phone = ?, grade = ?, subjects = ?, monthly_fee = ?, joining_date = ?, fee_due_day = ?, notes = ?, active = ?, avatar_color = ?
       WHERE id = ?`,
      [
        String(updated.name).trim(),
        String(updated.parentName).trim(),
        String(updated.phone).trim(),
        String(updated.grade),
        JSON.stringify(updated.subjects),
        Math.max(0, Math.round(Number(updated.monthlyFee) || 0)),
        updated.joiningDate,
        Math.min(28, Math.max(1, Math.round(Number(updated.feeDueDay) || 5))),
        updated.notes ? String(updated.notes).trim() : null,
        updated.active ? 1 : 0,
        updated.avatarColor ?? null,
        id,
      ]
    );

    saveDatabase();
    const savedRow = queryOne(db, 'SELECT * FROM students WHERE id = ?', [id]);
    res.json(mapStudentRow(savedRow!));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/students/:id', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const id = String(req.params.id);
    const existingRow = queryOne(db, 'SELECT * FROM students WHERE id = ?', [id]);
    if (!existingRow) {
      res.status(404).json({ error: 'Student not found' });
      return;
    }

    db.run('DELETE FROM students WHERE id = ?', [id]);
    saveDatabase();
    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

// Invoices CRUD + Batch Billing (Tutor only)
app.post('/api/invoices', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const {
      studentId,
      billingMonth,
      issueDate,
      dueDate,
      tuitionFee,
      additionalCharges = 0,
      discount = 0,
      notes,
    } = req.body;

    if (!studentId || !billingMonth || !issueDate || !dueDate) {
      res.status(400).json({ error: 'studentId, billingMonth, issueDate, and dueDate are required.' });
      return;
    }

    const dup = queryOne(
      db,
      'SELECT * FROM invoices WHERE student_id = ? AND LOWER(billing_month) = LOWER(?)',
      [studentId, billingMonth]
    );

    if (dup) {
      res.status(409).json({
        error: `Invoice already exists for this student for ${billingMonth} (${dup.invoice_number}).`,
      });
      return;
    }

    const totals = computeInvoiceAmounts(
      Number(tuitionFee) || 0,
      Number(additionalCharges) || 0,
      Number(discount) || 0,
      0,
      dueDate
    );

    const yearMonth = String(issueDate).substring(0, 7).replace('-', '');
    const countRow = queryOne(
      db,
      'SELECT COUNT(*) as cnt FROM invoices WHERE issue_date LIKE ?',
      [`${String(issueDate).substring(0, 7)}%`]
    );
    const seq = Number(countRow?.cnt || 0) + 1;
    let invoiceNumber = `INV-${yearMonth}-${String(seq).padStart(3, '0')}`;

    const existingNum = queryOne(db, 'SELECT id FROM invoices WHERE invoice_number = ?', [invoiceNumber]);
    if (existingNum) {
      invoiceNumber = `${invoiceNumber}-${Date.now().toString().slice(-3)}`;
    }

    const id = `inv-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    db.run(
      `INSERT INTO invoices (id, invoice_number, student_id, billing_month, issue_date, due_date, tuition_fee, additional_charges, discount, final_amount, paid_amount, balance_due, status, notes, reminder_sent_count, last_reminder_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 0, NULL)`,
      [
        id,
        invoiceNumber,
        studentId,
        billingMonth,
        issueDate,
        dueDate,
        Math.round(Number(tuitionFee) || 0),
        Math.round(Number(additionalCharges) || 0),
        Math.round(Number(discount) || 0),
        totals.finalAmount,
        totals.balanceDue,
        totals.status,
        notes ? String(notes).trim() : null,
      ]
    );

    saveDatabase();
    const created = queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [id]);
    res.status(201).json(mapInvoiceRow(created!));
  } catch (err) {
    next(err);
  }
});

app.post('/api/invoices/batch', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const { billingMonth } = req.body;
    if (!billingMonth) {
      res.status(400).json({ error: 'billingMonth is required.' });
      return;
    }

    const activeStudents = queryAll(db, 'SELECT * FROM students WHERE active = 1').map(mapStudentRow);
    const existingInvoices = queryAll(db, 'SELECT * FROM invoices').map(mapInvoiceRow);

    const now = new Date();
    const issueDate = now.toISOString().split('T')[0];
    const createdInvoices: Invoice[] = [];
    let skippedCount = 0;

    for (const std of activeStudents) {
      const alreadyExists = existingInvoices.some(
        (inv) => inv.studentId === std.id && inv.billingMonth.toLowerCase() === String(billingMonth).toLowerCase()
      );
      if (alreadyExists) {
        skippedCount++;
        continue;
      }

      const dueDay = Math.min(std.feeDueDay || 5, 28);
      const dueDateObj = new Date(now.getFullYear(), now.getMonth(), dueDay);
      const dueDate = dueDateObj.toISOString().split('T')[0];

      const totals = computeInvoiceAmounts(std.monthlyFee, 0, 0, 0, dueDate);
      const id = `inv-batch-${Date.now()}-${std.id}`;
      const seq = existingInvoices.length + createdInvoices.length + 1;
      const invoiceNumber = `INV-${String(billingMonth).replace(/\s+/g, '-').toUpperCase()}-${String(seq).padStart(3, '0')}`;

      db.run(
        `INSERT INTO invoices (id, invoice_number, student_id, billing_month, issue_date, due_date, tuition_fee, additional_charges, discount, final_amount, paid_amount, balance_due, status, notes, reminder_sent_count, last_reminder_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 0, ?, ?, ?, 0, NULL)`,
        [
          id,
          invoiceNumber,
          std.id,
          billingMonth,
          issueDate,
          dueDate,
          std.monthlyFee,
          totals.finalAmount,
          totals.balanceDue,
          totals.status,
          `Monthly tuition fee for ${billingMonth}`,
        ]
      );

      const createdRow = queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [id]);
      if (createdRow) createdInvoices.push(mapInvoiceRow(createdRow));
    }

    saveDatabase();
    res.status(201).json({
      createdCount: createdInvoices.length,
      skippedCount,
      createdInvoices,
    });
  } catch (err) {
    next(err);
  }
});

app.put('/api/invoices/:id', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const id = String(req.params.id);
    const existingRow = queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [id]);
    if (!existingRow) {
      res.status(404).json({ error: 'Invoice not found' });
      return;
    }

    const existing = mapInvoiceRow(existingRow);
    const merged = { ...existing, ...req.body };
    const totals = computeInvoiceAmounts(
      Number(merged.tuitionFee),
      Number(merged.additionalCharges),
      Number(merged.discount),
      Number(merged.paidAmount),
      merged.dueDate
    );

    db.run(
      `UPDATE invoices
       SET billing_month = ?, issue_date = ?, due_date = ?, tuition_fee = ?, additional_charges = ?, discount = ?, final_amount = ?, paid_amount = ?, balance_due = ?, status = ?, notes = ?
       WHERE id = ?`,
      [
        merged.billingMonth,
        merged.issueDate,
        merged.dueDate,
        Math.round(Number(merged.tuitionFee)),
        Math.round(Number(merged.additionalCharges)),
        Math.round(Number(merged.discount)),
        totals.finalAmount,
        totals.paidAmount,
        totals.balanceDue,
        totals.status,
        merged.notes ?? null,
        id,
      ]
    );

    saveDatabase();
    const updatedRow = queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [id]);
    res.json(mapInvoiceRow(updatedRow!));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/invoices/:id', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const id = String(req.params.id);
    const existingRow = queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [id]);
    if (!existingRow) {
      res.status(404).json({ error: 'Invoice not found' });
      return;
    }

    db.run('DELETE FROM invoices WHERE id = ?', [id]);
    saveDatabase();
    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

// Official Fee Receipt Recording (Admin/Tutor ONLY — students cannot alter receipts!)
app.post('/api/payments', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const { invoiceId, studentId, amount, date, paymentMethod, reference, notes } = req.body;

    if (!invoiceId || !studentId || !amount || !date || !paymentMethod) {
      res.status(400).json({ error: 'invoiceId, studentId, amount, date, and paymentMethod are required.' });
      return;
    }

    const invoiceRow = queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [invoiceId]);
    if (!invoiceRow) {
      res.status(404).json({ error: 'Target invoice not found.' });
      return;
    }

    const invoice = mapInvoiceRow(invoiceRow);
    const payAmount = Math.round(Number(amount));

    if (payAmount <= 0) {
      res.status(400).json({ error: 'Payment amount must be greater than zero.' });
      return;
    }

    if (payAmount > invoice.balanceDue) {
      res.status(400).json({ error: `Payment exceeds remaining balance due (₹${invoice.balanceDue}).` });
      return;
    }

    const countRow = queryOne(db, 'SELECT COUNT(*) as cnt FROM payments');
    const seq = Number(countRow?.cnt || 0) + 1;
    const yearMonth = String(date).substring(0, 7).replace('-', '');
    let receiptNumber = `REC-${yearMonth}-${String(seq).padStart(3, '0')}`;
    const existingRec = queryOne(db, 'SELECT id FROM payments WHERE receipt_number = ?', [receiptNumber]);
    if (existingRec) {
      receiptNumber = `${receiptNumber}-${Date.now().toString().slice(-3)}`;
    }

    const id = `pay-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    db.run(
      `INSERT INTO payments (id, invoice_id, student_id, amount, date, payment_method, reference, receipt_number, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        invoiceId,
        studentId,
        payAmount,
        date,
        paymentMethod,
        reference ? String(reference).trim() : null,
        receiptNumber,
        notes ? String(notes).trim() : null,
      ]
    );

    const newPaid = invoice.paidAmount + payAmount;
    const newBalance = Math.max(0, invoice.finalAmount - newPaid);
    const newStatus: Invoice['status'] =
      newBalance === 0 ? 'paid' : newPaid > 0 ? 'partially_paid' : invoice.status;

    db.run(
      'UPDATE invoices SET paid_amount = ?, balance_due = ?, status = ? WHERE id = ?',
      [newPaid, newBalance, newStatus, invoiceId]
    );

    saveDatabase();

    const createdPayment = mapPaymentRow(queryOne(db, 'SELECT * FROM payments WHERE id = ?', [id])!);
    const updatedInvoice = mapInvoiceRow(queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [invoiceId])!);

    res.status(201).json({ payment: createdPayment, invoice: updatedInvoice });
  } catch (err) {
    next(err);
  }
});

// Student Payment Claims (Submitted by student for Admin/Tutor verification — never modifies receipts directly)
app.post('/api/payment-claims', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const { invoiceId, amount, paymentMethod = 'UPI', reference, notes } = req.body;

    if (!invoiceId || !amount || !reference) {
      res.status(400).json({ error: 'invoiceId, amount, and transaction reference/UTR are required.' });
      return;
    }

    const invoiceRow = queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [invoiceId]);
    if (!invoiceRow) {
      res.status(404).json({ error: 'Invoice not found.' });
      return;
    }

    const invoice = mapInvoiceRow(invoiceRow);
    const userRow = queryOne(db, 'SELECT student_id FROM users WHERE id = ?', [req.authUser!.userId]);
    const studentId = req.authUser?.role === 'student'
      ? (userRow?.student_id ? String(userRow.student_id) : '')
      : invoice.studentId;

    if (!studentId || invoice.studentId !== studentId) {
      res.status(403).json({ error: 'You can only submit payment confirmations for your own invoices.' });
      return;
    }

    const claimAmount = Math.round(Number(amount));
    if (claimAmount <= 0 || claimAmount > invoice.balanceDue) {
      res.status(400).json({ error: `Claim amount must be between ₹1 and ₹${invoice.balanceDue}.` });
      return;
    }

    const id = `clm-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const submittedAt = new Date().toISOString();

    db.run(
      `INSERT INTO payment_claims (id, student_id, invoice_id, amount, payment_method, reference, submitted_at, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [id, studentId, invoiceId, claimAmount, paymentMethod, String(reference).trim(), submittedAt, notes ? String(notes).trim() : null]
    );

    saveDatabase();
    const created = queryOne(db, 'SELECT * FROM payment_claims WHERE id = ?', [id]);
    res.status(201).json(mapPaymentClaimRow(created!));
  } catch (err) {
    next(err);
  }
});

// Admin/Tutor approves a student payment claim -> issues official verified receipt
app.post('/api/payment-claims/:id/approve', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const id = String(req.params.id);
    const claimRow = queryOne(db, 'SELECT * FROM payment_claims WHERE id = ?', [id]);
    if (!claimRow) {
      res.status(404).json({ error: 'Payment claim not found.' });
      return;
    }

    const claim = mapPaymentClaimRow(claimRow);
    if (claim.status !== 'pending') {
      res.status(400).json({ error: `Claim is already ${claim.status}.` });
      return;
    }

    const invoiceRow = queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [claim.invoiceId]);
    if (!invoiceRow) {
      res.status(404).json({ error: 'Target invoice not found.' });
      return;
    }
    const invoice = mapInvoiceRow(invoiceRow);
    const payAmount = Math.min(claim.amount, invoice.balanceDue);

    const todayStr = new Date().toISOString().split('T')[0];
    const countRow = queryOne(db, 'SELECT COUNT(*) as cnt FROM payments');
    const seq = Number(countRow?.cnt || 0) + 1;
    const yearMonth = todayStr.substring(0, 7).replace('-', '');
    let receiptNumber = `REC-${yearMonth}-${String(seq).padStart(3, '0')}`;
    const existingRec = queryOne(db, 'SELECT id FROM payments WHERE receipt_number = ?', [receiptNumber]);
    if (existingRec) {
      receiptNumber = `${receiptNumber}-${Date.now().toString().slice(-3)}`;
    }

    const payId = `pay-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    db.run(
      `INSERT INTO payments (id, invoice_id, student_id, amount, date, payment_method, reference, receipt_number, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [payId, claim.invoiceId, claim.studentId, payAmount, todayStr, claim.paymentMethod, claim.reference, receiptNumber, 'Verified by Admin/Tutor']
    );

    const newPaid = invoice.paidAmount + payAmount;
    const newBalance = Math.max(0, invoice.finalAmount - newPaid);
    const newStatus: Invoice['status'] =
      newBalance === 0 ? 'paid' : newPaid > 0 ? 'partially_paid' : invoice.status;

    db.run('UPDATE invoices SET paid_amount = ?, balance_due = ?, status = ? WHERE id = ?', [
      newPaid,
      newBalance,
      newStatus,
      claim.invoiceId,
    ]);
    db.run("UPDATE payment_claims SET status = 'approved' WHERE id = ?", [id]);

    saveDatabase();

    res.json({
      claim: mapPaymentClaimRow(queryOne(db, 'SELECT * FROM payment_claims WHERE id = ?', [id])!),
      payment: mapPaymentRow(queryOne(db, 'SELECT * FROM payments WHERE id = ?', [payId])!),
      invoice: mapInvoiceRow(queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [claim.invoiceId])!),
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/payment-claims/:id/reject', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const id = String(req.params.id);
    const claimRow = queryOne(db, 'SELECT * FROM payment_claims WHERE id = ?', [id]);
    if (!claimRow) {
      res.status(404).json({ error: 'Payment claim not found.' });
      return;
    }

    db.run("UPDATE payment_claims SET status = 'rejected' WHERE id = ?", [id]);
    saveDatabase();
    res.json(mapPaymentClaimRow(queryOne(db, 'SELECT * FROM payment_claims WHERE id = ?', [id])!));
  } catch (err) {
    next(err);
  }
});

// Expenses CRUD (Tutor only)
app.post('/api/expenses', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const {
      name,
      category,
      amount,
      date,
      dueDate,
      paymentStatus = 'paid',
      paymentMethod,
      isRecurring = false,
      recurrencePeriod,
      notes,
    } = req.body;

    if (!name || !category || !amount || !date) {
      res.status(400).json({ error: 'name, category, amount, and date are required.' });
      return;
    }

    const id = `exp-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    db.run(
      `INSERT INTO expenses (id, name, category, amount, date, due_date, payment_status, payment_method, is_recurring, recurrence_period, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        String(name).trim(),
        category,
        Math.max(1, Math.round(Number(amount))),
        date,
        dueDate || null,
        paymentStatus,
        paymentStatus === 'paid' ? paymentMethod || 'UPI' : null,
        isRecurring ? 1 : 0,
        isRecurring ? recurrencePeriod || 'monthly' : null,
        notes ? String(notes).trim() : null,
      ]
    );

    saveDatabase();
    const created = queryOne(db, 'SELECT * FROM expenses WHERE id = ?', [id]);
    res.status(201).json(mapExpenseRow(created!));
  } catch (err) {
    next(err);
  }
});

app.put('/api/expenses/:id', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const id = String(req.params.id);
    const existingRow = queryOne(db, 'SELECT * FROM expenses WHERE id = ?', [id]);
    if (!existingRow) {
      res.status(404).json({ error: 'Expense not found' });
      return;
    }

    const existing = mapExpenseRow(existingRow);
    const updated = { ...existing, ...req.body };

    db.run(
      `UPDATE expenses
       SET name = ?, category = ?, amount = ?, date = ?, due_date = ?, payment_status = ?, payment_method = ?, is_recurring = ?, recurrence_period = ?, notes = ?
       WHERE id = ?`,
      [
        String(updated.name).trim(),
        updated.category,
        Math.max(1, Math.round(Number(updated.amount))),
        updated.date,
        updated.dueDate || null,
        updated.paymentStatus,
        updated.paymentStatus === 'paid' ? updated.paymentMethod || 'UPI' : null,
        updated.isRecurring ? 1 : 0,
        updated.isRecurring ? updated.recurrencePeriod || 'monthly' : null,
        updated.notes ? String(updated.notes).trim() : null,
        id,
      ]
    );

    saveDatabase();
    const savedRow = queryOne(db, 'SELECT * FROM expenses WHERE id = ?', [id]);
    res.json(mapExpenseRow(savedRow!));
  } catch (err) {
    next(err);
  }
});

app.patch('/api/expenses/:id/pay', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const id = String(req.params.id);
    const existingRow = queryOne(db, 'SELECT * FROM expenses WHERE id = ?', [id]);
    if (!existingRow) {
      res.status(404).json({ error: 'Expense not found' });
      return;
    }

    db.run(`UPDATE expenses SET payment_status = 'paid', payment_method = COALESCE(payment_method, 'UPI') WHERE id = ?`, [id]);
    saveDatabase();
    const savedRow = queryOne(db, 'SELECT * FROM expenses WHERE id = ?', [id]);
    res.json(mapExpenseRow(savedRow!));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/expenses/:id', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const id = String(req.params.id);
    const existingRow = queryOne(db, 'SELECT * FROM expenses WHERE id = ?', [id]);
    if (!existingRow) {
      res.status(404).json({ error: 'Expense not found' });
      return;
    }

    db.run('DELETE FROM expenses WHERE id = ?', [id]);
    saveDatabase();
    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

// Reminders (Tutor only)
app.post('/api/reminders', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const { studentId, invoiceId = '', channel = 'whatsapp', messageText, recipientPhone, recipientName, status = 'opened_wa' } = req.body;

    if (!studentId || !messageText || !recipientPhone || !recipientName) {
      res.status(400).json({ error: 'studentId, messageText, recipientPhone, and recipientName are required.' });
      return;
    }

    const id = `rem-${Date.now()}`;
    const sentAt = new Date().toISOString();
    const todayStr = sentAt.split('T')[0];

    db.run(
      `INSERT INTO reminders (id, student_id, invoice_id, sent_at, channel, message_text, recipient_phone, recipient_name, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, studentId, invoiceId, sentAt, channel, messageText, recipientPhone, recipientName, status]
    );

    if (invoiceId) {
      db.run(
        `UPDATE invoices SET reminder_sent_count = reminder_sent_count + 1, last_reminder_date = ? WHERE id = ?`,
        [todayStr, invoiceId]
      );
    }

    saveDatabase();
    const created = queryOne(db, 'SELECT * FROM reminders WHERE id = ?', [id]);
    res.status(201).json(mapReminderRow(created!));
  } catch (err) {
    next(err);
  }
});

// Official Online UPI Payment Gateway Endpoints (Razorpay UPI + PhonePe / GPay / Paytm)
async function settleOfficialGatewayOrder(
  db: Awaited<ReturnType<typeof getDb>>,
  params: {
    orderRow: Record<string, unknown>;
    gatewayProvider: string;
    gatewayOrderId: string;
    gatewayPaymentId: string;
  }
) {
  const orderId = String(params.orderRow.id);
  if (String(params.orderRow.status) === 'paid') {
    const existingPay = queryOne(db, 'SELECT * FROM payments WHERE gateway_order_id = ?', [
      params.gatewayOrderId,
    ]);
    const existingInv = queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [
      String(params.orderRow.invoice_id),
    ]);
    return {
      alreadySettled: true,
      payment: existingPay ? mapPaymentRow(existingPay) : null,
      invoice: existingInv ? mapInvoiceRow(existingInv) : null,
    };
  }

  const invoiceId = String(params.orderRow.invoice_id);
  const studentId = String(params.orderRow.student_id);
  const invoiceRow = queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [invoiceId]);
  if (!invoiceRow) {
    throw new Error('Target invoice not found.');
  }

  const invoice = mapInvoiceRow(invoiceRow);
  const payAmount = Math.min(Number(params.orderRow.amount), invoice.balanceDue);
  if (payAmount <= 0) {
    throw new Error('Invoice is already settled.');
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const countRow = queryOne(db, 'SELECT COUNT(*) as cnt FROM payments');
  const seq = Number(countRow?.cnt || 0) + 1;
  const yearMonth = todayStr.substring(0, 7).replace('-', '');
  let receiptNumber = `REC-${yearMonth}-${String(seq).padStart(3, '0')}`;
  const existingRec = queryOne(db, 'SELECT id FROM payments WHERE receipt_number = ?', [receiptNumber]);
  if (existingRec) {
    receiptNumber = `${receiptNumber}-${Date.now().toString().slice(-3)}`;
  }

  const payId = `pay-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  db.run(
    `INSERT INTO payments (id, invoice_id, student_id, amount, date, payment_method, reference, receipt_number, notes, gateway_provider, gateway_order_id, gateway_payment_id)
     VALUES (?, ?, ?, ?, ?, 'UPI', ?, ?, ?, ?, ?, ?)`,
    [
      payId,
      invoiceId,
      studentId,
      payAmount,
      todayStr,
      params.gatewayPaymentId,
      receiptNumber,
      `Official Online UPI Payment (${params.gatewayProvider.toUpperCase()} Verified)`,
      params.gatewayProvider,
      params.gatewayOrderId,
      params.gatewayPaymentId,
    ]
  );

  const newPaid = invoice.paidAmount + payAmount;
  const newBalance = Math.max(0, invoice.finalAmount - newPaid);
  const newStatus: Invoice['status'] =
    newBalance === 0 ? 'paid' : newPaid > 0 ? 'partially_paid' : invoice.status;

  db.run('UPDATE invoices SET paid_amount = ?, balance_due = ?, status = ? WHERE id = ?', [
    newPaid,
    newBalance,
    newStatus,
    invoiceId,
  ]);

  db.run(
    "UPDATE payment_orders SET status = 'paid', gateway_payment_id = ?, paid_at = ? WHERE id = ?",
    [params.gatewayPaymentId, new Date().toISOString(), orderId]
  );

  saveDatabase();
  return {
    alreadySettled: false,
    payment: mapPaymentRow(queryOne(db, 'SELECT * FROM payments WHERE id = ?', [payId])!),
    invoice: mapInvoiceRow(queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [invoiceId])!),
  };
}

app.get('/api/payments/gateway/config', (_req: Request, res: Response) => {
  res.json({
    razorpayEnabled: Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET),
    provider: RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET ? 'razorpay' : 'upi_direct',
  });
});

app.post('/api/payments/gateway/create-order', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const { invoiceId, amount } = req.body;
    if (!invoiceId || !amount || Number(amount) <= 0) {
      res.status(400).json({ error: 'invoiceId and positive amount are required.' });
      return;
    }

    const invRow = queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [String(invoiceId)]);
    if (!invRow) {
      res.status(404).json({ error: 'Invoice not found.' });
      return;
    }

    if (req.authUser?.role === 'student') {
      const userRow = queryOne(db, 'SELECT student_id FROM users WHERE id = ?', [req.authUser.userId]);
      if (!userRow?.student_id || String(userRow.student_id) !== String(invRow.student_id)) {
        res.status(403).json({ error: 'You can only pay your own invoices.' });
        return;
      }
    }

    const balanceDue = Number(invRow.balance_due);
    const cleanAmt = Math.min(balanceDue, Math.round(Number(amount)));
    if (cleanAmt <= 0) {
      res.status(400).json({ error: 'Invoice is already settled.' });
      return;
    }

    const profileRow = queryOne(db, 'SELECT name, upi_id FROM tutor_profile WHERE id = 1');
    const studentRow = queryOne(db, 'SELECT name, phone FROM students WHERE id = ?', [String(invRow.student_id)]);
    const upiId = profileRow?.upi_id ? String(profileRow.upi_id) : 'ushasri.tutor@okhdfcbank';
    const payeeName = profileRow?.name ? String(profileRow.name) : 'Usha Sri';
    const studentName = studentRow?.name ? String(studentRow.name) : 'Student';
    const studentPhone = studentRow?.phone ? String(studentRow.phone) : undefined;
    const txnRef = `TF${Date.now().toString().slice(-8)}${Math.floor(10 + Math.random() * 89)}`;
    const note = `${studentName} - ${String(invRow.invoice_number)} (${String(invRow.billing_month)})`;
    const amountPaise = cleanAmt * 100;

    const queryParams = `pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${encodeURIComponent(
      cleanAmt.toFixed(2)
    )}&cu=INR&tr=${encodeURIComponent(txnRef)}&tn=${encodeURIComponent(note)}`;

    const baseUrls = {
      genericUpiUrl: `upi://pay?${queryParams}`,
      phonepeUrl: `phonepe://pay?${queryParams}`,
      gpayUrl: `tez://upi/pay?${queryParams}`,
      paytmUrl: `paytmmp://pay?${queryParams}`,
    };

    const internalOrderId = `ord-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 899)}`;
    const now = new Date().toISOString();

    if (RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET) {
      const authHeader = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
      const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: txnRef,
          notes: {
            invoiceId: String(invoiceId),
            studentId: String(invRow.student_id),
            studentName,
          },
        }),
      });

      const rzpData = (await rzpResp.json().catch(() => ({}))) as { id?: string; error?: { description?: string } };
      if (!rzpResp.ok || !rzpData.id) {
        res.status(502).json({
          error: rzpData.error?.description || 'Failed to create official Razorpay UPI order.',
        });
        return;
      }

      db.run(
        `INSERT INTO payment_orders (id, invoice_id, student_id, amount, currency, gateway_provider, gateway_order_id, txn_ref, status, created_at)
         VALUES (?, ?, ?, ?, 'INR', 'razorpay', ?, ?, 'created', ?)`,
        [internalOrderId, String(invoiceId), String(invRow.student_id), cleanAmt, rzpData.id, txnRef, now]
      );
      saveDatabase();

      res.status(201).json({
        gatewayMode: 'razorpay',
        orderId: internalOrderId,
        razorpayKeyId: RAZORPAY_KEY_ID,
        razorpayOrderId: rzpData.id,
        amount: cleanAmt,
        amountPaise,
        currency: 'INR',
        txnRef,
        upiId,
        payeeName,
        note,
        studentName,
        studentPhone,
        ...baseUrls,
      });
      return;
    }

    // Tracked Direct UPI PG Intent Order (PhonePe / GPay / Paytm / UPI QR)
    db.run(
      `INSERT INTO payment_orders (id, invoice_id, student_id, amount, currency, gateway_provider, gateway_order_id, txn_ref, status, created_at)
       VALUES (?, ?, ?, ?, 'INR', 'upi_direct', ?, ?, 'created', ?)`,
      [internalOrderId, String(invoiceId), String(invRow.student_id), cleanAmt, internalOrderId, txnRef, now]
    );
    saveDatabase();

    res.status(201).json({
      gatewayMode: 'upi_direct',
      orderId: internalOrderId,
      amount: cleanAmt,
      amountPaise,
      currency: 'INR',
      txnRef,
      upiId,
      payeeName,
      note,
      studentName,
      studentPhone,
      ...baseUrls,
    });
  } catch (err) {
    next(err);
  }
});

// Official Razorpay HMAC-SHA256 Payment Verification -> Automatically issues official receipt into `payments`
app.post('/api/payments/gateway/verify', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!RAZORPAY_KEY_SECRET) {
      res.status(400).json({ error: 'Razorpay gateway keys are not configured on the server.' });
      return;
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      res.status(400).json({ error: 'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.' });
      return;
    }

    const db = await getDb();
    const orderRow = queryOne(db, 'SELECT * FROM payment_orders WHERE gateway_order_id = ?', [
      String(razorpay_order_id),
    ]);
    if (!orderRow) {
      res.status(404).json({ error: 'Payment order not found.' });
      return;
    }

    if (req.authUser?.role === 'student') {
      const userRow = queryOne(db, 'SELECT student_id FROM users WHERE id = ?', [req.authUser.userId]);
      if (!userRow?.student_id || String(userRow.student_id) !== String(orderRow.student_id)) {
        res.status(403).json({ error: 'Unauthorized order verification attempt.' });
        return;
      }
    }

    const expectedSig = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(`${String(razorpay_order_id)}|${String(razorpay_payment_id)}`)
      .digest('hex');

    const sigBuf = Buffer.from(String(razorpay_signature));
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(400).json({ error: 'Invalid payment gateway cryptographic signature.' });
      return;
    }

    const settled = await settleOfficialGatewayOrder(db, {
      orderRow,
      gatewayProvider: 'razorpay',
      gatewayOrderId: String(razorpay_order_id),
      gatewayPaymentId: String(razorpay_payment_id),
    });

    res.json(settled);
  } catch (err) {
    next(err);
  }
});

// Official Razorpay Server-to-Server Webhook (`payment.captured`)
app.post('/api/payments/gateway/webhook', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!RAZORPAY_WEBHOOK_SECRET) {
      res.status(400).json({ error: 'Webhook secret not configured.' });
      return;
    }

    const signature = String(req.headers['x-razorpay-signature'] || '');
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
    if (!signature || !rawBody) {
      res.status(400).json({ error: 'Missing webhook signature or payload.' });
      return;
    }

    const expectedSig = crypto
      .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(400).json({ error: 'Invalid webhook signature.' });
      return;
    }

    if (req.body?.event === 'payment.captured') {
      const entity = req.body?.payload?.payment?.entity;
      const gatewayOrderId = entity?.order_id ? String(entity.order_id) : '';
      const gatewayPaymentId = entity?.id ? String(entity.id) : '';
      if (gatewayOrderId && gatewayPaymentId) {
        const db = await getDb();
        const orderRow = queryOne(db, 'SELECT * FROM payment_orders WHERE gateway_order_id = ?', [
          gatewayOrderId,
        ]);
        if (orderRow) {
          await settleOfficialGatewayOrder(db, {
            orderRow,
            gatewayProvider: 'razorpay',
            gatewayOrderId,
            gatewayPaymentId,
          });
        }
      }
    }

    res.json({ status: 'ok' });
  } catch (err) {
    next(err);
  }
});

// Direct PhonePe / GPay / Paytm / UPI Payment Intent Linker (Backwards-compatible alias)
app.post('/api/upi/create-intent', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const { invoiceId, amount } = req.body;
    if (!invoiceId || !amount || Number(amount) <= 0) {
      res.status(400).json({ error: 'invoiceId and positive amount are required.' });
      return;
    }

    const invRow = queryOne(db, 'SELECT * FROM invoices WHERE id = ?', [String(invoiceId)]);
    if (!invRow) {
      res.status(404).json({ error: 'Invoice not found.' });
      return;
    }

    if (req.authUser?.role === 'student') {
      const userRow = queryOne(db, 'SELECT student_id FROM users WHERE id = ?', [req.authUser.userId]);
      if (!userRow?.student_id || String(userRow.student_id) !== String(invRow.student_id)) {
        res.status(403).json({ error: 'You can only initiate UPI payments for your own invoices.' });
        return;
      }
    }

    const balanceDue = Number(invRow.balance_due);
    const cleanAmt = Math.min(balanceDue, Math.round(Number(amount)));
    if (cleanAmt <= 0) {
      res.status(400).json({ error: 'Invoice is already settled.' });
      return;
    }

    const profileRow = queryOne(db, 'SELECT name, upi_id FROM tutor_profile WHERE id = 1');
    const studentRow = queryOne(db, 'SELECT name FROM students WHERE id = ?', [String(invRow.student_id)]);
    const upiId = profileRow?.upi_id ? String(profileRow.upi_id) : 'ushasri.tutor@okhdfcbank';
    const payeeName = profileRow?.name ? String(profileRow.name) : 'Usha Sri';
    const studentName = studentRow?.name ? String(studentRow.name) : 'Student';
    const txnRef = `TF${Date.now().toString().slice(-8)}${Math.floor(10 + Math.random() * 89)}`;
    const note = `${studentName} - ${String(invRow.invoice_number)} (${String(invRow.billing_month)})`;

    const queryParams = `pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${encodeURIComponent(
      cleanAmt.toFixed(2)
    )}&cu=INR&tr=${encodeURIComponent(txnRef)}&tn=${encodeURIComponent(note)}`;

    res.json({
      txnRef,
      upiId,
      payeeName,
      amount: cleanAmt,
      note,
      genericUpiUrl: `upi://pay?${queryParams}`,
      phonepeUrl: `phonepe://pay?${queryParams}`,
      gpayUrl: `tez://upi/pay?${queryParams}`,
      paytmUrl: `paytmmp://pay?${queryParams}`,
    });
  } catch (err) {
    next(err);
  }
});

// Tutor Daily Syllabus Management (per Student x Day x Subject)
app.post('/api/syllabus', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const { studentId, dayOfWeek, subject, topic, homework, status = 'planned' } = req.body;
    if (!studentId || !dayOfWeek || !subject || !topic) {
      res.status(400).json({ error: 'studentId, dayOfWeek, subject, and topic are required.' });
      return;
    }

    const now = new Date().toISOString();
    const existing = queryOne(
      db,
      'SELECT id FROM syllabus_items WHERE student_id = ? AND day_of_week = ? AND LOWER(subject) = LOWER(?)',
      [String(studentId), String(dayOfWeek), String(subject).trim()]
    );

    if (existing) {
      const existingId = String(existing.id);
      db.run(
        `UPDATE syllabus_items SET topic = ?, homework = ?, status = ?, updated_at = ? WHERE id = ?`,
        [String(topic).trim(), homework ? String(homework).trim() : null, status === 'completed' ? 'completed' : 'planned', now, existingId]
      );
      saveDatabase();
      const row = queryOne(db, 'SELECT * FROM syllabus_items WHERE id = ?', [existingId]);
      res.json(mapSyllabusRow(row!));
      return;
    }

    const id = `syl-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
    db.run(
      `INSERT INTO syllabus_items (id, student_id, day_of_week, subject, topic, homework, status, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, String(studentId), String(dayOfWeek), String(subject).trim(), String(topic).trim(), homework ? String(homework).trim() : null, status === 'completed' ? 'completed' : 'planned', now]
    );
    saveDatabase();
    const created = queryOne(db, 'SELECT * FROM syllabus_items WHERE id = ?', [id]);
    res.status(201).json(mapSyllabusRow(created!));
  } catch (err) {
    next(err);
  }
});

app.patch('/api/syllabus/:id', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const id = String(req.params.id);
    const existing = queryOne(db, 'SELECT * FROM syllabus_items WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Syllabus item not found.' });
      return;
    }
    const nextStatus = req.body.status === 'completed' ? 'completed' : 'planned';
    const nextTopic = req.body.topic !== undefined ? String(req.body.topic).trim() : String(existing.topic);
    const nextHomework = req.body.homework !== undefined ? String(req.body.homework).trim() : (existing.homework ? String(existing.homework) : null);
    db.run(
      `UPDATE syllabus_items SET status = ?, topic = ?, homework = ?, updated_at = ? WHERE id = ?`,
      [nextStatus, nextTopic, nextHomework, new Date().toISOString(), id]
    );
    saveDatabase();
    const updated = queryOne(db, 'SELECT * FROM syllabus_items WHERE id = ?', [id]);
    res.json(mapSyllabusRow(updated!));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/syllabus/:id', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const id = String(req.params.id);
    const existing = queryOne(db, 'SELECT id FROM syllabus_items WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Syllabus item not found.' });
      return;
    }
    db.run('DELETE FROM syllabus_items WHERE id = ?', [id]);
    saveDatabase();
    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

// Tutor Student Performance Management (per Student x Subject)
app.post('/api/performance', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const { studentId, subject, score, maxScore = 100, attendancePct = 95, remarks = '' } = req.body;
    if (!studentId || !subject || score === undefined) {
      res.status(400).json({ error: 'studentId, subject, and score are required.' });
      return;
    }

    const cleanMax = Math.max(10, Math.round(Number(maxScore)));
    const cleanScore = Math.max(0, Math.min(cleanMax, Math.round(Number(score))));
    const cleanAttendance = Math.max(0, Math.min(100, Math.round(Number(attendancePct))));
    const pct = (cleanScore / cleanMax) * 100;
    const gradeLabel = pct >= 90 ? 'Excellent' : pct >= 80 ? 'Very Good' : pct >= 70 ? 'Good' : 'Needs Focus';
    const todayStr = new Date().toISOString().split('T')[0];

    const existing = queryOne(
      db,
      'SELECT id FROM student_performance WHERE student_id = ? AND LOWER(subject) = LOWER(?)',
      [String(studentId), String(subject).trim()]
    );

    if (existing) {
      const existingId = String(existing.id);
      db.run(
        `UPDATE student_performance SET score = ?, max_score = ?, attendance_pct = ?, grade_label = ?, remarks = ?, assessed_date = ? WHERE id = ?`,
        [cleanScore, cleanMax, cleanAttendance, gradeLabel, String(remarks).trim() || `${gradeLabel} progress in ${subject}`, todayStr, existingId]
      );
      saveDatabase();
      const row = queryOne(db, 'SELECT * FROM student_performance WHERE id = ?', [existingId]);
      res.json(mapPerformanceRow(row!));
      return;
    }

    const id = `perf-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
    db.run(
      `INSERT INTO student_performance (id, student_id, subject, score, max_score, attendance_pct, grade_label, remarks, assessed_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, String(studentId), String(subject).trim(), cleanScore, cleanMax, cleanAttendance, gradeLabel, String(remarks).trim() || `${gradeLabel} progress in ${subject}`, todayStr]
    );
    saveDatabase();
    const created = queryOne(db, 'SELECT * FROM student_performance WHERE id = ?', [id]);
    res.status(201).json(mapPerformanceRow(created!));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/performance/:id', requireTutor, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = await getDb();
    const id = String(req.params.id);
    const existing = queryOne(db, 'SELECT id FROM student_performance WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Performance record not found.' });
      return;
    }
    db.run('DELETE FROM student_performance WHERE id = ?', [id]);
    saveDatabase();
    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

// Serve production Vite build with aggressive asset caching
const distPath = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distPath)) {
  app.use(
    '/assets',
    express.static(path.join(distPath, 'assets'), {
      maxAge: '1y',
      immutable: true,
    })
  );
  app.use(
    express.static(distPath, {
      index: false,
      maxAge: '1h',
    })
  );
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) {
      next();
      return;
    }
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Global error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Teachflow API Error]', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

async function start() {
  await getDb();
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Teachflow server running on http://localhost:${PORT}`);
  });
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;

  const shutdown = () => {
    try {
      flushDatabaseSync();
    } catch {
      // ignore
    }
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start Teachflow server:', err);
  process.exit(1);
});

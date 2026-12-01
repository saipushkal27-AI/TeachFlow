import fs from 'fs';
import path from 'path';
import initSqlJs, { Database } from 'sql.js';
import {
  defaultTutorProfile,
  defaultStudents,
  defaultInvoices,
  defaultPayments,
  defaultExpenses,
  defaultReminders,
} from './seed.js';
import type {
  TutorProfile,
  Student,
  Invoice,
  Payment,
  Expense,
  Reminder,
  AuthUser,
  PaymentClaim,
  SyllabusItem,
  StudentPerformance,
} from './types.js';
import { hashPassword } from './auth.js';

const DEFAULT_DB_PATH = path.resolve(process.cwd(), 'server', 'data', 'feesaathi.db');
const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(process.cwd(), process.env.DATABASE_PATH)
  : DEFAULT_DB_PATH;

let dbInstance: Database | null = null;
let saveTimer: NodeJS.Timeout | null = null;
let isWriting = false;
let pendingWrite = false;

function ensureDirectory(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function performAsyncSave(): Promise<void> {
  if (!dbInstance) return;
  if (isWriting) {
    pendingWrite = true;
    return;
  }
  isWriting = true;
  try {
    ensureDirectory(DB_PATH);
    const data = Buffer.from(dbInstance.export());
    const tempPath = `${DB_PATH}.tmp`;
    await fs.promises.writeFile(tempPath, data);
    await fs.promises.rename(tempPath, DB_PATH);
  } catch (err) {
    console.error('[DB Async Save Error]', err);
  } finally {
    isWriting = false;
    if (pendingWrite) {
      pendingWrite = false;
      void performAsyncSave();
    }
  }
}

export function saveDatabase(): void {
  if (!dbInstance) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void performAsyncSave();
  }, 100);
}

export function flushDatabaseSync(): void {
  if (!dbInstance) return;
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  ensureDirectory(DB_PATH);
  const data = dbInstance.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function createSchema(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS tutor_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL,
      tuition_name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      subjects TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      upi_id TEXT NOT NULL,
      address TEXT NOT NULL,
      bank_name TEXT NOT NULL,
      account_number TEXT NOT NULL,
      ifsc_code TEXT NOT NULL,
      currency_symbol TEXT NOT NULL DEFAULT '₹',
      starting_cash_balance INTEGER NOT NULL DEFAULT 0,
      default_notes TEXT NOT NULL DEFAULT ''
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      parent_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      grade TEXT NOT NULL,
      subjects TEXT NOT NULL,
      monthly_fee INTEGER NOT NULL,
      joining_date TEXT NOT NULL,
      fee_due_day INTEGER NOT NULL,
      notes TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      avatar_color TEXT
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      invoice_number TEXT NOT NULL UNIQUE,
      student_id TEXT NOT NULL,
      billing_month TEXT NOT NULL,
      issue_date TEXT NOT NULL,
      due_date TEXT NOT NULL,
      tuition_fee INTEGER NOT NULL,
      additional_charges INTEGER NOT NULL DEFAULT 0,
      discount INTEGER NOT NULL DEFAULT 0,
      final_amount INTEGER NOT NULL,
      paid_amount INTEGER NOT NULL DEFAULT 0,
      balance_due INTEGER NOT NULL,
      status TEXT NOT NULL,
      notes TEXT,
      reminder_sent_count INTEGER NOT NULL DEFAULT 0,
      last_reminder_date TEXT
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      invoice_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      date TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      reference TEXT,
      receipt_number TEXT NOT NULL UNIQUE,
      notes TEXT,
      gateway_provider TEXT,
      gateway_order_id TEXT,
      gateway_payment_id TEXT
    );
  `);

  for (const col of ['gateway_provider', 'gateway_order_id', 'gateway_payment_id']) {
    try {
      db.run(`ALTER TABLE payments ADD COLUMN ${col} TEXT`);
    } catch {
      // Column already exists on upgraded databases
    }
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      amount INTEGER NOT NULL,
      date TEXT NOT NULL,
      due_date TEXT,
      payment_status TEXT NOT NULL,
      payment_method TEXT,
      is_recurring INTEGER NOT NULL DEFAULT 0,
      recurrence_period TEXT,
      notes TEXT
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      invoice_id TEXT NOT NULL,
      sent_at TEXT NOT NULL,
      channel TEXT NOT NULL,
      message_text TEXT NOT NULL,
      recipient_phone TEXT NOT NULL,
      recipient_name TEXT NOT NULL,
      status TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      password_hash TEXT,
      role TEXT NOT NULL DEFAULT 'student',
      student_id TEXT,
      google_id TEXT,
      avatar_url TEXT,
      auth_provider TEXT NOT NULL DEFAULT 'email',
      created_at TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS payment_claims (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      invoice_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      payment_method TEXT NOT NULL,
      reference TEXT NOT NULL,
      submitted_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS syllabus_items (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      day_of_week TEXT NOT NULL,
      subject TEXT NOT NULL,
      topic TEXT NOT NULL,
      homework TEXT,
      status TEXT NOT NULL DEFAULT 'planned',
      updated_at TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS student_performance (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      subject TEXT NOT NULL,
      score INTEGER NOT NULL,
      max_score INTEGER NOT NULL DEFAULT 100,
      attendance_pct INTEGER NOT NULL DEFAULT 95,
      grade_label TEXT NOT NULL,
      remarks TEXT NOT NULL,
      assessed_date TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS payment_orders (
      id TEXT PRIMARY KEY,
      invoice_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      gateway_provider TEXT NOT NULL,
      gateway_order_id TEXT UNIQUE,
      gateway_payment_id TEXT,
      txn_ref TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'created',
      created_at TEXT NOT NULL,
      paid_at TEXT
    );
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_invoices_student ON invoices(student_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_payments_student ON payments(student_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_reminders_student ON reminders(student_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_claims_student ON payment_claims(student_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_orders_student ON payment_orders(student_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_orders_gateway ON payment_orders(gateway_order_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_syllabus_student ON syllabus_items(student_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_performance_student ON student_performance(student_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);`);
}

async function seedUsersIfEmpty(db: Database): Promise<boolean> {
  const userCountRes = db.exec('SELECT COUNT(*) as cnt FROM users');
  const userCount = userCountRes[0]?.values[0]?.[0] as number;
  if (userCount && userCount > 0) return false;

  const now = new Date().toISOString();
  const [stuHash1, stuHash2, tutHash] = await Promise.all([
    hashPassword('1234'),
    hashPassword('1234'),
    hashPassword('Usha@2026'),
  ]);

  db.run(
    `INSERT INTO users (id, name, email, phone, password_hash, role, student_id, google_id, avatar_url, auth_provider, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, 'email', ?)`,
    ['usr-student-1', 'Aarav Sharma', 'aarav.sharma@student.in', '9811123401', stuHash1, 'student', 'std-001', now]
  );
  db.run(
    `INSERT INTO users (id, name, email, phone, password_hash, role, student_id, google_id, avatar_url, auth_provider, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, 'email', ?)`,
    ['usr-student-2', 'Diya Patel', 'diya.patel@student.in', '9822234502', stuHash2, 'student', 'std-002', now]
  );
  db.run(
    `INSERT INTO users (id, name, email, phone, password_hash, role, student_id, google_id, avatar_url, auth_provider, created_at)
     VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, NULL, 'email', ?)`,
    ['usr-tutor-1', 'Usha Sri', 'ushasri.tutor@gmail.com', '9849012345', tutHash, 'tutor', now]
  );
  return true;
}

function seedIfEmpty(db: Database): void {
  const countRes = db.exec('SELECT COUNT(*) as cnt FROM tutor_profile');
  const count = countRes[0]?.values[0]?.[0] as number;
  if (count && count > 0) return;

  const p = defaultTutorProfile;
  db.run(
    `INSERT INTO tutor_profile (id, name, tuition_name, tagline, subjects, phone, email, upi_id, address, bank_name, account_number, ifsc_code, currency_symbol, starting_cash_balance, default_notes)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      p.name,
      p.tuitionName,
      p.tagline,
      JSON.stringify(p.subjects),
      p.phone,
      p.email,
      p.upiId,
      p.address,
      p.bankName,
      p.accountNumber,
      p.ifscCode,
      p.currencySymbol,
      p.startingCashBalance,
      p.defaultNotes,
    ]
  );

  for (const s of defaultStudents) {
    db.run(
      `INSERT INTO students (id, name, parent_name, phone, grade, subjects, monthly_fee, joining_date, fee_due_day, notes, active, avatar_color)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        s.id,
        s.name,
        s.parentName,
        s.phone,
        s.grade,
        JSON.stringify(s.subjects),
        s.monthlyFee,
        s.joiningDate,
        s.feeDueDay,
        s.notes ?? null,
        s.active ? 1 : 0,
        s.avatarColor ?? null,
      ]
    );
  }

  for (const inv of defaultInvoices) {
    db.run(
      `INSERT INTO invoices (id, invoice_number, student_id, billing_month, issue_date, due_date, tuition_fee, additional_charges, discount, final_amount, paid_amount, balance_due, status, notes, reminder_sent_count, last_reminder_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        inv.id,
        inv.invoiceNumber,
        inv.studentId,
        inv.billingMonth,
        inv.issueDate,
        inv.dueDate,
        inv.tuitionFee,
        inv.additionalCharges,
        inv.discount,
        inv.finalAmount,
        inv.paidAmount,
        inv.balanceDue,
        inv.status,
        inv.notes ?? null,
        inv.reminderSentCount,
        inv.lastReminderDate ?? null,
      ]
    );
  }

  for (const pay of defaultPayments) {
    db.run(
      `INSERT INTO payments (id, invoice_id, student_id, amount, date, payment_method, reference, receipt_number, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        pay.id,
        pay.invoiceId,
        pay.studentId,
        pay.amount,
        pay.date,
        pay.paymentMethod,
        pay.reference ?? null,
        pay.receiptNumber,
        pay.notes ?? null,
      ]
    );
  }

  for (const exp of defaultExpenses) {
    db.run(
      `INSERT INTO expenses (id, name, category, amount, date, due_date, payment_status, payment_method, is_recurring, recurrence_period, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        exp.id,
        exp.name,
        exp.category,
        exp.amount,
        exp.date,
        exp.dueDate ?? null,
        exp.paymentStatus,
        exp.paymentMethod ?? null,
        exp.isRecurring ? 1 : 0,
        exp.recurrencePeriod ?? null,
        exp.notes ?? null,
      ]
    );
  }

  for (const rem of defaultReminders) {
    db.run(
      `INSERT INTO reminders (id, student_id, invoice_id, sent_at, channel, message_text, recipient_phone, recipient_name, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        rem.id,
        rem.studentId,
        rem.invoiceId,
        rem.sentAt,
        rem.channel,
        rem.messageText,
        rem.recipientPhone,
        rem.recipientName,
        rem.status,
      ]
    );
  }

  saveDatabase();
}

const SUBJECT_TOPICS_POOL: Record<string, string[]> = {
  Mathematics: [
    'Quadratic Equations — Factorization & Discriminant Method',
    'Trigonometric Identities & Heights and Distances',
    'Triangles — Similarity Criteria & Pythagoras Theorem',
    'Arithmetic Progressions — nth Term & Sum of n Terms',
    'Coordinate Geometry — Distance & Section Formula',
    'Linear Equations in Two Variables — Word Problems',
  ],
  Physics: [
    'Light — Reflection & Refraction Numerical Practice',
    'Electricity — Ohm’s Law & Series/Parallel Circuits',
    'Laws of Motion — Momentum Conservation & Force Numericals',
    'Work, Energy & Power — Kinetic Energy Derivations',
    'Magnetic Effects of Electric Current — Fleming Rules',
    'Gravitation — Free Fall & Buoyancy Numericals',
  ],
  Science: [
    'Chemical Reactions & Equations — Balancing Practice',
    'Acids, Bases & Salts — pH Scale & Daily Uses',
    'Life Processes — Nutrition, Respiration & Circulation',
    'Control & Coordination — Nervous System Revision',
    'Carbon & Its Compounds — Functional Groups',
    'Metals & Non-Metals — Reactivity Series & Extraction',
  ],
  Chemistry: [
    'Chemical Bonding & Molecular Structure',
    'Thermodynamics — Enthalpy & Hess Law Numericals',
    'Organic Chemistry — IUPAC Nomenclature Practice',
    'Equilibrium — Le Chatelier Principle Problems',
    'Electrochemistry — Nernst Equation Revision',
    'Solutions — Molarity & Raoult Law Numericals',
  ],
  Biology: [
    'Human Physiology — Cardiac Cycle & Nephron Structure',
    'Genetics — Mendelian Inheritance & Punnett Squares',
    'Cell Division — Mitosis & Meiosis Diagrams',
    'Plant Physiology — Photosynthesis & C3/C4 Pathways',
    'Biotechnology — PCR & Recombinant DNA Concepts',
    'Ecology — Ecosystem Pyramids & Biodiversity',
  ],
  English: [
    'Reading Comprehension & Analytical Paragraph Writing',
    'Formal Letter Writing & Reported Speech Exercises',
    'Tenses & Modals — Integrated Grammar Drills',
    'Literature — Prose Extract & Character Analysis',
    'Essay Structure & Vocabulary Building',
    'Poetry Appreciation & Poetic Devices',
  ],
};

const WEEKDAYS_LIST = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export function seedStudentLearningDefaults(db: Database, studentId: string, subjects: string[], seedIndex = 0): void {
  const now = new Date().toISOString();
  const todayStr = now.split('T')[0];
  const activeSubjects = subjects.length > 0 ? subjects : ['Mathematics', 'Science'];

  WEEKDAYS_LIST.forEach((day, dIdx) => {
    const subj = activeSubjects[(dIdx + seedIndex) % activeSubjects.length];
    const pool = SUBJECT_TOPICS_POOL[subj] || [
      `${subj} — Core Concept Explanation & Worked Examples`,
      `${subj} — Chapter Revision & Doubt Clearing Session`,
      `${subj} — NCERT Exercise & Previous Year Questions`,
    ];
    const topic = pool[(dIdx + seedIndex) % pool.length];
    const status = dIdx < 2 ? 'completed' : 'planned';
    const id = `syl-${studentId}-${day.toLowerCase()}-${dIdx}`;
    db.run(
      `INSERT INTO syllabus_items (id, student_id, day_of_week, subject, topic, homework, status, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        studentId,
        day,
        subj,
        topic,
        `Complete 5 practice questions on ${subj} before next class`,
        status,
        now,
      ]
    );
  });

  activeSubjects.forEach((subj, sIdx) => {
    const rawScore = 76 + ((seedIndex * 7 + sIdx * 9) % 21);
    const score = Math.min(98, rawScore);
    const attendancePct = Math.min(100, 86 + ((seedIndex * 3 + sIdx * 5) % 14));
    const gradeLabel =
      score >= 90 ? 'Excellent' : score >= 80 ? 'Very Good' : score >= 70 ? 'Good' : 'Needs Focus';
    const remarks =
      score >= 90
        ? `Strong conceptual clarity in ${subj}; consistently solves tough numericals.`
        : score >= 80
        ? `Good grasp of ${subj} fundamentals; keep practicing speed drills.`
        : `Regular improvement in ${subj}; revising basics in class.`;

    db.run(
      `INSERT INTO student_performance (id, student_id, subject, score, max_score, attendance_pct, grade_label, remarks, assessed_date)
       VALUES (?, ?, ?, ?, 100, ?, ?, ?, ?)`,
      [`perf-${studentId}-${sIdx}`, studentId, subj, score, attendancePct, gradeLabel, remarks, todayStr]
    );
  });
}

function seedAcademicIfEmpty(db: Database): boolean {
  const sylCountRes = db.exec('SELECT COUNT(*) as cnt FROM syllabus_items');
  const sylCount = sylCountRes[0]?.values[0]?.[0] as number;
  if (sylCount && sylCount > 0) return false;

  const studentRows = queryAll(db, 'SELECT id, subjects FROM students ORDER BY id ASC');
  studentRows.forEach((row, idx) => {
    const subjects = JSON.parse(String(row.subjects || '["Mathematics"]')) as string[];
    seedStudentLearningDefaults(db, String(row.id), subjects, idx);
  });
  return true;
}

export async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance;

  const wasmPath = path.resolve(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm');
  const SQL = await initSqlJs({
    locateFile: () => wasmPath,
  });

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
  }

  createSchema(dbInstance);
  seedIfEmpty(dbInstance);
  const seededAcademic = seedAcademicIfEmpty(dbInstance);
  const seededUsers = await seedUsersIfEmpty(dbInstance);
  if (seededUsers || seededAcademic) {
    flushDatabaseSync();
  }
  return dbInstance;
}

export function queryAll(db: Database, sql: string, params: (string | number | null)[] = []): Record<string, unknown>[] {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows: Record<string, unknown>[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

export function queryOne(db: Database, sql: string, params: (string | number | null)[] = []): Record<string, unknown> | null {
  const rows = queryAll(db, sql, params);
  return rows[0] ?? null;
}

export function mapProfileRow(row: Record<string, unknown>): TutorProfile {
  return {
    name: String(row.name),
    tuitionName: String(row.tuition_name),
    tagline: String(row.tagline),
    subjects: JSON.parse(String(row.subjects || '[]')),
    phone: String(row.phone),
    email: String(row.email),
    upiId: String(row.upi_id),
    address: String(row.address),
    bankName: String(row.bank_name),
    accountNumber: String(row.account_number),
    ifscCode: String(row.ifsc_code),
    currencySymbol: String(row.currency_symbol || '₹'),
    startingCashBalance: Number(row.starting_cash_balance || 0),
    defaultNotes: String(row.default_notes || ''),
  };
}

export function mapStudentRow(row: Record<string, unknown>): Student {
  return {
    id: String(row.id),
    name: String(row.name),
    parentName: String(row.parent_name),
    phone: String(row.phone),
    grade: String(row.grade),
    subjects: JSON.parse(String(row.subjects || '[]')),
    monthlyFee: Number(row.monthly_fee),
    joiningDate: String(row.joining_date),
    feeDueDay: Number(row.fee_due_day),
    notes: row.notes ? String(row.notes) : undefined,
    active: Boolean(row.active),
    avatarColor: row.avatar_color ? String(row.avatar_color) : undefined,
  };
}

export function mapInvoiceRow(row: Record<string, unknown>): Invoice {
  return {
    id: String(row.id),
    invoiceNumber: String(row.invoice_number),
    studentId: String(row.student_id),
    billingMonth: String(row.billing_month),
    issueDate: String(row.issue_date),
    dueDate: String(row.due_date),
    tuitionFee: Number(row.tuition_fee),
    additionalCharges: Number(row.additional_charges),
    discount: Number(row.discount),
    finalAmount: Number(row.final_amount),
    paidAmount: Number(row.paid_amount),
    balanceDue: Number(row.balance_due),
    status: String(row.status) as Invoice['status'],
    notes: row.notes ? String(row.notes) : undefined,
    reminderSentCount: Number(row.reminder_sent_count || 0),
    lastReminderDate: row.last_reminder_date ? String(row.last_reminder_date) : undefined,
  };
}

export function mapPaymentRow(row: Record<string, unknown>): Payment {
  return {
    id: String(row.id),
    invoiceId: String(row.invoice_id),
    studentId: String(row.student_id),
    amount: Number(row.amount),
    date: String(row.date),
    paymentMethod: String(row.payment_method) as Payment['paymentMethod'],
    reference: row.reference ? String(row.reference) : undefined,
    receiptNumber: String(row.receipt_number),
    notes: row.notes ? String(row.notes) : undefined,
    gatewayProvider: row.gateway_provider ? String(row.gateway_provider) : undefined,
    gatewayOrderId: row.gateway_order_id ? String(row.gateway_order_id) : undefined,
    gatewayPaymentId: row.gateway_payment_id ? String(row.gateway_payment_id) : undefined,
  };
}

export function mapExpenseRow(row: Record<string, unknown>): Expense {
  return {
    id: String(row.id),
    name: String(row.name),
    category: String(row.category) as Expense['category'],
    amount: Number(row.amount),
    date: String(row.date),
    dueDate: row.due_date ? String(row.due_date) : undefined,
    paymentStatus: String(row.payment_status) as Expense['paymentStatus'],
    paymentMethod: row.payment_method ? (String(row.payment_method) as Expense['paymentMethod']) : undefined,
    isRecurring: Boolean(row.is_recurring),
    recurrencePeriod: row.recurrence_period
      ? (String(row.recurrence_period) as Expense['recurrencePeriod'])
      : undefined,
    notes: row.notes ? String(row.notes) : undefined,
  };
}

export function mapReminderRow(row: Record<string, unknown>): Reminder {
  return {
    id: String(row.id),
    studentId: String(row.student_id),
    invoiceId: String(row.invoice_id),
    sentAt: String(row.sent_at),
    channel: String(row.channel) as Reminder['channel'],
    messageText: String(row.message_text),
    recipientPhone: String(row.recipient_phone),
    recipientName: String(row.recipient_name),
    status: String(row.status) as Reminder['status'],
  };
}

export function mapUserRow(row: Record<string, unknown>): AuthUser {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    phone: row.phone ? String(row.phone) : undefined,
    role: String(row.role) === 'tutor' ? 'tutor' : 'student',
    studentId: row.student_id ? String(row.student_id) : undefined,
    avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
    authProvider: String(row.auth_provider) === 'google' ? 'google' : 'email',
  };
}

export function mapPaymentClaimRow(row: Record<string, unknown>): PaymentClaim {
  return {
    id: String(row.id),
    studentId: String(row.student_id),
    invoiceId: String(row.invoice_id),
    amount: Number(row.amount),
    paymentMethod: String(row.payment_method) as Payment['paymentMethod'],
    reference: String(row.reference),
    submittedAt: String(row.submitted_at),
    status: String(row.status) as PaymentClaim['status'],
    notes: row.notes ? String(row.notes) : undefined,
  };
}

export function mapSyllabusRow(row: Record<string, unknown>): SyllabusItem {
  return {
    id: String(row.id),
    studentId: String(row.student_id),
    dayOfWeek: String(row.day_of_week) as SyllabusItem['dayOfWeek'],
    subject: String(row.subject),
    topic: String(row.topic),
    homework: row.homework ? String(row.homework) : undefined,
    status: String(row.status) === 'completed' ? 'completed' : 'planned',
    updatedAt: String(row.updated_at),
  };
}

export function mapPerformanceRow(row: Record<string, unknown>): StudentPerformance {
  return {
    id: String(row.id),
    studentId: String(row.student_id),
    subject: String(row.subject),
    score: Number(row.score),
    maxScore: Number(row.max_score),
    attendancePct: Number(row.attendance_pct),
    gradeLabel: String(row.grade_label),
    remarks: String(row.remarks),
    assessedDate: String(row.assessed_date),
  };
}

export type PaymentStatus = 'draft' | 'unpaid' | 'partially_paid' | 'paid' | 'overdue';

export type PaymentMethod = 'Cash' | 'UPI' | 'Bank Transfer' | 'Card' | 'Other';

export type ExpenseCategory =
  | 'Classroom Rent'
  | 'Electricity'
  | 'Internet'
  | 'Books'
  | 'Study Materials'
  | 'Printing'
  | 'Stationery'
  | 'Equipment'
  | 'Travel'
  | 'Assistant Salary'
  | 'Other';

export interface Student {
  id: string;
  name: string;
  parentName: string;
  phone: string;
  grade: string; // e.g. "Class 10", "Class 12"
  subjects: string[]; // e.g. ["Mathematics", "Physics"]
  monthlyFee: number; // in INR
  joiningDate: string; // YYYY-MM-DD
  feeDueDay: number; // 1 to 31
  notes?: string;
  active: boolean;
  avatarColor?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string; // e.g. "INV-2026-11-001"
  studentId: string;
  billingMonth: string; // e.g. "November 2026"
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  tuitionFee: number;
  additionalCharges: number;
  discount: number;
  finalAmount: number; // tuitionFee + additionalCharges - discount
  paidAmount: number;
  balanceDue: number; // finalAmount - paidAmount
  status: PaymentStatus;
  notes?: string;
  reminderSentCount: number;
  lastReminderDate?: string;
}

export interface Payment {
  id: string;
  invoiceId: string;
  studentId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  reference?: string; // UPI ref / Cheque no / UTR
  receiptNumber: string; // e.g. "REC-2026-11-042"
  notes?: string;
  gatewayProvider?: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
}

export interface Expense {
  id: string;
  name: string;
  category: ExpenseCategory;
  amount: number;
  date: string; // YYYY-MM-DD
  dueDate?: string; // YYYY-MM-DD
  paymentStatus: 'paid' | 'pending';
  paymentMethod?: PaymentMethod;
  isRecurring: boolean;
  recurrencePeriod?: 'monthly' | 'quarterly' | 'annual';
  notes?: string;
}

export interface Reminder {
  id: string;
  studentId: string;
  invoiceId: string;
  sentAt: string; // ISO string
  channel: 'whatsapp' | 'sms' | 'call';
  messageText: string;
  recipientPhone: string;
  recipientName: string;
  status: 'sent' | 'copied' | 'opened_wa';
}

export interface TutorProfile {
  name: string;
  tuitionName: string;
  tagline: string;
  subjects: string[];
  phone: string;
  email: string;
  upiId: string;
  address: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  currencySymbol: string;
  startingCashBalance: number;
  defaultNotes: string;
  qrCodeUrl?: string;
}

export interface SmartAlert {
  id: string;
  type: 'urgent' | 'warning' | 'upcoming' | 'info';
  title: string;
  description: string;
  date?: string;
  actionLabel: string;
  actionType: 'send_reminder' | 'record_payment' | 'view_forecast' | 'view_student' | 'view_expense' | 'create_invoice';
  entityId?: string; // studentId, invoiceId, expenseId
  isRead?: boolean;
}

export interface CashFlowPoint {
  date: string; // YYYY-MM-DD
  label: string; // e.g. "21 Nov"
  income: number;
  expenses: number;
  netFlow: number;
  projectedBalance: number;
  isProjected: boolean;
  shortageWarning?: boolean;
  notes?: string[];
}

export interface WhatIfDelay {
  studentId: string;
  invoiceId: string;
  delayDays: number; // 7, 15, 30, or custom
}

export type LanguageCode = 'en' | 'hi' | 'te' | 'ta' | 'kn' | 'ml' | 'mr' | 'bn';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'student' | 'tutor';
  studentId?: string;
  avatarUrl?: string;
  authProvider: 'email' | 'google';
}

export interface PaymentClaim {
  id: string;
  studentId: string;
  invoiceId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  reference: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  notes?: string;
}

export type WeekdayName = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';

export interface SyllabusItem {
  id: string;
  studentId: string;
  dayOfWeek: WeekdayName;
  subject: string;
  topic: string;
  homework?: string;
  status: 'planned' | 'completed';
  updatedAt: string;
}

export interface StudentPerformance {
  id: string;
  studentId: string;
  subject: string;
  score: number;
  maxScore: number;
  attendancePct: number;
  gradeLabel: string;
  remarks: string;
  assessedDate: string;
}

export interface UpiIntentPayload {
  txnRef: string;
  upiId: string;
  payeeName: string;
  amount: number;
  note: string;
  genericUpiUrl: string;
  phonepeUrl: string;
  gpayUrl: string;
  paytmUrl: string;
}

export interface GatewayOrderPayload extends UpiIntentPayload {
  gatewayMode: 'razorpay' | 'upi_direct';
  orderId: string;
  razorpayKeyId?: string;
  razorpayOrderId?: string;
  amountPaise: number;
  currency: 'INR';
  studentName: string;
  studentPhone?: string;
}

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
  grade: string;
  subjects: string[];
  monthlyFee: number;
  joiningDate: string;
  feeDueDay: number;
  notes?: string;
  active: boolean;
  avatarColor?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  studentId: string;
  billingMonth: string;
  issueDate: string;
  dueDate: string;
  tuitionFee: number;
  additionalCharges: number;
  discount: number;
  finalAmount: number;
  paidAmount: number;
  balanceDue: number;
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
  date: string;
  paymentMethod: PaymentMethod;
  reference?: string;
  receiptNumber: string;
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
  date: string;
  dueDate?: string;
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
  sentAt: string;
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
}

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

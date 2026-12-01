import {
  Student,
  Invoice,
  Payment,
  Expense,
  Reminder,
  TutorProfile,
  AuthUser,
  PaymentClaim,
  SyllabusItem,
  StudentPerformance,
  UpiIntentPayload,
  GatewayOrderPayload,
} from '../types';

export interface BootstrapPayload {
  tutorProfile: TutorProfile;
  students: Student[];
  invoices: Invoice[];
  payments: Payment[];
  expenses: Expense[];
  reminders: Reminder[];
  paymentClaims: PaymentClaim[];
  syllabusItems: SyllabusItem[];
  performanceRecords: StudentPerformance[];
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const api = {
  getAuthConfig: () => request<{ googleOAuthEnabled: boolean }>('/api/auth/config'),

  getMe: () => request<{ user: AuthUser | null }>('/api/auth/me'),

  login: (identifier: string, password: string, role?: 'student' | 'tutor') =>
    request<{ user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password, role }),
    }),

  register: (data: {
    name: string;
    email: string;
    password: string;
    role: 'student' | 'tutor';
    parentName?: string;
    phone?: string;
    grade?: string;
  }) =>
    request<{ user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  logout: () =>
    request<{ loggedOut: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  getBootstrap: () => request<BootstrapPayload>('/api/bootstrap'),

  updateProfile: (data: Partial<TutorProfile>) =>
    request<TutorProfile>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  createStudent: (data: Omit<Student, 'id'>) =>
    request<Student>('/api/students', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateStudent: (id: string, data: Partial<Student>) =>
    request<Student>(`/api/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteStudent: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/students/${id}`, {
      method: 'DELETE',
    }),

  createInvoice: (data: {
    studentId: string;
    billingMonth: string;
    issueDate: string;
    dueDate: string;
    tuitionFee: number;
    additionalCharges?: number;
    discount?: number;
    notes?: string;
  }) =>
    request<Invoice>('/api/invoices', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  batchGenerateInvoices: (billingMonth: string) =>
    request<{ createdCount: number; skippedCount: number; createdInvoices: Invoice[] }>(
      '/api/invoices/batch',
      {
        method: 'POST',
        body: JSON.stringify({ billingMonth }),
      }
    ),

  updateInvoice: (id: string, data: Partial<Invoice>) =>
    request<Invoice>(`/api/invoices/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteInvoice: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/invoices/${id}`, {
      method: 'DELETE',
    }),

  recordPayment: (data: {
    invoiceId: string;
    studentId: string;
    amount: number;
    date: string;
    paymentMethod: Payment['paymentMethod'];
    reference?: string;
    notes?: string;
  }) =>
    request<{ payment: Payment; invoice: Invoice }>('/api/payments', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  createExpense: (data: Omit<Expense, 'id'>) =>
    request<Expense>('/api/expenses', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateExpense: (id: string, data: Partial<Expense>) =>
    request<Expense>(`/api/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  markExpensePaid: (id: string) =>
    request<Expense>(`/api/expenses/${id}/pay`, {
      method: 'PATCH',
    }),

  deleteExpense: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/expenses/${id}`, {
      method: 'DELETE',
    }),

  recordReminder: (data: Omit<Reminder, 'id' | 'sentAt'>) =>
    request<Reminder>('/api/reminders', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  submitPaymentClaim: (data: {
    invoiceId: string;
    amount: number;
    paymentMethod: Payment['paymentMethod'];
    reference: string;
    notes?: string;
  }) =>
    request<PaymentClaim>('/api/payment-claims', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  approvePaymentClaim: (claimId: string) =>
    request<{ claim: PaymentClaim; payment: Payment; invoice: Invoice }>(
      `/api/payment-claims/${claimId}/approve`,
      { method: 'POST' }
    ),

  rejectPaymentClaim: (claimId: string) =>
    request<PaymentClaim>(`/api/payment-claims/${claimId}/reject`, {
      method: 'POST',
    }),

  createUpiIntent: (data: { invoiceId: string; amount: number }) =>
    request<UpiIntentPayload>('/api/upi/create-intent', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getGatewayConfig: () =>
    request<{ razorpayEnabled: boolean; provider: string }>('/api/payments/gateway/config'),

  createGatewayOrder: (data: { invoiceId: string; amount: number }) =>
    request<GatewayOrderPayload>('/api/payments/gateway/create-order', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  verifyGatewayPayment: (data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) =>
    request<{ alreadySettled: boolean; payment: Payment | null; invoice: Invoice | null }>(
      '/api/payments/gateway/verify',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    ),

  upsertSyllabusItem: (data: {
    studentId: string;
    dayOfWeek: SyllabusItem['dayOfWeek'];
    subject: string;
    topic: string;
    homework?: string;
    status?: 'planned' | 'completed';
  }) =>
    request<SyllabusItem>('/api/syllabus', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  toggleSyllabusStatus: (id: string, status: 'planned' | 'completed') =>
    request<SyllabusItem>(`/api/syllabus/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteSyllabusItem: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/syllabus/${id}`, {
      method: 'DELETE',
    }),

  savePerformanceRecord: (data: {
    studentId: string;
    subject: string;
    score: number;
    maxScore?: number;
    attendancePct: number;
    remarks: string;
  }) =>
    request<StudentPerformance>('/api/performance', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deletePerformanceRecord: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/performance/${id}`, {
      method: 'DELETE',
    }),
};

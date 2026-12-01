import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  Student,
  Invoice,
  Payment,
  Expense,
  Reminder,
  TutorProfile,
  LanguageCode,
  SmartAlert,
  PaymentMethod,
  AuthUser,
  PaymentClaim,
  SyllabusItem,
  StudentPerformance,
  UpiIntentPayload,
  GatewayOrderPayload,
} from '../types';
import { api } from '../services/api';
import { calculateCashFlow, generateSmartAlerts } from '../utils/finance';
import { getTranslation } from '../utils/i18n';

interface ToastState {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

const emptyProfile: TutorProfile = {
  name: 'Usha Sri',
  tuitionName: 'Usha Sri Home Tuition & Coaching',
  tagline: 'Inspiring young minds. Learn with clarity, achieve with confidence.',
  subjects: ['Mathematics', 'Physics', 'Science'],
  phone: '+91 98490 12345',
  email: 'ushasri.tutor@gmail.com',
  upiId: 'ushasri.tutor@okhdfcbank',
  address: 'Plot 18, Road No. 4, Near Lotus Pond, Banjara Hills, Hyderabad, Telangana - 500034',
  bankName: 'HDFC Bank',
  accountNumber: '50100492817263',
  ifscCode: 'HDFC0001234',
  currencySymbol: '₹',
  startingCashBalance: 0,
  defaultNotes: '',
};

interface AppContextType {
  // Auth & Loading
  authUser: AuthUser | null;
  isAuthChecking: boolean;
  loginWithCredentials: (identifier: string, password: string, role?: 'student' | 'tutor') => Promise<void>;
  registerAccount: (data: {
    name: string;
    email: string;
    password: string;
    role: 'student' | 'tutor';
    parentName?: string;
    phone?: string;
    grade?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
  loadError: string | null;
  reloadData: () => Promise<void>;

  // Navigation & Language
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentRole: 'student' | 'tutor';
  setCurrentRole: (role: 'student' | 'tutor') => void;
  currentStudentId: string;
  setCurrentStudentId: (id: string) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string) => string;

  // Data
  students: Student[];
  invoices: Invoice[];
  payments: Payment[];
  expenses: Expense[];
  reminders: Reminder[];
  paymentClaims: PaymentClaim[];
  syllabusItems: SyllabusItem[];
  performanceRecords: StudentPerformance[];
  tutorProfile: TutorProfile;
  alerts: SmartAlert[];

  // Student Payment Claim Actions
  submitPaymentClaim: (data: {
    invoiceId: string;
    amount: number;
    paymentMethod: PaymentMethod;
    reference: string;
    notes?: string;
  }) => Promise<PaymentClaim | null>;
  approvePaymentClaim: (claimId: string) => Promise<void>;
  rejectPaymentClaim: (claimId: string) => Promise<void>;
  createUpiIntent: (invoiceId: string, amount: number) => Promise<UpiIntentPayload | null>;
  createGatewayOrder: (invoiceId: string, amount: number) => Promise<GatewayOrderPayload | null>;
  verifyGatewayPayment: (data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => Promise<Payment | null>;

  // Daily Syllabus & Performance Actions (Tutor writes, Student reads)
  upsertSyllabusItem: (data: {
    studentId: string;
    dayOfWeek: SyllabusItem['dayOfWeek'];
    subject: string;
    topic: string;
    homework?: string;
    status?: 'planned' | 'completed';
  }) => Promise<SyllabusItem | null>;
  toggleSyllabusStatus: (id: string, status: 'planned' | 'completed') => Promise<void>;
  deleteSyllabusItem: (id: string) => Promise<void>;
  savePerformanceRecord: (data: {
    studentId: string;
    subject: string;
    score: number;
    maxScore?: number;
    attendancePct: number;
    remarks: string;
  }) => Promise<StudentPerformance | null>;
  deletePerformanceRecord: (id: string) => Promise<void>;

  // Student Actions
  addStudent: (data: Omit<Student, 'id'>) => Promise<Student | null>;
  updateStudent: (id: string, data: Partial<Student>) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;
  selectedStudent: Student | null;
  setSelectedStudent: (student: Student | null) => void;

  // Invoice Actions
  createInvoice: (data: {
    studentId: string;
    billingMonth: string;
    issueDate: string;
    dueDate: string;
    tuitionFee: number;
    additionalCharges?: number;
    discount?: number;
    notes?: string;
  }) => Promise<Invoice | null>;
  updateInvoice: (id: string, data: Partial<Invoice>) => Promise<void>;
  deleteInvoice: (id: string) => Promise<void>;
  batchGenerateMonthlyInvoices: (month: string) => Promise<{ createdCount: number; skippedCount: number }>;
  markInvoicePaid: (invoiceId: string, paymentMethod?: PaymentMethod) => Promise<void>;

  // Payment Actions
  recordPayment: (data: {
    invoiceId: string;
    studentId: string;
    amount: number;
    date: string;
    paymentMethod: PaymentMethod;
    reference?: string;
    notes?: string;
  }) => Promise<Payment | null>;

  // Expense Actions
  addExpense: (data: Omit<Expense, 'id'>) => Promise<Expense | null>;
  updateExpense: (id: string, data: Partial<Expense>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  markExpensePaid: (id: string) => Promise<void>;

  // Reminder Actions
  recordReminder: (data: Omit<Reminder, 'id' | 'sentAt'>) => Promise<Reminder | null>;

  // Profile
  updateTutorProfile: (data: Partial<TutorProfile>) => Promise<void>;

  // UI Modals & Prefills
  isAddStudentOpen: boolean;
  setIsAddStudentOpen: (v: boolean) => void;
  isRecordPaymentOpen: boolean;
  setIsRecordPaymentOpen: (v: boolean) => void;
  paymentPrefill: { invoiceId?: string; studentId?: string; amount?: number } | null;
  setPaymentPrefill: (data: { invoiceId?: string; studentId?: string; amount?: number } | null) => void;
  isCreateInvoiceOpen: boolean;
  setIsCreateInvoiceOpen: (v: boolean) => void;
  isAddExpenseOpen: boolean;
  setIsAddExpenseOpen: (v: boolean) => void;
  isWhatsAppModalOpen: boolean;
  setIsWhatsAppModalOpen: (v: boolean) => void;
  whatsAppPrefill: { student: Student; invoice?: Invoice; customMessage?: string } | null;
  setWhatsAppPrefill: (data: { student: Student; invoice?: Invoice; customMessage?: string } | null) => void;
  previewInvoice: Invoice | null;
  setPreviewInvoice: (invoice: Invoice | null) => void;
  isAiOpen: boolean;
  setIsAiOpen: (v: boolean) => void;

  // Toasts
  toasts: ToastState[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [students, setStudents] = useState<Student[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [paymentClaims, setPaymentClaims] = useState<PaymentClaim[]>([]);
  const [syllabusItems, setSyllabusItems] = useState<SyllabusItem[]>([]);
  const [performanceRecords, setPerformanceRecords] = useState<StudentPerformance[]>([]);
  const [tutorProfile, setTutorProfile] = useState<TutorProfile>(emptyProfile);

  const [currentRole, setCurrentRole] = useState<'student' | 'tutor'>('student');
  const [currentStudentId, setCurrentStudentId] = useState<string>('std-001');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [activeTab, setActiveTabState] = useState<string>('student_portal');

  const setActiveTab = useCallback(
    (tab: string) => {
      if (authUser?.role !== 'tutor') {
        setActiveTabState('student_portal');
        return;
      }
      setActiveTabState(tab);
    },
    [authUser?.role]
  );
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Modals state
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [paymentPrefill, setPaymentPrefill] = useState<{ invoiceId?: string; studentId?: string; amount?: number } | null>(null);
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [whatsAppPrefill, setWhatsAppPrefill] = useState<{ student: Student; invoice?: Invoice; customMessage?: string } | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [isAiOpen, setIsAiOpen] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastState[]>([]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = 'toast_' + Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const applyAuthenticatedUser = useCallback((user: AuthUser) => {
    setAuthUser(user);
    setCurrentRole(user.role);
    if (user.role === 'tutor') {
      setActiveTabState('dashboard');
    } else {
      setActiveTabState('student_portal');
      if (user.studentId) {
        setCurrentStudentId(user.studentId);
      }
    }
  }, []);

  const reloadData = useCallback(async (preferredStudentId?: string) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await api.getBootstrap();
      if (data.tutorProfile) setTutorProfile(data.tutorProfile);
      setStudents(data.students);
      setInvoices(data.invoices);
      setPayments(data.payments);
      setExpenses(data.expenses);
      setReminders(data.reminders);
      setPaymentClaims(data.paymentClaims || []);
      setSyllabusItems(data.syllabusItems || []);
      setPerformanceRecords(data.performanceRecords || []);
      if (data.students.length > 0) {
        setCurrentStudentId((prev) => {
          const target = preferredStudentId || prev;
          return data.students.some((s) => s.id === target) ? target : data.students[0].id;
        });
      }
    } catch (err) {
      setLoadError((err as Error).message || 'Unable to connect to Teachflow server.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { user } = await api.getMe();
        if (!active) return;
        if (user) {
          applyAuthenticatedUser(user);
          await reloadData(user.studentId);
        }
      } catch {
        // User remains unauthenticated
      } finally {
        if (active) setIsAuthChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [applyAuthenticatedUser, reloadData]);

  const loginWithCredentials = async (identifier: string, password: string, role?: 'student' | 'tutor') => {
    const { user } = await api.login(identifier, password, role);
    applyAuthenticatedUser(user);
    await reloadData(user.studentId);
    showToast(`Signed in privately as ${user.name}!`, 'success');
  };

  const registerAccount = async (data: {
    name: string;
    email: string;
    password: string;
    role: 'student' | 'tutor';
    parentName?: string;
    phone?: string;
    grade?: string;
  }) => {
    const { user } = await api.register(data);
    applyAuthenticatedUser(user);
    await reloadData(user.studentId);
    showToast(`Private account created for ${user.name}!`, 'success');
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setAuthUser(null);
    setStudents([]);
    setInvoices([]);
    setPayments([]);
    setExpenses([]);
    setReminders([]);
    setPaymentClaims([]);
    setSyllabusItems([]);
    setPerformanceRecords([]);
    setSelectedStudent(null);
    showToast('Session locked. Signed out securely.', 'info');
  };

  const t = (key: string) => getTranslation(language, key);

  // Dynamic alerts computed from current state
  const cashForecast = calculateCashFlow(tutorProfile.startingCashBalance, invoices, expenses, students, 30);
  const alerts = generateSmartAlerts(students, invoices, expenses, cashForecast);

  // Student Actions
  const addStudent = async (data: Omit<Student, 'id'>) => {
    try {
      const newStudent = await api.createStudent(data);
      setStudents((prev) => [newStudent, ...prev]);
      showToast(`Student ${newStudent.name} added successfully!`, 'success');
      return newStudent;
    } catch (err) {
      showToast((err as Error).message, 'error');
      return null;
    }
  };

  const updateStudent = async (id: string, data: Partial<Student>) => {
    try {
      const updated = await api.updateStudent(id, data);
      setStudents((prev) => prev.map((s) => (s.id === id ? updated : s)));
      if (selectedStudent?.id === id) setSelectedStudent(updated);
      showToast('Student details updated successfully.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const deleteStudent = async (id: string) => {
    try {
      const student = students.find((s) => s.id === id);
      await api.deleteStudent(id);
      setStudents((prev) => prev.filter((s) => s.id !== id));
      if (selectedStudent?.id === id) {
        setSelectedStudent(null);
      }
      showToast(`Student ${student?.name || ''} deleted.`, 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  // Invoice Actions
  const createInvoice = async (data: {
    studentId: string;
    billingMonth: string;
    issueDate: string;
    dueDate: string;
    tuitionFee: number;
    additionalCharges?: number;
    discount?: number;
    notes?: string;
  }) => {
    try {
      const created = await api.createInvoice(data);
      setInvoices((prev) => [created, ...prev]);
      showToast(`Invoice ${created.invoiceNumber} created for ₹${created.finalAmount}.`, 'success');
      return created;
    } catch (err) {
      showToast((err as Error).message, 'error');
      return null;
    }
  };

  const updateInvoice = async (id: string, data: Partial<Invoice>) => {
    try {
      const updated = await api.updateInvoice(id, data);
      setInvoices((prev) => prev.map((inv) => (inv.id === id ? updated : inv)));
      showToast('Invoice updated successfully.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const deleteInvoice = async (id: string) => {
    try {
      const inv = invoices.find((i) => i.id === id);
      await api.deleteInvoice(id);
      setInvoices((prev) => prev.filter((i) => i.id !== id));
      showToast(`Invoice ${inv?.invoiceNumber || ''} deleted.`, 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const batchGenerateMonthlyInvoices = async (month: string) => {
    try {
      const res = await api.batchGenerateInvoices(month);
      if (res.createdInvoices.length > 0) {
        setInvoices((prev) => [...res.createdInvoices, ...prev]);
        showToast(
          `Generated ${res.createdCount} invoices for ${month}. ${res.skippedCount} skipped (already billed).`,
          'success'
        );
      } else {
        showToast(`All active students already have invoices for ${month}.`, 'info');
      }
      return { createdCount: res.createdCount, skippedCount: res.skippedCount };
    } catch (err) {
      showToast((err as Error).message, 'error');
      return { createdCount: 0, skippedCount: 0 };
    }
  };

  // Payment Actions
  const recordPayment = async (data: {
    invoiceId: string;
    studentId: string;
    amount: number;
    date: string;
    paymentMethod: PaymentMethod;
    reference?: string;
    notes?: string;
  }) => {
    try {
      const res = await api.recordPayment(data);
      setPayments((prev) => [res.payment, ...prev]);
      setInvoices((prev) =>
        prev.map((inv) => (inv.id === res.invoice.id ? res.invoice : inv))
      );
      const student = students.find((s) => s.id === data.studentId);
      showToast(
        `Payment of ₹${res.payment.amount} recorded for ${student?.name || 'student'}. Receipt: ${res.payment.receiptNumber}`,
        'success'
      );
      return res.payment;
    } catch (err) {
      showToast((err as Error).message, 'error');
      return null;
    }
  };

  const markInvoicePaid = async (invoiceId: string, paymentMethod: PaymentMethod = 'UPI') => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    if (inv.balanceDue <= 0) {
      showToast('Invoice is already fully paid.', 'info');
      return;
    }
    await recordPayment({
      invoiceId: inv.id,
      studentId: inv.studentId,
      amount: inv.balanceDue,
      date: new Date().toISOString().split('T')[0],
      paymentMethod,
      reference: 'Full settlement',
      notes: 'Cleared full balance from invoice actions',
    });
  };

  // Expense Actions
  const addExpense = async (data: Omit<Expense, 'id'>) => {
    try {
      const created = await api.createExpense(data);
      setExpenses((prev) => [created, ...prev]);
      showToast(`Expense "${created.name}" of ₹${created.amount} added.`, 'success');
      return created;
    } catch (err) {
      showToast((err as Error).message, 'error');
      return null;
    }
  };

  const updateExpense = async (id: string, data: Partial<Expense>) => {
    try {
      const updated = await api.updateExpense(id, data);
      setExpenses((prev) => prev.map((e) => (e.id === id ? updated : e)));
      showToast('Expense updated successfully.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const deleteExpense = async (id: string) => {
    try {
      const exp = expenses.find((e) => e.id === id);
      await api.deleteExpense(id);
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      showToast(`Expense "${exp?.name || ''}" deleted.`, 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const markExpensePaid = async (id: string) => {
    try {
      const updated = await api.markExpensePaid(id);
      setExpenses((prev) => prev.map((e) => (e.id === id ? updated : e)));
      showToast('Expense marked as paid.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  // Reminder Actions
  const recordReminder = async (data: Omit<Reminder, 'id' | 'sentAt'>) => {
    try {
      const created = await api.recordReminder(data);
      setReminders((prev) => [created, ...prev]);
      if (data.invoiceId) {
        setInvoices((prev) =>
          prev.map((inv) =>
            inv.id === data.invoiceId
              ? {
                  ...inv,
                  reminderSentCount: inv.reminderSentCount + 1,
                  lastReminderDate: new Date().toISOString().split('T')[0],
                }
              : inv
          )
        );
      }
      return created;
    } catch (err) {
      showToast((err as Error).message, 'error');
      return null;
    }
  };

  // Payment Claim Actions (Student submits -> Admin/Tutor verifies)
  const submitPaymentClaim = async (data: {
    invoiceId: string;
    amount: number;
    paymentMethod: PaymentMethod;
    reference: string;
    notes?: string;
  }) => {
    try {
      const created = await api.submitPaymentClaim(data);
      setPaymentClaims((prev) => [created, ...prev]);
      showToast('Payment details sent to Usha Sri Ma\'am for verification!', 'success');
      return created;
    } catch (err) {
      showToast((err as Error).message, 'error');
      return null;
    }
  };

  const approvePaymentClaim = async (claimId: string) => {
    try {
      const res = await api.approvePaymentClaim(claimId);
      setPaymentClaims((prev) => prev.map((c) => (c.id === res.claim.id ? res.claim : c)));
      setPayments((prev) => [res.payment, ...prev]);
      setInvoices((prev) => prev.map((inv) => (inv.id === res.invoice.id ? res.invoice : inv)));
      showToast(`Verified payment & issued receipt ${res.payment.receiptNumber}!`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const rejectPaymentClaim = async (claimId: string) => {
    try {
      const updated = await api.rejectPaymentClaim(claimId);
      setPaymentClaims((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      showToast('Payment claim marked as rejected.', 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const createUpiIntent = async (invoiceId: string, amount: number) => {
    try {
      return await api.createUpiIntent({ invoiceId, amount });
    } catch (err) {
      showToast((err as Error).message, 'error');
      return null;
    }
  };

  const createGatewayOrder = async (invoiceId: string, amount: number) => {
    try {
      return await api.createGatewayOrder({ invoiceId, amount });
    } catch (err) {
      showToast((err as Error).message, 'error');
      return null;
    }
  };

  const verifyGatewayPayment = async (data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => {
    try {
      const res = await api.verifyGatewayPayment(data);
      if (res.payment) {
        setPayments((prev) =>
          prev.some((p) => p.id === res.payment!.id) ? prev : [res.payment!, ...prev]
        );
      }
      if (res.invoice) {
        setInvoices((prev) =>
          prev.map((inv) => (inv.id === res.invoice!.id ? res.invoice! : inv))
        );
      }
      showToast(
        `Official Online UPI Payment Verified! Receipt ${res.payment?.receiptNumber || ''} issued.`,
        'success'
      );
      return res.payment;
    } catch (err) {
      showToast((err as Error).message, 'error');
      return null;
    }
  };

  const upsertSyllabusItem = async (data: {
    studentId: string;
    dayOfWeek: SyllabusItem['dayOfWeek'];
    subject: string;
    topic: string;
    homework?: string;
    status?: 'planned' | 'completed';
  }) => {
    try {
      const saved = await api.upsertSyllabusItem(data);
      setSyllabusItems((prev) => {
        const exists = prev.some((s) => s.id === saved.id);
        return exists ? prev.map((s) => (s.id === saved.id ? saved : s)) : [saved, ...prev];
      });
      showToast(`Saved ${saved.dayOfWeek} syllabus for ${saved.subject}.`, 'success');
      return saved;
    } catch (err) {
      showToast((err as Error).message, 'error');
      return null;
    }
  };

  const toggleSyllabusStatus = async (id: string, status: 'planned' | 'completed') => {
    try {
      const updated = await api.toggleSyllabusStatus(id, status);
      setSyllabusItems((prev) => prev.map((s) => (s.id === id ? updated : s)));
      showToast(`Marked topic as ${status}.`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const deleteSyllabusItem = async (id: string) => {
    try {
      await api.deleteSyllabusItem(id);
      setSyllabusItems((prev) => prev.filter((s) => s.id !== id));
      showToast('Syllabus item removed.', 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const savePerformanceRecord = async (data: {
    studentId: string;
    subject: string;
    score: number;
    maxScore?: number;
    attendancePct: number;
    remarks: string;
  }) => {
    try {
      const saved = await api.savePerformanceRecord(data);
      setPerformanceRecords((prev) => {
        const exists = prev.some((p) => p.id === saved.id);
        return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
      });
      showToast(`Saved ${saved.subject} performance record.`, 'success');
      return saved;
    } catch (err) {
      showToast((err as Error).message, 'error');
      return null;
    }
  };

  const deletePerformanceRecord = async (id: string) => {
    try {
      await api.deletePerformanceRecord(id);
      setPerformanceRecords((prev) => prev.filter((p) => p.id !== id));
      showToast('Performance record removed.', 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  // Profile
  const updateTutorProfile = async (data: Partial<TutorProfile>) => {
    try {
      const updated = await api.updateProfile(data);
      setTutorProfile(updated);
      showToast('Tutor profile settings saved to database.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <AppContext.Provider
      value={{
        authUser,
        isAuthChecking,
        loginWithCredentials,
        registerAccount,
        logout,
        isLoading,
        loadError,
        reloadData,
        activeTab,
        setActiveTab,
        currentRole,
        setCurrentRole,
        currentStudentId,
        setCurrentStudentId,
        language,
        setLanguage,
        t,
        students,
        invoices,
        payments,
        expenses,
        reminders,
        paymentClaims,
        syllabusItems,
        performanceRecords,
        tutorProfile,
        alerts,
        submitPaymentClaim,
        approvePaymentClaim,
        rejectPaymentClaim,
        createUpiIntent,
        createGatewayOrder,
        verifyGatewayPayment,
        upsertSyllabusItem,
        toggleSyllabusStatus,
        deleteSyllabusItem,
        savePerformanceRecord,
        deletePerformanceRecord,
        addStudent,
        updateStudent,
        deleteStudent,
        selectedStudent,
        setSelectedStudent,
        createInvoice,
        updateInvoice,
        deleteInvoice,
        batchGenerateMonthlyInvoices,
        markInvoicePaid,
        recordPayment,
        addExpense,
        updateExpense,
        deleteExpense,
        markExpensePaid,
        recordReminder,
        updateTutorProfile,
        isAddStudentOpen,
        setIsAddStudentOpen,
        isRecordPaymentOpen,
        setIsRecordPaymentOpen,
        paymentPrefill,
        setPaymentPrefill,
        isCreateInvoiceOpen,
        setIsCreateInvoiceOpen,
        isAddExpenseOpen,
        setIsAddExpenseOpen,
        isWhatsAppModalOpen,
        setIsWhatsAppModalOpen,
        whatsAppPrefill,
        setWhatsAppPrefill,
        previewInvoice,
        setPreviewInvoice,
        isAiOpen,
        setIsAiOpen,
        toasts,
        showToast,
        removeToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

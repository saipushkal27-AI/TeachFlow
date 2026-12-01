import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../utils/finance';
import { formatDateIndian } from '../utils/date';
import { QRCodeSVG } from 'qrcode.react';
import {
  GraduationCap,
  Calendar,
  CreditCard,
  QrCode,
  MessageSquare,
  Phone,
  CheckCircle2,
  FileText,
  BookOpen,
  ShieldCheck,
  User,
  ExternalLink,
  Clock,
  XCircle,
  Award,
  Smartphone,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import type { GatewayOrderPayload, WeekdayName } from '../types';

const WEEKDAYS: WeekdayName[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const StudentPortalView: React.FC = () => {
  const {
    authUser,
    students,
    invoices,
    payments,
    paymentClaims,
    syllabusItems,
    performanceRecords,
    tutorProfile,
    currentStudentId,
    setCurrentStudentId,
    setPreviewInvoice,
    recordPayment,
    submitPaymentClaim,
    createGatewayOrder,
    verifyGatewayPayment,
    showToast,
  } = useApp();

  const isTutor = authUser?.role === 'tutor';
  const currentStudent = students.find((s) => s.id === currentStudentId) || students[0];

  const todayRaw = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const defaultDay: WeekdayName = WEEKDAYS.includes(todayRaw as WeekdayName)
    ? (todayRaw as WeekdayName)
    : 'Monday';
  const [selectedDay, setSelectedDay] = useState<WeekdayName>(defaultDay);

  const studentInvoices = invoices.filter((inv) => inv.studentId === currentStudent?.id);
  const studentPayments = payments.filter((p) => p.studentId === currentStudent?.id);
  const studentClaims = paymentClaims.filter((c) => c.studentId === currentStudent?.id);
  const studentSyllabus = syllabusItems.filter((s) => s.studentId === currentStudent?.id);
  const selectedDaySyllabus = studentSyllabus.filter((s) => s.dayOfWeek === selectedDay);
  const studentPerformance = performanceRecords.filter((p) => p.studentId === currentStudent?.id);

  const avgScore =
    studentPerformance.length > 0
      ? Math.round(
          studentPerformance.reduce((sum, p) => sum + (p.score / Math.max(1, p.maxScore)) * 100, 0) /
            studentPerformance.length
        )
      : 0;
  const avgAttendance =
    studentPerformance.length > 0
      ? Math.round(
          studentPerformance.reduce((sum, p) => sum + p.attendancePct, 0) /
            studentPerformance.length
        )
      : 95;

  const pendingInvoice = studentInvoices.find((inv) => inv.balanceDue > 0);
  const totalPaid = studentPayments.reduce((sum, p) => sum + p.amount, 0);

  // Payment Modal State
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [payInvoiceId, setPayInvoiceId] = useState<string | null>(null);
  const activePayInvoice =
    studentInvoices.find((inv) => inv.id === payInvoiceId) || pendingInvoice;
  const [payAmount, setPayAmount] = useState<string>(
    pendingInvoice ? String(pendingInvoice.balanceDue) : String(currentStudent?.monthlyFee || 2500)
  );
  const [transactionRef, setTransactionRef] = useState('');
  const [selectedPayMethod, setSelectedPayMethod] = useState<'UPI' | 'Cash' | 'Bank Transfer'>('UPI');
  const [gatewayOrder, setGatewayOrder] = useState<GatewayOrderPayload | null>(null);
  const [isGatewayOpening, setIsGatewayOpening] = useState(false);

  // Doubt / Message Modal
  const [doubtText, setDoubtText] = useState('');
  const [isDoubtModalOpen, setIsDoubtModalOpen] = useState(false);

  // Build fallback UPI payload immediately & sync tracked gateway order via backend
  const numericPayAmt = Math.max(1, Number(payAmount) || 0);
  const fallbackQuery = `pa=${encodeURIComponent(tutorProfile.upiId)}&pn=${encodeURIComponent(
    tutorProfile.name
  )}&am=${encodeURIComponent(numericPayAmt.toFixed(2))}&cu=INR&tn=${encodeURIComponent(
    `${currentStudent?.name || 'Student'} Tuition Fee`
  )}`;
  const activeGenericUpi = gatewayOrder?.genericUpiUrl || `upi://pay?${fallbackQuery}`;
  const activePhonePeUrl = gatewayOrder?.phonepeUrl || `phonepe://pay?${fallbackQuery}`;
  const activeGPayUrl = gatewayOrder?.gpayUrl || `tez://upi/pay?${fallbackQuery}`;
  const activePaytmUrl = gatewayOrder?.paytmUrl || `paytmmp://pay?${fallbackQuery}`;

  useEffect(() => {
    if (!isPayModalOpen || !activePayInvoice || numericPayAmt <= 0) return;
    let active = true;
    const timer = setTimeout(() => {
      createGatewayOrder(activePayInvoice.id, numericPayAmt).then((order) => {
        if (active && order) {
          setGatewayOrder(order);
        }
      });
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isPayModalOpen, activePayInvoice?.id, numericPayAmt]);

  const handleOpenOfficialRazorpay = async () => {
    if (!activePayInvoice || !currentStudent) return;
    setIsGatewayOpening(true);
    try {
      const order = await createGatewayOrder(activePayInvoice.id, numericPayAmt);
      if (!order) return;
      setGatewayOrder(order);

      if (order.gatewayMode !== 'razorpay' || !order.razorpayKeyId || !order.razorpayOrderId) {
        showToast('Live Razorpay keys are not set in .env yet — use the PhonePe/UPI QR options below.', 'info');
        return;
      }

      const loaded = await loadRazorpayCheckoutScript();
      const RazorpayCtor = (window as unknown as { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void } }).Razorpay;
      if (!loaded || !RazorpayCtor) {
        showToast('Unable to load Razorpay Checkout script.', 'error');
        return;
      }

      const rzp = new RazorpayCtor({
        key: order.razorpayKeyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: tutorProfile.tuitionName,
        description: order.note,
        order_id: order.razorpayOrderId,
        prefill: {
          name: order.studentName,
          contact: order.studentPhone || '',
          email: authUser?.email || '',
        },
        theme: { color: '#087B61' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifiedPayment = await verifyGatewayPayment(response);
          if (verifiedPayment) {
            try {
              confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
            } catch {}
            setIsPayModalOpen(false);
            setTransactionRef('');
            setPayInvoiceId(null);
          }
        },
      });
      rzp.open();
    } finally {
      setIsGatewayOpening(false);
    }
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePayInvoice || !currentStudent) {
      showToast('No pending invoice found to pay!', 'info');
      return;
    }

    const amt = Number(payAmount);
    if (!amt || amt <= 0) {
      showToast('Please enter a valid payment amount.', 'error');
      return;
    }

    if (amt > activePayInvoice.balanceDue) {
      showToast(`Amount cannot exceed pending balance of ${formatINR(activePayInvoice.balanceDue)}.`, 'error');
      return;
    }

    const refCode = transactionRef.trim() || gatewayOrder?.txnRef || `UPI-REF-${Date.now().toString().slice(-6)}`;

    if (isTutor) {
      const payment = await recordPayment({
        invoiceId: activePayInvoice.id,
        studentId: currentStudent.id,
        amount: amt,
        date: new Date().toISOString().split('T')[0],
        paymentMethod: selectedPayMethod,
        reference: refCode,
        notes: `Recorded by tutor ${tutorProfile.name} for ${currentStudent.name}`,
      });
      if (payment) {
        try {
          confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
        } catch {}
        setIsPayModalOpen(false);
        setTransactionRef('');
        setPayInvoiceId(null);
      }
      return;
    }

    const claim = await submitPaymentClaim({
      invoiceId: activePayInvoice.id,
      amount: amt,
      paymentMethod: selectedPayMethod,
      reference: refCode,
      notes: `Submitted by student ${currentStudent.name} for tutor verification`,
    });

    if (claim) {
      setIsPayModalOpen(false);
      setTransactionRef('');
      setPayInvoiceId(null);
    }
  };

  const handleWhatsAppTutor = (customMsg?: string) => {
    const cleanPhone = tutorProfile.phone.replace(/[^0-9]/g, '');
    let waPhone = cleanPhone;
    if (waPhone.length === 10) waPhone = '91' + waPhone;

    const defaultMsg = customMsg || `Namaste Usha Sri Ma'am 🙏, I am ${currentStudent.name} (${currentStudent.grade}). I wanted to ask regarding our tuition classes.`;
    const url = `https://wa.me/${waPhone}?text=${encodeURIComponent(defaultMsg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
      {/* Student Welcome & Tutor Identity Header */}
      <div className="p-6 sm:p-8 bg-gradient-to-r from-primary-dark via-primary to-primary-light text-white rounded-3xl shadow-card relative overflow-hidden">
        <div className="absolute right-0 top-0 w-64 h-64 bg-white/5 rounded-full blur-2xl pointer-events-none -mr-16 -mt-16" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/15 backdrop-blur-md rounded-full text-xs font-semibold text-emerald-100 mb-3 border border-white/20">
              <GraduationCap className="w-4 h-4 text-emerald-200" />
              <span>Student Learning Portal</span>
              <span>•</span>
              <span className="font-bold text-white">Tutor: Usha Sri Ma'am</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {currentStudent.name}! 👋
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 mt-1.5 max-w-xl leading-relaxed">
              Enrolled in <strong>{currentStudent.grade}</strong> ({currentStudent.subjects.join(', ')}) at{' '}
              <strong>{tutorProfile.tuitionName}</strong>. Check your monthly fee dues, pay online via UPI, download receipts, and view class schedules.
            </p>
          </div>

          {/* Student Identity Badge / Tutor Preview Switcher */}
          {isTutor ? (
            <div className="bg-white/15 backdrop-blur-md p-3.5 rounded-2xl border border-white/20 text-xs space-y-1.5 self-start md:self-auto min-w-[220px]">
              <span className="text-[11px] font-semibold text-emerald-100 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" /> Previewing Student:
              </span>
              <select
                value={currentStudent?.id || ''}
                onChange={(e) => setCurrentStudentId(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white text-navy font-bold rounded-xl text-xs focus:outline-none shadow-sm cursor-pointer"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.grade})
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-emerald-200/80">Tutor preview: inspect any student portal</p>
            </div>
          ) : (
            <div className="bg-white/15 backdrop-blur-md p-3.5 rounded-2xl border border-white/20 text-xs space-y-1 self-start md:self-auto min-w-[220px]">
              <span className="text-[11px] font-semibold text-emerald-100 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" /> Signed In Student
              </span>
              <div className="px-3 py-1.5 bg-white text-navy font-bold rounded-xl text-xs shadow-sm">
                {currentStudent?.name} ({currentStudent?.grade})
              </div>
              <p className="text-[10px] text-emerald-200/80">
                Receipts can only be verified by Tutor Usha Sri
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Tutor Profile & Communication Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Tutor Card */}
        <div className="p-5 bg-white rounded-3xl border border-surface-border shadow-soft flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-primary-mint text-primary font-extrabold text-lg flex items-center justify-center shadow-xs">
                US
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">
                  Your Home Tutor
                </span>
                <h3 className="text-base font-extrabold text-navy">{tutorProfile.name} Ma'am</h3>
                <p className="text-xs text-navy-light">{tutorProfile.tuitionName}</p>
              </div>
            </div>

            <div className="mt-4 p-3 bg-surface-bg rounded-xl border border-gray-100 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-500">Subjects:</span>
                <span className="font-semibold text-navy">{tutorProfile.subjects.join(', ')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Tutor UPI:</span>
                <span className="font-mono font-bold text-primary">{tutorProfile.upiId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Contact:</span>
                <span className="font-semibold text-navy">{tutorProfile.phone}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
            <button
              onClick={() => handleWhatsAppTutor()}
              className="flex-1 py-2 px-3 bg-[#25D366] hover:bg-[#20ba59] text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs"
            >
              <MessageSquare className="w-3.5 h-3.5" /> WhatsApp Ma'am
            </button>
            <a
              href={`tel:${tutorProfile.phone}`}
              className="py-2 px-3 bg-gray-100 hover:bg-gray-200 text-navy rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-primary" /> Call
            </a>
          </div>
        </div>

        {/* Current Fee Due & Pay Online Card */}
        <div className={`p-5 rounded-3xl border shadow-soft flex flex-col justify-between space-y-4 ${
          pendingInvoice ? 'bg-gradient-to-br from-amber-500/10 via-white to-white border-amber-200' : 'bg-white border-surface-border'
        }`}>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-navy-light uppercase tracking-wide">
                Current Tuition Fee Due
              </span>
              <span className={`px-2.5 py-0.5 text-[10px] font-extrabold rounded-full ${
                pendingInvoice ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              }`}>
                {pendingInvoice ? 'Payment Pending' : 'All Clear ✓'}
              </span>
            </div>

            <div className="mt-3">
              <h2 className="text-3xl font-extrabold text-navy">
                {pendingInvoice ? formatINR(pendingInvoice.balanceDue) : '₹0'}
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                {pendingInvoice
                  ? `For ${pendingInvoice.billingMonth} • Due on ${formatDateIndian(pendingInvoice.dueDate)}`
                  : 'You have cleared all pending tuition fees. Thank you!'}
              </p>
            </div>

            <div className="mt-3 text-xs text-gray-600 flex justify-between">
              <span>Monthly Agreement:</span>
              <span className="font-bold text-navy">{formatINR(currentStudent.monthlyFee)}/month</span>
            </div>
          </div>

          <div>
            {pendingInvoice ? (
              <button
                onClick={() => {
                  setPayInvoiceId(pendingInvoice.id);
                  setPayAmount(String(pendingInvoice.balanceDue));
                  setIsPayModalOpen(true);
                }}
                className="w-full py-2.5 px-4 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-2 shadow-card"
              >
                <CreditCard className="w-4 h-4" /> Pay Fee to Usha Sri Ma'am
              </button>
            ) : (
              <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-center text-xs font-bold text-emerald-800">
                🎉 No Outstanding Fee Due
              </div>
            )}
          </div>
        </div>

        {/* Syllabus of the Day & Doubt Support Card */}
        <div className="p-5 bg-white rounded-3xl border border-surface-border shadow-soft flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                <h3 className="text-xs font-bold text-navy uppercase tracking-wider">Today's Syllabus</h3>
              </div>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-primary-mint text-primary">
                {defaultDay}
              </span>
            </div>

            <div className="mt-3 space-y-2 text-xs">
              {studentSyllabus
                .filter((s) => s.dayOfWeek === defaultDay)
                .slice(0, 2)
                .map((item) => (
                  <div key={item.id} className="p-2.5 bg-emerald-50/60 rounded-xl border border-emerald-100">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-950">{item.subject}</span>
                      <span className="text-[10px] font-bold text-emerald-700">
                        {item.status === 'completed' ? 'Completed' : 'Scheduled'}
                      </span>
                    </div>
                    <span className="text-emerald-800 text-[11px] block mt-0.5">{item.topic}</span>
                  </div>
                ))}
              {studentSyllabus.filter((s) => s.dayOfWeek === defaultDay).length === 0 && (
                <div className="p-2.5 bg-surface-bg rounded-xl border border-gray-100">
                  <span className="font-bold text-navy block">Regular Class ({defaultDay}):</span>
                  <span className="text-gray-500 text-[11px]">
                    {currentStudent?.grade} • {currentStudent?.subjects.join(', ')}
                  </span>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={() => setIsDoubtModalOpen(true)}
            className="w-full py-2 px-3 bg-white hover:bg-gray-50 border border-gray-200 text-navy rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-2xs"
          >
            <BookOpen className="w-3.5 h-3.5 text-primary" /> Ask Doubt / Request Extra Class
          </button>
        </div>
      </div>

      {/* Daily Syllabus Plan & Student Performance Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Syllabus of the Respected Day */}
        <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
            <div>
              <h2 className="text-base font-bold text-navy flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary" /> Daily Class Syllabus
              </h2>
              <p className="text-xs text-navy-light mt-0.5">
                Subject & topic assigned for {selectedDay === defaultDay ? `Today (${selectedDay})` : selectedDay}
              </p>
            </div>
          </div>

          {/* Day Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAYS.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  selectedDay === day
                    ? 'bg-primary text-white shadow-2xs'
                    : 'bg-surface-bg text-gray-600 hover:text-navy border border-gray-200'
                }`}
              >
                {day.slice(0, 3)}
                {day === defaultDay ? ' • Today' : ''}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {selectedDaySyllabus.length === 0 ? (
              <div className="p-6 bg-surface-bg rounded-2xl border border-gray-100 text-center text-xs text-gray-500">
                No syllabus entry scheduled for {selectedDay}. Check adjacent weekdays or message Usha Sri Ma'am.
              </div>
            ) : (
              selectedDaySyllabus.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-surface-bg border border-gray-200 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-full bg-primary-mint text-primary">
                        {item.subject}
                      </span>
                      <span className="text-[11px] text-gray-400 font-semibold">{item.dayOfWeek}</span>
                    </div>
                    <p className="text-xs font-bold text-navy">{item.topic}</p>
                    {item.homework && (
                      <p className="text-[11px] text-gray-600">Homework: {item.homework}</p>
                    )}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex-shrink-0 ${
                      item.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.status === 'completed' ? 'Taught' : 'Planned'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Student Performance Overview */}
        <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h2 className="text-base font-bold text-navy flex items-center gap-2">
                <Award className="w-4 h-4 text-primary" /> My Performance Report
              </h2>
              <p className="text-xs text-navy-light mt-0.5">
                Subject-wise assessment scores, attendance & teacher feedback
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 text-[11px] font-extrabold bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-200">
                Avg: {avgScore}%
              </span>
              <span className="px-2.5 py-1 text-[11px] font-extrabold bg-blue-50 text-blue-700 rounded-lg border border-blue-200">
                Att: {avgAttendance}%
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {studentPerformance.length === 0 ? (
              <div className="p-6 bg-surface-bg rounded-2xl border border-gray-100 text-center text-xs text-gray-500">
                Performance assessments from Usha Sri Ma'am will appear here.
              </div>
            ) : (
              studentPerformance.map((perf) => {
                const pct = Math.round((perf.score / Math.max(1, perf.maxScore)) * 100);
                return (
                  <div
                    key={perf.id}
                    className="p-3.5 rounded-2xl bg-surface-bg border border-gray-200 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-navy">{perf.subject}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-primary">
                          {perf.score}/{perf.maxScore} ({pct}%)
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          {perf.gradeLabel}
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-gray-600 gap-2">
                      <span className="italic">{perf.remarks}</span>
                      <span className="font-semibold text-gray-500 flex-shrink-0">
                        Att: {perf.attendancePct}%
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Invoices & Fee Statements Issued by Tutor Usha Sri */}
      <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-navy flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" /> My Fee Invoices
            </h2>
            <p className="text-xs text-navy-light mt-0.5">
              Official invoices issued by Tutor Usha Sri with itemized fee breakdown
            </p>
          </div>
          <span className="text-xs text-gray-500 font-semibold">
            {studentInvoices.length} Invoices on File
          </span>
        </div>

        <div className="overflow-x-auto border border-surface-border rounded-2xl">
          <table className="w-full text-left text-xs text-navy">
            <thead className="bg-[#F8FAFC] border-b border-surface-border font-bold uppercase tracking-wider text-gray-400">
              <tr>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Billing Month</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4 text-right">Fee Amount</th>
                <th className="py-3 px-4 text-right">Paid</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {studentInvoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-gray-400 text-xs">
                    No invoices generated yet.
                  </td>
                </tr>
              ) : (
                studentInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-emerald-50/20 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-navy">{inv.invoiceNumber}</td>
                    <td className="py-3.5 px-4 font-medium text-navy">{inv.billingMonth}</td>
                    <td className="py-3.5 px-4 text-gray-500">{formatDateIndian(inv.dueDate)}</td>
                    <td className="py-3.5 px-4 text-right font-bold text-navy">
                      {formatINR(inv.finalAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-emerald-700">
                      {formatINR(inv.paidAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold">
                      <span className={inv.balanceDue > 0 ? 'text-red-600' : 'text-emerald-700'}>
                        {formatINR(inv.balanceDue)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                        inv.status === 'paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : inv.status === 'partially_paid'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {inv.status === 'paid' ? 'PAID' : inv.status === 'partially_paid' ? 'PARTIAL' : 'DUE'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setPreviewInvoice(inv)}
                          className="px-2.5 py-1 text-xs font-semibold text-primary hover:bg-emerald-50 rounded-lg border border-emerald-200 transition-colors"
                        >
                          View / Print
                        </button>
                        {inv.balanceDue > 0 && (
                          <button
                            onClick={() => {
                              setPayInvoiceId(inv.id);
                              setPayAmount(String(inv.balanceDue));
                              setIsPayModalOpen(true);
                            }}
                            className="px-3 py-1 text-xs font-bold text-white bg-primary hover:bg-primary-dark rounded-lg shadow-2xs"
                          >
                            Pay
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Verification Claims Status */}
      {studentClaims.length > 0 && (
        <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <h2 className="text-sm font-bold text-navy flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" /> Payment Verification Requests
            </h2>
            <span className="text-[11px] text-gray-500 font-medium">
              Tutor Usha Sri verifies & issues official receipts
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {studentClaims.map((claim) => {
              const inv = studentInvoices.find((i) => i.id === claim.invoiceId);
              return (
                <div
                  key={claim.id}
                  className="p-3.5 rounded-2xl bg-surface-bg border border-gray-200 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-navy truncate">
                      {inv?.invoiceNumber || 'Tuition Fee'} • {formatINR(claim.amount)}
                    </p>
                    <p className="text-[11px] text-gray-500 font-mono truncate">
                      {claim.paymentMethod} • Ref: {claim.reference}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase flex items-center gap-1 flex-shrink-0 ${
                      claim.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : claim.status === 'rejected'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {claim.status === 'approved' ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" /> Verified
                      </>
                    ) : claim.status === 'rejected' ? (
                      <>
                        <XCircle className="w-3 h-3" /> Rejected
                      </>
                    ) : (
                      <>
                        <Clock className="w-3 h-3" /> Pending Tutor
                      </>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Official Payment Receipts Ledger */}
      <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-navy flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> My Verified Payment Receipts
            </h2>
            <p className="text-xs text-navy-light mt-0.5">
              Official clearance receipts with transaction reference numbers
            </p>
          </div>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            Total Paid: {formatINR(totalPaid)}
          </span>
        </div>

        <div className="overflow-x-auto border border-surface-border rounded-2xl">
          <table className="w-full text-left text-xs text-navy">
            <thead className="bg-[#F8FAFC] border-b border-surface-border font-bold uppercase tracking-wider text-gray-400">
              <tr>
                <th className="py-3 px-4">Receipt #</th>
                <th className="py-3 px-4">Date Cleared</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4">UTR / Transaction Ref</th>
                <th className="py-3 px-4 text-right">Amount Paid</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {studentPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-gray-400 text-xs">
                    No payment receipts recorded yet.
                  </td>
                </tr>
              ) : (
                studentPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-emerald-50/20 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-navy">{p.receiptNumber}</td>
                    <td className="py-3 px-4 text-gray-600">{formatDateIndian(p.date)}</td>
                    <td className="py-3 px-4 font-semibold">{p.paymentMethod}</td>
                    <td className="py-3 px-4 font-mono text-gray-500">{p.reference || '—'}</td>
                    <td className="py-3 px-4 text-right font-extrabold text-emerald-700 text-sm">
                      +{formatINR(p.amount)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        {p.gatewayPaymentId
                          ? `Official UPI (${p.gatewayProvider === 'razorpay' ? 'Razorpay' : 'Online PG'})`
                          : 'Verified by Tutor'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pay Online via UPI Modal */}
      {isPayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-elevated w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden border border-surface-border">
            {/* Modal Header */}
            <div className="p-6 bg-gradient-to-r from-primary to-primary-dark text-white flex items-center justify-between flex-shrink-0">
              <div>
                <h3 className="text-lg font-bold">Pay Tuition Fee Online</h3>
                <p className="text-xs text-emerald-100/90 mt-0.5">
                  Paying directly to: <strong>{tutorProfile.name} Ma'am</strong>
                </p>
              </div>
              <button
                onClick={() => setIsPayModalOpen(false)}
                className="text-white/70 hover:text-white p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePaySubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Official Online UPI Gateway (Razorpay + PhonePe / GPay / Paytm QR) */}
              {gatewayOrder?.gatewayMode === 'razorpay' && (
                <button
                  type="button"
                  disabled={isGatewayOpening}
                  onClick={handleOpenOfficialRazorpay}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-[#075C49] to-[#087B61] hover:opacity-95 text-white rounded-2xl text-xs font-extrabold shadow-card transition-all flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-200" />
                  <span>
                    {isGatewayOpening
                      ? 'Opening Official UPI Checkout...'
                      : `Pay ${formatINR(numericPayAmt)} via Official Razorpay UPI Gateway`}
                  </span>
                </button>
              )}

              {/* Tutor UPI Details & Live Scannable PhonePe / UPI QR */}
              <div className="p-4 bg-gradient-to-br from-emerald-50 to-primary-mint/40 rounded-2xl border border-emerald-200 text-center space-y-2.5">
                <div className="flex items-center justify-center gap-2 text-xs font-bold text-navy">
                  <QrCode className="w-4 h-4 text-primary" /> Scan with PhonePe, GPay, or Paytm
                </div>

                <div className="p-2.5 bg-white rounded-xl border border-gray-200 inline-block shadow-soft">
                  <QRCodeSVG value={activeGenericUpi} size={120} level="M" includeMargin={false} />
                </div>

                <div>
                  <span className="text-[11px] text-gray-500 block">
                    Order Ref: <span className="font-mono font-bold text-navy">{gatewayOrder?.txnRef || 'LIVE-UPI'}</span>
                  </span>
                  <span className="font-mono font-bold text-xs text-navy select-all">
                    {gatewayOrder?.upiId || tutorProfile.upiId}
                  </span>
                </div>

                {/* Direct App Deep-Links for PhonePe, Google Pay, Paytm & Generic UPI */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <a
                    href={activePhonePeUrl}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 bg-[#5f259f] text-white rounded-xl text-xs font-bold hover:opacity-90 transition-all shadow-xs"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Pay via PhonePe</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={activeGPayUrl}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 bg-[#1a73e8] text-white rounded-xl text-xs font-bold hover:opacity-90 transition-all shadow-xs"
                  >
                    <span>Google Pay</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={activePaytmUrl}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 bg-[#00BAF2] text-white rounded-xl text-xs font-bold hover:opacity-90 transition-all shadow-xs"
                  >
                    <span>Paytm UPI</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={activeGenericUpi}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 bg-emerald-700 text-white rounded-xl text-xs font-bold hover:bg-emerald-800 transition-all shadow-xs"
                  >
                    <span>Other UPI App</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Amount to pay */}
              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">
                  Amount to Pay (₹)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-bold border border-gray-200 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>

              {/* Payment Mode */}
              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">
                  Payment Method
                </label>
                <select
                  value={selectedPayMethod}
                  onChange={(e) => setSelectedPayMethod(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white font-medium text-navy"
                >
                  <option value="UPI">UPI (Google Pay / PhonePe / Paytm)</option>
                  <option value="Cash">Cash Handed in Class</option>
                  <option value="Bank Transfer">Direct Bank Transfer (NEFT/IMPS)</option>
                </select>
              </div>

              {/* Transaction Ref / UTR */}
              <div>
                <label className="block text-xs font-semibold text-navy mb-1.5">
                  UPI Reference / UTR Number (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 12-digit UPI Ref or UTR number"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary font-mono"
                />
                <span className="text-[10px] text-gray-400 mt-1 block">
                  {isTutor
                    ? 'Enter reference to issue receipt directly'
                    : 'Your submitted UTR is sent to Tutor Usha Sri for verification before issuing an official receipt'}
                </span>
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsPayModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-500 hover:text-navy"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-primary hover:bg-primary-dark rounded-xl shadow-soft"
                >
                  {isTutor ? 'Confirm & Generate Receipt' : 'Submit for Tutor Verification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ask Doubt / Extra Class Modal */}
      {isDoubtModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-elevated w-full max-w-md overflow-hidden border border-surface-border p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-navy flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary" /> Message Usha Sri Ma'am
              </h3>
              <button onClick={() => setIsDoubtModalOpen(false)} className="text-gray-400 hover:text-navy">
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Your Doubt / Question / Topic:
              </label>
              <textarea
                rows={4}
                value={doubtText}
                onChange={(e) => setDoubtText(e.target.value)}
                placeholder="e.g. Ma'am, could you explain the numerical on Newton's third law during tomorrow's batch?"
                className="w-full p-3 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary bg-surface-bg"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => setIsDoubtModalOpen(false)}
                className="px-3 py-1.5 text-xs text-gray-500 hover:text-navy"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleWhatsAppTutor(
                    `Namaste Usha Sri Ma'am 🙏, I am ${currentStudent.name} (${currentStudent.grade}).\n\nQuestion/Doubt:\n"${doubtText || 'Had a doubt in today\'s homework'}"`
                  );
                  setIsDoubtModalOpen(false);
                  setDoubtText('');
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-[#25D366] hover:bg-[#20ba59] rounded-xl flex items-center gap-1.5 shadow-xs"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Send to Ma'am on WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatINR, getCollectionStats } from '../utils/finance';
import { formatDateIndian, getGreeting, getCurrentBillingMonth } from '../utils/date';
import {
  Wallet,
  Clock,
  AlertTriangle,
  TrendingDown,
  UserPlus,
  FilePlus,
  CheckCircle,
  ArrowRight,
  TrendingUp,
  ChevronRight,
  BookOpen,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';

export const DashboardView: React.FC = () => {
  const {
    tutorProfile,
    students,
    invoices,
    expenses,
    payments,
    syllabusItems,
    toggleSyllabusStatus,
    setSelectedStudent,
    alerts,
    setActiveTab,
    setIsAddStudentOpen,
    setIsCreateInvoiceOpen,
    setIsRecordPaymentOpen,
    setIsWhatsAppModalOpen,
    setWhatsAppPrefill,
  } = useApp();

  const [timeFilter, setTimeFilter] = useState<'this_month' | 'last_month' | 'last_3_months'>('this_month');

  const greeting = getGreeting();
  const currentMonthStr = getCurrentBillingMonth();

  // Summary Metrics
  const currentMonthInvoices = invoices.filter((i) => i.billingMonth === currentMonthStr);
  const collectedThisMonth = currentMonthInvoices.reduce((sum, i) => sum + i.paidAmount, 0);
  const totalPendingAll = invoices.reduce((sum, i) => sum + i.balanceDue, 0);

  const todayStr = new Date().toISOString().split('T')[0];
  const overdueFees = invoices
    .filter((i) => i.balanceDue > 0 && (i.status === 'overdue' || i.dueDate < todayStr))
    .reduce((sum, i) => sum + i.balanceDue, 0);

  const upcomingExpenses = expenses
    .filter((e) => e.paymentStatus === 'pending')
    .reduce((sum, e) => sum + e.amount, 0);

  // Chart data based on filter
  const getChartData = () => {
    if (timeFilter === 'this_month') {
      const stats = getCollectionStats(invoices, currentMonthStr);
      return [
        {
          name: currentMonthStr,
          Expected: stats.expectedFees,
          Collected: stats.collectedFees,
          Pending: stats.pendingFees,
        },
      ];
    } else if (timeFilter === 'last_month') {
      const now = new Date();
      const lastMonthStr = new Date(now.getFullYear(), now.getMonth() - 1, 1).toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
      });
      const stats = getCollectionStats(invoices, lastMonthStr);
      return [
        {
          name: lastMonthStr,
          Expected: stats.expectedFees,
          Collected: stats.collectedFees,
          Pending: stats.pendingFees,
        },
      ];
    } else {
      const now = new Date();
      return [-2, -1, 0].map((offset) => {
        const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
        const label = d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
        const shortLabel = d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
        const stats = getCollectionStats(invoices, label);
        return {
          name: shortLabel,
          Expected: stats.expectedFees,
          Collected: stats.collectedFees,
          Pending: stats.pendingFees,
        };
      });
    }
  };

  const chartData = getChartData();

  // Recent payment transactions
  const recentPayments = [...payments]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const weekdayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const activeTeachingDay =
    weekdayName === 'Sunday' ? 'Monday' : (weekdayName as 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday');
  const todayTeachingPlan = syllabusItems.filter((item) => item.dayOfWeek === activeTeachingDay);

  const handleAlertAction = (alert: (typeof alerts)[0]) => {
    if (alert.actionType === 'send_reminder') {
      const student = students.find((s) => s.id === alert.entityId);
      if (student) {
        setWhatsAppPrefill({ student });
        setIsWhatsAppModalOpen(true);
      } else {
        setActiveTab('collection');
      }
    } else if (alert.actionType === 'record_payment') {
      setIsRecordPaymentOpen(true);
    } else if (alert.actionType === 'view_forecast') {
      setActiveTab('cashflow');
    } else if (alert.actionType === 'create_invoice') {
      setIsCreateInvoiceOpen(true);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Greeting Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-gradient-to-r from-primary-dark via-primary to-primary-light text-white rounded-3xl shadow-card">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/15 backdrop-blur-md rounded-full text-xs font-semibold text-emerald-100 mb-2">
            <span>✨ {tutorProfile.name}</span>
            <span>•</span>
            <span>{tutorProfile.tuitionName}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {greeting}, {tutorProfile.name} Ma'am 👋
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 max-w-lg">
            Here is your financial pulse for {currentMonthStr}. Track pending fees, follow up with parents, and stay on top of classroom cash flow.
          </p>
        </div>

        {/* Quick Action Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsAddStudentOpen(true)}
            className="px-3.5 py-2 bg-white/20 hover:bg-white text-white hover:text-primary rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 backdrop-blur-sm"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Student</span>
          </button>
          <button
            onClick={() => setIsCreateInvoiceOpen(true)}
            className="px-3.5 py-2 bg-white/20 hover:bg-white text-white hover:text-primary rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 backdrop-blur-sm"
          >
            <FilePlus className="w-3.5 h-3.5" />
            <span>Create Invoice</span>
          </button>
          <button
            onClick={() => setIsRecordPaymentOpen(true)}
            className="px-3.5 py-2 bg-white text-primary hover:bg-emerald-50 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-soft"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Collected this month */}
        <div className="p-5 bg-white rounded-2xl border border-surface-border shadow-soft hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-navy-light">
              Fees Collected This Month
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-navy">
              {formatINR(collectedThisMonth)}
            </h3>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-emerald-700 font-semibold">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Active Receivables</span>
            </div>
          </div>
        </div>

        {/* 2. Total Pending Fees */}
        <div className="p-5 bg-white rounded-2xl border border-surface-border shadow-soft hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-navy-light">
              Total Pending Fees
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-amber-600">
              {formatINR(totalPendingAll)}
            </h3>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-gray-500">
              <span>Across all student batches</span>
            </div>
          </div>
        </div>

        {/* 3. Overdue Fees */}
        <div className="p-5 bg-white rounded-2xl border border-surface-border shadow-soft hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-navy-light">
              Overdue Fees
            </span>
            <div className="w-9 h-9 rounded-xl bg-red-100 text-red-700 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-red-600">
              {formatINR(overdueFees)}
            </h3>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-red-700 font-semibold">
              <span>Requires Parent Follow-up</span>
            </div>
          </div>
        </div>

        {/* 4. Upcoming Expenses */}
        <div className="p-5 bg-white rounded-2xl border border-surface-border shadow-soft hover:shadow-card transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-navy-light">
              Upcoming Expenses
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-navy">
              {formatINR(upcomingExpenses)}
            </h3>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-navy-light">
              <span>Rent, Bills & Materials</span>
            </div>
          </div>
        </div>
      </div>

      {/* Today's Action Section (Prioritized Alerts with Working Action Buttons) */}
      <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
              ⚡
            </div>
            <div>
              <h2 className="text-base font-bold text-navy">Today's Priority Actions</h2>
              <p className="text-xs text-navy-light">
                Actionable tasks calculated from real student payments, due dates & bills
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 text-xs font-bold bg-amber-100 text-amber-800 rounded-lg">
            {alerts.length} Items to Review
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                alert.type === 'urgent'
                  ? 'bg-red-50/40 border-red-200'
                  : alert.type === 'warning'
                  ? 'bg-amber-50/40 border-amber-200'
                  : alert.type === 'upcoming'
                  ? 'bg-blue-50/40 border-blue-200'
                  : 'bg-emerald-50/40 border-emerald-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h4 className="text-xs font-bold text-navy">{alert.title}</h4>
                  <span
                    className={`text-[9px] px-2 py-0.5 rounded-full font-extrabold uppercase tracking-wider ${
                      alert.type === 'urgent'
                        ? 'bg-red-200 text-red-900'
                        : alert.type === 'warning'
                        ? 'bg-amber-200 text-amber-900'
                        : 'bg-blue-200 text-blue-900'
                    }`}
                  >
                    {alert.type}
                  </span>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed mt-1">
                  {alert.description}
                </p>
              </div>

              <div className="pt-2 border-t border-gray-100/60 flex items-center justify-between">
                <span className="text-[11px] text-gray-400">Direct Action</span>
                <button
                  onClick={() => handleAlertAction(alert)}
                  className="px-3 py-1.5 bg-white hover:bg-navy hover:text-white text-navy font-bold text-xs rounded-xl border border-gray-200 transition-all shadow-2xs flex items-center gap-1.5"
                >
                  <span>{alert.actionLabel}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Today's Teaching Plan (Respective Student x Subject) */}
      <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary-mint text-primary flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-navy">
                What to Teach Today ({activeTeachingDay})
              </h2>
              <p className="text-xs text-navy-light">
                Subject & topic planned for each student — click a student to update syllabus or performance
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 text-xs font-bold bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-200">
            {todayTeachingPlan.length} Scheduled Topics
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-72 overflow-y-auto pr-1">
          {todayTeachingPlan.slice(0, 12).map((item) => {
            const stu = students.find((s) => s.id === item.studentId);
            if (!stu) return null;
            return (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl border border-surface-border bg-surface-bg/70 hover:border-primary/40 transition-all flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => setSelectedStudent(stu)}
                      className="text-xs font-bold text-navy hover:text-primary text-left truncate"
                    >
                      {stu.name} ({stu.grade})
                    </button>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-primary-mint text-primary flex-shrink-0">
                      {item.subject}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1.5 leading-snug">{item.topic}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-gray-200/60">
                  <button
                    onClick={() => setSelectedStudent(stu)}
                    className="text-[11px] font-semibold text-primary hover:underline"
                  >
                    Manage Student →
                  </button>
                  <button
                    onClick={() =>
                      toggleSyllabusStatus(
                        item.id,
                        item.status === 'completed' ? 'planned' : 'completed'
                      )
                    }
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border transition-all ${
                      item.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-primary'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    {item.status === 'completed' ? 'Taught' : 'Mark Taught'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Collection Chart & Recent Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Collection Bar Chart */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-navy">Fee Collection Overview</h2>
              <p className="text-xs text-navy-light">
                Expected vs Collected vs Pending tuition fees
              </p>
            </div>

            {/* Time Filter Tabs */}
            <div className="flex p-1 bg-surface-bg border border-gray-200 rounded-xl">
              <button
                onClick={() => setTimeFilter('this_month')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                  timeFilter === 'this_month'
                    ? 'bg-primary text-white shadow-2xs font-bold'
                    : 'text-gray-500 hover:text-navy'
                }`}
              >
                This Month
              </button>
              <button
                onClick={() => setTimeFilter('last_month')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                  timeFilter === 'last_month'
                    ? 'bg-primary text-white shadow-2xs font-bold'
                    : 'text-gray-500 hover:text-navy'
                }`}
              >
                Last Month
              </button>
              <button
                onClick={() => setTimeFilter('last_3_months')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                  timeFilter === 'last_3_months'
                    ? 'bg-primary text-white shadow-2xs font-bold'
                    : 'text-gray-500 hover:text-navy'
                }`}
              >
                Last 3 Months
              </button>
            </div>
          </div>

          <div className="h-64 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(val) => `₹${val / 1000}k`}
                />
                <Tooltip
                  formatter={(val: number) => [formatINR(val), '']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                  iconType="circle"
                />
                <Bar dataKey="Expected" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Collected" fill="#087B61" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Pending" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Transaction Activity */}
        <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h2 className="text-base font-bold text-navy">Recent Payments</h2>
              <button
                onClick={() => setActiveTab('collection')}
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
              >
                View All <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3 mt-4">
              {recentPayments.map((p) => {
                const student = students.find((s) => s.id === p.studentId);
                return (
                  <div
                    key={p.id}
                    className="p-3 bg-surface-bg rounded-2xl border border-surface-border flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center">
                        ₹
                      </div>
                      <div>
                        <p className="text-xs font-bold text-navy">{student?.name || 'Student'}</p>
                        <p className="text-[10px] text-gray-400">
                          {formatDateIndian(p.date)} • {p.paymentMethod}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-extrabold text-emerald-700">+{formatINR(p.amount)}</p>
                      <p className="text-[9px] text-gray-400">{p.receiptNumber}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100">
            <button
              onClick={() => setIsRecordPaymentOpen(true)}
              className="w-full py-2.5 px-3 bg-primary-mint text-primary hover:bg-emerald-200/60 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5"
            >
              <CheckCircle className="w-3.5 h-3.5" /> Record New Fee Receipt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

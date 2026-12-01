import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../utils/finance';
import {
  Download,
  Printer,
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

export const ReportsView: React.FC = () => {
  const { students, invoices, payments, expenses, showToast } = useApp();

  const [activeReportTab, setActiveReportTab] = useState<
    'collection' | 'student_wise' | 'income_expense' | 'overdue'
  >('collection');

  // Monthly Collection Aggregation
  const monthlyStats: Record<string, { expected: number; collected: number; pending: number }> = {};

  invoices.forEach((inv) => {
    if (!monthlyStats[inv.billingMonth]) {
      monthlyStats[inv.billingMonth] = { expected: 0, collected: 0, pending: 0 };
    }
    monthlyStats[inv.billingMonth].expected += inv.finalAmount;
    monthlyStats[inv.billingMonth].collected += inv.paidAmount;
    monthlyStats[inv.billingMonth].pending += inv.balanceDue;
  });

  const collectionReportData = Object.keys(monthlyStats).map((month) => ({
    month,
    Expected: monthlyStats[month].expected,
    Collected: monthlyStats[month].collected,
    Pending: monthlyStats[month].pending,
    Rate: monthlyStats[month].expected > 0 ? Math.round((monthlyStats[month].collected / monthlyStats[month].expected) * 100) : 0,
  }));

  // Student-wise summary
  const studentReportData = students.map((s) => {
    const sInvoices = invoices.filter((i) => i.studentId === s.id);
    const sPayments = payments.filter((p) => p.studentId === s.id);
    const charged = sInvoices.reduce((sum, i) => sum + i.finalAmount, 0);
    const paid = sPayments.reduce((sum, p) => sum + p.amount, 0);
    const pending = sInvoices.reduce((sum, i) => sum + i.balanceDue, 0);

    return {
      id: s.id,
      name: s.name,
      grade: s.grade,
      parent: s.parentName,
      phone: s.phone,
      monthlyFee: s.monthlyFee,
      totalCharged: charged,
      totalPaid: paid,
      pendingBalance: pending,
      status: pending === 0 ? 'Clear' : 'Pending',
    };
  });

  // Income vs Expenses
  const totalIncome = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netSurplus = totalIncome - totalExpenses;

  // CSV Export Function
  const handleExportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';

    if (activeReportTab === 'student_wise') {
      csvContent += 'Student Name,Grade,Parent Name,Phone,Monthly Fee,Total Charged,Total Paid,Balance Due,Status\n';
      studentReportData.forEach((row) => {
        csvContent += `"${row.name}","${row.grade}","${row.parent}","${row.phone}",${row.monthlyFee},${row.totalCharged},${row.totalPaid},${row.pendingBalance},"${row.status}"\n`;
      });
    } else {
      csvContent += 'Billing Month,Expected Fees,Collected Fees,Pending Fees,Collection Rate\n';
      collectionReportData.forEach((row) => {
        csvContent += `"${row.month}",${row.Expected},${row.Collected},${row.Pending},"${row.Rate}%"\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Teachflow_${activeReportTab}_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('Report CSV exported successfully!', 'success');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-fade-in print:space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">
            Financial Reports & Analytics
          </h1>
          <p className="text-xs text-navy-light mt-0.5">
            Audit-grade summaries of fee collections, student ledgers, and operating cash surplus
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 text-xs font-bold text-navy bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-all shadow-soft flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-primary" /> Export CSV
          </button>
          <button
            onClick={handlePrint}
            className="px-3.5 py-2 text-xs font-bold text-white bg-primary hover:bg-primary-dark rounded-xl transition-all shadow-soft flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> Print Report
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-surface-border gap-2 overflow-x-auto print:hidden">
        <button
          onClick={() => setActiveReportTab('collection')}
          className={`py-3 px-4 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeReportTab === 'collection'
              ? 'border-primary text-primary'
              : 'border-transparent text-gray-500 hover:text-navy'
          }`}
        >
          Monthly Collection Report
        </button>
        <button
          onClick={() => setActiveReportTab('student_wise')}
          className={`py-3 px-4 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeReportTab === 'student_wise'
              ? 'border-primary text-primary'
              : 'border-transparent text-gray-500 hover:text-navy'
          }`}
        >
          Student-Wise Ledger
        </button>
        <button
          onClick={() => setActiveReportTab('income_expense')}
          className={`py-3 px-4 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeReportTab === 'income_expense'
              ? 'border-primary text-primary'
              : 'border-transparent text-gray-500 hover:text-navy'
          }`}
        >
          Income vs Expenses (P&L)
        </button>
      </div>

      {/* Monthly Collection Report Tab */}
      {activeReportTab === 'collection' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
            <h2 className="text-base font-bold text-navy">Monthly Collection Performance</h2>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={collectionReportData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(val) => `₹${val / 1000}k`} />
                  <Tooltip formatter={(val: number) => [formatINR(val), '']} />
                  <Legend />
                  <Bar dataKey="Expected" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Collected" fill="#087B61" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Pending" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
            <h2 className="text-base font-bold text-navy">Monthly Breakdown Table</h2>
            <div className="overflow-x-auto border border-surface-border rounded-2xl">
              <table className="w-full text-left text-xs text-navy">
                <thead className="bg-[#F8FAFC] border-b border-surface-border font-bold uppercase tracking-wider text-gray-400">
                  <tr>
                    <th className="py-3 px-4">Billing Month</th>
                    <th className="py-3 px-4 text-right">Expected (₹)</th>
                    <th className="py-3 px-4 text-right">Collected (₹)</th>
                    <th className="py-3 px-4 text-right">Pending (₹)</th>
                    <th className="py-3 px-4 text-center">Recovery Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {collectionReportData.map((row) => (
                    <tr key={row.month} className="hover:bg-emerald-50/20">
                      <td className="py-3 px-4 font-bold text-navy">{row.month}</td>
                      <td className="py-3 px-4 text-right">{formatINR(row.Expected)}</td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-700">
                        {formatINR(row.Collected)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-amber-600">
                        {formatINR(row.Pending)}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-primary">{row.Rate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Student-Wise Ledger Tab */}
      {activeReportTab === 'student_wise' && (
        <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
          <h2 className="text-base font-bold text-navy">Student Account Statement & Balances</h2>
          <div className="overflow-x-auto border border-surface-border rounded-2xl">
            <table className="w-full text-left text-xs text-navy">
              <thead className="bg-[#F8FAFC] border-b border-surface-border font-bold uppercase tracking-wider text-gray-400">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Class</th>
                  <th className="py-3 px-4">Parent</th>
                  <th className="py-3 px-4 text-right">Monthly Fee</th>
                  <th className="py-3 px-4 text-right">Total Charged</th>
                  <th className="py-3 px-4 text-right">Total Paid</th>
                  <th className="py-3 px-4 text-right">Balance Due</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {studentReportData.map((s) => (
                  <tr key={s.id} className="hover:bg-emerald-50/20">
                    <td className="py-3 px-4 font-bold text-navy">{s.name}</td>
                    <td className="py-3 px-4 text-gray-600">{s.grade}</td>
                    <td className="py-3 px-4 text-gray-600">
                      {s.parent} ({s.phone})
                    </td>
                    <td className="py-3 px-4 text-right">{formatINR(s.monthlyFee)}</td>
                    <td className="py-3 px-4 text-right">{formatINR(s.totalCharged)}</td>
                    <td className="py-3 px-4 text-right font-semibold text-emerald-700">
                      {formatINR(s.totalPaid)}
                    </td>
                    <td className="py-3 px-4 text-right font-extrabold text-red-600">
                      {formatINR(s.pendingBalance)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                          s.status === 'Clear'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Income vs Expenses Tab */}
      {activeReportTab === 'income_expense' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 bg-white rounded-2xl border border-surface-border shadow-soft">
              <span className="text-xs font-semibold text-emerald-700">Total Tuition Revenue</span>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">{formatINR(totalIncome)}</p>
              <span className="text-[10px] text-gray-400">All student receipts</span>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-surface-border shadow-soft">
              <span className="text-xs font-semibold text-amber-600">Operating Expenses</span>
              <p className="text-2xl font-extrabold text-amber-600 mt-1">{formatINR(totalExpenses)}</p>
              <span className="text-[10px] text-gray-400">Rent, salary, bills & materials</span>
            </div>

            <div className="p-5 bg-gradient-to-br from-primary to-primary-dark text-white rounded-2xl shadow-soft">
              <span className="text-xs font-semibold text-emerald-100">Net Operating Surplus</span>
              <p className="text-2xl font-extrabold mt-1">{formatINR(netSurplus)}</p>
              <span className="text-[10px] text-emerald-200">Retained tuition earnings</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

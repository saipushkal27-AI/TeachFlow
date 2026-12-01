import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatINR, getCollectionStats } from '../utils/finance';
import { formatDateIndian, getCurrentBillingMonth, getBillingMonthsList } from '../utils/date';
import {
  CheckCircle2,
  Search,
  Plus,
  Receipt,
  Clock,
  XCircle,
} from 'lucide-react';

export const FeeCollectionView: React.FC = () => {
  const {
    students,
    invoices,
    payments,
    paymentClaims,
    approvePaymentClaim,
    rejectPaymentClaim,
    setIsRecordPaymentOpen,
    setPaymentPrefill,
    setPreviewInvoice,
  } = useApp();

  const pendingClaims = paymentClaims.filter((c) => c.status === 'pending');

  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentBillingMonth());
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const months = ['all', ...getBillingMonthsList()];
  const stats = getCollectionStats(invoices, selectedMonth === 'all' ? undefined : selectedMonth);

  // Filter payments
  const filteredPayments = payments.filter((p) => {
    const student = students.find((s) => s.id === p.studentId);
    const matchesSearch =
      (student && student.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      p.receiptNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.reference && p.reference.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    if (methodFilter !== 'all' && p.paymentMethod !== methodFilter) return false;

    return true;
  });

  // Pending invoices that need collection
  const pendingInvoices = invoices.filter((inv) => {
    if (inv.balanceDue <= 0) return false;
    if (selectedMonth !== 'all' && inv.billingMonth !== selectedMonth) return false;
    return true;
  });

  const handleRecordCustomPay = (invoiceId: string, studentId: string) => {
    setPaymentPrefill({ invoiceId, studentId });
    setIsRecordPaymentOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">
            Fee Collection & Receipts
          </h1>
          <p className="text-xs text-navy-light mt-0.5">
            Monitor real-time fee recovery, collection rates, and maintain your official audit receipt ledger
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Month Filter */}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 text-xs font-bold border border-gray-200 rounded-xl bg-white text-navy focus:outline-none focus:border-primary shadow-soft"
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {m === 'all' ? 'All Billing Months' : m}
              </option>
            ))}
          </select>

          <button
            onClick={() => setIsRecordPaymentOpen(true)}
            className="px-4 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-soft flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Record Payment
          </button>
        </div>
      </div>

      {/* Collection Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-surface-border shadow-soft">
          <span className="text-[11px] font-semibold text-gray-500">Expected Total</span>
          <p className="text-xl font-extrabold text-navy mt-1">{formatINR(stats.expectedFees)}</p>
          <span className="text-[10px] text-gray-400">Total fee commitments</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-surface-border shadow-soft">
          <span className="text-[11px] font-semibold text-emerald-700">Collected Fees</span>
          <p className="text-xl font-extrabold text-emerald-700 mt-1">{formatINR(stats.collectedFees)}</p>
          <span className="text-[10px] text-emerald-600 font-medium">In bank & hand</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-surface-border shadow-soft">
          <span className="text-[11px] font-semibold text-amber-600">Pending Fees</span>
          <p className="text-xl font-extrabold text-amber-600 mt-1">{formatINR(stats.pendingFees)}</p>
          <span className="text-[10px] text-gray-400">Awaiting clearance</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-surface-border shadow-soft">
          <span className="text-[11px] font-semibold text-red-600">Overdue Fees</span>
          <p className="text-xl font-extrabold text-red-600 mt-1">{formatINR(stats.overdueFees)}</p>
          <span className="text-[10px] text-red-500 font-medium">Past due date</span>
        </div>

        <div className="p-4 bg-gradient-to-br from-primary to-primary-dark text-white rounded-2xl shadow-soft">
          <span className="text-[11px] font-semibold text-emerald-100">Recovery Rate</span>
          <p className="text-2xl font-extrabold mt-1">{stats.collectionRate}%</p>
          {/* Progress bar */}
          <div className="w-full bg-white/20 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-emerald-300 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, stats.collectionRate)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Pending Student Payment Claims (Tutor Verification Queue) */}
      {pendingClaims.length > 0 && (
        <div className="bg-white rounded-3xl border border-amber-200 p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-amber-100">
            <div>
              <h2 className="text-base font-bold text-navy flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>Pending Student Payment Claims</span>
                <span className="px-2 py-0.5 text-xs font-extrabold bg-amber-100 text-amber-800 rounded-full">
                  {pendingClaims.length} To Verify
                </span>
              </h2>
              <p className="text-xs text-navy-light mt-0.5">
                Review student-submitted UPI/bank references before issuing official fee receipts
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingClaims.map((claim) => {
              const student = students.find((s) => s.id === claim.studentId);
              const inv = invoices.find((i) => i.id === claim.invoiceId);
              return (
                <div
                  key={claim.id}
                  className="p-4 rounded-2xl border border-amber-200 bg-amber-50/40 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-navy">{student?.name || 'Student'}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 uppercase">
                        {claim.paymentMethod}
                      </span>
                    </div>
                    <p className="text-lg font-extrabold text-primary">{formatINR(claim.amount)}</p>
                    <p className="text-[11px] text-gray-600 font-mono">
                      {inv?.invoiceNumber || claim.invoiceId} • Ref: {claim.reference}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-amber-100">
                    <button
                      onClick={() => approvePaymentClaim(claim.id)}
                      className="flex-1 py-1.5 px-2.5 bg-primary hover:bg-primary-dark text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verify & Issue Receipt
                    </button>
                    <button
                      onClick={() => rejectPaymentClaim(claim.id)}
                      className="py-1.5 px-2.5 bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1"
                      title="Reject payment claim"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pending Fee Invoices Section */}
      {pendingInvoices.length > 0 && (
        <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h2 className="text-base font-bold text-navy flex items-center gap-2">
                <span>Invoices Requiring Collection</span>
                <span className="px-2 py-0.5 text-xs font-extrabold bg-amber-100 text-amber-800 rounded-full">
                  {pendingInvoices.length} Pending
                </span>
              </h2>
              <p className="text-xs text-navy-light mt-0.5">
                Students with outstanding balances in {selectedMonth}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingInvoices.map((inv) => {
              const student = students.find((s) => s.id === inv.studentId);
              const isOverdue = inv.status === 'overdue' || new Date(inv.dueDate) < new Date();

              return (
                <div
                  key={inv.id}
                  className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                    isOverdue ? 'bg-red-50/30 border-red-200' : 'bg-surface-bg border-gray-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-navy">{student?.name}</span>
                      <span
                        className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase ${
                          isOverdue ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isOverdue ? 'Overdue' : 'Pending'}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      {student?.grade} • Parent: {student?.parentName} ({student?.phone})
                    </p>
                    <div className="mt-2 text-xs flex justify-between font-semibold">
                      <span className="text-gray-500">Balance Due:</span>
                      <span className="text-sm font-extrabold text-red-600">
                        {formatINR(inv.balanceDue)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-gray-200 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setPreviewInvoice(inv)}
                      className="px-2.5 py-1 text-[11px] font-semibold text-gray-600 hover:text-navy bg-white border border-gray-200 rounded-lg"
                    >
                      View Invoice
                    </button>
                    <button
                      onClick={() => handleRecordCustomPay(inv.id, inv.studentId)}
                      className="px-3 py-1 text-xs font-bold text-white bg-primary hover:bg-primary-dark rounded-lg shadow-2xs"
                    >
                      Record Pay
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Payment Receipts Ledger Table */}
      <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-navy flex items-center gap-2">
              <Receipt className="w-4 h-4 text-primary" /> Official Payment Ledger
            </h2>
            <p className="text-xs text-navy-light mt-0.5">
              Verified receipts issued to parents with reference numbers
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-48 sm:w-60">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search receipt / student..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary bg-surface-bg/50"
              />
            </div>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-gray-200 rounded-xl bg-white font-medium text-navy"
            >
              <option value="all">All Methods</option>
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Card">Card</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto border border-surface-border rounded-2xl">
          <table className="w-full text-left text-xs text-navy">
            <thead className="bg-[#F8FAFC] border-b border-surface-border font-bold uppercase tracking-wider text-gray-400">
              <tr>
                <th className="py-3 px-4">Receipt No</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Reference / UTR</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-400 text-xs">
                    No payment records matching the selected filters.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => {
                  const student = students.find((s) => s.id === p.studentId);
                  return (
                    <tr key={p.id} className="hover:bg-emerald-50/30 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-navy">{p.receiptNumber}</td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-navy">{student?.name || 'Student'}</p>
                        <p className="text-[10px] text-gray-500">{student?.grade}</p>
                      </td>
                      <td className="py-3 px-4 text-gray-600">{formatDateIndian(p.date)}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-emerald-100 text-emerald-800">
                          {p.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-gray-500">
                        {p.reference || '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold text-emerald-700 text-sm">
                        +{formatINR(p.amount)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Cleared
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

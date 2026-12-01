import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Invoice } from '../types';
import { formatINR } from '../utils/finance';
import { formatDateIndian, getCurrentBillingMonth, getBillingMonthsList } from '../utils/date';
import {
  Plus,
  Zap,
  Search,
  Eye,
  Trash2,
  Share2,
} from 'lucide-react';
import { CreateInvoiceModal } from '../components/modals/CreateInvoiceModal';
import { InvoicePreviewModal } from '../components/modals/InvoicePreviewModal';

export const InvoicesView: React.FC = () => {
  const {
    invoices,
    students,
    deleteInvoice,
    batchGenerateMonthlyInvoices,
    setIsCreateInvoiceOpen,
    setPreviewInvoice,
    setIsWhatsAppModalOpen,
    setWhatsAppPrefill,
    setIsRecordPaymentOpen,
    setPaymentPrefill,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [batchMonth, setBatchMonth] = useState<string>(getCurrentBillingMonth());
  const [isBatchConfirmOpen, setIsBatchConfirmOpen] = useState<boolean>(false);

  const months = ['all', ...getBillingMonthsList()];

  const filteredInvoices = invoices.filter((inv) => {
    const student = students.find((s) => s.id === inv.studentId);
    const matchesSearch =
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (student && student.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (student && student.parentName.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    if (monthFilter !== 'all' && inv.billingMonth !== monthFilter) return false;

    if (statusFilter !== 'all') {
      const todayStr = new Date().toISOString().split('T')[0];
      if (statusFilter === 'overdue') {
        if (!(inv.status === 'overdue' || (inv.balanceDue > 0 && inv.dueDate < todayStr))) {
          return false;
        }
      } else if (inv.status !== statusFilter) {
        return false;
      }
    }

    return true;
  });

  const handleBatchGenerate = () => {
    batchGenerateMonthlyInvoices(batchMonth);
    setIsBatchConfirmOpen(false);
  };

  const handleShare = (inv: Invoice) => {
    const student = students.find((s) => s.id === inv.studentId);
    if (student) {
      setWhatsAppPrefill({ student, invoice: inv });
      setIsWhatsAppModalOpen(true);
    }
  };

  const handleRecordPayment = (inv: Invoice) => {
    setPaymentPrefill({ invoiceId: inv.id, studentId: inv.studentId });
    setIsRecordPaymentOpen(true);
  };

  const getStatusBadge = (inv: Invoice) => {
    const isOverdue = inv.status === 'overdue' || (inv.balanceDue > 0 && new Date(inv.dueDate) < new Date());
    if (inv.status === 'paid') {
      return (
        <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800 uppercase tracking-wide">
          Paid Full
        </span>
      );
    }
    if (inv.status === 'partially_paid') {
      return (
        <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-800 uppercase tracking-wide">
          Partially Paid
        </span>
      );
    }
    if (isOverdue) {
      return (
        <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-red-100 text-red-800 uppercase tracking-wide">
          Overdue
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-blue-100 text-blue-800 uppercase tracking-wide">
        Unpaid
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">
            Fee Invoices & Billing
          </h1>
          <p className="text-xs text-navy-light mt-0.5">
            Issue monthly invoices, auto-generate batch bills for all active students, and prevent duplicate billing
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Batch Generate Button */}
          <button
            onClick={() => setIsBatchConfirmOpen(true)}
            className="px-3.5 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-primary border border-emerald-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs"
          >
            <Zap className="w-4 h-4 text-primary" />
            <span>Batch Monthly Billing</span>
          </button>

          {/* New Invoice Button */}
          <button
            onClick={() => setIsCreateInvoiceOpen(true)}
            className="px-4 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-soft flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Create Invoice
          </button>
        </div>
      </div>

      {/* Batch Generation Modal Dialog */}
      {isBatchConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl p-6 shadow-elevated max-w-md w-full border border-surface-border space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-mint text-primary flex items-center justify-center font-bold">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-navy">Generate Batch Monthly Invoices</h3>
                <p className="text-xs text-navy-light">
                  Instantly bills all {students.filter((s) => s.active).length} active students
                </p>
              </div>
            </div>

            <div className="space-y-2 py-2">
              <label className="block text-xs font-semibold text-navy">
                Select Billing Month:
              </label>
              <select
                value={batchMonth}
                onChange={(e) => setBatchMonth(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white font-medium"
              >
                {getBillingMonthsList().map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-gray-500 pt-1">
                🛡️ <strong>Safety check:</strong> Any student who already has an invoice for {batchMonth} will be safely skipped to avoid double-charging.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
              <button
                onClick={() => setIsBatchConfirmOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-500 hover:text-navy rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleBatchGenerate}
                className="px-4 py-2 text-xs font-bold text-white bg-primary hover:bg-primary-dark rounded-xl shadow-soft"
              >
                Generate for All Active Students
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="p-4 bg-white rounded-2xl border border-surface-border shadow-soft flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search invoice number or student..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary bg-surface-bg/50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Month */}
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white text-navy font-medium"
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {m === 'all' ? 'All Months' : m}
              </option>
            ))}
          </select>

          {/* Status */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white text-navy font-medium"
          >
            <option value="all">All Statuses</option>
            <option value="unpaid">Unpaid Only</option>
            <option value="partially_paid">Partially Paid</option>
            <option value="paid">Fully Paid</option>
            <option value="overdue">Overdue Invoices</option>
          </select>

          <span className="text-xs text-gray-400 font-semibold pl-2">
            Showing {filteredInvoices.length} invoices
          </span>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-3xl border border-surface-border shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-navy">
            <thead className="bg-[#F8FAFC] border-b border-surface-border font-bold uppercase tracking-wider text-gray-400">
              <tr>
                <th className="py-3.5 px-4">Invoice #</th>
                <th className="py-3.5 px-4">Student</th>
                <th className="py-3.5 px-4">Billing Month</th>
                <th className="py-3.5 px-4">Due Date</th>
                <th className="py-3.5 px-4 text-right">Total Amount</th>
                <th className="py-3.5 px-4 text-right">Balance Due</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Reminders</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-gray-400 text-xs">
                    No invoices found matching current search/filters.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const student = students.find((s) => s.id === inv.studentId);
                  const isOverdue = inv.balanceDue > 0 && new Date(inv.dueDate) < new Date();

                  return (
                    <tr
                      key={inv.id}
                      className="hover:bg-emerald-50/25 transition-colors group cursor-pointer"
                      onClick={() => setPreviewInvoice(inv)}
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-navy">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-navy group-hover:text-primary transition-colors">
                          {student?.name || 'Student'}
                        </p>
                        <p className="text-[10px] text-gray-500">
                          {student?.grade} • {student?.phone}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-gray-600 font-medium">{inv.billingMonth}</td>
                      <td className="py-3.5 px-4">
                        <span className={isOverdue ? 'text-red-600 font-bold' : 'text-gray-600'}>
                          {formatDateIndian(inv.dueDate)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-navy">
                        {formatINR(inv.finalAmount)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={`font-extrabold ${
                            inv.balanceDue > 0 ? 'text-red-600' : 'text-emerald-700'
                          }`}
                        >
                          {formatINR(inv.balanceDue)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">{getStatusBadge(inv)}</td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="text-[11px] text-gray-500">
                          {inv.reminderSentCount > 0 ? (
                            <span className="font-bold text-[#25D366]">
                              {inv.reminderSentCount} sent
                            </span>
                          ) : (
                            'None'
                          )}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setPreviewInvoice(inv)}
                            className="p-1.5 text-gray-500 hover:text-navy hover:bg-gray-100 rounded-lg transition-all"
                            title="Print / View Invoice"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleShare(inv)}
                            className="p-1.5 text-gray-500 hover:text-[#25D366] hover:bg-emerald-50 rounded-lg transition-all"
                            title="Share on WhatsApp"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                          {inv.balanceDue > 0 && (
                            <button
                              onClick={() => handleRecordPayment(inv)}
                              className="px-2 py-1 text-[11px] font-bold text-white bg-primary hover:bg-primary-dark rounded-lg transition-all"
                              title="Record Payment"
                            >
                              Pay
                            </button>
                          )}
                          <button
                            onClick={() => deleteInvoice(inv.id)}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            title="Delete Invoice"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <CreateInvoiceModal />
      <InvoicePreviewModal />
    </div>
  );
};

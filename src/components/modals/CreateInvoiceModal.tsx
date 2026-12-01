import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { getBillingMonthsList, getCurrentBillingMonth } from '../../utils/date';
import { formatINR } from '../../utils/finance';
import { X, FileText, Calendar, AlertCircle } from 'lucide-react';

export const CreateInvoiceModal: React.FC = () => {
  const {
    isCreateInvoiceOpen,
    setIsCreateInvoiceOpen,
    students,
    invoices,
    createInvoice,
    showToast,
  } = useApp();

  const [studentId, setStudentId] = useState('');
  const [billingMonth, setBillingMonth] = useState(getCurrentBillingMonth());
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [tuitionFee, setTuitionFee] = useState('2500');
  const [additionalCharges, setAdditionalCharges] = useState('0');
  const [discount, setDiscount] = useState('0');
  const [notes, setNotes] = useState('');

  const months = getBillingMonthsList();

  // Update default tuition fee and due date when student selection changes
  useEffect(() => {
    if (studentId) {
      const student = students.find((s) => s.id === studentId);
      if (student) {
        setTuitionFee(String(student.monthlyFee));
        // calculate default due date
        const today = new Date();
        const dueDay = Math.min(student.feeDueDay || 5, 28);
        const calcDueDate = new Date(today.getFullYear(), today.getMonth(), dueDay);
        // If due date has already passed for this month, move to next or keep as planned
        setDueDate(calcDueDate.toISOString().split('T')[0]);
      }
    } else if (students.length > 0) {
      setStudentId(students[0].id);
    }
  }, [studentId, students]);

  if (!isCreateInvoiceOpen) return null;

  const feeNum = Number(tuitionFee) || 0;
  const extraNum = Number(additionalCharges) || 0;
  const discountNum = Number(discount) || 0;
  const finalAmount = Math.max(0, feeNum + extraNum - discountNum);

  // Check duplicate warning
  const isDuplicate = invoices.some(
    (inv) => inv.studentId === studentId && inv.billingMonth.toLowerCase() === billingMonth.toLowerCase()
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) {
      showToast('Please select a student.', 'error');
      return;
    }

    if (feeNum <= 0) {
      showToast('Tuition fee must be greater than 0.', 'error');
      return;
    }

    const created = await createInvoice({
      studentId,
      billingMonth,
      issueDate,
      dueDate,
      tuitionFee: feeNum,
      additionalCharges: extraNum,
      discount: discountNum,
      notes: notes.trim() || undefined,
    });

    if (created) {
      setIsCreateInvoiceOpen(false);
      setAdditionalCharges('0');
      setDiscount('0');
      setNotes('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-elevated w-full max-w-lg overflow-hidden border border-surface-border max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-surface-border bg-gradient-to-r from-primary/10 via-primary/5 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-navy">Generate Fee Invoice</h2>
              <p className="text-xs text-navy-light">
                Create an itemized fee statement with auto balance tracking
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsCreateInvoiceOpen(false)}
            className="p-2 text-gray-400 hover:text-navy rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          {/* Duplicate alert if exists */}
          {isDuplicate && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-800">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong>Notice:</strong> An invoice for this student for <strong>{billingMonth}</strong> already exists. Duplicate creation is blocked. Please select another month or student.
              </div>
            </div>
          )}

          {/* Student */}
          <div>
            <label className="block text-xs font-semibold text-navy mb-1.5">
              Select Student *
            </label>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary bg-white"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.grade}) • Base Monthly: {formatINR(s.monthlyFee)}
                </option>
              ))}
            </select>
          </div>

          {/* Billing Month */}
          <div>
            <label className="block text-xs font-semibold text-navy mb-1.5">
              Billing Month *
            </label>
            <select
              value={billingMonth}
              onChange={(e) => setBillingMonth(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary bg-white"
            >
              {months.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Issue Date *
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="date"
                  required
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Fee Due Date *
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          </div>

          {/* Fee Calculation Fields */}
          <div className="p-4 bg-surface-bg rounded-xl border border-surface-border space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-navy-light">
              Fee Breakdown & Charges
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-navy mb-1">
                  Tuition Fee (₹)
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={tuitionFee}
                  onChange={(e) => setTuitionFee(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-primary bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-navy mb-1">
                  Additional Charges (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={additionalCharges}
                  onChange={(e) => setAdditionalCharges(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-primary bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-navy mb-1">
                  Discount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-primary bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-gray-200 text-sm font-bold text-navy">
              <span>Final Invoice Total:</span>
              <span className="text-base text-primary font-extrabold">{formatINR(finalAmount)}</span>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-navy mb-1.5">
              Invoice Note / Description
            </label>
            <input
              type="text"
              placeholder="e.g. Regular monthly tuition + Class 10 mock test series booklet"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-border">
            <button
              type="button"
              onClick={() => setIsCreateInvoiceOpen(false)}
              className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-navy hover:bg-gray-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isDuplicate || finalAmount <= 0}
              className="px-5 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-sm transition-all flex items-center gap-2"
            >
              <FileText className="w-4 h-4" /> Create Invoice ({formatINR(finalAmount)})
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { PaymentMethod } from '../../types';
import { formatINR } from '../../utils/finance';
import { X, CheckCircle, IndianRupee, Calendar, Hash } from 'lucide-react';
import confetti from 'canvas-confetti';

export const RecordPaymentModal: React.FC = () => {
  const {
    isRecordPaymentOpen,
    setIsRecordPaymentOpen,
    paymentPrefill,
    setPaymentPrefill,
    students,
    invoices,
    recordPayment,
    showToast,
  } = useApp();

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');

  // Handle prefill if opened from invoice or student action
  useEffect(() => {
    if (isRecordPaymentOpen) {
      if (paymentPrefill) {
        if (paymentPrefill.studentId) setSelectedStudentId(paymentPrefill.studentId);
        if (paymentPrefill.invoiceId) {
          setSelectedInvoiceId(paymentPrefill.invoiceId);
          const targetInv = invoices.find((i) => i.id === paymentPrefill.invoiceId);
          if (targetInv) {
            setSelectedStudentId(targetInv.studentId);
            setAmount(String(targetInv.balanceDue));
          }
        } else if (paymentPrefill.amount) {
          setAmount(String(paymentPrefill.amount));
        }
      } else {
        // Default to first student with pending fee
        const studentWithPending = students.find((s) => {
          return invoices.some((inv) => inv.studentId === s.id && inv.balanceDue > 0);
        });
        if (studentWithPending) {
          setSelectedStudentId(studentWithPending.id);
        } else if (students.length > 0) {
          setSelectedStudentId(students[0].id);
        }
      }
    }
  }, [isRecordPaymentOpen, paymentPrefill, students, invoices]);

  // When student changes, adjust available invoices
  const studentInvoices = invoices.filter((i) => i.studentId === selectedStudentId && i.balanceDue > 0);
  const selectedInvoice = invoices.find((i) => i.id === selectedInvoiceId);

  useEffect(() => {
    if (selectedStudentId) {
      const pendingInvs = invoices.filter((i) => i.studentId === selectedStudentId && i.balanceDue > 0);
      if (pendingInvs.length > 0 && (!selectedInvoiceId || !pendingInvs.some((i) => i.id === selectedInvoiceId))) {
        setSelectedInvoiceId(pendingInvs[0].id);
        setAmount(String(pendingInvs[0].balanceDue));
      } else if (pendingInvs.length === 0) {
        setSelectedInvoiceId('');
        setAmount('0');
      }
    }
  }, [selectedStudentId, invoices]);

  if (!isRecordPaymentOpen) return null;

  const handleInvoiceChange = (invId: string) => {
    setSelectedInvoiceId(invId);
    const inv = invoices.find((i) => i.id === invId);
    if (inv) {
      setAmount(String(inv.balanceDue));
    }
  };

  const handleClose = () => {
    setIsRecordPaymentOpen(false);
    setPaymentPrefill(null);
    setReference('');
    setNotes('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payAmount = Number(amount);

    if (!selectedStudentId) {
      showToast('Please select a student.', 'error');
      return;
    }

    if (!selectedInvoiceId) {
      showToast('No outstanding invoice selected.', 'error');
      return;
    }

    if (!payAmount || payAmount <= 0) {
      showToast('Payment amount must be greater than 0.', 'error');
      return;
    }

    if (selectedInvoice && payAmount > selectedInvoice.balanceDue) {
      showToast(
        `Payment cannot exceed outstanding balance of ${formatINR(selectedInvoice.balanceDue)}`,
        'error'
      );
      return;
    }

    recordPayment({
      invoiceId: selectedInvoiceId,
      studentId: selectedStudentId,
      amount: payAmount,
      date,
      paymentMethod,
      reference: reference.trim() || undefined,
      notes: notes.trim() || undefined,
    });

    // Check if full payment settled
    if (selectedInvoice && payAmount === selectedInvoice.balanceDue) {
      try {
        confetti({
          particleCount: 60,
          spread: 60,
          origin: { y: 0.7 },
        });
      } catch (err) {
        // ignore
      }
    }

    handleClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-elevated w-full max-w-lg overflow-hidden border border-surface-border">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-surface-border bg-gradient-to-r from-primary/10 via-primary/5 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-navy">Record Tuition Payment</h2>
              <p className="text-xs text-navy-light">
                Updates invoice balance, student ledger, and cash records instantly
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 text-gray-400 hover:text-navy rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Student selection */}
          <div>
            <label className="block text-xs font-semibold text-navy mb-1.5">
              Select Student *
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary bg-white"
            >
              {students.map((s) => {
                const pending = invoices
                  .filter((inv) => inv.studentId === s.id)
                  .reduce((sum, inv) => sum + inv.balanceDue, 0);
                return (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.grade}) {pending > 0 ? `• Due: ${formatINR(pending)}` : '• Paid Up'}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Outstanding Invoice Selection */}
          <div>
            <label className="block text-xs font-semibold text-navy mb-1.5">
              Target Invoice *
            </label>
            {studentInvoices.length > 0 ? (
              <select
                value={selectedInvoiceId}
                onChange={(e) => handleInvoiceChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary bg-white"
              >
                {studentInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} — {inv.billingMonth} (Balance Due: {formatINR(inv.balanceDue)})
                  </option>
                ))}
              </select>
            ) : (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800">
                🎉 This student has no pending fee invoices!
              </div>
            )}
          </div>

          {/* Amount and Settlement Helpers */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-navy">
                Amount Received (₹) *
              </label>
              {selectedInvoice && (
                <span className="text-xs text-navy-light">
                  Max Due: <strong className="text-primary">{formatINR(selectedInvoice.balanceDue)}</strong>
                </span>
              )}
            </div>
            <div className="relative">
              <IndianRupee className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input
                type="number"
                required
                min="1"
                max={selectedInvoice?.balanceDue}
                placeholder="Amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-9 pr-24 py-2.5 text-base font-bold text-navy border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
              {selectedInvoice && (
                <button
                  type="button"
                  onClick={() => setAmount(String(selectedInvoice.balanceDue))}
                  className="absolute right-2 top-2 px-2.5 py-1 text-xs font-semibold text-primary bg-primary-mint rounded-lg hover:bg-emerald-200 transition-colors"
                >
                  Pay Full
                </button>
              )}
            </div>
          </div>

          {/* Date & Payment Method */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Payment Date *
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Payment Method *
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary bg-white"
              >
                <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                <option value="Cash">Cash in Hand</option>
                <option value="Bank Transfer">Bank Transfer (NEFT / IMPS)</option>
                <option value="Card">Debit / Credit Card</option>
                <option value="Other">Cheque / Other</option>
              </select>
            </div>
          </div>

          {/* Reference ID */}
          <div>
            <label className="block text-xs font-semibold text-navy mb-1.5">
              Reference / Transaction ID (Optional)
            </label>
            <div className="relative">
              <Hash className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="e.g. UPI Ref / 12-digit UTR / Cheque No"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy mb-1.5">
              Receipt Note (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Cleared November tuition fee, partial balance remaining"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-border">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-navy hover:bg-gray-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedInvoiceId || Number(amount) <= 0}
              className="px-5 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-sm transition-all flex items-center gap-2"
            >
              <CheckCircle className="w-4 h-4" /> Record ₹{amount || 0}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

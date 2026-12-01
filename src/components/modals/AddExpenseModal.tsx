import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Expense, ExpenseCategory, PaymentMethod } from '../../types';
import { X, IndianRupee, Calendar, RefreshCw } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  expenseToEdit?: Expense | null;
}

export const AddExpenseModal: React.FC<Props> = ({ isOpen, onClose, expenseToEdit }) => {
  const { addExpense, updateExpense } = useApp();

  const [name, setName] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Classroom Rent');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'pending'>('paid');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrencePeriod, setRecurrencePeriod] = useState<'monthly' | 'quarterly' | 'annual'>('monthly');
  const [notes, setNotes] = useState('');

  const categories: ExpenseCategory[] = [
    'Classroom Rent',
    'Electricity',
    'Internet',
    'Books',
    'Study Materials',
    'Printing',
    'Stationery',
    'Equipment',
    'Travel',
    'Assistant Salary',
    'Other',
  ];

  useEffect(() => {
    if (expenseToEdit) {
      setName(expenseToEdit.name);
      setCategory(expenseToEdit.category);
      setAmount(String(expenseToEdit.amount));
      setDate(expenseToEdit.date);
      setDueDate(expenseToEdit.dueDate || '');
      setPaymentStatus(expenseToEdit.paymentStatus);
      setPaymentMethod(expenseToEdit.paymentMethod || 'UPI');
      setIsRecurring(expenseToEdit.isRecurring);
      setRecurrencePeriod(expenseToEdit.recurrencePeriod || 'monthly');
      setNotes(expenseToEdit.notes || '');
    } else {
      setName('');
      setCategory('Classroom Rent');
      setAmount('');
      setDate(new Date().toISOString().split('T')[0]);
      setDueDate('');
      setPaymentStatus('paid');
      setPaymentMethod('UPI');
      setIsRecurring(false);
      setRecurrencePeriod('monthly');
      setNotes('');
    }
  }, [expenseToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!name.trim() || amt <= 0) return;

    if (expenseToEdit) {
      updateExpense(expenseToEdit.id, {
        name: name.trim(),
        category,
        amount: amt,
        date,
        dueDate: dueDate || undefined,
        paymentStatus,
        paymentMethod: paymentStatus === 'paid' ? paymentMethod : undefined,
        isRecurring,
        recurrencePeriod: isRecurring ? recurrencePeriod : undefined,
        notes: notes.trim() || undefined,
      });
    } else {
      addExpense({
        name: name.trim(),
        category,
        amount: amt,
        date,
        dueDate: dueDate || undefined,
        paymentStatus,
        paymentMethod: paymentStatus === 'paid' ? paymentMethod : undefined,
        isRecurring,
        recurrencePeriod: isRecurring ? recurrencePeriod : undefined,
        notes: notes.trim() || undefined,
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-elevated w-full max-w-lg overflow-hidden border border-surface-border">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-surface-border bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent">
          <div>
            <h2 className="text-xl font-bold text-navy">
              {expenseToEdit ? 'Edit Expense' : 'Add Tuition Expense'}
            </h2>
            <p className="text-xs text-navy-light mt-0.5">
              Record tuition running costs and recurring classroom bills
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-navy rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-navy mb-1.5">
              Expense Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Tuition Classroom Rent, Xerox Exam Sheets"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary bg-white"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Amount (₹) *
              </label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="e.g. 5000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm font-semibold text-navy border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Expense Date *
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
                Payment Status *
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentStatus('paid')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all ${
                    paymentStatus === 'paid'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-sm'
                      : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  ✓ Already Paid
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentStatus('pending')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all ${
                    paymentStatus === 'pending'
                      ? 'bg-amber-50 border-amber-500 text-amber-700 shadow-sm'
                      : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  ⏳ Pending Due
                </button>
              </div>
            </div>
          </div>

          {paymentStatus === 'pending' && (
            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Due Date for Bill Settlement
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>
          )}

          {paymentStatus === 'paid' && (
            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Paid Via
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary bg-white"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Card">Debit/Credit Card</option>
                <option value="Other">Other</option>
              </select>
            </div>
          )}

          {/* Recurring Options */}
          <div className="p-3 bg-surface-bg border border-surface-border rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-primary" />
                <span className="text-xs font-semibold text-navy">Recurring Tuition Bill</span>
              </div>
              <input
                type="checkbox"
                id="isRecurring"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary"
              />
            </div>
            {isRecurring && (
              <div className="pt-2">
                <label className="block text-[11px] text-navy-light mb-1">
                  Bill Repeat Cycle:
                </label>
                <select
                  value={recurrencePeriod}
                  onChange={(e) => setRecurrencePeriod(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg bg-white"
                >
                  <option value="monthly">Every Month (e.g. Rent, Broadband, Salary)</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="annual">Annual</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy mb-1.5">
              Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Paid to landlord Mr. Verma"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-navy hover:bg-gray-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-dark rounded-xl shadow-sm transition-all"
            >
              {expenseToEdit ? 'Save Changes' : 'Record Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

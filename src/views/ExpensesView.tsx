import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Expense } from '../types';
import { formatINR } from '../utils/finance';
import { formatDateIndian } from '../utils/date';
import {
  Plus,
  Search,
  RefreshCw,
  Edit2,
  Trash2,
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { AddExpenseModal } from '../components/modals/AddExpenseModal';

export const ExpensesView: React.FC = () => {
  const {
    expenses,
    deleteExpense,
    markExpensePaid,
    isAddExpenseOpen,
    setIsAddExpenseOpen,
  } = useApp();

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending'>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);

  const categories = [
    'all',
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

  const filteredExpenses = expenses.filter((e) => {
    const matchesSearch =
      e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.category.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;
    if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
    if (statusFilter !== 'all' && e.paymentStatus !== statusFilter) return false;

    return true;
  });

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const paidExpenses = expenses
    .filter((e) => e.paymentStatus === 'paid')
    .reduce((sum, e) => sum + e.amount, 0);
  const pendingExpenses = expenses
    .filter((e) => e.paymentStatus === 'pending')
    .reduce((sum, e) => sum + e.amount, 0);

  // Category breakdown for chart
  const categoryMap: Record<string, number> = {};
  expenses.forEach((e) => {
    categoryMap[e.category] = (categoryMap[e.category] || 0) + e.amount;
  });

  const chartData = Object.keys(categoryMap).map((cat) => ({
    name: cat,
    value: categoryMap[cat],
  }));

  const COLORS = [
    '#087B61',
    '#0A9677',
    '#F59E0B',
    '#EF4444',
    '#3B82F6',
    '#8B5CF6',
    '#EC4899',
    '#10B981',
    '#6366F1',
    '#14B8A6',
    '#F97316',
  ];

  const handleEdit = (expense: Expense) => {
    setExpenseToEdit(expense);
    setIsAddExpenseOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">
            Expense Management
          </h1>
          <p className="text-xs text-navy-light mt-0.5">
            Track classroom rent, test paper printing, electricity bills, and assistant salaries
          </p>
        </div>

        <button
          onClick={() => {
            setExpenseToEdit(null);
            setIsAddExpenseOpen(true);
          }}
          className="px-4 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-soft flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Classroom Expense
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-surface-border shadow-soft">
          <span className="text-xs font-semibold text-gray-500">Total Recorded Expenses</span>
          <p className="text-2xl font-extrabold text-navy mt-1">{formatINR(totalExpenses)}</p>
          <span className="text-[11px] text-gray-400">All classroom operating overheads</span>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-surface-border shadow-soft">
          <span className="text-xs font-semibold text-emerald-700">Paid Out</span>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{formatINR(paidExpenses)}</p>
          <span className="text-[11px] text-emerald-600 font-medium">Cleared bills & materials</span>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-surface-border shadow-soft">
          <span className="text-xs font-semibold text-amber-600">Pending Bills Due</span>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{formatINR(pendingExpenses)}</p>
          <span className="text-[11px] text-amber-600 font-medium">Upcoming rent & utility bills</span>
        </div>
      </div>

      {/* Breakdown Chart & Recurring Overhead Box */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category-wise Pie Chart */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
          <div>
            <h2 className="text-base font-bold text-navy">Expense Breakdown by Category</h2>
            <p className="text-xs text-navy-light">
              Distribution of operating costs across classroom overheads
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {chartData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => [formatINR(value), 'Amount']} />
                <Legend
                  layout="horizontal"
                  verticalAlign="bottom"
                  align="center"
                  wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recurring Bills Alert Card */}
        <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
              <RefreshCw className="w-4 h-4 text-primary" />
              <h2 className="text-base font-bold text-navy">Recurring Commitments</h2>
            </div>

            <div className="space-y-3 mt-4">
              {expenses
                .filter((e) => e.isRecurring)
                .slice(0, 4)
                .map((rec) => (
                  <div
                    key={rec.id}
                    className="p-3 bg-surface-bg rounded-2xl border border-surface-border flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-bold text-navy">{rec.name}</p>
                      <p className="text-[10px] text-gray-500">
                        {rec.recurrencePeriod || 'Monthly'} cycle
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-extrabold text-navy">{formatINR(rec.amount)}</p>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                          rec.paymentStatus === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {rec.paymentStatus}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100">
            <p className="text-xs text-gray-500">
              Recurring bills feed directly into your 30/60/90 day cash forecast.
            </p>
          </div>
        </div>
      </div>

      {/* Filter and Table */}
      <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search expenses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary bg-surface-bg/50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white text-navy font-medium"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'all' ? 'All Categories' : c}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white text-navy font-medium"
            >
              <option value="all">All Payment Statuses</option>
              <option value="paid">Paid Bills</option>
              <option value="pending">Pending Bills</option>
            </select>
          </div>
        </div>

        {/* Expenses Table */}
        <div className="overflow-x-auto border border-surface-border rounded-2xl">
          <table className="w-full text-left text-xs text-navy">
            <thead className="bg-[#F8FAFC] border-b border-surface-border font-bold uppercase tracking-wider text-gray-400">
              <tr>
                <th className="py-3 px-4">Expense Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Cycle</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-gray-400 text-xs">
                    No expense items matching the selected filters.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-emerald-50/25 transition-colors">
                    <td className="py-3 px-4 font-bold text-navy">
                      {exp.name}
                      {exp.notes && (
                        <p className="text-[10px] text-gray-400 font-normal italic mt-0.5">
                          {exp.notes}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 text-[10px] font-semibold rounded-md bg-gray-100 text-gray-700">
                        {exp.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600">{formatDateIndian(exp.date)}</td>
                    <td className="py-3 px-4 text-gray-500">
                      {exp.dueDate ? formatDateIndian(exp.dueDate) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-extrabold text-navy">
                      {formatINR(exp.amount)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                          exp.paymentStatus === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {exp.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {exp.isRecurring ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-primary">
                          <RefreshCw className="w-3 h-3" /> Recurring
                        </span>
                      ) : (
                        <span className="text-[10px] text-gray-400">One-time</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {exp.paymentStatus === 'pending' && (
                          <button
                            onClick={() => markExpensePaid(exp.id)}
                            className="px-2.5 py-1 text-[11px] font-bold text-white bg-primary hover:bg-primary-dark rounded-lg shadow-2xs"
                          >
                            Mark Paid
                          </button>
                        )}
                        <button
                          onClick={() => handleEdit(exp)}
                          className="p-1.5 text-gray-500 hover:text-navy hover:bg-gray-100 rounded-lg transition-all"
                          title="Edit Expense"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => deleteExpense(exp.id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="Delete Expense"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddExpenseModal
        isOpen={isAddExpenseOpen}
        onClose={() => {
          setIsAddExpenseOpen(false);
          setExpenseToEdit(null);
        }}
        expenseToEdit={expenseToEdit}
      />
    </div>
  );
};

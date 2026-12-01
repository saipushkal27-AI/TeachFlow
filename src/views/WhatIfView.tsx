import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatINR, calculateCashFlow } from '../utils/finance';
import {
  SlidersHorizontal,
  RotateCcw,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export const WhatIfView: React.FC = () => {
  const { tutorProfile, invoices, expenses, students } = useApp();

  // Find students with pending invoices to simulate
  const pendingInvoices = invoices.filter((inv) => inv.balanceDue > 0);

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(
    pendingInvoices.length > 0 ? pendingInvoices[0].id : ''
  );
  const [delayDays, setDelayDays] = useState<number>(15);
  const [customDays, setCustomDays] = useState<string>('20');

  // Baseline forecast (No delay)
  const baseForecast = calculateCashFlow(
    tutorProfile.startingCashBalance,
    invoices,
    expenses,
    students,
    30
  );

  // Simulated forecast with delay applied
  const selectedInv = invoices.find((i) => i.id === selectedInvoiceId);
  const selectedStudent = selectedInv ? students.find((s) => s.id === selectedInv.studentId) : null;

  const simForecast = calculateCashFlow(
    tutorProfile.startingCashBalance,
    invoices,
    expenses,
    students,
    30,
    selectedInv
      ? {
          studentId: selectedInv.studentId,
          invoiceId: selectedInv.id,
          delayDays,
        }
      : undefined
  );

  // Merge timeline for side-by-side chart comparison
  const comparisonData = baseForecast.timeline.map((point, index) => {
    const simPoint = simForecast.timeline[index] || point;
    return {
      label: point.label,
      date: point.date,
      OriginalBalance: point.projectedBalance,
      SimulatedBalance: simPoint.projectedBalance,
    };
  });

  const handleReset = () => {
    setDelayDays(0);
    if (pendingInvoices.length > 0) {
      setSelectedInvoiceId(pendingInvoices[0].id);
    }
  };

  const handleCustomApply = () => {
    const d = parseInt(customDays) || 0;
    setDelayDays(d);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner */}
      <div className="p-6 bg-gradient-to-r from-navy via-navy-muted to-[#1E3A8A] text-white rounded-3xl shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-emerald-200 mb-2">
            <span>⚡ Signature Feature</span>
            <span>•</span>
            <span>Financial Risk Simulator</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            "What If a Student Pays Late?"
          </h1>
          <p className="text-xs sm:text-sm text-gray-300 mt-1 max-w-xl">
            Simulate payment delays to see the real-time ripple effect on your classroom rent, electricity bills, and lowest bank balance before it happens.
          </p>
        </div>

        <button
          onClick={handleReset}
          className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-bold transition-all flex items-center gap-2 self-start sm:self-auto backdrop-blur-sm"
        >
          <RotateCcw className="w-4 h-4" /> Reset Scenario
        </button>
      </div>

      {/* Interactive Simulator Controls */}
      <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-5">
        <h2 className="text-base font-bold text-navy flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-primary" /> Configure Simulation Scenario
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Select Invoice to Delay */}
          <div>
            <label className="block text-xs font-semibold text-navy mb-1.5">
              Select Student & Pending Invoice to Delay:
            </label>
            <select
              value={selectedInvoiceId}
              onChange={(e) => setSelectedInvoiceId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs font-medium border border-gray-200 rounded-xl bg-surface-bg focus:outline-none focus:border-primary"
            >
              {pendingInvoices.map((inv) => {
                const s = students.find((std) => std.id === inv.studentId);
                return (
                  <option key={inv.id} value={inv.id}>
                    {s?.name} ({s?.grade}) • Due: {formatINR(inv.balanceDue)} on {inv.dueDate}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Delay Buttons */}
          <div>
            <label className="block text-xs font-semibold text-navy mb-1.5">
              Simulate Delay Duration:
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {[7, 15, 30].map((days) => (
                <button
                  key={days}
                  onClick={() => setDelayDays(days)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                    delayDays === days
                      ? 'bg-primary text-white shadow-soft'
                      : 'bg-surface-bg border border-gray-200 text-navy hover:bg-gray-100'
                  }`}
                >
                  +{days} Days Delay
                </button>
              ))}

              <div className="flex items-center gap-1.5 ml-auto">
                <input
                  type="number"
                  min="1"
                  max="90"
                  placeholder="Custom"
                  value={customDays}
                  onChange={(e) => setCustomDays(e.target.value)}
                  className="w-16 px-2.5 py-2 text-xs border border-gray-200 rounded-xl bg-surface-bg text-center font-bold"
                />
                <button
                  onClick={handleCustomApply}
                  className="px-3 py-2 text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-navy rounded-xl"
                >
                  Set
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Selected Delay Badge */}
        <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-bold">Active Simulation:</span>
            <span>
              Delaying <strong>{selectedStudent?.name || 'Student'}'s</strong> fee of{' '}
              <strong>{formatINR(selectedInv?.balanceDue || 0)}</strong> by{' '}
              <strong className="text-amber-700">{delayDays} days</strong>.
            </span>
          </div>
          <span className="text-[10px] text-amber-700 font-semibold bg-white/60 px-2 py-0.5 rounded-md">
            Safe Sandbox: Real data is not altered
          </span>
        </div>
      </div>

      {/* Side-by-Side Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Lowest Projected Cash */}
        <div className="p-5 bg-white rounded-2xl border border-surface-border shadow-soft">
          <span className="text-xs font-semibold text-gray-500">Lowest Projected Cash</span>
          <div className="flex items-baseline gap-3 mt-2">
            <div>
              <span className="text-[10px] text-gray-400 block uppercase font-bold">Original</span>
              <p className="text-lg font-bold text-gray-600">
                {formatINR(baseForecast.lowestProjectedBalance)}
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-gray-400" />
            <div>
              <span className="text-[10px] text-red-500 block uppercase font-bold">Simulated</span>
              <p
                className={`text-xl font-extrabold ${
                  simForecast.lowestProjectedBalance < 3000 ? 'text-red-600' : 'text-amber-600'
                }`}
              >
                {formatINR(simForecast.lowestProjectedBalance)}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-red-600 font-medium mt-2">
            Dips by {formatINR(baseForecast.lowestProjectedBalance - simForecast.lowestProjectedBalance)}
          </p>
        </div>

        {/* Projected Ending Balance */}
        <div className="p-5 bg-white rounded-2xl border border-surface-border shadow-soft">
          <span className="text-xs font-semibold text-gray-500">30-Day Ending Balance</span>
          <div className="flex items-baseline gap-3 mt-2">
            <div>
              <span className="text-[10px] text-gray-400 block uppercase font-bold">Original</span>
              <p className="text-lg font-bold text-gray-600">
                {formatINR(baseForecast.projectedEndingBalance)}
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-gray-400" />
            <div>
              <span className="text-[10px] text-primary block uppercase font-bold">Simulated</span>
              <p className="text-xl font-extrabold text-primary">
                {formatINR(simForecast.projectedEndingBalance)}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-gray-500 mt-2">
            {delayDays > 30 ? 'Fee collection pushed into next month' : 'Recovered later in the month'}
          </p>
        </div>

        {/* Risk / Shortage Status */}
        <div
          className={`p-5 rounded-2xl border shadow-soft ${
            simForecast.hasShortage
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <span className="text-xs font-semibold block">Liquidity Risk Status</span>
          <div className="mt-2">
            <h3 className="text-lg font-extrabold">
              {simForecast.hasShortage ? '⚠️ Critical Cash Shortage' : '✓ Manageable Buffer'}
            </h3>
            <p className="text-xs mt-1 leading-snug">
              {simForecast.hasShortage
                ? 'Your balance drops below the ₹3,000 emergency threshold during rent week!'
                : 'Your cash reserve is sufficient to absorb this payment delay.'}
            </p>
          </div>
        </div>
      </div>

      {/* Impact Explanation & Affected Expenses Alert */}
      <div className="p-6 bg-white rounded-3xl border border-surface-border shadow-soft space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0 mt-0.5">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-navy">Plain Language Impact Explanation</h3>
            <p className="text-xs text-navy leading-relaxed font-medium">
              "{simForecast.narrative}"
            </p>
          </div>
        </div>

        {simForecast.affectedExpenses.length > 0 && (
          <div className="p-4 bg-red-50/70 border border-red-200 rounded-2xl text-xs space-y-2">
            <span className="font-bold text-red-900 block">
              🚨 Classroom Expenses At Risk of Payment Squeeze:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {simForecast.affectedExpenses.map((exp) => (
                <div key={exp.id} className="p-2.5 bg-white rounded-xl border border-red-100 flex justify-between">
                  <span className="font-semibold text-navy">{exp.name}</span>
                  <span className="font-bold text-red-600">{formatINR(exp.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Comparison Graph: Original vs Simulated */}
      <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-navy">Forecast Comparison (Original vs Simulated Delay)</h2>
            <p className="text-xs text-navy-light">
              See the visual dip between normal on-time payment (Green) vs delayed scenario (Amber/Red)
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-primary">
              <span className="w-3 h-0.5 bg-primary"></span> Original Forecast
            </span>
            <span className="flex items-center gap-1.5 text-amber-600">
              <span className="w-3 h-0.5 bg-amber-600 border-dashed"></span> Delayed Scenario (+{delayDays}d)
            </span>
          </div>
        </div>

        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={comparisonData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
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
                  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                }}
              />
              <Line
                type="monotone"
                dataKey="OriginalBalance"
                name="Original Forecast (₹)"
                stroke="#087B61"
                strokeWidth={3}
                dot={{ r: 3, fill: '#087B61' }}
              />
              <Line
                type="monotone"
                dataKey="SimulatedBalance"
                name="Delayed Scenario (₹)"
                stroke="#D97706"
                strokeWidth={3}
                strokeDasharray="4 4"
                dot={{ r: 4, fill: '#D97706' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

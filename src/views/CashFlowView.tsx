import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatINR, calculateCashFlow } from '../utils/finance';
import {
  Info,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export const CashFlowView: React.FC = () => {
  const {
    tutorProfile,
    invoices,
    expenses,
    students,
    setActiveTab,
  } = useApp();

  const [forecastDays, setForecastDays] = useState<30 | 60 | 90>(30);

  const forecast = calculateCashFlow(
    tutorProfile.startingCashBalance,
    invoices,
    expenses,
    students,
    forecastDays
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">
            Cash Flow Forecast (30 / 60 / 90 Days)
          </h1>
          <p className="text-xs text-navy-light mt-0.5">
            Predict your liquidity, upcoming classroom rent cycles, and anticipate shortfalls before they occur
          </p>
        </div>

        {/* Forecast Days Selector Tabs */}
        <div className="flex p-1 bg-white border border-surface-border rounded-2xl shadow-soft">
          <button
            onClick={() => setForecastDays(30)}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              forecastDays === 30
                ? 'bg-primary text-white shadow-2xs'
                : 'text-gray-500 hover:text-navy'
            }`}
          >
            30 Days
          </button>
          <button
            onClick={() => setForecastDays(60)}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              forecastDays === 60
                ? 'bg-primary text-white shadow-2xs'
                : 'text-gray-500 hover:text-navy'
            }`}
          >
            60 Days
          </button>
          <button
            onClick={() => setForecastDays(90)}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              forecastDays === 90
                ? 'bg-primary text-white shadow-2xs'
                : 'text-gray-500 hover:text-navy'
            }`}
          >
            90 Days
          </button>
        </div>
      </div>

      {/* 5 Financial Inflow & Outflow Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-surface-border shadow-soft">
          <span className="text-[11px] font-semibold text-gray-500">Current Starting Cash</span>
          <p className="text-xl font-extrabold text-navy mt-1">
            {formatINR(tutorProfile.startingCashBalance)}
          </p>
          <span className="text-[10px] text-gray-400">Bank & Cash In-Hand</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-surface-border shadow-soft">
          <span className="text-[11px] font-semibold text-emerald-700">Projected Tuition Inflow</span>
          <p className="text-xl font-extrabold text-emerald-700 mt-1">
            +{formatINR(forecast.totalProjectedInflow)}
          </p>
          <span className="text-[10px] text-emerald-600 font-medium">Pending & scheduled fees</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-surface-border shadow-soft">
          <span className="text-[11px] font-semibold text-amber-600">Upcoming Outflows</span>
          <p className="text-xl font-extrabold text-amber-600 mt-1">
            -{formatINR(forecast.totalProjectedOutflow)}
          </p>
          <span className="text-[10px] text-gray-400">Rent, salary & materials</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-surface-border shadow-soft">
          <span className="text-[11px] font-semibold text-primary">Projected Ending Cash</span>
          <p className="text-xl font-extrabold text-primary mt-1">
            {formatINR(forecast.projectedEndingBalance)}
          </p>
          <span className="text-[10px] text-gray-400">After {forecastDays} days</span>
        </div>

        <div
          className={`p-4 rounded-2xl border shadow-soft ${
            forecast.hasShortage
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-emerald-50/50 border-emerald-200 text-emerald-950'
          }`}
        >
          <span className="text-[11px] font-semibold block">Lowest Point Balance</span>
          <p
            className={`text-xl font-extrabold mt-1 ${
              forecast.hasShortage ? 'text-red-600' : 'text-emerald-700'
            }`}
          >
            {formatINR(forecast.lowestProjectedBalance)}
          </p>
          <span className="text-[10px] block mt-0.5">
            {forecast.hasShortage ? '⚠️ Cash Shortage Alert' : '✓ Safe Cash Buffer'}
          </span>
        </div>
      </div>

      {/* Narrative & What-If CTA Bar */}
      <div className="p-5 bg-white rounded-3xl border border-surface-border shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary-mint text-primary flex items-center justify-center flex-shrink-0 mt-0.5">
            <Info className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-navy">AI Financial Insights Narrative</h3>
            <p className="text-xs text-gray-600 leading-relaxed mt-0.5 max-w-2xl">
              {forecast.narrative}
            </p>
          </div>
        </div>

        <button
          onClick={() => setActiveTab('whatif')}
          className="px-4 py-2 bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-soft transition-all self-end sm:self-auto flex-shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Simulate Late Payment</span>
        </button>
      </div>

      {/* Main Cash Flow Forecast Graph */}
      <div className="bg-white rounded-3xl border border-surface-border p-6 shadow-soft space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-navy">Projected Cash Balance & Inflows/Outflows</h2>
            <p className="text-xs text-navy-light">
              Interactive timeline tracking balance peaks and expense dips over the next {forecastDays} days
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="inline-block w-3 h-3 rounded-full bg-primary"></span> Balance Line
            <span className="inline-block w-3 h-3 rounded-full bg-emerald-400 ml-2"></span> Inflow Bar
            <span className="inline-block w-3 h-3 rounded-full bg-amber-400 ml-2"></span> Outflow Bar
          </div>
        </div>

        <div className="h-80 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={forecast.timeline} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="balanceGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#087B61" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#087B61" stopOpacity={0.0} />
                </linearGradient>
              </defs>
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
              <Bar dataKey="income" name="Tuition Inflow (₹)" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={30} />
              <Bar dataKey="expenses" name="Bills & Expenses (₹)" fill="#F59E0B" radius={[4, 4, 0, 0]} maxBarSize={30} />
              <Area
                type="monotone"
                dataKey="projectedBalance"
                name="Projected Balance (₹)"
                stroke="#087B61"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#balanceGrad)"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

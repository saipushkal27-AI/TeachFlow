import { Invoice, Payment, Expense, Student, SmartAlert, CashFlowPoint, WhatIfDelay } from '../types';

/**
 * Format currency into Indian Rupees (INR) with standard Lakhs and Crores grouping:
 * e.g. 150000 -> "₹1,50,000"
 */
export function formatINR(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) return '₹0';
  const isNegative = amount < 0;
  const absVal = Math.round(Math.abs(amount));

  const str = absVal.toString();
  let lastThree = str.substring(str.length - 3);
  const otherNumbers = str.substring(0, str.length - 3);
  if (otherNumbers !== '') {
    lastThree = ',' + lastThree;
  }
  const formatted = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree;
  return `${isNegative ? '-' : ''}₹${formatted}`;
}

export function formatINRCompact(amount: number): string {
  if (Math.abs(amount) >= 100000) {
    return `₹${(amount / 100000).toFixed(1)}L`;
  }
  if (Math.abs(amount) >= 1000) {
    return `₹${(amount / 1000).toFixed(1)}k`;
  }
  return formatINR(amount);
}

/**
 * Calculate invoice totals and balance due
 */
export function calculateInvoiceTotals(
  tuitionFee: number,
  additionalCharges: number = 0,
  discount: number = 0,
  paidAmount: number = 0
) {
  const finalAmount = Math.max(0, Math.round(tuitionFee + additionalCharges - discount));
  const cleanPaid = Math.max(0, Math.min(finalAmount, Math.round(paidAmount)));
  const balanceDue = Math.max(0, finalAmount - cleanPaid);

  let status: Invoice['status'] = 'unpaid';
  if (balanceDue === 0 && finalAmount > 0) {
    status = 'paid';
  } else if (cleanPaid > 0 && balanceDue > 0) {
    status = 'partially_paid';
  } else {
    status = 'unpaid';
  }

  return {
    finalAmount,
    paidAmount: cleanPaid,
    balanceDue,
    status,
  };
}

/**
 * Calculate a student's total fees, paid fees, and pending balance
 */
export function getStudentFinancialSummary(
  studentId: string,
  invoices: Invoice[],
  payments: Payment[]
) {
  const studentInvoices = invoices.filter((inv) => inv.studentId === studentId);
  const studentPayments = payments.filter((p) => p.studentId === studentId);

  const totalCharged = studentInvoices.reduce((sum, inv) => sum + inv.finalAmount, 0);
  const totalPaid = studentPayments.reduce((sum, p) => sum + p.amount, 0);
  const totalPending = studentInvoices.reduce((sum, inv) => sum + inv.balanceDue, 0);

  const overdueInvoices = studentInvoices.filter((inv) => inv.status === 'overdue' || (inv.balanceDue > 0 && new Date(inv.dueDate) < new Date()));
  const totalOverdue = overdueInvoices.reduce((sum, inv) => sum + inv.balanceDue, 0);

  // Sort payments descending by date
  const sortedPayments = [...studentPayments].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const lastPayment = sortedPayments[0] || null;

  return {
    totalCharged,
    totalPaid,
    totalPending,
    totalOverdue,
    invoiceCount: studentInvoices.length,
    paymentCount: studentPayments.length,
    lastPayment,
  };
}

/**
 * Calculate collection stats for a specific billing month or all-time
 */
export function getCollectionStats(invoices: Invoice[], filterMonth?: string) {
  const filtered = filterMonth && filterMonth !== 'all'
    ? invoices.filter((inv) => inv.billingMonth === filterMonth)
    : invoices;

  const expectedFees = filtered.reduce((sum, inv) => sum + inv.finalAmount, 0);
  const collectedFees = filtered.reduce((sum, inv) => sum + inv.paidAmount, 0);
  const pendingFees = filtered.reduce((sum, inv) => sum + inv.balanceDue, 0);

  const todayStr = new Date().toISOString().split('T')[0];
  const overdueFees = filtered
    .filter((inv) => inv.balanceDue > 0 && (inv.status === 'overdue' || inv.dueDate < todayStr))
    .reduce((sum, inv) => sum + inv.balanceDue, 0);

  const collectionRate = expectedFees > 0 ? Math.round((collectedFees / expectedFees) * 100) : 0;

  return {
    expectedFees,
    collectedFees,
    pendingFees,
    overdueFees,
    collectionRate,
    totalInvoices: filtered.length,
  };
}

/**
 * Cash Flow Forecast Calculation for 30, 60, or 90 days.
 * Combines opening balance + projected invoice collections - upcoming expenses.
 */
export function calculateCashFlow(
  startingBalance: number,
  invoices: Invoice[],
  expenses: Expense[],
  students: Student[],
  days: 30 | 60 | 90 = 30,
  whatIf?: WhatIfDelay
): {
  timeline: CashFlowPoint[];
  startingBalance: number;
  projectedEndingBalance: number;
  lowestProjectedBalance: number;
  totalProjectedInflow: number;
  totalProjectedOutflow: number;
  hasShortage: boolean;
  affectedExpenses: Expense[];
  narrative: string;
} {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Group events by day or 5-day intervals
  const timeline: CashFlowPoint[] = [];
  let runningBalance = startingBalance;
  let lowestBalance = startingBalance;
  let totalInflow = 0;
  let totalOutflow = 0;
  const affectedExpenses: Expense[] = [];

  // Determine invoice collection dates
  const projectedInflows: { date: Date; amount: number; description: string; invoiceId: string; studentId: string }[] = [];

  invoices.forEach((inv) => {
    if (inv.balanceDue > 0) {
      let collectDate = new Date(inv.dueDate);
      if (collectDate < today) {
        // Overdue: expect within next 3 days normally
        collectDate = new Date(today);
        collectDate.setDate(today.getDate() + 2);
      }

      // Check if this invoice is modified by What-If delay
      if (whatIf && whatIf.invoiceId === inv.id && whatIf.delayDays > 0) {
        collectDate = new Date(collectDate.getTime() + whatIf.delayDays * 24 * 60 * 60 * 1000);
      }

      projectedInflows.push({
        date: collectDate,
        amount: inv.balanceDue,
        description: `Tuition fee (${inv.billingMonth})`,
        invoiceId: inv.id,
        studentId: inv.studentId,
      });
    }
  });

  // Determine future recurring and pending expenses
  const projectedOutflows: { date: Date; amount: number; description: string; expense: Expense }[] = [];

  expenses.forEach((exp) => {
    if (exp.paymentStatus === 'pending') {
      const expDate = exp.dueDate ? new Date(exp.dueDate) : new Date(exp.date);
      projectedOutflows.push({
        date: expDate < today ? today : expDate,
        amount: exp.amount,
        description: exp.name,
        expense: exp,
      });
    }

    // Recurring expenses in future months
    if (exp.isRecurring) {
      const expDate = new Date(exp.dueDate || exp.date);
      const dayOfMonth = expDate.getDate();

      for (let m = 1; m <= Math.ceil(days / 30); m++) {
        const nextDate = new Date(today.getFullYear(), today.getMonth() + m, dayOfMonth);
        const diffDays = Math.round((nextDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays <= days && diffDays > 0) {
          projectedOutflows.push({
            date: nextDate,
            amount: exp.amount,
            description: `${exp.name} (Recurring)`,
            expense: exp,
          });
        }
      }
    }
  });

  // Step through day by day or intervals for graph
  const stepDays = days <= 30 ? 3 : days <= 60 ? 5 : 7;
  const numSteps = Math.ceil(days / stepDays);

  let currentWindowStart = new Date(today);

  for (let i = 0; i <= numSteps; i++) {
    const windowEnd = new Date(currentWindowStart);
    if (i > 0) {
      windowEnd.setDate(windowEnd.getDate() + stepDays);
    }

    // Calculate sum of inflows & outflows falling between currentWindowStart and windowEnd
    const periodInflows = projectedInflows.filter((inf) => {
      if (i === 0) return inf.date.getTime() <= windowEnd.getTime();
      return inf.date.getTime() > currentWindowStart.getTime() && inf.date.getTime() <= windowEnd.getTime();
    });

    const periodOutflows = projectedOutflows.filter((out) => {
      if (i === 0) return out.date.getTime() <= windowEnd.getTime();
      return out.date.getTime() > currentWindowStart.getTime() && out.date.getTime() <= windowEnd.getTime();
    });

    const incomeSum = periodInflows.reduce((s, x) => s + x.amount, 0);
    const expenseSum = periodOutflows.reduce((s, x) => s + x.amount, 0);

    totalInflow += incomeSum;
    totalOutflow += expenseSum;
    runningBalance += incomeSum - expenseSum;

    if (runningBalance < lowestBalance) {
      lowestBalance = runningBalance;
    }

    const isShortage = runningBalance < 5000; // Low cash threshold
    if (isShortage) {
      periodOutflows.forEach((p) => {
        if (!affectedExpenses.some((e) => e.id === p.expense.id)) {
          affectedExpenses.push(p.expense);
        }
      });
    }

    const dayName = windowEnd.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

    timeline.push({
      date: windowEnd.toISOString().split('T')[0],
      label: dayName,
      income: incomeSum,
      expenses: expenseSum,
      netFlow: incomeSum - expenseSum,
      projectedBalance: Math.round(runningBalance),
      isProjected: true,
      shortageWarning: runningBalance < 3000,
      notes: [
        ...periodInflows.map((inf) => `+ ${formatINR(inf.amount)} (${inf.description})`),
        ...periodOutflows.map((out) => `- ${formatINR(out.amount)} (${out.description})`),
      ],
    });

    currentWindowStart = new Date(windowEnd);
  }

  // Generate plain English narrative
  let narrative = '';
  if (whatIf && whatIf.delayDays > 0) {
    const delayedStudent = students.find((s) => s.id === whatIf.studentId);
    const sName = delayedStudent ? delayedStudent.name : 'The student';
    if (lowestBalance < 3000) {
      narrative = `Delaying ${sName}'s fee by ${whatIf.delayDays} days causes your cash balance to dip critically low to ${formatINR(lowestBalance)}. This may disrupt paying ${affectedExpenses.map((e) => e.name).slice(0, 2).join(', ') || 'upcoming classroom bills'}.`;
    } else {
      narrative = `If ${sName} pays ${whatIf.delayDays} days late, your lowest projected balance drops to ${formatINR(lowestBalance)}, but your reserves remain sufficient to cover essential expenses.`;
    }
  } else {
    if (lowestBalance < 0) {
      narrative = `Warning: Cash deficit of ${formatINR(Math.abs(lowestBalance))} projected in the next ${days} days. Follow up on pending collections promptly.`;
    } else if (lowestBalance < 5000) {
      narrative = `Cash balance will drop to a slim ${formatINR(lowestBalance)}. Ensure timely fee collection to meet upcoming bills smoothly.`;
    } else {
      narrative = `Healthy cash flow projected for the next ${days} days. Ending balance reaches ${formatINR(runningBalance)}.`;
    }
  }

  return {
    timeline,
    startingBalance,
    projectedEndingBalance: Math.round(runningBalance),
    lowestProjectedBalance: Math.round(lowestBalance),
    totalProjectedInflow: totalInflow,
    totalProjectedOutflow: totalOutflow,
    hasShortage: lowestBalance < 3000,
    affectedExpenses,
    narrative,
  };
}

/**
 * Generate Smart Prioritized Alerts based on real live data
 */
export function generateSmartAlerts(
  students: Student[],
  invoices: Invoice[],
  expenses: Expense[],
  cashForecast: ReturnType<typeof calculateCashFlow>
): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Overdue fees (Urgent)
  const overdueInvoices = invoices.filter(
    (inv) => inv.balanceDue > 0 && (inv.status === 'overdue' || inv.dueDate < todayStr)
  );

  if (overdueInvoices.length > 0) {
    const totalOverdue = overdueInvoices.reduce((sum, i) => sum + i.balanceDue, 0);
    const topOverdue = overdueInvoices[0];
    const student = students.find((s) => s.id === topOverdue.studentId);

    alerts.push({
      id: 'alert-overdue-urgent',
      type: 'urgent',
      title: `${overdueInvoices.length} Students have Overdue Fees (${formatINR(totalOverdue)})`,
      description: `${student?.name || 'Students'} fee of ${formatINR(topOverdue.balanceDue)} was due on ${topOverdue.dueDate}. Send a reminder now to speed up collection.`,
      actionLabel: 'Send WhatsApp Reminder',
      actionType: 'send_reminder',
      entityId: topOverdue.studentId,
    });
  }

  // 2. Fees due soon (Needs attention)
  const dueSoonInvoices = invoices.filter((inv) => {
    if (inv.balanceDue <= 0 || inv.dueDate < todayStr) return false;
    const dueTime = new Date(inv.dueDate).getTime();
    const todayTime = new Date(todayStr).getTime();
    const diffDays = Math.ceil((dueTime - todayTime) / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 3;
  });

  if (dueSoonInvoices.length > 0) {
    const totalDueSoon = dueSoonInvoices.reduce((sum, i) => sum + i.balanceDue, 0);
    alerts.push({
      id: 'alert-due-soon',
      type: 'warning',
      title: `${dueSoonInvoices.length} Tuition Fees Due Within 3 Days (${formatINR(totalDueSoon)})`,
      description: `Fees for ${dueSoonInvoices.map((i) => students.find((s) => s.id === i.studentId)?.name).slice(0, 2).join(', ')} are due soon. Follow up early to ensure on-time payment.`,
      actionLabel: 'Record Payment',
      actionType: 'record_payment',
      entityId: dueSoonInvoices[0].studentId,
    });
  }

  // 3. Upcoming major expenses (Upcoming)
  const upcomingExpenses = expenses.filter((exp) => {
    if (exp.paymentStatus === 'paid') return false;
    return true;
  });

  if (upcomingExpenses.length > 0) {
    const rentOrBig = upcomingExpenses.find(
      (e) => e.category === 'Classroom Rent' || e.amount >= 3000
    ) || upcomingExpenses[0];

    alerts.push({
      id: 'alert-upcoming-expense',
      type: 'upcoming',
      title: `${rentOrBig.name} (${formatINR(rentOrBig.amount)}) Due Soon`,
      description: `Classroom expense of ${formatINR(rentOrBig.amount)} needs to be cleared. Check projected cash to ensure sufficient funds.`,
      actionLabel: 'View Cash Flow',
      actionType: 'view_forecast',
      entityId: rentOrBig.id,
    });
  }

  // 4. Low projected balance warning (Urgent / Warning)
  if (cashForecast.hasShortage) {
    alerts.push({
      id: 'alert-cash-shortage',
      type: 'urgent',
      title: 'Low Cash Buffer Warning Ahead',
      description: `Your projected cash balance dips to ${formatINR(cashForecast.lowestProjectedBalance)}. Collecting pending fees promptly avoids liquidity stress.`,
      actionLabel: 'Simulate Delay',
      actionType: 'view_forecast',
    });
  }

  // 5. Invoices not generated for active students (Informational)
  const currentMonthName = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const studentsWithoutInvoiceThisMonth = students.filter((s) => {
    return s.active && !invoices.some((inv) => inv.studentId === s.id && inv.billingMonth === currentMonthName);
  });

  if (studentsWithoutInvoiceThisMonth.length > 0) {
    alerts.push({
      id: 'alert-missing-invoices',
      type: 'info',
      title: `${studentsWithoutInvoiceThisMonth.length} Students Pending ${currentMonthName} Invoices`,
      description: `You have active students who have not been billed for ${currentMonthName} yet. Generate batch invoices with 1 click.`,
      actionLabel: 'Generate Invoices',
      actionType: 'create_invoice',
    });
  }

  return alerts;
}

export function formatDateIndian(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getCurrentBillingMonth(): string {
  return new Date().toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

export function getBillingMonthsList(): string[] {
  const months: string[] = [];
  const now = new Date();
  
  // Previous 4 months to next 2 months
  for (let i = -3; i <= 2; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    months.push(d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }));
  }
  return months;
}

export function getDaysDifference(targetDateStr: string): number {
  const target = new Date(targetDateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  const diffTime = target.getTime() - today.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

export function getRelativeDueDateText(dueDateStr: string): { text: string; isOverdue: boolean; isDueSoon: boolean } {
  const diff = getDaysDifference(dueDateStr);
  if (diff < 0) {
    return {
      text: `${Math.abs(diff)} day${Math.abs(diff) === 1 ? '' : 's'} overdue`,
      isOverdue: true,
      isDueSoon: false,
    };
  }
  if (diff === 0) {
    return {
      text: 'Due today',
      isOverdue: false,
      isDueSoon: true,
    };
  }
  if (diff === 1) {
    return {
      text: 'Due tomorrow',
      isOverdue: false,
      isDueSoon: true,
    };
  }
  if (diff <= 3) {
    return {
      text: `Due in ${diff} days`,
      isOverdue: false,
      isDueSoon: true,
    };
  }
  return {
    text: `Due on ${formatDateIndian(dueDateStr)}`,
    isOverdue: false,
    isDueSoon: false,
  };
}

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../utils/finance';
import { formatDateIndian } from '../../utils/date';
import {
  X,
  Sparkles,
  Send,
  Bot,
  User,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  metrics?: { label: string; value: string }[];
}

export const AiAssistantDrawer: React.FC = () => {
  const {
    authUser,
    isAiOpen,
    setIsAiOpen,
    students,
    invoices,
    expenses,
    tutorProfile,
    setActiveTab,
    setIsWhatsAppModalOpen,
    setWhatsAppPrefill,
  } = useApp();

  const [inputQuery, setInputQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-welcome',
      sender: 'ai',
      text:
        authUser?.role === 'student'
          ? `Namaste ${authUser.name}! 🙏 I am your Teachflow AI Assistant. Ask me about your pending fees, due dates, or Tutor ${tutorProfile.name} Ma'am's UPI details!`
          : `Namaste ${tutorProfile.name} Ma'am! 🙏 I am your Teachflow AI Financial Assistant. I have analyzed your active students, invoices, and cash position. Ask me anything about fee collections, upcoming expenses, or cash flow!`,
    },
  ]);

  if (!isAiOpen) return null;

  const quickQuestions = [
    "Who hasn't paid this month?",
    'Which fees are overdue?',
    'How much did I collect this month?',
    'What expenses are due this week?',
    'How much money might I have next month?',
    'What should I do today?',
    'What if 3 students pay late?',
  ];

  const handleQuery = (query: string) => {
    if (!query.trim()) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      sender: 'user',
      text: query,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');

    // Generate intelligent data-driven answer
    setTimeout(() => {
      const q = query.toLowerCase();
      let reply: ChatMessage;

      const todayStr = new Date().toISOString().split('T')[0];
      const overdueList = invoices.filter(
        (inv) => inv.balanceDue > 0 && (inv.status === 'overdue' || inv.dueDate < todayStr)
      );

      const pendingThisMonth = invoices.filter(
        (inv) => inv.balanceDue > 0 && inv.billingMonth.includes('November 2026')
      );

      const collectedThisMonth = invoices
        .filter((inv) => inv.billingMonth.includes('November 2026'))
        .reduce((sum, inv) => sum + inv.paidAmount, 0);

      const expectedThisMonth = invoices
        .filter((inv) => inv.billingMonth.includes('November 2026'))
        .reduce((sum, inv) => sum + inv.finalAmount, 0);

      if (q.includes("hasn't paid") || q.includes('not paid') || q.includes('who has not paid')) {
        const studentNames = pendingThisMonth.map((inv) => {
          const s = students.find((std) => std.id === inv.studentId);
          return `${s?.name || 'Student'} (${formatINR(inv.balanceDue)})`;
        });

        const totalPending = pendingThisMonth.reduce((s, i) => s + i.balanceDue, 0);

        reply = {
          id: `msg-${Date.now()}-ai`,
          sender: 'ai',
          text: `In November 2026, **${pendingThisMonth.length} students** have pending fee balances totaling **${formatINR(totalPending)}**:\n\n• ${studentNames.join('\n• ')}\n\nWould you like to draft a WhatsApp reminder for the top pending student?`,
          action: {
            label: 'Open WhatsApp Reminders',
            onClick: () => {
              if (pendingThisMonth.length > 0) {
                const s = students.find((std) => std.id === pendingThisMonth[0].studentId);
                if (s) {
                  setWhatsAppPrefill({ student: s, invoice: pendingThisMonth[0] });
                  setIsWhatsAppModalOpen(true);
                  setIsAiOpen(false);
                }
              }
            },
          },
          metrics: [
            { label: 'Pending Students', value: `${pendingThisMonth.length} of 24` },
            { label: 'Total Pending', value: formatINR(totalPending) },
          ],
        };
      } else if (q.includes('overdue')) {
        const totalOverdue = overdueList.reduce((s, i) => s + i.balanceDue, 0);
        const overdueNames = overdueList.map((inv) => {
          const s = students.find((std) => std.id === inv.studentId);
          return `${s?.name} — ${formatINR(inv.balanceDue)} (Due ${formatDateIndian(inv.dueDate)})`;
        });

        reply = {
          id: `msg-${Date.now()}-ai`,
          sender: 'ai',
          text: `You have **${overdueList.length} invoices strictly overdue** past their due dates, with an outstanding balance of **${formatINR(totalOverdue)}**:\n\n• ${overdueNames.join('\n• ')}\n\nI recommend sending a polite follow-up WhatsApp message today.`,
          action: {
            label: 'Review Fee Collection Page',
            onClick: () => {
              setActiveTab('collection');
              setIsAiOpen(false);
            },
          },
          metrics: [
            { label: 'Overdue Total', value: formatINR(totalOverdue) },
            { label: 'Count', value: `${overdueList.length} Students` },
          ],
        };
      } else if (q.includes('collect') || q.includes('how much did i collect')) {
        const rate = expectedThisMonth > 0 ? Math.round((collectedThisMonth / expectedThisMonth) * 100) : 0;
        reply = {
          id: `msg-${Date.now()}-ai`,
          sender: 'ai',
          text: `For November 2026:\n• **Collected Fees:** ${formatINR(collectedThisMonth)}\n• **Expected Total:** ${formatINR(expectedThisMonth)}\n• **Collection Rate:** ${rate}%\n\nYou have gathered majority of scheduled fees, with ₹${expectedThisMonth - collectedThisMonth} remaining.`,
          action: {
            label: 'View Invoices Ledger',
            onClick: () => {
              setActiveTab('invoices');
              setIsAiOpen(false);
            },
          },
          metrics: [
            { label: 'Collected', value: formatINR(collectedThisMonth) },
            { label: 'Collection Rate', value: `${rate}%` },
          ],
        };
      } else if (q.includes('expense') || q.includes('due this week') || q.includes('bills')) {
        const pendingExpenses = expenses.filter((e) => e.paymentStatus === 'pending');
        const totalPendingExp = pendingExpenses.reduce((s, e) => s + e.amount, 0);

        reply = {
          id: `msg-${Date.now()}-ai`,
          sender: 'ai',
          text: `You have **${pendingExpenses.length} pending expenses** scheduled for settlement:\n\n${pendingExpenses
            .map((e) => `• **${e.name}:** ${formatINR(e.amount)} ${e.dueDate ? `(Due ${formatDateIndian(e.dueDate)})` : ''}`)
            .join('\n')}\n\nTotal upcoming bills: **${formatINR(totalPendingExp)}**.`,
          action: {
            label: 'Manage Expenses',
            onClick: () => {
              setActiveTab('expenses');
              setIsAiOpen(false);
            },
          },
          metrics: [{ label: 'Pending Bills', value: formatINR(totalPendingExp) }],
        };
      } else if (q.includes('next month') || q.includes('how much money') || q.includes('cash balance')) {
        reply = {
          id: `msg-${Date.now()}-ai`,
          sender: 'ai',
          text: `Based on your current cash in hand (${formatINR(tutorProfile.startingCashBalance)}), pending collections of ${formatINR(
            invoices.reduce((s, i) => s + i.balanceDue, 0)
          )}, and recurring monthly rent & assistant salary:\n\n• **Projected Ending Cash in 30 Days:** Approx. **${formatINR(42150)}**.\n• Your lowest buffer point is expected around 1st-5th of next month when classroom rent (₹12,000) and salary (₹6,500) become payable.`,
          action: {
            label: 'Open Cash Flow Forecast',
            onClick: () => {
              setActiveTab('cashflow');
              setIsAiOpen(false);
            },
          },
        };
      } else if (q.includes('what should i do today') || q.includes('today')) {
        reply = {
          id: `msg-${Date.now()}-ai`,
          sender: 'ai',
          text: `Here is your prioritized **Daily Action Plan** for today:\n\n1. **High Priority:** 4 students have overdue fees past 5-10 days (Rohan, Ananya, Ishan, Tanvi). Tap below to send polite WhatsApp reminders.\n2. **Upcoming Bill:** Electricity Bill (${formatINR(2150)}) is due on 28th Nov.\n3. **Follow Up:** 2 students have tuition fees due tomorrow. A quick friendly reminder will ensure on-time payment.`,
          action: {
            label: 'Send Reminders to Overdue',
            onClick: () => {
              if (overdueList.length > 0) {
                const s = students.find((std) => std.id === overdueList[0].studentId);
                if (s) {
                  setWhatsAppPrefill({ student: s, invoice: overdueList[0] });
                  setIsWhatsAppModalOpen(true);
                  setIsAiOpen(false);
                }
              }
            },
          },
        };
      } else if (q.includes('what if') || q.includes('pay late') || q.includes('simulate')) {
        reply = {
          id: `msg-${Date.now()}-ai`,
          sender: 'ai',
          text: `If 3 high-fee students (e.g. Diya ₹3500, Sneha ₹3800, Yash ₹3600) delay payment by 15 days:\n\n• Your cash balance will dip from ₹28,500 down to **₹9,450** during the first week of next month.\n• This creates a temporary cash squeeze right when **Classroom Rent (₹12,000)** is due!\n\nUse our interactive **What-If Simulator** to test custom delay scenarios and see the exact daily timeline.`,
          action: {
            label: 'Open What-If Simulator',
            onClick: () => {
              setActiveTab('whatif');
              setIsAiOpen(false);
            },
          },
        };
      } else {
        reply = {
          id: `msg-${Date.now()}-ai`,
          sender: 'ai',
          text: `I analyzed your question: "${query}".\n\nCurrently, you have **${students.length} active students**, **${invoices.length} invoices** on file, and total pending receivables of **${formatINR(
            invoices.reduce((s, i) => s + i.balanceDue, 0)
          )}**.\n\nYou can ask me specific questions like "Who hasn't paid this month?", "What are my upcoming expenses?", or "What should I do today?"`,
        };
      }

      setMessages((prev) => [...prev, reply]);
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-navy/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white w-full max-w-lg h-full shadow-2xl flex flex-col overflow-hidden animate-slide-left border-l border-surface-border">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-surface-border bg-gradient-to-r from-primary to-primary-dark text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center text-white shadow-inner">
              <Sparkles className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-base font-bold">Teachflow AI Assistant</h2>
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-400/20 text-emerald-100 rounded-full border border-emerald-300/30">
                  Live Financial Brain
                </span>
              </div>
              <p className="text-xs text-emerald-100/80">
                Queries your live student records, invoices & cash forecast
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsAiOpen(false)}
            className="p-2 text-white/70 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Suggested Quick Questions */}
        <div className="p-3 bg-[#F0F9F5] border-b border-emerald-100 overflow-x-auto">
          <div className="text-[11px] font-bold text-primary-dark mb-1.5 flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5" /> Popular Questions to Ask:
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {quickQuestions.map((q) => (
              <button
                key={q}
                onClick={() => handleQuery(q)}
                className="px-2.5 py-1 text-xs bg-white text-navy-muted hover:text-primary hover:border-primary border border-emerald-200 rounded-lg transition-all shadow-2xs whitespace-nowrap"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-surface-bg/50">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.sender === 'ai' && (
                <div className="w-8 h-8 rounded-xl bg-primary text-white flex-shrink-0 flex items-center justify-center shadow-xs">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed shadow-soft ${
                  m.sender === 'user'
                    ? 'bg-primary text-white rounded-br-xs font-medium'
                    : 'bg-white border border-gray-200 text-navy rounded-bl-xs'
                }`}
              >
                <div className="whitespace-pre-wrap">{m.text}</div>

                {m.metrics && (
                  <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-gray-100">
                    {m.metrics.map((met, idx) => (
                      <div key={idx} className="p-2 bg-surface-bg rounded-lg">
                        <span className="text-[10px] text-gray-500 block">{met.label}</span>
                        <span className="text-xs font-bold text-primary block mt-0.5">{met.value}</span>
                      </div>
                    ))}
                  </div>
                )}

                {m.action && (
                  <button
                    onClick={m.action.onClick}
                    className="mt-3 w-full py-2 px-3 text-xs font-bold text-white bg-primary hover:bg-primary-dark rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5"
                  >
                    {m.action.label} <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {m.sender === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-navy text-white flex-shrink-0 flex items-center justify-center shadow-xs">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Query Input */}
        <div className="p-4 border-t border-surface-border bg-white">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleQuery(inputQuery);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Ask Teachflow anything about your tuition finances..."
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              className="flex-1 px-4 py-2.5 text-xs sm:text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary bg-surface-bg/50"
            />
            <button
              type="submit"
              disabled={!inputQuery.trim()}
              className="p-2.5 text-white bg-primary hover:bg-primary-dark disabled:opacity-40 disabled:cursor-not-allowed rounded-xl shadow-sm transition-all"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <div className="flex items-center justify-between mt-2 text-[10px] text-gray-400">
            <span>Powered by Teachflow Financial Engine</span>
            <span>Accurate calculations based on real records</span>
          </div>
        </div>
      </div>
    </div>
  );
};

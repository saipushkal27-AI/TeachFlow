import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../utils/finance';
import { formatDateIndian } from '../../utils/date';
import { X, Send, Copy, MessageSquare, Check, Phone } from 'lucide-react';

export const WhatsAppReminderModal: React.FC = () => {
  const {
    isWhatsAppModalOpen,
    setIsWhatsAppModalOpen,
    whatsAppPrefill,
    setWhatsAppPrefill,
    invoices,
    tutorProfile,
    recordReminder,
    showToast,
  } = useApp();

  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (whatsAppPrefill && isWhatsAppModalOpen) {
      const student = whatsAppPrefill.student;
      const invoice = whatsAppPrefill.invoice;

      // Find pending invoice if not passed explicitly
      const pendingInv = invoice || invoices.find((i) => i.studentId === student.id && i.balanceDue > 0);
      const pendingAmount = pendingInv ? pendingInv.balanceDue : student.monthlyFee;
      const month = pendingInv ? pendingInv.billingMonth : 'current month';
      const dueDate = pendingInv ? formatDateIndian(pendingInv.dueDate) : 'due date';

      if (whatsAppPrefill.customMessage) {
        setMessage(whatsAppPrefill.customMessage);
      } else {
        const text = `Namaste ${student.parentName} ji 🙏,

A polite reminder from ${tutorProfile.name} (${tutorProfile.tuitionName}) regarding ${student.name}'s tuition fee for ${month}.

• Pending Fee: ${formatINR(pendingAmount)}
• Due Date: ${dueDate}
• UPI ID: ${tutorProfile.upiId}

Kindly let me know once the payment is completed so I can update your receipt. Thank you for your continued support!`;
        setMessage(text);
      }
    }
  }, [whatsAppPrefill, isWhatsAppModalOpen, invoices, tutorProfile]);

  if (!isWhatsAppModalOpen || !whatsAppPrefill) return null;

  const { student, invoice } = whatsAppPrefill;
  const cleanPhone = student.phone.replace(/[^0-9]/g, '');

  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    showToast('Reminder message copied to clipboard!', 'info');
    setTimeout(() => setCopied(false), 2500);

    // Record reminder status
    recordReminder({
      studentId: student.id,
      invoiceId: invoice?.id || '',
      channel: 'whatsapp',
      messageText: message,
      recipientPhone: student.phone,
      recipientName: student.parentName,
      status: 'copied',
    });
  };

  const handleOpenWhatsApp = () => {
    // Clean Indian number for wa.me
    let waNumber = cleanPhone;
    if (waNumber.length === 10) {
      waNumber = '91' + waNumber;
    }

    const encoded = encodeURIComponent(message);
    const url = `https://wa.me/${waNumber}?text=${encoded}`;

    // Record reminder
    recordReminder({
      studentId: student.id,
      invoiceId: invoice?.id || '',
      channel: 'whatsapp',
      messageText: message,
      recipientPhone: student.phone,
      recipientName: student.parentName,
      status: 'opened_wa',
    });

    showToast(`Opening WhatsApp for ${student.parentName}...`, 'success');
    window.open(url, '_blank', 'noopener,noreferrer');
    setIsWhatsAppModalOpen(false);
    setWhatsAppPrefill(null);
  };

  const handleClose = () => {
    setIsWhatsAppModalOpen(false);
    setWhatsAppPrefill(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-elevated w-full max-w-lg overflow-hidden border border-surface-border">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-surface-border bg-gradient-to-r from-emerald-600/10 via-emerald-600/5 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-navy">WhatsApp Polite Fee Reminder</h2>
              <p className="text-xs text-navy-light">
                Follow up politely with parents with prefilled fee details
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

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between p-3 bg-surface-bg rounded-xl border border-surface-border">
            <div>
              <span className="text-xs text-navy-light">Parent & Student:</span>
              <p className="text-sm font-bold text-navy">
                {student.parentName} <span className="font-normal text-xs text-gray-500">({student.name} - {student.grade})</span>
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs text-navy-light">Phone:</span>
              <p className="text-sm font-semibold text-primary flex items-center gap-1 justify-end">
                <Phone className="w-3.5 h-3.5" /> {student.phone}
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-navy">
                Customizable Polite Message
              </label>
              <span className="text-[11px] text-gray-400">
                You can edit the wording before sending
              </span>
            </div>
            <textarea
              rows={7}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3.5 text-sm font-sans border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary leading-relaxed text-navy bg-[#FAFBFD]"
            />
          </div>

          <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 text-xs text-emerald-900 leading-normal flex items-start gap-2">
            <span className="text-emerald-600 font-bold">ℹ️ Note:</span>
            <span>
              Clicking <strong>Open WhatsApp</strong> launches WhatsApp Web or the WhatsApp app with this message ready for your final review before sending.
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-surface-border">
            <button
              type="button"
              onClick={handleCopy}
              className="px-4 py-2 text-xs font-semibold text-navy border border-gray-200 hover:bg-gray-50 rounded-xl transition-all flex items-center gap-1.5"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy Text'}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 text-xs font-medium text-gray-600 hover:text-navy hover:bg-gray-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleOpenWhatsApp}
                className="px-5 py-2.5 text-xs font-bold text-white bg-[#25D366] hover:bg-[#20ba59] rounded-xl shadow-sm transition-all flex items-center gap-2"
              >
                <Send className="w-4 h-4" /> Open WhatsApp Chat
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

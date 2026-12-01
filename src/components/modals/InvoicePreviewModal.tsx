import React from 'react';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../utils/finance';
import { formatDateIndian } from '../../utils/date';
import { X, Printer, Share2, CheckCircle2 } from 'lucide-react';

export const InvoicePreviewModal: React.FC = () => {
  const {
    authUser,
    previewInvoice,
    setPreviewInvoice,
    students,
    tutorProfile,
    markInvoicePaid,
    setIsWhatsAppModalOpen,
    setWhatsAppPrefill,
  } = useApp();

  const isTutor = authUser?.role === 'tutor';

  if (!previewInvoice) return null;

  const student = students.find((s) => s.id === previewInvoice.studentId);

  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    if (student) {
      setWhatsAppPrefill({
        student,
        invoice: previewInvoice,
      });
      setIsWhatsAppModalOpen(true);
      setPreviewInvoice(null);
    }
  };

  const handleMarkPaid = () => {
    markInvoicePaid(previewInvoice.id, 'UPI');
    setPreviewInvoice(null);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full uppercase tracking-wider">PAID IN FULL</span>;
      case 'partially_paid':
        return <span className="px-3 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-full uppercase tracking-wider">PARTIALLY PAID</span>;
      case 'overdue':
        return <span className="px-3 py-1 bg-red-100 text-red-800 text-xs font-bold rounded-full uppercase tracking-wider">OVERDUE</span>;
      default:
        return <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-bold rounded-full uppercase tracking-wider">UNPAID</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm animate-fade-in print:p-0 print:bg-white">
      <div className="bg-white rounded-2xl shadow-elevated w-full max-w-2xl max-h-[92vh] overflow-y-auto border border-surface-border print:border-none print:shadow-none print:max-w-none print:w-full">
        {/* Top Control Bar (Hidden during print) */}
        <div className="flex items-center justify-between p-4 border-b border-surface-border bg-surface-bg print:hidden">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 text-xs font-bold text-navy bg-white border border-gray-200 rounded-lg hover:bg-gray-50 flex items-center gap-1.5 transition-all shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save as PDF
            </button>
            {isTutor && (
              <>
                <button
                  onClick={handleShare}
                  className="px-3 py-1.5 text-xs font-bold text-[#25D366] bg-white border border-gray-200 rounded-lg hover:bg-emerald-50 flex items-center gap-1.5 transition-all shadow-sm"
                >
                  <Share2 className="w-3.5 h-3.5" /> WhatsApp Share
                </button>
                {previewInvoice.balanceDue > 0 && (
                  <button
                    onClick={handleMarkPaid}
                    className="px-3 py-1.5 text-xs font-bold text-white bg-primary rounded-lg hover:bg-primary-dark flex items-center gap-1.5 transition-all shadow-sm"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Paid
                  </button>
                )}
              </>
            )}
          </div>
          <button
            onClick={() => setPreviewInvoice(null)}
            className="p-1.5 text-gray-400 hover:text-navy rounded-lg hover:bg-gray-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Invoice Printable Document */}
        <div className="p-8 sm:p-10 space-y-6 text-navy">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-6 border-b border-gray-200">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center font-bold text-base">
                  ₹
                </div>
                <h1 className="text-xl font-extrabold text-navy tracking-tight">
                  {tutorProfile.tuitionName}
                </h1>
              </div>
              <p className="text-xs text-navy-light font-medium">{tutorProfile.name} • {tutorProfile.subjects.join(', ')}</p>
              <p className="text-xs text-gray-500 mt-1 max-w-sm">{tutorProfile.address}</p>
              <p className="text-xs text-gray-500">Phone: {tutorProfile.phone} | UPI: {tutorProfile.upiId}</p>
            </div>

            <div className="sm:text-right">
              <div className="inline-block mb-2">
                {getStatusBadge(previewInvoice.status)}
              </div>
              <p className="text-sm font-bold text-navy">Invoice: {previewInvoice.invoiceNumber}</p>
              <p className="text-xs text-navy-light">Billing Month: <strong>{previewInvoice.billingMonth}</strong></p>
              <p className="text-xs text-gray-500">Issued: {formatDateIndian(previewInvoice.issueDate)}</p>
              <p className="text-xs font-semibold text-red-600">Due: {formatDateIndian(previewInvoice.dueDate)}</p>
            </div>
          </div>

          {/* Student & Parent Info */}
          <div className="grid grid-cols-2 gap-4 p-4 bg-[#F8FAFC] rounded-xl border border-gray-200">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Billed To (Student):</span>
              <p className="text-sm font-bold text-navy mt-0.5">{student?.name || 'Student'}</p>
              <p className="text-xs text-navy-light">{student?.grade} • {student?.subjects.join(', ')}</p>
              <p className="text-xs text-gray-500">Enrollment ID: {student?.id}</p>
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Parent / Guardian:</span>
              <p className="text-sm font-bold text-navy mt-0.5">{student?.parentName}</p>
              <p className="text-xs text-navy-light">Contact: {student?.phone}</p>
            </div>
          </div>

          {/* Fee Table */}
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-100/80 text-navy font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Item Description</th>
                  <th className="py-3 px-4 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-navy">Monthly Tuition Fee — {previewInvoice.billingMonth}</p>
                    <p className="text-[11px] text-gray-500">Academic coaching in {student?.subjects.join(', ')}</p>
                  </td>
                  <td className="py-3 px-4 text-right font-medium">{formatINR(previewInvoice.tuitionFee)}</td>
                </tr>

                {previewInvoice.additionalCharges > 0 && (
                  <tr>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-navy">Additional Materials & Study Sheets</p>
                      <p className="text-[11px] text-gray-500">Printed assignments and mock question banks</p>
                    </td>
                    <td className="py-3 px-4 text-right font-medium">+{formatINR(previewInvoice.additionalCharges)}</td>
                  </tr>
                )}

                {previewInvoice.discount > 0 && (
                  <tr className="text-emerald-700 bg-emerald-50/40">
                    <td className="py-3 px-4 font-semibold">Special Concession / Loyalty Discount</td>
                    <td className="py-3 px-4 text-right font-semibold">-{formatINR(previewInvoice.discount)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-2">
            <div className="max-w-xs space-y-2">
              <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100">
                <p className="text-xs font-bold text-emerald-900">Payment Modes Accepted:</p>
                <p className="text-[11px] text-emerald-800 mt-0.5">UPI ID: <strong>{tutorProfile.upiId}</strong></p>
                <p className="text-[11px] text-emerald-800">Bank: {tutorProfile.bankName} (A/C: {tutorProfile.accountNumber})</p>
                <p className="text-[11px] text-emerald-800">Cash accepted directly during classroom batches.</p>
              </div>
              {previewInvoice.notes && (
                <p className="text-xs text-gray-500 italic">
                  Note: {previewInvoice.notes}
                </p>
              )}
            </div>

            <div className="w-full sm:w-64 space-y-2">
              <div className="flex justify-between text-xs text-navy-light">
                <span>Subtotal:</span>
                <span>{formatINR(previewInvoice.tuitionFee + previewInvoice.additionalCharges)}</span>
              </div>
              {previewInvoice.discount > 0 && (
                <div className="flex justify-between text-xs text-emerald-600">
                  <span>Discount:</span>
                  <span>-{formatINR(previewInvoice.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-navy pt-2 border-t border-gray-200">
                <span>Final Invoice Amount:</span>
                <span className="text-primary font-extrabold">{formatINR(previewInvoice.finalAmount)}</span>
              </div>
              <div className="flex justify-between text-xs text-emerald-700 font-semibold">
                <span>Paid Amount:</span>
                <span>{formatINR(previewInvoice.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-navy pt-2 border-t-2 border-navy">
                <span>Balance Due:</span>
                <span className={previewInvoice.balanceDue > 0 ? 'text-red-600' : 'text-emerald-600'}>
                  {formatINR(previewInvoice.balanceDue)}
                </span>
              </div>
            </div>
          </div>

          {/* Footer note */}
          <div className="pt-6 border-t border-gray-200 text-center text-xs text-gray-400">
            <p className="font-semibold text-gray-600">{tutorProfile.tagline}</p>
            <p className="text-[11px] mt-0.5">This is a computer-generated fee invoice from Teachflow Financial Assistant.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

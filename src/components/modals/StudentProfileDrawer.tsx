import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Student } from '../../types';
import { getStudentFinancialSummary, formatINR } from '../../utils/finance';
import { formatDateIndian } from '../../utils/date';
import {
  X,
  Phone,
  MessageSquare,
  Edit2,
  Trash2,
  FileText,
  Clock,
  AlertCircle,
  Plus,
  Receipt,
  BookOpen,
  Award,
  CheckCircle2,
} from 'lucide-react';

interface Props {
  student: Student | null;
  onClose: () => void;
  onEdit: (student: Student) => void;
}

export const StudentProfileDrawer: React.FC<Props> = ({ student, onClose, onEdit }) => {
  const {
    invoices,
    payments,
    reminders,
    syllabusItems,
    performanceRecords,
    upsertSyllabusItem,
    toggleSyllabusStatus,
    deleteSyllabusItem,
    savePerformanceRecord,
    deletePerformanceRecord,
    deleteStudent,
    setIsWhatsAppModalOpen,
    setWhatsAppPrefill,
    setIsRecordPaymentOpen,
    setPaymentPrefill,
    setPreviewInvoice,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'invoices' | 'payments' | 'reminders' | 'syllabus' | 'performance'>('invoices');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Syllabus form state
  const [sylDay, setSylDay] = useState<'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'>('Monday');
  const [sylSubject, setSylSubject] = useState('');
  const [sylTopic, setSylTopic] = useState('');
  const [sylHomework, setSylHomework] = useState('');

  // Performance form state
  const [perfSubject, setPerfSubject] = useState('');
  const [perfScore, setPerfScore] = useState('85');
  const [perfAttendance, setPerfAttendance] = useState('94');
  const [perfRemarks, setPerfRemarks] = useState('');

  if (!student) return null;

  const financials = getStudentFinancialSummary(student.id, invoices, payments);
  const studentInvoices = invoices.filter((i) => i.studentId === student.id);
  const studentPayments = payments.filter((p) => p.studentId === student.id);
  const studentReminders = reminders.filter((r) => r.studentId === student.id);
  const studentSyllabus = syllabusItems.filter((s) => s.studentId === student.id);
  const studentPerformance = performanceRecords.filter((p) => p.studentId === student.id);

  const handleWhatsApp = () => {
    setWhatsAppPrefill({ student });
    setIsWhatsAppModalOpen(true);
  };

  const handleRecordPayment = (invoiceId?: string) => {
    setPaymentPrefill({ studentId: student.id, invoiceId });
    setIsRecordPaymentOpen(true);
  };

  const handleDelete = () => {
    deleteStudent(student.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-navy/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white w-full max-w-xl h-full shadow-2xl flex flex-col overflow-hidden animate-slide-left border-l border-surface-border">
        {/* Header */}
        <div className="p-6 border-b border-surface-border bg-gradient-to-r from-primary/10 via-primary/5 to-transparent">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-2xl ${student.avatarColor || 'bg-primary'} text-white font-extrabold text-lg flex items-center justify-center shadow-sm`}>
                {student.name.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-navy">{student.name}</h2>
                  <span className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${student.active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>
                    {student.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-xs text-navy-light mt-0.5">
                  {student.grade} • {student.subjects.join(', ')}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-navy rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 mt-5">
            <button
              onClick={handleWhatsApp}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#25D366] hover:bg-[#20ba59] rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
            >
              <MessageSquare className="w-3.5 h-3.5" /> WhatsApp Parent
            </button>
            <a
              href={`tel:${student.phone}`}
              className="px-3.5 py-1.5 text-xs font-semibold text-navy bg-white border border-gray-200 hover:bg-gray-50 rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Phone className="w-3.5 h-3.5 text-primary" /> Call {student.phone}
            </a>
            {financials.totalPending > 0 && (
              <button
                onClick={() => handleRecordPayment()}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-primary hover:bg-primary-dark rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> Record Fee
              </button>
            )}
            <button
              onClick={() => onEdit(student)}
              className="p-1.5 text-gray-600 hover:text-navy bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-all"
              title="Edit Student"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="p-1.5 text-red-500 hover:text-red-700 bg-white border border-gray-200 hover:bg-red-50 rounded-xl transition-all"
              title="Delete Student"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Delete Confirmation Banner */}
        {showDeleteConfirm && (
          <div className="p-4 bg-red-50 border-b border-red-200 flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-2 text-xs text-red-800 font-medium">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>Are you sure you want to delete {student.name}?</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-2.5 py-1 text-xs text-gray-600 hover:bg-white rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-3 py-1 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        )}

        {/* Financial Stat Cards */}
        <div className="p-6 border-b border-surface-border bg-surface-bg/60">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-white rounded-xl border border-gray-200 shadow-soft">
              <span className="text-[11px] font-medium text-navy-light">Monthly Fee</span>
              <p className="text-base font-bold text-navy mt-0.5">{formatINR(student.monthlyFee)}</p>
              <span className="text-[10px] text-gray-400">Due {student.feeDueDay}th of mo.</span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-gray-200 shadow-soft">
              <span className="text-[11px] font-medium text-navy-light">Total Charged</span>
              <p className="text-base font-bold text-navy mt-0.5">{formatINR(financials.totalCharged)}</p>
              <span className="text-[10px] text-gray-400">{financials.invoiceCount} invoices</span>
            </div>

            <div className="p-3 bg-white rounded-xl border border-gray-200 shadow-soft">
              <span className="text-[11px] font-medium text-emerald-700">Total Paid</span>
              <p className="text-base font-bold text-emerald-700 mt-0.5">{formatINR(financials.totalPaid)}</p>
              <span className="text-[10px] text-gray-400">{financials.paymentCount} payments</span>
            </div>

            <div className={`p-3 bg-white rounded-xl border shadow-soft ${financials.totalPending > 0 ? 'border-red-200 bg-red-50/20' : 'border-gray-200'}`}>
              <span className={`text-[11px] font-medium ${financials.totalPending > 0 ? 'text-red-700' : 'text-gray-500'}`}>
                Pending Due
              </span>
              <p className={`text-base font-bold mt-0.5 ${financials.totalPending > 0 ? 'text-red-600 font-extrabold' : 'text-emerald-600'}`}>
                {formatINR(financials.totalPending)}
              </p>
              <span className="text-[10px] text-gray-400">
                {financials.totalOverdue > 0 ? `₹${financials.totalOverdue} overdue` : 'Up to date'}
              </span>
            </div>
          </div>

          {/* Student details mini-table */}
          <div className="mt-4 p-3 bg-white rounded-xl border border-gray-200 text-xs space-y-1.5 text-navy">
            <div className="flex justify-between">
              <span className="text-gray-500">Parent/Guardian:</span>
              <span className="font-semibold">{student.parentName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Joined Date:</span>
              <span>{formatDateIndian(student.joiningDate)}</span>
            </div>
            {student.notes && (
              <div className="flex justify-between pt-1 border-t border-gray-100">
                <span className="text-gray-500">Teacher Note:</span>
                <span className="italic text-gray-600 max-w-[70%] text-right">{student.notes}</span>
              </div>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex overflow-x-auto border-b border-surface-border px-4 bg-white">
          <button
            onClick={() => setActiveTab('invoices')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'invoices'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-navy'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Invoices ({studentInvoices.length})
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'payments'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-navy'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" /> Payments ({studentPayments.length})
          </button>
          <button
            onClick={() => setActiveTab('syllabus')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'syllabus'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-navy'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" /> Syllabus ({studentSyllabus.length})
          </button>
          <button
            onClick={() => setActiveTab('performance')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'performance'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-navy'
            }`}
          >
            <Award className="w-3.5 h-3.5" /> Performance ({studentPerformance.length})
          </button>
          <button
            onClick={() => setActiveTab('reminders')}
            className={`py-3 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'reminders'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-navy'
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> Reminders ({studentReminders.length})
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {activeTab === 'invoices' && (
            <div className="space-y-3">
              {studentInvoices.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-xs">
                  No invoices created yet for this student.
                </div>
              ) : (
                studentInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="p-4 bg-white rounded-xl border border-gray-200 shadow-soft hover:border-primary/40 transition-all flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-navy">{inv.invoiceNumber}</span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold rounded-full uppercase ${
                            inv.status === 'paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : inv.status === 'partially_paid'
                              ? 'bg-amber-100 text-amber-800'
                              : inv.status === 'overdue'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>
                      <p className="text-xs text-navy-light mt-1">
                        {inv.billingMonth} • Due {formatDateIndian(inv.dueDate)}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Amount: {formatINR(inv.finalAmount)} | Paid: {formatINR(inv.paidAmount)} | Balance: <strong>{formatINR(inv.balanceDue)}</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setPreviewInvoice(inv)}
                        className="px-2.5 py-1 text-xs font-medium text-navy bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200"
                      >
                        View
                      </button>
                      {inv.balanceDue > 0 && (
                        <button
                          onClick={() => handleRecordPayment(inv.id)}
                          className="px-2.5 py-1 text-xs font-bold text-white bg-primary hover:bg-primary-dark rounded-lg shadow-sm"
                        >
                          Pay
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="space-y-3">
              {studentPayments.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-xs">
                  No payments recorded yet for this student.
                </div>
              ) : (
                studentPayments.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 bg-white rounded-xl border border-gray-200 shadow-soft flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-navy">{p.receiptNumber}</span>
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {p.paymentMethod}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Date: {formatDateIndian(p.date)} {p.reference ? `• Ref: ${p.reference}` : ''}
                      </p>
                      {p.notes && <p className="text-[11px] text-gray-400 mt-0.5 italic">{p.notes}</p>}
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-extrabold text-emerald-700">+{formatINR(p.amount)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'reminders' && (
            <div className="space-y-3">
              {studentReminders.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-xs">
                  No reminders sent yet for this student.
                </div>
              ) : (
                studentReminders.map((rem) => (
                  <div
                    key={rem.id}
                    className="p-4 bg-white rounded-xl border border-gray-200 shadow-soft text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-navy flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-[#25D366]" />
                        WhatsApp to {rem.recipientName}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        {new Date(rem.sentAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-gray-600 bg-surface-bg p-2.5 rounded-lg border border-gray-100 font-mono text-[11px] whitespace-pre-wrap leading-relaxed">
                      {rem.messageText}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'syllabus' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const chosenSub = sylSubject || student.subjects[0] || 'Mathematics';
                  if (!sylTopic.trim()) return;
                  await upsertSyllabusItem({
                    studentId: student.id,
                    dayOfWeek: sylDay,
                    subject: chosenSub,
                    topic: sylTopic.trim(),
                    homework: sylHomework.trim() || undefined,
                  });
                  setSylTopic('');
                  setSylHomework('');
                }}
                className="p-4 bg-surface-bg rounded-2xl border border-gray-200 space-y-3"
              >
                <p className="text-xs font-bold text-navy">Plan Subject & Topic to Teach {student.name}</p>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={sylDay}
                    onChange={(e) => setSylDay(e.target.value as any)}
                    className="px-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-xl font-semibold text-navy"
                  >
                    {(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const).map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                  <select
                    value={sylSubject || student.subjects[0] || 'Mathematics'}
                    onChange={(e) => setSylSubject(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-xl font-semibold text-navy"
                  >
                    {student.subjects.map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Chapter / topic to teach..."
                  value={sylTopic}
                  onChange={(e) => setSylTopic(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-xl"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Homework / practice assignment (optional)"
                    value={sylHomework}
                    onChange={(e) => setSylHomework(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-xl"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-primary hover:bg-primary-dark text-white text-xs font-bold rounded-xl"
                  >
                    Save
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                {studentSyllabus.length === 0 ? (
                  <div className="text-center py-6 text-gray-400 text-xs">No daily syllabus planned yet.</div>
                ) : (
                  studentSyllabus.map((item) => (
                    <div key={item.id} className="p-3.5 bg-white rounded-xl border border-gray-200 flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-gray-100 text-navy">
                            {item.dayOfWeek}
                          </span>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-primary-mint text-primary">
                            {item.subject}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-navy">{item.topic}</p>
                        {item.homework && (
                          <p className="text-[11px] text-gray-500">Homework: {item.homework}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => toggleSyllabusStatus(item.id, item.status === 'completed' ? 'planned' : 'completed')}
                          className={`px-2 py-1 text-[10px] font-bold rounded-lg border flex items-center gap-1 ${
                            item.status === 'completed'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-white text-gray-600 border-gray-200'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {item.status === 'completed' ? 'Done' : 'Planned'}
                        </button>
                        <button
                          onClick={() => deleteSyllabusItem(item.id)}
                          className="p-1 text-gray-400 hover:text-red-600"
                          title="Delete syllabus item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'performance' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const chosenSub = perfSubject || student.subjects[0] || 'Mathematics';
                  await savePerformanceRecord({
                    studentId: student.id,
                    subject: chosenSub,
                    score: Number(perfScore) || 0,
                    maxScore: 100,
                    attendancePct: Number(perfAttendance) || 95,
                    remarks: perfRemarks.trim() || `Good consistency in ${chosenSub}`,
                  });
                  setPerfRemarks('');
                }}
                className="p-4 bg-surface-bg rounded-2xl border border-gray-200 space-y-3"
              >
                <p className="text-xs font-bold text-navy">Update Subject Performance & Remarks</p>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={perfSubject || student.subjects[0] || 'Mathematics'}
                    onChange={(e) => setPerfSubject(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-xl font-semibold text-navy"
                  >
                    {student.subjects.map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    placeholder="Score / 100"
                    value={perfScore}
                    onChange={(e) => setPerfScore(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-xl"
                  />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    placeholder="Attendance %"
                    value={perfAttendance}
                    onChange={(e) => setPerfAttendance(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-xl"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Teacher feedback / remarks for student..."
                    value={perfRemarks}
                    onChange={(e) => setPerfRemarks(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-xl"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-primary hover:bg-primary-dark text-white text-xs font-bold rounded-xl"
                  >
                    Save
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                {studentPerformance.length === 0 ? (
                  <div className="text-center py-6 text-gray-400 text-xs">No subject assessments recorded yet.</div>
                ) : (
                  studentPerformance.map((perf) => (
                    <div key={perf.id} className="p-3.5 bg-white rounded-xl border border-gray-200 flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-navy">{perf.subject}</span>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                            {perf.gradeLabel}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600">
                          Score: <strong>{perf.score}/{perf.maxScore}</strong> • Attendance: <strong>{perf.attendancePct}%</strong>
                        </p>
                        <p className="text-[11px] text-gray-500 italic">{perf.remarks}</p>
                      </div>
                      <button
                        onClick={() => deletePerformanceRecord(perf.id)}
                        className="p-1 text-gray-400 hover:text-red-600"
                        title="Delete record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Student } from '../types';
import { formatINR, getStudentFinancialSummary } from '../utils/finance';
import {
  UserPlus,
  Search,
  Phone,
  MessageSquare,
  Edit2,
  ChevronRight,
} from 'lucide-react';
import { AddStudentModal } from '../components/modals/AddStudentModal';
import { StudentProfileDrawer } from '../components/modals/StudentProfileDrawer';

export const StudentsView: React.FC = () => {
  const {
    students,
    invoices,
    payments,
    selectedStudent,
    setSelectedStudent,
    isAddStudentOpen,
    setIsAddStudentOpen,
    setIsWhatsAppModalOpen,
    setWhatsAppPrefill,
    setIsRecordPaymentOpen,
    setPaymentPrefill,
  } = useApp();

  const [studentToEdit, setStudentToEdit] = useState<Student | null>(null);
  const [gradeFilter, setGradeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'clear'>('all');
  const [localSearch, setLocalSearch] = useState('');

  const grades = ['all', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];

  const filteredStudents = students.filter((s) => {
    // Search
    const matchesSearch =
      s.name.toLowerCase().includes(localSearch.toLowerCase()) ||
      s.parentName.toLowerCase().includes(localSearch.toLowerCase()) ||
      s.phone.includes(localSearch) ||
      s.subjects.some((sub) => sub.toLowerCase().includes(localSearch.toLowerCase()));

    if (!matchesSearch) return false;

    // Grade
    if (gradeFilter !== 'all' && s.grade !== gradeFilter) return false;

    // Financial status
    if (statusFilter !== 'all') {
      const pending = invoices
        .filter((inv) => inv.studentId === s.id)
        .reduce((sum, inv) => sum + inv.balanceDue, 0);

      if (statusFilter === 'pending' && pending <= 0) return false;
      if (statusFilter === 'clear' && pending > 0) return false;
    }

    return true;
  });

  const handleWhatsApp = (student: Student, e: React.MouseEvent) => {
    e.stopPropagation();
    setWhatsAppPrefill({ student });
    setIsWhatsAppModalOpen(true);
  };

  const handleRecordPayment = (student: Student, e: React.MouseEvent) => {
    e.stopPropagation();
    setPaymentPrefill({ studentId: student.id });
    setIsRecordPaymentOpen(true);
  };

  const handleEdit = (student: Student, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setStudentToEdit(student);
    setIsAddStudentOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Header & Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">
            Student Management
          </h1>
          <p className="text-xs text-navy-light mt-0.5">
            Manage your {students.length} active tuition students, monthly fee agreements, and guardian contacts
          </p>
        </div>

        <button
          onClick={() => {
            setStudentToEdit(null);
            setIsAddStudentOpen(true);
          }}
          className="px-4 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-soft flex items-center gap-2 self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" /> Add New Student
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white rounded-2xl border border-surface-border shadow-soft flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search student, parent, or phone..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary bg-surface-bg/50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Grade filter */}
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary bg-white text-navy font-medium"
          >
            {grades.map((g) => (
              <option key={g} value={g}>
                {g === 'all' ? 'All Classes' : g}
              </option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary bg-white text-navy font-medium"
          >
            <option value="all">All Fee Statuses</option>
            <option value="pending">With Pending Fees</option>
            <option value="clear">Fully Paid Up</option>
          </select>

          <span className="text-xs text-gray-400 font-semibold pl-2">
            Showing {filteredStudents.length} of {students.length}
          </span>
        </div>
      </div>

      {/* Student Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredStudents.map((student) => {
          const fin = getStudentFinancialSummary(student.id, invoices, payments);
          const hasPending = fin.totalPending > 0;

          return (
            <div
              key={student.id}
              onClick={() => setSelectedStudent(student)}
              className="bg-white rounded-2xl border border-surface-border p-5 shadow-soft hover:shadow-card hover:border-primary/40 cursor-pointer transition-all flex flex-col justify-between group"
            >
              <div>
                {/* Header with avatar & grade */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-2xl ${student.avatarColor || 'bg-primary'} text-white font-extrabold text-sm flex items-center justify-center shadow-2xs`}
                    >
                      {student.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-navy group-hover:text-primary transition-colors">
                        {student.name}
                      </h3>
                      <p className="text-[11px] text-gray-500">
                        {student.grade} • {student.subjects.join(', ')}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 text-[10px] font-extrabold rounded-full ${
                      hasPending
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {hasPending ? `Due: ${formatINR(fin.totalPending)}` : 'Clear ✓'}
                  </span>
                </div>

                {/* Parent & Phone info */}
                <div className="mt-4 p-3 bg-surface-bg rounded-xl border border-surface-border text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Parent:</span>
                    <span className="font-semibold text-navy">{student.parentName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Monthly Fee:</span>
                    <span className="font-extrabold text-primary">{formatINR(student.monthlyFee)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Fee Due Day:</span>
                    <span className="text-navy-light">{student.feeDueDay}th of every month</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons Row */}
              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={(e) => handleWhatsApp(student, e)}
                    className="p-2 text-white bg-[#25D366] hover:bg-[#20ba59] rounded-xl transition-all shadow-2xs"
                    title="Send WhatsApp Reminder"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={`tel:${student.phone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="p-2 text-gray-600 hover:text-navy bg-gray-100 hover:bg-gray-200 rounded-xl transition-all"
                    title={`Call ${student.phone}`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                  <button
                    onClick={(e) => handleEdit(student, e)}
                    className="p-2 text-gray-600 hover:text-navy bg-gray-100 hover:bg-gray-200 rounded-xl transition-all"
                    title="Edit Student"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {hasPending ? (
                  <button
                    onClick={(e) => handleRecordPayment(student, e)}
                    className="px-3 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-2xs"
                  >
                    Record Fee
                  </button>
                ) : (
                  <span className="text-xs text-primary font-semibold flex items-center gap-1">
                    Profile <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Student Modal */}
      <AddStudentModal
        isOpen={isAddStudentOpen}
        onClose={() => {
          setIsAddStudentOpen(false);
          setStudentToEdit(null);
        }}
        studentToEdit={studentToEdit}
      />

      {/* Student Profile Drawer */}
      <StudentProfileDrawer
        student={selectedStudent}
        onClose={() => setSelectedStudent(null)}
        onEdit={(s) => handleEdit(s)}
      />
    </div>
  );
};

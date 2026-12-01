import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Student } from '../../types';
import { X, User, Phone, Calendar, IndianRupee } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  studentToEdit?: Student | null;
}

export const AddStudentModal: React.FC<Props> = ({ isOpen, onClose, studentToEdit }) => {
  const { addStudent, updateStudent, t } = useApp();

  const [name, setName] = useState('');
  const [parentName, setParentName] = useState('');
  const [phone, setPhone] = useState('');
  const [grade, setGrade] = useState('Class 10');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(['Mathematics']);
  const [monthlyFee, setMonthlyFee] = useState('2500');
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().split('T')[0]);
  const [feeDueDay, setFeeDueDay] = useState('5');
  const [notes, setNotes] = useState('');
  const [active, setActive] = useState(true);

  const availableSubjects = ['Mathematics', 'Physics', 'Science', 'Chemistry', 'Biology'];
  const grades = ['Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];

  useEffect(() => {
    if (studentToEdit) {
      setName(studentToEdit.name);
      setParentName(studentToEdit.parentName);
      setPhone(studentToEdit.phone);
      setGrade(studentToEdit.grade);
      setSelectedSubjects(studentToEdit.subjects);
      setMonthlyFee(String(studentToEdit.monthlyFee));
      setJoiningDate(studentToEdit.joiningDate);
      setFeeDueDay(String(studentToEdit.feeDueDay));
      setNotes(studentToEdit.notes || '');
      setActive(studentToEdit.active);
    } else {
      setName('');
      setParentName('');
      setPhone('+91 ');
      setGrade('Class 10');
      setSelectedSubjects(['Mathematics']);
      setMonthlyFee('2500');
      setJoiningDate(new Date().toISOString().split('T')[0]);
      setFeeDueDay('5');
      setNotes('');
      setActive(true);
    }
  }, [studentToEdit, isOpen]);

  if (!isOpen) return null;

  const toggleSubject = (sub: string) => {
    if (selectedSubjects.includes(sub)) {
      if (selectedSubjects.length > 1) {
        setSelectedSubjects(selectedSubjects.filter((s) => s !== sub));
      }
    } else {
      setSelectedSubjects([...selectedSubjects, sub]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const fee = parseInt(monthlyFee) || 0;
    const dueDay = parseInt(feeDueDay) || 5;

    if (studentToEdit) {
      updateStudent(studentToEdit.id, {
        name: name.trim(),
        parentName: parentName.trim(),
        phone: phone.trim(),
        grade,
        subjects: selectedSubjects,
        monthlyFee: fee,
        joiningDate,
        feeDueDay: dueDay,
        notes: notes.trim(),
        active,
      });
    } else {
      addStudent({
        name: name.trim(),
        parentName: parentName.trim(),
        phone: phone.trim(),
        grade,
        subjects: selectedSubjects,
        monthlyFee: fee,
        joiningDate,
        feeDueDay: dueDay,
        notes: notes.trim(),
        active: true,
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-elevated w-full max-w-xl max-h-[90vh] overflow-y-auto border border-surface-border">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-surface-border bg-surface-bg/50">
          <div>
            <h2 className="text-xl font-bold text-navy">
              {studentToEdit ? 'Edit Student Details' : 'Add New Student'}
            </h2>
            <p className="text-xs text-navy-light mt-0.5">
              Enter student academic and fee agreement details
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-navy rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Student Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Rohan Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Parent / Guardian Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Rajesh Sharma"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                WhatsApp Phone Number *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Class / Grade *
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary bg-white"
              >
                {grades.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Subjects */}
          <div>
            <label className="block text-xs font-semibold text-navy mb-1.5">
              Enrolled Subjects *
            </label>
            <div className="flex flex-wrap gap-2">
              {availableSubjects.map((sub) => {
                const isSelected = selectedSubjects.includes(sub);
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => toggleSubject(sub)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                      isSelected
                        ? 'bg-primary text-white shadow-sm'
                        : 'bg-gray-100 text-navy-muted hover:bg-gray-200'
                    }`}
                  >
                    {sub} {isSelected && '✓'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Monthly Fee (₹) *
              </label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="number"
                  required
                  min="0"
                  step="50"
                  placeholder="2500"
                  value={monthlyFee}
                  onChange={(e) => setMonthlyFee(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Fee Due Day of Month *
              </label>
              <select
                value={feeDueDay}
                onChange={(e) => setFeeDueDay(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary bg-white"
              >
                <option value="1">1st of month</option>
                <option value="5">5th of month</option>
                <option value="10">10th of month</option>
                <option value="15">15th of month</option>
                <option value="20">20th of month</option>
                <option value="25">25th of month</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy mb-1.5">
                Joining Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="date"
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          </div>

          {studentToEdit && (
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="activeStatus"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary"
              />
              <label htmlFor="activeStatus" className="text-xs font-medium text-navy cursor-pointer">
                Student is currently active (included in batch billing)
              </label>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-navy mb-1.5">
              Teacher Notes / Specific Instructions
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Preparing for CBSE Board, prefers UPI, parent travels often..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-navy hover:bg-gray-100 rounded-xl transition-colors"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-dark rounded-xl shadow-sm transition-all"
            >
              {studentToEdit ? 'Save Changes' : 'Add Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

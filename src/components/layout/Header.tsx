import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { LANGUAGES } from '../../utils/i18n';
import { formatINR } from '../../utils/finance';
import {
  Search,
  Bell,
  Plus,
  Sparkles,
  Globe,
  CheckCircle,
  FileText,
  TrendingDown,
  UserPlus,
  LogOut,
  X,
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    authUser,
    logout,
    language,
    setLanguage,
    alerts,
    students,
    invoices,
    activeTab,
    setActiveTab,
    setCurrentRole,
    setSelectedStudent,
    setPreviewInvoice,
    setIsAddStudentOpen,
    setIsCreateInvoiceOpen,
    setIsRecordPaymentOpen,
    setIsAddExpenseOpen,
    setIsAiOpen,
    setIsWhatsAppModalOpen,
    setWhatsAppPrefill,
    t,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isQuickActionsOpen, setIsQuickActionsOpen] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const quickRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotificationsOpen(false);
      }
      if (quickRef.current && !quickRef.current.contains(e.target as Node)) {
        setIsQuickActionsOpen(false);
      }
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setIsLangOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter search results
  const filteredStudents = searchQuery.trim()
    ? students.filter(
        (s) =>
          s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.parentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.phone.includes(searchQuery) ||
          s.grade.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const filteredInvoices = searchQuery.trim()
    ? invoices.filter(
        (inv) =>
          inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
          inv.billingMonth.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const handleAlertAction = (alert: (typeof alerts)[0]) => {
    setIsNotificationsOpen(false);
    if (alert.actionType === 'send_reminder') {
      const student = students.find((s) => s.id === alert.entityId);
      if (student) {
        setWhatsAppPrefill({ student });
        setIsWhatsAppModalOpen(true);
      } else {
        setActiveTab('collection');
      }
    } else if (alert.actionType === 'record_payment') {
      setActiveTab('collection');
    } else if (alert.actionType === 'view_forecast') {
      setActiveTab('cashflow');
    } else if (alert.actionType === 'create_invoice') {
      setIsCreateInvoiceOpen(true);
    }
  };

  const isTutor = authUser?.role === 'tutor';

  const currentLangObj = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  return (
    <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-surface-border px-4 sm:px-6 py-3">
      <div className="flex items-center justify-between gap-4 max-w-7xl mx-auto">
        {/* Search Bar */}
        <div className="relative flex-1 max-w-md" ref={searchRef}>
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder={t('quick_search')}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearchOpen(true);
              }}
              onFocus={() => setIsSearchOpen(true)}
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-surface-bg border border-gray-200 rounded-xl focus:outline-none focus:border-primary focus:bg-white focus:ring-1 focus:ring-primary transition-all text-navy"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-gray-400 hover:text-navy"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Live Search Popup */}
          {isSearchOpen && searchQuery.trim() && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-elevated border border-surface-border p-3 max-h-80 overflow-y-auto z-50">
              <div className="space-y-3">
                {/* Students Matches */}
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block px-2 mb-1">
                    Students ({filteredStudents.length})
                  </span>
                  {filteredStudents.length === 0 ? (
                    <p className="text-xs text-gray-400 px-2 py-1">No student match</p>
                  ) : (
                    filteredStudents.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => {
                          if (isTutor) {
                            setSelectedStudent(s);
                          } else {
                            setActiveTab('student_portal');
                          }
                          setIsSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="px-2.5 py-1.5 hover:bg-emerald-50 rounded-xl cursor-pointer flex items-center justify-between text-xs transition-colors"
                      >
                        <div>
                          <p className="font-bold text-navy">{s.name}</p>
                          <p className="text-[11px] text-gray-500">
                            {s.grade} • Parent: {s.parentName} ({s.phone})
                          </p>
                        </div>
                        <span className="font-bold text-primary">{formatINR(s.monthlyFee)}/mo</span>
                      </div>
                    ))
                  )}
                </div>

                {/* Invoices Matches */}
                <div className="pt-2 border-t border-gray-100">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block px-2 mb-1">
                    Invoices ({filteredInvoices.length})
                  </span>
                  {filteredInvoices.length === 0 ? (
                    <p className="text-xs text-gray-400 px-2 py-1">No invoice match</p>
                  ) : (
                    filteredInvoices.map((inv) => (
                      <div
                        key={inv.id}
                        onClick={() => {
                          setPreviewInvoice(inv);
                          setIsSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="px-2.5 py-1.5 hover:bg-emerald-50 rounded-xl cursor-pointer flex items-center justify-between text-xs transition-colors"
                      >
                        <div>
                          <p className="font-bold text-navy">{inv.invoiceNumber}</p>
                          <p className="text-[11px] text-gray-500">{inv.billingMonth}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-navy">{formatINR(inv.finalAmount)}</p>
                          <p className="text-[10px] text-red-500">
                            Due: {formatINR(inv.balanceDue)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Action Icons & Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Student Portal vs Tutor Mode Switcher (Admin/Tutor ONLY — hidden from Student accounts) */}
          {isTutor && (
            <div className="flex items-center bg-surface-bg p-1 rounded-2xl border border-gray-200 shadow-2xs">
              <button
                onClick={() => {
                  setActiveTab('student_portal');
                  setCurrentRole('student');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === 'student_portal'
                    ? 'bg-primary text-white shadow-soft'
                    : 'text-gray-600 hover:text-navy hover:bg-white/60'
                }`}
                title="Preview student portal"
              >
                <span>👨‍🎓 Student Portal</span>
              </button>
              <button
                onClick={() => {
                  setActiveTab('dashboard');
                  setCurrentRole('tutor');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab !== 'student_portal'
                    ? 'bg-primary text-white shadow-soft'
                    : 'text-gray-600 hover:text-navy hover:bg-white/60'
                }`}
                title="Switch to Tutor Management"
              >
                <span>👩‍🏫 Tutor View</span>
              </button>
            </div>
          )}

          {/* Teachflow AI Quick Button */}
          <button
            onClick={() => setIsAiOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-primary/10 via-primary-mint to-emerald-100 text-primary hover:bg-primary hover:text-white border border-primary/20 text-xs font-bold transition-all shadow-2xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ask AI</span>
          </button>

          {/* Quick Action Button with Dropdown (Tutor Admin ONLY) */}
          {isTutor && (
            <div className="relative" ref={quickRef}>
            <button
              onClick={() => setIsQuickActionsOpen(!isQuickActionsOpen)}
              className="flex items-center gap-1 px-3 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-soft transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Action</span>
            </button>

            {isQuickActionsOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-elevated border border-surface-border p-2 z-50 animate-fade-in space-y-1">
                <button
                  onClick={() => {
                    setIsAddStudentOpen(true);
                    setIsQuickActionsOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-navy hover:bg-emerald-50 hover:text-primary rounded-xl transition-all"
                >
                  <UserPlus className="w-4 h-4 text-primary" /> Add New Student
                </button>
                <button
                  onClick={() => {
                    setIsCreateInvoiceOpen(true);
                    setIsQuickActionsOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-navy hover:bg-emerald-50 hover:text-primary rounded-xl transition-all"
                >
                  <FileText className="w-4 h-4 text-primary" /> Create Fee Invoice
                </button>
                <button
                  onClick={() => {
                    setIsRecordPaymentOpen(true);
                    setIsQuickActionsOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-navy hover:bg-emerald-50 hover:text-primary rounded-xl transition-all"
                >
                  <CheckCircle className="w-4 h-4 text-primary" /> Record Payment
                </button>
                <button
                  onClick={() => {
                    setIsAddExpenseOpen(true);
                    setIsQuickActionsOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-navy hover:bg-emerald-50 hover:text-primary rounded-xl transition-all"
                >
                  <TrendingDown className="w-4 h-4 text-amber-600" /> Add Classroom Expense
                </button>
              </div>
            )}
          </div>
          )}

          {/* Language Selector */}
          <div className="relative" ref={langRef}>
            <button
              onClick={() => setIsLangOpen(!isLangOpen)}
              className="p-2 text-gray-500 hover:text-navy hover:bg-gray-100 rounded-xl transition-colors flex items-center gap-1"
              title="Select Language"
            >
              <Globe className="w-4 h-4" />
              <span className="text-xs font-bold uppercase hidden md:inline">{currentLangObj.code}</span>
            </button>

            {isLangOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-elevated border border-surface-border p-2 z-50 animate-fade-in max-h-72 overflow-y-auto">
                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-2 py-1">
                  Choose Language
                </div>
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => {
                      setLanguage(lang.code);
                      setIsLangOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-1.5 text-xs rounded-xl transition-colors ${
                      language === lang.code
                        ? 'bg-primary text-white font-bold'
                        : 'text-navy hover:bg-gray-100'
                    }`}
                  >
                    <span>{lang.nativeName}</span>
                    <span className="text-[10px] opacity-70">{lang.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Notifications Bell (Tutor Admin ONLY) */}
          {isTutor && (
            <div className="relative" ref={notifRef}>
            <button
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className="relative p-2 text-gray-500 hover:text-navy hover:bg-gray-100 rounded-xl transition-colors"
            >
              <Bell className="w-4 h-4" />
              {alerts.length > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white animate-pulse" />
              )}
            </button>

            {isNotificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-elevated border border-surface-border p-4 z-50 animate-fade-in max-h-96 overflow-y-auto">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-3">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold text-navy">Priority Financial Alerts</h3>
                    <span className="px-2 py-0.5 text-[10px] font-extrabold bg-red-100 text-red-700 rounded-full">
                      {alerts.length} Active
                    </span>
                  </div>
                  <button
                    onClick={() => setIsNotificationsOpen(false)}
                    className="text-gray-400 hover:text-navy"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2.5">
                  {alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-3 rounded-xl border text-xs space-y-1.5 transition-all ${
                        alert.type === 'urgent'
                          ? 'bg-red-50/50 border-red-200'
                          : alert.type === 'warning'
                          ? 'bg-amber-50/50 border-amber-200'
                          : alert.type === 'upcoming'
                          ? 'bg-blue-50/50 border-blue-200'
                          : 'bg-emerald-50/50 border-emerald-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-navy leading-snug">{alert.title}</p>
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded-md font-extrabold uppercase tracking-wide flex-shrink-0 ${
                            alert.type === 'urgent'
                              ? 'bg-red-200 text-red-900'
                              : alert.type === 'warning'
                              ? 'bg-amber-200 text-amber-900'
                              : 'bg-blue-200 text-blue-900'
                          }`}
                        >
                          {alert.type}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-600 leading-relaxed">
                        {alert.description}
                      </p>
                      <button
                        onClick={() => handleAlertAction(alert)}
                        className="mt-1 w-full py-1.5 px-2 bg-white hover:bg-gray-50 border border-gray-200 text-navy font-bold rounded-lg text-[11px] transition-all flex items-center justify-center gap-1 shadow-2xs"
                      >
                        {alert.actionLabel} →
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          )}

          <button
            onClick={logout}
            title={`Lock & Sign Out (${authUser?.email})`}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-gray-600 hover:text-red-600 hover:bg-red-50 border border-gray-200 rounded-xl transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};

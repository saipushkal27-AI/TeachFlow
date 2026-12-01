import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  FileText,
  TrendingDown,
  LineChart,
  SlidersHorizontal,
  BarChart3,
  Settings,
  Sparkles,
  GraduationCap,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const {
    authUser,
    activeTab,
    setActiveTab,
    tutorProfile,
    setIsAiOpen,
    t,
  } = useApp();

  const isTutor = authUser?.role === 'tutor';

  const navItems = isTutor
    ? [
        {
          id: 'student_portal',
          label: 'Student Portal',
          icon: GraduationCap,
          badge: 'Preview',
        },
        { id: 'dashboard', label: t('dashboard'), icon: LayoutDashboard },
        { id: 'students', label: t('students'), icon: Users },
        { id: 'collection', label: t('fee_collection'), icon: CreditCard },
        { id: 'invoices', label: t('invoices'), icon: FileText },
        { id: 'expenses', label: t('expenses'), icon: TrendingDown },
        { id: 'cashflow', label: t('cash_flow'), icon: LineChart },
        {
          id: 'whatif',
          label: t('what_if'),
          icon: SlidersHorizontal,
          badge: 'Simulator',
        },
        { id: 'reports', label: t('reports'), icon: BarChart3 },
        { id: 'settings', label: t('settings'), icon: Settings },
      ]
    : [
        {
          id: 'student_portal',
          label: 'Student Portal',
          icon: GraduationCap,
          badge: 'Active',
        },
      ];

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-surface-border h-screen sticky top-0 select-none z-30">
      {/* Brand Header */}
      <div className="p-5 border-b border-surface-border">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-dark via-primary to-primary-light flex items-center justify-center text-white shadow-card">
            <span className="font-extrabold text-xl tracking-tight">₹</span>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-xl tracking-tight text-navy">
                Teach<span className="text-primary">flow</span>
              </span>
              <span className="px-1.5 py-0.5 text-[9px] font-extrabold bg-primary-mint text-primary rounded-md uppercase tracking-wider">
                PRO
              </span>
            </div>
            <p className="text-[10px] text-navy-light font-medium tracking-tight">
              Smart Financial Assistant for Tutors
            </p>
          </div>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">
          Financial Management
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                isActive
                  ? 'bg-primary text-white shadow-soft font-bold'
                  : 'text-navy-muted hover:text-navy hover:bg-[#F0F9F5]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? 'text-white' : 'text-gray-400 group-hover:text-primary'
                  }`}
                />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded-md font-extrabold uppercase tracking-wide ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* AI Assistant Banner Card */}
        <div className="pt-4 px-1">
          <div className="p-3.5 bg-gradient-to-br from-primary/10 via-emerald-50 to-emerald-100/40 rounded-2xl border border-primary/20 space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-primary text-white flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-navy">Teachflow AI</span>
            </div>
            <p className="text-[11px] text-navy-light leading-relaxed">
              Ask questions about pending fees, upcoming rent, or cash forecasts!
            </p>
            <button
              onClick={() => setIsAiOpen(true)}
              className="w-full py-1.5 px-3 bg-primary hover:bg-primary-dark text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" /> Ask Assistant
            </button>
          </div>
        </div>
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-surface-border bg-surface-bg/60 space-y-2">
        <div className="flex items-center justify-between px-2">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            {isTutor ? 'Verified Tutor Account' : 'Verified Student Account'}
          </span>
        </div>

        <div className="flex items-center gap-2.5 p-2 bg-white rounded-xl border border-gray-200 shadow-2xs">
          <div className="w-8 h-8 rounded-lg bg-primary-mint text-primary font-extrabold text-xs flex items-center justify-center">
            {(isTutor ? tutorProfile.name : authUser?.name || 'ST')
              .split(' ')
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-navy truncate">
              {isTutor ? tutorProfile.name : authUser?.name || 'Student'}
            </p>
            <p className="text-[10px] text-gray-400 truncate">
              {isTutor ? tutorProfile.tuitionName : `Tutor: ${tutorProfile.name}`}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
};

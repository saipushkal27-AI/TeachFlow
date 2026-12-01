import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  Users,
  FileText,
  MoreHorizontal,
  TrendingDown,
  LineChart,
  SlidersHorizontal,
  BarChart3,
  Settings,
  Sparkles,
  GraduationCap,
  X,
} from 'lucide-react';

export const MobileNav: React.FC = () => {
  const { authUser, activeTab, setActiveTab, setIsAiOpen } = useApp();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const isTutor = authUser?.role === 'tutor';

  const mainNav = isTutor
    ? [
        { id: 'student_portal', label: 'My Portal', icon: GraduationCap },
        { id: 'dashboard', label: 'Tutor Desk', icon: LayoutDashboard },
        { id: 'students', label: 'Students', icon: Users },
        { id: 'invoices', label: 'Invoices', icon: FileText },
      ]
    : [{ id: 'student_portal', label: 'My Portal', icon: GraduationCap }];

  const moreNav = isTutor
    ? [
        { id: 'expenses', label: 'Expenses', icon: TrendingDown },
        { id: 'cashflow', label: 'Cash Flow', icon: LineChart },
        { id: 'whatif', label: 'What-If Simulator', icon: SlidersHorizontal },
        { id: 'reports', label: 'Reports', icon: BarChart3 },
        { id: 'settings', label: 'Settings', icon: Settings },
      ]
    : [];

  return (
    <>
      {/* More Options Drawer on Mobile */}
      {isMoreOpen && (
        <div className="fixed inset-0 z-40 bg-navy/60 backdrop-blur-sm lg:hidden animate-fade-in flex flex-col justify-end">
          <div className="bg-white rounded-t-3xl p-6 shadow-2xl border-t border-surface-border space-y-4 max-h-[70vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-sm font-bold text-navy">More Features</h3>
              <button
                onClick={() => setIsMoreOpen(false)}
                className="p-1.5 text-gray-400 hover:text-navy rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {moreNav.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setIsMoreOpen(false);
                    }}
                    className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                      isActive
                        ? 'bg-primary text-white border-primary shadow-soft'
                        : 'bg-surface-bg border-gray-200 text-navy hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="text-xs font-bold">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => {
                setIsAiOpen(true);
                setIsMoreOpen(false);
              }}
              className="w-full py-3 px-4 bg-gradient-to-r from-primary to-primary-dark text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-card"
            >
              <Sparkles className="w-4 h-4" /> Open Teachflow AI Assistant
            </button>
          </div>
        </div>
      )}

      {/* Fixed Bottom Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-surface-border py-2 px-3 shadow-elevated">
        <div className="flex items-center justify-around">
          {mainNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all ${
                  isActive ? 'text-primary font-bold' : 'text-gray-400 hover:text-navy'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5px]' : ''}`} />
                <span className="text-[10px]">{item.label}</span>
              </button>
            );
          })}

          {isTutor ? (
            <button
              onClick={() => setIsMoreOpen(true)}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all ${
                moreNav.some((m) => m.id === activeTab) ? 'text-primary font-bold' : 'text-gray-400 hover:text-navy'
              }`}
            >
              <MoreHorizontal className="w-5 h-5" />
              <span className="text-[10px]">More</span>
            </button>
          ) : (
            <button
              onClick={() => setIsAiOpen(true)}
              className="flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all text-primary font-bold"
            >
              <Sparkles className="w-5 h-5" />
              <span className="text-[10px]">Ask AI</span>
            </button>
          )}
        </div>
      </nav>
    </>
  );
};

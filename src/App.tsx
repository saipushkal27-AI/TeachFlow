import React from 'react';
import { useApp } from './context/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { MobileNav } from './components/layout/MobileNav';
import { ToastContainer } from './components/common/ToastContainer';

// Views
import { DashboardView } from './views/DashboardView';
import { StudentsView } from './views/StudentsView';
import { FeeCollectionView } from './views/FeeCollectionView';
import { InvoicesView } from './views/InvoicesView';
import { ExpensesView } from './views/ExpensesView';
import { CashFlowView } from './views/CashFlowView';
import { WhatIfView } from './views/WhatIfView';
import { ReportsView } from './views/ReportsView';
import { SettingsView } from './views/SettingsView';
import { StudentPortalView } from './views/StudentPortalView';
import { LoginView } from './views/LoginView';

// Global Modals & Drawers
import { RecordPaymentModal } from './components/modals/RecordPaymentModal';
import { CreateInvoiceModal } from './components/modals/CreateInvoiceModal';
import { AddExpenseModal } from './components/modals/AddExpenseModal';
import { WhatsAppReminderModal } from './components/modals/WhatsAppReminderModal';
import { InvoicePreviewModal } from './components/modals/InvoicePreviewModal';
import { StudentProfileDrawer } from './components/modals/StudentProfileDrawer';
import { AddStudentModal } from './components/modals/AddStudentModal';
import { AiAssistantDrawer } from './components/ai/AiAssistantDrawer';

export const MainApp: React.FC = () => {
  const {
    authUser,
    isAuthChecking,
    isLoading,
    loadError,
    reloadData,
    activeTab,
    isAddStudentOpen,
    setIsAddStudentOpen,
    isAddExpenseOpen,
    setIsAddExpenseOpen,
    selectedStudent,
    setSelectedStudent,
  } = useApp();

  if (isAuthChecking || isLoading) {
    return (
      <div className="min-h-screen bg-[#F6F8FC] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center font-extrabold text-2xl shadow-card animate-pulse mb-4">
          ₹
        </div>
        <h2 className="text-lg font-extrabold text-navy">Loading Teachflow...</h2>
        <p className="text-xs text-navy-light mt-1">
          {isAuthChecking ? 'Checking private session' : 'Loading your tuition records'}
        </p>
      </div>
    );
  }

  if (!authUser) {
    return (
      <>
        <LoginView />
        <ToastContainer />
      </>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#F6F8FC] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white p-6 rounded-3xl border border-red-200 shadow-card max-w-md space-y-3">
          <h2 className="text-base font-extrabold text-red-700">Server Connection Issue</h2>
          <p className="text-xs text-gray-600">{loadError}</p>
          <button
            onClick={reloadData}
            className="px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-soft"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const renderActiveView = () => {
    if (authUser.role !== 'tutor') {
      return <StudentPortalView />;
    }

    switch (activeTab) {
      case 'student_portal':
        return <StudentPortalView />;
      case 'dashboard':
        return <DashboardView />;
      case 'students':
        return <StudentsView />;
      case 'collection':
        return <FeeCollectionView />;
      case 'invoices':
        return <InvoicesView />;
      case 'expenses':
        return <ExpensesView />;
      case 'cashflow':
        return <CashFlowView />;
      case 'whatif':
        return <WhatIfView />;
      case 'reports':
        return <ReportsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F6F8FC] text-navy font-sans antialiased">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-8">
        <Header />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {renderActiveView()}
        </main>
      </div>

      {/* Mobile Navigation */}
      <MobileNav />

      {/* Global Modals & Drawers */}
      <InvoicePreviewModal />
      <AiAssistantDrawer />
      {authUser.role === 'tutor' && (
        <>
          <RecordPaymentModal />
          <CreateInvoiceModal />
          <AddExpenseModal
            isOpen={isAddExpenseOpen}
            onClose={() => setIsAddExpenseOpen(false)}
          />
          <AddStudentModal
            isOpen={isAddStudentOpen}
            onClose={() => setIsAddStudentOpen(false)}
          />
          <WhatsAppReminderModal />
          <StudentProfileDrawer
            student={selectedStudent}
            onClose={() => setSelectedStudent(null)}
            onEdit={() => {
              setSelectedStudent(null);
              setIsAddStudentOpen(true);
            }}
          />
        </>
      )}

      {/* Notification Toast Stream */}
      <ToastContainer />
    </div>
  );
};

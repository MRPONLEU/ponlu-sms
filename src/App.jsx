import React from 'react';
import { SchoolProvider, useSchool } from './context/SchoolContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { StaffManagement } from './components/StaffManagement';
import { ClassManagement } from './components/ClassManagement';
import { StudentManagement } from './components/StudentManagement';
import { AttendanceManagement } from './components/AttendanceManagement';
import { GradingManagement } from './components/GradingManagement';
import { ReportsManagement } from './components/ReportsManagement';
import { TimetableManagement } from './components/TimetableManagement';
import { AnnouncementsManagement } from './components/AnnouncementsManagement';
import { SettingsAndBackup } from './components/SettingsAndBackup';
import { MeetingsManagement } from './components/MeetingsManagement';
import { LeaveManagement } from './components/LeaveManagement';
import { FundraisingManagement } from './components/FundraisingManagement';
import { LoginScreen } from './components/LoginScreen';
import {
  Check,
  AlertCircle,
  Info,
  X,
  LayoutDashboard,
  CalendarCheck,
  FileSpreadsheet,
  Menu
} from 'lucide-react';

const MainApp = () => {
  const {
    currentUser,
    canUserAccessTab,
    activeTab,
    setActiveTab,
    toasts,
    dismissToast,
    mobileMenuOpen,
    closeMobileMenu,
    toggleMobileMenu
  } = useSchool();

  if (!currentUser) {
    return <LoginScreen />;
  }

  const renderActiveView = () => {
    if (!canUserAccessTab(currentUser, activeTab)) {
      return (
        <div className="page-content">
          <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #fecaca', padding: '40px 24px', textAlign: 'center', maxWidth: '520px', margin: '40px auto' }}>
            <h3 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 800, color: '#b91c1c' }}>
              គ្មានសិទ្ធិចូលប្រើមុខងារនេះទេ
            </h3>
            <p style={{ margin: '0 0 18px', fontSize: '13px', color: '#64748b' }}>
              តួនាទី «{currentUser.role}» មិនទាន់ត្រូវបាននាយកសាលាអនុញ្ញាតឲ្យចូលប្រើផ្នែកនេះទេ។
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setActiveTab('dashboard')}
            >
              ត្រឡប់ទៅផ្ទាំងទំព័រដើម
            </button>
          </div>
        </div>
      );
    }
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'staff':
        return <StaffManagement />;
      case 'classes':
        return <ClassManagement />;
      case 'students':
        return <StudentManagement />;
      case 'attendance':
        return <AttendanceManagement />;
      case 'grades':
        return <GradingManagement />;
      case 'reports':
        return <ReportsManagement />;
      case 'meetings':
        return <MeetingsManagement />;
      case 'leave':
        return <LeaveManagement />;
      case 'fundraising':
        return <FundraisingManagement />;
      case 'timetable':
        return <TimetableManagement />;
      case 'announcements':
        return <AnnouncementsManagement />;
      case 'settings':
        return <SettingsAndBackup />;
      default:
        return <Dashboard />;
    }
  };

  const getToastIcon = (type) => {
    switch (type) {
      case 'success':
        return <Check size={18} strokeWidth={2.6} style={{ flexShrink: 0 }} />;
      case 'warning':
      case 'error':
        return <AlertCircle size={18} strokeWidth={2.2} style={{ flexShrink: 0 }} />;
      default:
        return <Info size={18} strokeWidth={2.2} style={{ flexShrink: 0 }} />;
    }
  };

  return (
    <div className="app-layout">
      {/* Sidebar Drawer Backdrop for Mobile */}
      <div
        className={`sidebar-backdrop ${mobileMenuOpen ? 'active' : ''}`}
        onClick={closeMobileMenu}
        aria-hidden="true"
      />

      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="main-wrapper">
        <Header />
        {renderActiveView()}
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav no-print" aria-label="Mobile Navigation">
        <button
          className={`mobile-nav-btn ${mobileMenuOpen ? 'active' : ''}`}
          onClick={toggleMobileMenu}
          aria-label="បើកម៉ឺនុយពេញលេញ"
        >
          <Menu size={20} className="mobile-nav-icon" />
          <span>ម៉ឺនុយ</span>
        </button>

        <button
          className={`mobile-nav-btn ${activeTab === 'attendance' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('attendance');
            closeMobileMenu();
          }}
        >
          <CalendarCheck size={20} className="mobile-nav-icon" />
          <span>វត្តមាន</span>
        </button>

        <button
          className={`mobile-nav-btn ${activeTab === 'reports' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('reports');
            closeMobileMenu();
          }}
        >
          <FileSpreadsheet size={20} className="mobile-nav-icon" />
          <span>របាយការណ៍</span>
        </button>

        <button
          className={`mobile-nav-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('dashboard');
            closeMobileMenu();
          }}
        >
          <LayoutDashboard size={20} className="mobile-nav-icon" />
          <span>ទំព័រដើម</span>
        </button>
      </nav>

      {/* Toast Notification Container */}
      <div className="toast-container no-print">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            {getToastIcon(toast.type)}
            <span className="toast-message">{toast.message}</span>
            <button
              type="button"
              className="toast-close-btn"
              onClick={() => dismissToast(toast.id)}
              aria-label="បិទសារ"
            >
              <X size={16} strokeWidth={2.4} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <SchoolProvider>
      <MainApp />
    </SchoolProvider>
  );
}

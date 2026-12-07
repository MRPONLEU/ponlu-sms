import React, { useState } from 'react';
import { useSchool } from '../context/SchoolContext';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  Award,
  FileSpreadsheet,
  Calendar,
  Bell,
  Settings,
  ChevronUp,
  ChevronDown,
  BarChart3,
  ClipboardList,
  FileText,
  Wallet,
  LogOut,
  LogIn,
  User
} from 'lucide-react';

const REPORT_SUBMENU_GROUPS = [
  {
    id: 'monthly',
    label: 'របាយការណ៍ប្រចាំខែ',
    icon: Calendar,
    defaultReport: 'honors',
    reportTypes: ['honors', 'grades', 'grades_2col', 'student_transcript', 'attendance', 'monthly_attendance_matrix', 'tracking_book', 'grade_mention_report']
  },
  {
    id: 'annual',
    label: 'របាយការណ៍ប្រចាំឆ្នាំ',
    icon: BarChart3,
    defaultReport: 'certificate',
    reportTypes: ['certificate', 'stats', 'age_report']
  },
  {
    id: 'class_admin',
    label: 'រដ្ឋបាលថ្នាក់',
    icon: ClipboardList,
    defaultReport: 'idcard',
    reportTypes: ['idcard', 'biodata', 'book_borrowing', 'inventory', 'committee', 'class_mgmt_committee']
  }
];

export const Sidebar = () => {
  const {
    activeTab,
    setActiveTab,
    activeReportType,
    setActiveReportType,
    staffList,
    studentList,
    classList,
    schoolInfo,
    mobileMenuOpen,
    closeMobileMenu,
    currentUser,
    logout,
    canUserAccessTab,
    unreadAnnouncementsCount
  } = useSchool();

  const [reportsMenuOpen, setReportsMenuOpen] = useState(true);

  const matchedStaff = currentUser
    ? staffList.find(
        (s) =>
          s.id === currentUser.id ||
          (currentUser.username && s.username === currentUser.username) ||
          (currentUser.name && s.nameKh === currentUser.name)
      )
    : null;
  const userPhoto = currentUser?.photo || matchedStaff?.photo || '';

  const menuItems = [
    {
      id: 'dashboard',
      label: 'ផ្ទាំងទំព័រដើម',
      icon: LayoutDashboard,
      badge: null
    },
    {
      id: 'staff',
      label: 'បុគ្គលិក',
      icon: Users,
      badge: staffList.length
    },
    {
      id: 'classes',
      label: 'ថ្នាក់រៀន',
      icon: BookOpen,
      badge: classList.length
    },
    {
      id: 'students',
      label: 'សិស្ស',
      icon: GraduationCap,
      badge: studentList.length
    },
    {
      id: 'attendance',
      label: 'វត្តមាន',
      icon: CalendarCheck,
      badge: null
    },
    {
      id: 'grades',
      label: 'ពិន្ទុ & ចំណាត់ថ្នាក់',
      icon: Award,
      badge: null
    },
    {
      id: 'reports',
      label: 'របាយការណ៍ & PDF',
      icon: FileSpreadsheet,
      badge: 'PDF'
    },
    {
      id: 'meetings',
      label: 'គ្រប់គ្រងការប្រជុំ',
      icon: CalendarCheck,
      badge: 'ថ្មី'
    },
    {
      id: 'leave',
      label: 'ពាក្យសុំច្បាប់',
      icon: FileText,
      badge: 'ថ្មី'
    },
    {
      id: 'fundraising',
      label: 'ប្រមូលថវិកា',
      icon: Wallet,
      badge: 'ថ្មី'
    },
    {
      id: 'timetable',
      label: 'កាលវិភាគ',
      icon: Calendar,
      badge: null
    },
    {
      id: 'announcements',
      label: 'សេចក្តីជូនដំណឹង',
      icon: Bell,
      badge: unreadAnnouncementsCount > 0 ? unreadAnnouncementsCount : null
    },
    {
      id: 'settings',
      label: 'ការកំណត់ & បម្រុងទុក',
      icon: Settings,
      badge: null
    }
  ];

  return (
    <aside className={`sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
      {/* Brand Header */}
      <div className="sidebar-header">
        {/* Desktop: Logo & Program Name */}
        <div className="sidebar-desktop-brand">
          <div className="school-logo-badge" title={schoolInfo?.nameKh || 'សាលាបឋមសិក្សាបុស្សធំ'}>
            <img
              src="/logo.png"
              alt="SMS Logo"
              className="school-logo-img"
              onError={(e) => {
                e.currentTarget.src = '/logo.svg';
              }}
            />
          </div>
          <h1 className="school-name-khmer">កម្មវិធីគ្រប់គ្រងសាលារៀនទំនើប</h1>
          <div className="school-sub-khmer">{schoolInfo?.nameKh || 'សាលាបឋមសិក្សាបុស្សធំ'}</div>
        </div>

        {/* Mobile: User Profile & Logout */}
        <div className="sidebar-mobile-user">
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 255, 255, 0.16)',
              border: '1.5px solid rgba(255, 255, 255, 0.35)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              flexShrink: 0
            }}
          >
            {userPhoto ? (
              <img
                src={userPhoto}
                alt={currentUser?.name || 'User'}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <User size={20} />
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: '14px',
                fontWeight: 700,
                color: '#ffffff',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                lineHeight: 1.35
              }}
            >
              {currentUser?.name || 'មិនទាន់ចូលគណនី'}
            </div>
            <div
              style={{
                fontSize: '11.5px',
                color: 'rgba(255, 255, 255, 0.72)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                marginTop: '1px'
              }}
            >
              {currentUser?.role || 'ភ្ញៀវ'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              closeMobileMenu();
              logout();
            }}
            title={currentUser ? 'ចាកចេញពីប្រព័ន្ធ (Logout)' : 'ចូលប្រព័ន្ធ (Login)'}
            aria-label={currentUser ? 'ចាកចេញ' : 'ចូល'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '6px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'transparent',
              color: currentUser ? '#fca5a5' : '#93c5fd',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            {currentUser ? <LogOut size={19} /> : <LogIn size={19} />}
          </button>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="sidebar-nav">
        {menuItems
          .filter((item) => canUserAccessTab(currentUser, item.id))
          .map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          if (item.id === 'reports') {
            return (
              <div key={item.id} style={{ display: 'flex', flexDirection: 'column' }}>
                <button
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    if (activeTab !== 'reports') {
                      setActiveTab('reports');
                      setReportsMenuOpen(true);
                    } else {
                      setReportsMenuOpen((prev) => !prev);
                    }
                  }}
                >
                  <div className="nav-icon">
                    <Icon size={18} />
                  </div>
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {reportsMenuOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                {reportsMenuOpen && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px',
                      paddingLeft: '24px',
                      marginTop: '2px',
                      marginBottom: '4px'
                    }}
                  >
                    {REPORT_SUBMENU_GROUPS.map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive =
                        activeTab === 'reports' && sub.reportTypes.includes(activeReportType);
                      return (
                        <button
                          key={sub.id}
                          className={`nav-item ${isSubActive ? 'active' : ''}`}
                          style={{
                            padding: '8px 12px',
                            fontSize: '13px',
                            opacity: isSubActive ? 1 : 0.88
                          }}
                          onClick={() => {
                            setActiveTab('reports');
                            if (!sub.reportTypes.includes(activeReportType)) {
                              setActiveReportType(sub.defaultReport);
                            }
                            closeMobileMenu();
                          }}
                        >
                          <div className="nav-icon" style={{ width: '20px' }}>
                            <SubIcon size={15} />
                          </div>
                          <span style={{ flex: 1, textAlign: 'left' }}>{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return (
            <button
              key={item.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(item.id);
                closeMobileMenu();
              }}
            >
              <div className="nav-icon">
                <Icon size={18} />
              </div>
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.badge && <span className="nav-badge">{item.badge}</span>}
            </button>
          );
        })}
      </nav>

      {/* Sidebar Footer */}
      <div className="sidebar-footer">
        <span className="version-tag">BOS THOM V1.0 PRO</span>
        <span>ប្រព័ន្ធគ្រប់គ្រងសាលាបឋមសិក្សា</span>
      </div>
    </aside>
  );
};

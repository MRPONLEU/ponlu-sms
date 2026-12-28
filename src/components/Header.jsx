import React from 'react';
import { useSchool } from '../context/SchoolContext';
import {
  ChevronLeft,
  Bell,
  Menu,
  LogOut,
  Filter,
  Settings,
  Printer,
  Search,
  FileSpreadsheet,
  UserPlus
} from 'lucide-react';

export const Header = () => {
  const { activeTab, schoolInfo, showToast, toggleMobileMenu, setActiveTab, currentUser, logout, unreadAnnouncementsCount } = useSchool();

  const getPageInfo = () => {
    switch (activeTab) {
      case 'dashboard':
        return { title: 'ផ្ទាំងទំព័រដើម', subtitle: 'ទិដ្ឋភាពទូទៅនៃដំណើរការសាលាបឋមសិក្សាបុស្សធំ' };
      case 'staff':
        return { title: 'បុគ្គលិក', subtitle: 'បញ្ជីឈ្មោះបុគ្គលិក និងលោកគ្រូ-អ្នកគ្រូបង្រៀនទាំងអស់' };
      case 'classes':
        return { title: 'ថ្នាក់រៀន', subtitle: 'គ្រប់គ្រងកម្រិតថ្នាក់ពីទី១ ដល់ ទី៦ និងបន្ទប់រៀន' };
      case 'students':
        return { title: 'សិស្សានុសិស្ស', subtitle: 'បញ្ជីឈ្មោះ និងព័ត៌មានលម្អិតរបស់សិស្សគ្រប់កម្រិតថ្នាក់' };
      case 'attendance':
        return { title: 'វត្តមានប្រចាំថ្ងៃ', subtitle: 'ស្រង់វត្តមានសិស្សតាមថ្នាក់រៀន និងកាលបរិច្ឆេទ' };
      case 'grades':
        return { title: 'ពិន្ទុ & ចំណាត់ថ្នាក់', subtitle: 'តារាងស្រង់ពិន្ទុប្រចាំខែ និងចេញតារាងកិត្តិយស' };
      case 'reports':
        return { title: 'របាយការណ៍', subtitle: 'ទាញយកតារាងកិត្តិយសសិស្សឆ្នើម បញ្ជីពិន្ទុ និងស្ថិតិសាលារៀនជាទម្រង់ PDF' };
      case 'meetings':
        return { title: 'គ្រប់គ្រងការប្រជុំ & លិខិតអញ្ជើញ', subtitle: 'បង្កើតកាលវិភាគប្រជុំ លិខិតអញ្ជើញផ្លូវការ និងស្រង់បញ្ជីវត្តមាន-អវត្តមាន' };
      case 'leave':
        return { title: 'ពាក្យសុំច្បាប់', subtitle: 'បង្កើត រក្សាទុក និងបោះពុម្ពពាក្យសុំច្បាប់បុគ្គលិក' };
      case 'fundraising':
        return { title: 'ប្រមូលថវិកា', subtitle: 'គ្រប់គ្រងការប្រមូលថវិកា និងបញ្ជីចំណូល-ចំណាយ' };
      case 'timetable':
        return { title: 'កាលវិភាគបង្រៀន', subtitle: 'កាលវិភាគប្រចាំសប្តាហ៍តាមមុខវិជ្ជា និងវេនសិក្សា' };
      case 'announcements':
        return { title: 'សេចក្តីជូនដំណឹង', subtitle: 'សេចក្តីជូនដំណឹង និងសេចក្តីណែនាំផ្ទៃក្នុងរបស់សាលា' };
      case 'settings':
        return { title: 'ការកំណត់ & បម្រុងទុក', subtitle: 'កំណត់ព័ត៌មានសាលា និងការបម្រុងទុកទិន្នន័យ (Backup)' };
      default:
        return { title: 'ប្រព័ន្ធគ្រប់គ្រងសាលា', subtitle: schoolInfo.nameKh };
    }
  };

  const { title, subtitle } = getPageInfo();

  return (
    <header className={`top-header ${activeTab === 'dashboard' ? 'is-dashboard' : 'is-subpage'}`}>
      {/* Mobile Subpage Title (Shown on Mobile when not on Dashboard) */}
      {activeTab !== 'dashboard' && (
        <span className="mobile-subpage-title">
          <button
            type="button"
            className="mobile-back-btn"
            onClick={() => setActiveTab('dashboard')}
            aria-label="ត្រឡប់ក្រោយ"
            title="ត្រឡប់ក្រោយ"
          >
            <ChevronLeft size={24} strokeWidth={2.4} />
          </button>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
        </span>
      )}
      {/* Left: Desktop Title & Subtitle */}
      <div className="header-left desktop-only-flex">
        <button
          className="mobile-menu-toggle-btn no-print"
          onClick={toggleMobileMenu}
          aria-label="បើកម៉ឺនុយ"
          title="បើកម៉ឺនុយ"
        >
          <Menu size={22} />
        </button>

        <div className="header-title-box">
          <div className="header-title-bar">
            <span className="page-main-title">{title}</span>
          </div>
          <span className="page-subtitle">{subtitle}</span>
        </div>
      </div>

      {/* Mobile Brand (Logo & School Name) */}
      <div className="header-mobile-brand">
        <div className="mobile-brand-logo-badge">
          <img
            src="/logo.png"
            alt="SMS Logo"
            className="mobile-brand-logo-img"
            onError={(e) => {
              e.currentTarget.src = '/logo.svg';
            }}
          />
        </div>
        <div className="mobile-brand-text">
          <span className="mobile-brand-kh">{schoolInfo?.nameKh || 'សាលាបឋមសិក្សាបុស្សធំ'}</span>
          <span className="mobile-brand-en">{schoolInfo?.nameEn?.toUpperCase() || 'BOSTHOM PRIMARY SCHOOL'}</span>
        </div>
      </div>

      {/* Right: Mobile Report Actions, User Badge, Notification Bell & Logout */}
      <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {activeTab === 'students' && (
          <div className="mobile-header-report-actions">
            <button
              type="button"
              className="mobile-header-plain-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('students-toolbar-action', { detail: 'search' }))}
              title="ស្វែងរក និងត្រងទិន្នន័យសិស្ស"
              aria-label="ស្វែងរកសិស្ស"
            >
              <Search size={19} strokeWidth={2.2} />
            </button>
            <button
              type="button"
              className="mobile-header-plain-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('students-toolbar-action', { detail: 'import' }))}
              title="នាំចូលសិស្សពី Excel (MoEYS / PLP)"
              aria-label="នាំចូលសិស្សពី Excel"
            >
              <FileSpreadsheet size={19} strokeWidth={2.2} />
            </button>
            <button
              type="button"
              className="mobile-header-plain-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('students-toolbar-action', { detail: 'add' }))}
              title="ចុះឈ្មោះសិស្សថ្មី"
              aria-label="ចុះឈ្មោះសិស្សថ្មី"
            >
              <UserPlus size={20} strokeWidth={2.2} />
            </button>
          </div>
        )}
        {activeTab === 'staff' && (
          <div className="mobile-header-report-actions">
            <button
              type="button"
              className="mobile-header-plain-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('staff-toolbar-action', { detail: 'search' }))}
              title="ស្វែងរក និងត្រងទិន្នន័យបុគ្គលិក"
              aria-label="ស្វែងរកបុគ្គលិក"
            >
              <Search size={19} strokeWidth={2.2} />
            </button>
            <button
              type="button"
              className="mobile-header-plain-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('staff-toolbar-action', { detail: 'add' }))}
              title="បន្ថែមបុគ្គលិកថ្មី"
              aria-label="បន្ថែមបុគ្គលិកថ្មី"
            >
              <UserPlus size={20} strokeWidth={2.2} />
            </button>
          </div>
        )}
        {activeTab === 'attendance' && (
          <div className="mobile-header-report-actions">
            <button
              type="button"
              className="mobile-header-icon-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('attendance-toolbar-action', { detail: 'filter' }))}
              title="តម្រង (Filter)"
              aria-label="Filter"
            >
              <Filter size={17} />
            </button>
          </div>
        )}
        {activeTab === 'grades' && (
          <div className="mobile-header-report-actions">
            <button
              type="button"
              className="mobile-header-icon-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('grades-toolbar-action', { detail: 'import' }))}
              title="នាំចូលពិន្ទុពី Excel (PLP)"
              aria-label="នាំចូលពិន្ទុពី Excel"
            >
              <FileSpreadsheet size={17} />
            </button>
            <button
              type="button"
              className="mobile-header-icon-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('grades-toolbar-action', { detail: 'filter' }))}
              title="តម្រង (Filter)"
              aria-label="Filter"
            >
              <Filter size={17} />
            </button>
          </div>
        )}
        {activeTab === 'leave' && (
          <div className="mobile-header-report-actions">
            <button
              type="button"
              className="mobile-header-plain-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('leave-toolbar-action', { detail: 'filter' }))}
              title="តម្រង (Filter)"
              aria-label="Filter"
            >
              <Filter size={19} strokeWidth={2.2} />
            </button>
          </div>
        )}
        {activeTab === 'reports' && (
          <div className="mobile-header-report-actions">
            <button
              type="button"
              className="mobile-header-icon-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('reports-toolbar-action', { detail: 'filter' }))}
              title="តម្រង (Filter)"
              aria-label="Filter"
            >
              <Filter size={17} />
            </button>
            <button
              type="button"
              className="mobile-header-icon-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('reports-toolbar-action', { detail: 'setting' }))}
              title="កំណត់ទម្រង់របាយការណ៍"
              aria-label="Setting"
            >
              <Settings size={17} />
            </button>
            <button
              type="button"
              className="mobile-header-icon-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('reports-toolbar-action', { detail: 'print' }))}
              title="បោះពុម្ពរបាយការណ៍"
              aria-label="បោះពុម្ព"
            >
              <Printer size={17} />
            </button>
          </div>
        )}
        {currentUser && (
          <div
            className="desktop-only-flex"
            style={{
              alignItems: 'center',
              gap: '6px',
              padding: '5px 10px',
              borderRadius: '8px',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              fontSize: '12px',
              color: '#1e293b'
            }}
          >
            <strong>{currentUser.name}</strong>
            <span style={{ color: '#64748b' }}>({currentUser.role})</span>
          </div>
        )}
        <button
          className="icon-action-btn notification-btn"
          title="សារជូនដំណឹង"
          onClick={() => {
            setActiveTab('announcements');
            if (unreadAnnouncementsCount > 0) {
              showToast(`អ្នកមាន ${unreadAnnouncementsCount} សេចក្តីជូនដំណឹងថ្មី!`, 'info');
            }
          }}
          aria-label="សារជូនដំណឹង"
        >
          <Bell size={20} />
          {unreadAnnouncementsCount > 0 && <span className="notification-dot"></span>}
        </button>
        {currentUser && (
          <button
            type="button"
            className="mobile-hide-btn"
            onClick={logout}
            title="ចាកចេញពីប្រព័ន្ធ"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 10px',
              borderRadius: '8px',
              border: '1px solid #fecaca',
              backgroundColor: '#fef2f2',
              color: '#dc2626',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <LogOut size={15} />
            <span className="desktop-only-flex">ចាកចេញ</span>
          </button>
        )}
      </div>
    </header>
  );
};

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSchool } from '../context/SchoolContext';
import { AbsentStudentsModal } from './AbsentStudentsModal';
import {
  Users,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  Award,
  ArrowUpRight,
  TrendingUp,
  UserPlus,
  FileText,
  Clock,
  PhoneCall,
  CheckCircle2,
  FileSpreadsheet,
  ClipboardList,
  Wallet,
  Calendar,
  Bell,
  Settings
} from 'lucide-react';

export const Dashboard = () => {
  const {
    schoolInfo,
    studentList,
    staffList,
    classList,
    announcements,
    attendanceRecords,
    updateStudent,
    showToast,
    setActiveTab,
    currentUser,
    canUserAccessTab,
    unreadAnnouncementsCount,
    toggleMobileMenu
  } = useSchool();

  const [showAbsentModal, setShowAbsentModal] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const topSentinelRef = useRef(null);

  useEffect(() => {
    const handleScroll = (e) => {
      let scrolledPast = false;
      if (topSentinelRef.current) {
        const rect = topSentinelRef.current.getBoundingClientRect();
        setIsScrolled((prev) => {
          if (!prev && rect.top < -35) return true;
          if (prev && rect.top > -10) return false;
          return prev;
        });
        return;
      }
      const y = Math.max(
        window.scrollY || 0,
        document.documentElement?.scrollTop || 0,
        document.body?.scrollTop || 0,
        e?.target?.scrollTop || 0
      );
      setIsScrolled((prev) => {
        if (!prev && y > 45) return true;
        if (prev && y < 10) return false;
        return prev;
      });
    };
    window.addEventListener('scroll', handleScroll, { passive: true, capture: true });
    document.body.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll, { capture: true });
      document.body.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Aggregate stats
  const totalStudents = classList.reduce((acc, c) => acc + (c.studentCount || 0), 0) || studentList.length;
  const femaleStudents = classList.reduce((acc, c) => acc + (c.femaleCount || 0), 0) || Math.round(studentList.length * 0.48);
  const activeStaff = staffList.filter((s) => s.status === 'active').length;
  const femaleStaff = staffList.filter((s) => s.gender === 'ស្រី').length;

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Compute absent students list for today from attendanceRecords
  const absentStudentsToday = useMemo(() => {
    const list = [];
    const prefix = `${todayStr}_`;

    // Helper to get phone directly from studentList (ផ្ទាំងសិស្សានុសិស្ស)
    const resolvePhoneFromList = (st) => {
      if (!st) return '';
      if (st.guardianPhone && st.guardianPhone.trim() && st.guardianPhone !== '-') {
        return st.guardianPhone.trim();
      }
      if (st.phone && st.phone.trim() && st.phone !== '-') {
        return st.phone.trim();
      }
      if (st.nameKh) {
        const targetName = st.nameKh.trim().toLowerCase();
        const matched = studentList.find(
          (s) =>
            s.nameKh &&
            s.nameKh.trim().toLowerCase() === targetName &&
            s.guardianPhone &&
            s.guardianPhone.trim() &&
            s.guardianPhone !== '-'
        );
        if (matched) return matched.guardianPhone.trim();
      }
      return '';
    };

    // 1. Check all classes recorded for today
    Object.entries(attendanceRecords || {}).forEach(([key, recordMap]) => {
      if (key.startsWith(prefix) && recordMap && typeof recordMap === 'object') {
        const classId = key.substring(prefix.length);
        const cls = classList.find((c) => c.id === classId) || { id: classId, name: 'មិនស្គាល់' };

        Object.entries(recordMap).forEach(([studentId, status]) => {
          if (status === 'absent' || status === 'excused') {
            const student = studentList.find((s) => s.id === studentId);
            if (student && !list.some((item) => item.id === studentId)) {
              const phone = resolvePhoneFromList(student);
              list.push({
                ...student,
                guardianPhone: phone || student.guardianPhone || '',
                phone: phone || student.phone || '',
                currentClass: cls,
                absenceType: status, // 'absent' | 'excused'
                date: todayStr
              });
            }
          }
        });
      }
    });

    // 2. If no attendance records for today exist yet, check the most recent recorded date
    const hasTodayEntries = Object.keys(attendanceRecords || {}).some((k) => k.startsWith(prefix));
    if (!hasTodayEntries) {
      const allDates = [...new Set(Object.keys(attendanceRecords || {}).map((k) => k.split('_')[0]))].sort().reverse();
      const recentDate = allDates.find((d) =>
        Object.entries(attendanceRecords || {}).some(
          ([k, v]) => k.startsWith(`${d}_`) && Object.values(v || {}).some((st) => st === 'absent' || st === 'excused')
        )
      );

      if (recentDate) {
        const recentPrefix = `${recentDate}_`;
        Object.entries(attendanceRecords || {}).forEach(([key, recordMap]) => {
          if (key.startsWith(recentPrefix) && recordMap && typeof recordMap === 'object') {
            const classId = key.substring(recentPrefix.length);
            const cls = classList.find((c) => c.id === classId) || { id: classId, name: 'មិនស្គាល់' };
            Object.entries(recordMap).forEach(([studentId, status]) => {
              if (status === 'absent' || status === 'excused') {
                const student = studentList.find((s) => s.id === studentId);
                if (student && !list.some((item) => item.id === studentId)) {
                  const phone = resolvePhoneFromList(student);
                  list.push({
                    ...student,
                    guardianPhone: phone || student.guardianPhone || '',
                    phone: phone || student.phone || '',
                    currentClass: cls,
                    absenceType: status,
                    date: recentDate
                  });
                }
              }
            });
          }
        });
      }
    }

    return list;
  }, [attendanceRecords, classList, studentList, todayStr]);

  const totalAbsentCount = absentStudentsToday.length;
  const unexcusedCount = absentStudentsToday.filter((s) => s.absenceType === 'absent').length;
  const excusedCount = absentStudentsToday.filter((s) => s.absenceType === 'excused').length;

  return (
    <div className="page-content" style={{ position: 'relative' }}>
      <div ref={topSentinelRef} style={{ position: 'absolute', top: 0, left: 0, height: '1px', width: '1px', pointerEvents: 'none' }} aria-hidden="true" />
      {/* Top Welcome Card */}
      <div className={`dashboard-welcome-banner ${isScrolled ? 'is-scrolled' : ''}`}>
        <button
          type="button"
          className="dashboard-mobile-menu-btn no-print"
          onClick={toggleMobileMenu}
          aria-label="បើកម៉ឺនុយ"
          title="បើកម៉ឺនុយ"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="4.5" cy="6.5" r="1.8" />
            <rect x="8.5" y="4.9" width="10.5" height="3.2" rx="1.6" />
            <circle cx="4.5" cy="12" r="1.8" />
            <rect x="8.5" y="10.4" width="9" height="3.2" rx="1.6" />
            <circle cx="4.5" cy="17.5" r="1.8" />
            <rect x="8.5" y="15.9" width="12" height="3.2" rx="1.6" />
          </svg>
        </button>
        <div className="dashboard-welcome-top">
          <div
            className="dashboard-welcome-text"
            style={{ textAlign: 'center', width: '100%' }}
          >
            <span className="dashboard-welcome-tag">
              សូមស្វាគមន៍!
            </span>
            <h2
              className="dashboard-welcome-title"
              style={{
                fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                fontWeight: 400,
                marginTop: '6px'
              }}
            >
              {schoolInfo.nameKh}
            </h2>
            <p className="dashboard-welcome-desc" style={{ margin: '6px auto 0' }}>
              «{schoolInfo.motto}»
            </p>
          </div>
        </div>
      </div>

      {/* Metrics Stat Cards (Below Blue Banner, Above Quick Access, Distinct Colors) */}
      <div className="stats-grid" style={{ width: '100%' }}>
        <div
          className="stat-card"
          onClick={() => setActiveTab('students')}
          style={{
            cursor: 'pointer',
            background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
            border: '1px solid #bfdbfe'
          }}
        >
          <div className="stat-info">
            <span className="stat-label" style={{ color: '#1e3a8a' }}>សិស្សានុសិស្សសរុប</span>
            <span className="stat-value" style={{ color: '#1e40af' }}>
              {totalStudents} <span style={{ fontSize: '16px', fontWeight: 500 }}>នាក់</span>
            </span>
            <span className="stat-sub" style={{ color: '#2563eb' }}>
              សិស្សស្រី៖ {femaleStudents} នាក់ ({totalStudents > 0 ? Math.round((femaleStudents / totalStudents) * 100) : 0}%)
            </span>
          </div>
          <div className="stat-icon-wrapper" style={{ backgroundColor: '#2563eb', color: '#ffffff' }}>
            <GraduationCap size={24} />
          </div>
        </div>

        <div
          className="stat-card"
          onClick={() => setActiveTab('staff')}
          style={{
            cursor: 'pointer',
            background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
            border: '1px solid #ddd6fe'
          }}
        >
          <div className="stat-info">
            <span className="stat-label" style={{ color: '#4c1d95' }}>បុគ្គលិក &amp; លោកគ្រូ-អ្នកគ្រូ</span>
            <span className="stat-value" style={{ color: '#5b21b6' }}>
              {staffList.length} <span style={{ fontSize: '16px', fontWeight: 500 }}>រូប</span>
            </span>
            <span className="stat-sub" style={{ color: '#7c3aed' }}>
              កំពុងបម្រើការងារ៖ {activeStaff} នាក់ (ស្រី {femaleStaff} នាក់)
            </span>
          </div>
          <div className="stat-icon-wrapper" style={{ backgroundColor: '#7c3aed', color: '#ffffff' }}>
            <Users size={24} />
          </div>
        </div>

        <div
          className="stat-card"
          onClick={() => setActiveTab('classes')}
          style={{
            cursor: 'pointer',
            background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
            border: '1px solid #fde68a'
          }}
        >
          <div className="stat-info">
            <span className="stat-label" style={{ color: '#78350f' }}>ថ្នាក់រៀនសរុប</span>
            <span className="stat-value" style={{ color: '#b45309' }}>
              {classList.length} <span style={{ fontSize: '16px', fontWeight: 500 }}>ថ្នាក់</span>
            </span>
            <span className="stat-sub" style={{ color: '#d97706' }}>ចាប់ពី ថ្នាក់ទី១ ដល់ ថ្នាក់ទី៦</span>
          </div>
          <div className="stat-icon-wrapper" style={{ backgroundColor: '#d97706', color: '#ffffff' }}>
            <BookOpen size={24} />
          </div>
        </div>

        <div
          className="stat-card"
          onClick={() => setShowAbsentModal(true)}
          style={{
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            background: totalAbsentCount > 0
              ? 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)'
              : 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
            border: totalAbsentCount > 0 ? '1px solid #fecdd3' : '1px solid #a7f3d0'
          }}
          title="ចុចដើម្បីមើលបញ្ជីឈ្មោះសិស្សអវត្តមាន និងខលទាក់ទងភ្លាមៗ"
        >
          <div className="stat-info">
            <span className="stat-label" style={{ color: totalAbsentCount > 0 ? '#9f1239' : '#065f46' }}>
              ចំនួនសិស្សអវត្តមានថ្ងៃនេះ
            </span>
            <span
              className="stat-value"
              style={{
                color: totalAbsentCount > 0 ? '#be123c' : '#047857'
              }}
            >
              {totalAbsentCount}{' '}
              <span style={{ fontSize: '16px', fontWeight: 500 }}>នាក់</span>
            </span>
            <span
              className="stat-sub"
              style={{
                color: totalAbsentCount > 0 ? '#e11d48' : '#059669',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              {totalAbsentCount > 0 ? (
                <>
                  <PhoneCall size={12} style={{ display: 'inline' }} />
                  <span>ឥតច្បាប់ {unexcusedCount} • មានច្បាប់ {excusedCount} (ចុចខល)</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={12} style={{ display: 'inline' }} />
                  <span>វត្តមានពេញលេញ ១០០%</span>
                </>
              )}
            </span>
          </div>
          <div
            className="stat-icon-wrapper"
            style={{
              backgroundColor: totalAbsentCount > 0 ? '#e11d48' : '#059669',
              color: '#ffffff'
            }}
          >
            {totalAbsentCount > 0 ? <PhoneCall size={24} /> : <CheckCircle2 size={24} />}
          </div>
        </div>
      </div>

      {/* Quick Access Feature Grid (Square Icon Cards) */}
      <div className="home-quick-section">
        <div className="home-quick-header">
          <h3 className="home-quick-title">មុខងារប្រព័ន្ធ</h3>
        </div>
        <div className="home-quick-grid">
          {[
            { id: 'students', label: 'សិស្ស', icon: GraduationCap, bg: '#eff6ff', color: '#2563eb' },
            { id: 'staff', label: 'បុគ្គលិក', icon: Users, bg: '#f5f3ff', color: '#7c3aed' },
            { id: 'classes', label: 'ថ្នាក់រៀន', icon: BookOpen, bg: '#fff7ed', color: '#ea580c' },
            { id: 'attendance', label: 'វត្តមាន', icon: CalendarCheck, bg: '#ecfdf5', color: '#059669' },
            { id: 'grades', label: 'ពិន្ទុ & ចំណាត់ថ្នាក់', icon: Award, bg: '#fef2f2', color: '#dc2626' },
            { id: 'reports', label: 'របាយការណ៍', icon: FileSpreadsheet, bg: '#eef2ff', color: '#4f46e5' },
            { id: 'meetings', label: 'ការប្រជុំ', icon: ClipboardList, bg: '#f0fdfa', color: '#0d9488' },
            { id: 'leave', label: 'សុំច្បាប់', icon: FileText, bg: '#f0fdfa', color: '#0f766e' },
            { id: 'fundraising', label: 'ប្រមូលថវិកា', icon: Wallet, bg: '#fdf2f8', color: '#db2777' },
            { id: 'timetable', label: 'កាលវិភាគ', icon: Calendar, bg: '#ecfeff', color: '#0891b2' },
            { id: 'announcements', label: 'ជូនដំណឹង', icon: Bell, bg: '#fffbeb', color: '#d97706', badge: unreadAnnouncementsCount },
            { id: 'settings', label: 'ការកំណត់', icon: Settings, bg: '#f1f5f9', color: '#475569' }
          ]
            .filter((item) => canUserAccessTab(currentUser, item.id))
            .map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="home-quick-card"
                  onClick={() => setActiveTab(item.id)}
                >
                  {item.badge > 0 && (
                    <span className="home-quick-badge">{item.badge}</span>
                  )}
                  <div
                    className="home-quick-icon-box"
                    style={{ backgroundColor: item.bg, color: item.color }}
                  >
                    <Icon size={24} strokeWidth={2.1} />
                  </div>
                  <span className="home-quick-label">{item.label}</span>
                </button>
              );
            })}
        </div>
      </div>

      {/* Two Column Layout: Class Enrollment Bar Chart & Top Students */}
      <div className="dashboard-columns-grid">
        {/* Class Enrollment Vertical Bar Chart */}
        {(() => {
          const maxStudents = Math.max(20, ...classList.map((c) => Number(c.studentCount) || 0));
          const chartHeight = 124;
          return (
            <div className="enrollment-chart-card">
              <div className="enrollment-chart-header">
                <div>
                  <h3 className="enrollment-chart-title">
                    ចំនួនសិស្សតាមកម្រិតថ្នាក់
                  </h3>
                  <div className="enrollment-chart-legend">
                    <span className="legend-item">
                      <span className="legend-dot total" /> សរុប
                    </span>
                    <span className="legend-item">
                      <span className="legend-dot female" /> ស្រី
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('classes')}
                  style={{ border: 'none', background: 'transparent', color: '#1976d2', fontSize: '13px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
                >
                  មើលលម្អិត &rarr;
                </button>
              </div>

              <div className="enrollment-chart-scroll">
                <div className="enrollment-chart-plot">
                  <div className="enrollment-grid-lines" style={{ height: `${chartHeight}px` }}>
                    <span /><span /><span /><span />
                  </div>
                  <div className="enrollment-bars-row">
                    {classList.map((c) => {
                      const total = Number(c.studentCount) || 0;
                      const female = Number(c.femaleCount) || 0;
                      const totalH = Math.max(8, Math.round((total / maxStudents) * chartHeight));
                      const femaleH = Math.max(8, Math.round((female / maxStudents) * chartHeight));
                      return (
                        <div
                          key={c.id}
                          className="enrollment-bar-group"
                          onClick={() => setActiveTab('classes')}
                          title={`${c.name}៖ សរុប ${total} នាក់ (ស្រី ${female} នាក់)`}
                        >
                          <div className="enrollment-bar-pair" style={{ height: `${chartHeight}px` }}>
                            <div className="enrollment-bar-col">
                              <span className="enrollment-bar-pill total">{total}</span>
                              <div className="enrollment-bar total" style={{ height: `${totalH}px` }} />
                            </div>
                            <div className="enrollment-bar-col">
                              <span className="enrollment-bar-pill female">{female}</span>
                              <div className="enrollment-bar female" style={{ height: `${femaleH}px` }} />
                            </div>
                          </div>
                          <span className="enrollment-bar-label">{c.name}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Top Honor Students Preview */}
        <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e5dfd5', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#2b2520', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Award size={18} color="#f59e0b" /> សិស្សឆ្នើមប្រចាំខែ (តារាងកិត្តិយស)
            </h3>
            <button
              onClick={() => setActiveTab('grades')}
              style={{ border: 'none', background: 'transparent', color: '#1976d2', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
            >
              តារាងពេញ &rarr;
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {studentList.slice(0, 4).map((st, idx) => {
              const rankMedals = ['🥇 លេខ ១', '🥈 លេខ ២', '🥉 លេខ ៣', '🎖️ លេខ ៤'];
              const avg = Object.values(st.scores).reduce((a, b) => a + b, 0) / 5;
              return (
                <div
                  key={st.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    backgroundColor: idx === 0 ? '#fff8e1' : '#fcfbfa',
                    border: '1px solid',
                    borderColor: idx === 0 ? '#ffe082' : '#eee9e0'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 700 }}>{rankMedals[idx]}</span>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '13.5px', color: '#2b2520' }}>{st.nameKh}</div>
                      <div style={{ fontSize: '11.5px', color: '#6b635b' }}>{st.className} • ភេទ៖ {st.gender}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, fontSize: '15px', color: '#82101e' }}>{avg.toFixed(1)} / 50</div>
                    <div style={{ fontSize: '11px', color: '#2e7d32', fontWeight: 600 }}>និទ្ទេស ល្អប្រសើរ</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Announcements & Directives */}
      <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e5dfd5', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#2b2520' }}>
            សេចក្តីជូនដំណឹង និងសេចក្តីណែនាំផ្ទៃក្នុងរបស់សាលា
          </h3>
          <button
            onClick={() => setActiveTab('announcements')}
            style={{ border: 'none', background: 'transparent', color: '#1976d2', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
          >
            មើលទាំងអស់ &rarr;
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
          {announcements.map((ann) => (
            <div
              key={ann.id}
              style={{
                padding: '14px 16px',
                borderRadius: '10px',
                backgroundColor: '#faf8f5',
                border: '1px solid #eee9e0',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '4px', backgroundColor: '#e3f2fd', color: '#1565c0', fontWeight: 600 }}>
                  {ann.category}
                </span>
                <span style={{ fontSize: '11.5px', color: '#999086' }}>{ann.date}</span>
              </div>
              <h4 style={{ fontSize: '13.5px', fontWeight: 700, color: '#2b2520', lineHeight: 1.4 }}>
                {ann.title}
              </h4>
              <p style={{ fontSize: '12px', color: '#6b635b', lineClamp: 2, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {ann.content}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Absent Students Modal (Call Now) */}
      <AbsentStudentsModal
        isOpen={showAbsentModal}
        onClose={() => setShowAbsentModal(false)}
        absentStudents={absentStudentsToday}
        studentList={studentList}
        dateStr={todayStr}
        classList={classList}
        schoolInfo={schoolInfo}
        onNavigateToAttendance={() => setActiveTab('attendance')}
        updateStudent={updateStudent}
        showToast={showToast}
      />
    </div>
  );
};

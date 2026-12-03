import React, { useState, useMemo } from 'react';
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
  CheckCircle2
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
    setActiveTab
  } = useSchool();

  const [showAbsentModal, setShowAbsentModal] = useState(false);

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
    <div className="page-content">
      {/* Top Welcome Card */}
      <div className="dashboard-welcome-banner">
        <div className="dashboard-welcome-text">
          <span className="dashboard-welcome-tag">
            សូមស្វាគមន៍មកកាន់ប្រព័ន្ធគ្រប់គ្រងសាលារៀន
          </span>
          <h2 className="dashboard-welcome-title">
            {schoolInfo.nameKh}
          </h2>
          <p className="dashboard-welcome-desc">
            បាវចនាសាលា៖ «{schoolInfo.motto}» • ឆ្នាំសិក្សា៖ {schoolInfo.academicYear} ({schoolInfo.semester})
          </p>
        </div>

        <div className="dashboard-welcome-actions">
          <button
            onClick={() => setActiveTab('attendance')}
            className="dashboard-action-btn primary"
          >
            <CalendarCheck size={16} /> ស្រង់វត្តមានថ្ងៃនេះ
          </button>
          <button
            onClick={() => setActiveTab('grades')}
            className="dashboard-action-btn secondary"
          >
            <Award size={16} /> តារាងកិត្តិយស
          </button>
        </div>
      </div>

      {/* Metrics Stat Cards */}
      <div className="stats-grid">
        <div className="stat-card" onClick={() => setActiveTab('students')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <span className="stat-label">សិស្សានុសិស្សសរុប</span>
            <span className="stat-value">{totalStudents} <span style={{ fontSize: '16px', fontWeight: 500 }}>នាក់</span></span>
            <span className="stat-sub">សិស្សស្រី៖ {femaleStudents} នាក់ ({Math.round((femaleStudents / totalStudents) * 100)}%)</span>
          </div>
          <div className="stat-icon-wrapper bg-crimson">
            <GraduationCap size={24} />
          </div>
        </div>

        <div className="stat-card" onClick={() => setActiveTab('staff')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <span className="stat-label">បុគ្គលិក & លោកគ្រូ-អ្នកគ្រូ</span>
            <span className="stat-value">{staffList.length} <span style={{ fontSize: '16px', fontWeight: 500 }}>រូប</span></span>
            <span className="stat-sub">កំពុងបម្រើការងារ៖ {activeStaff} នាក់ (ស្រី {femaleStaff} នាក់)</span>
          </div>
          <div className="stat-icon-wrapper bg-blue">
            <Users size={24} />
          </div>
        </div>

        <div className="stat-card" onClick={() => setActiveTab('classes')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <span className="stat-label">ថ្នាក់រៀនសរុប</span>
            <span className="stat-value">{classList.length} <span style={{ fontSize: '16px', fontWeight: 500 }}>ថ្នាក់</span></span>
            <span className="stat-sub">ចាប់ពី ថ្នាក់ទី១ ដល់ ថ្នាក់ទី៦</span>
          </div>
          <div className="stat-icon-wrapper bg-amber">
            <BookOpen size={24} />
          </div>
        </div>

        <div
          className="stat-card"
          onClick={() => setShowAbsentModal(true)}
          style={{
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
          title="ចុចដើម្បីមើលបញ្ជីឈ្មោះសិស្សអវត្តមាន និងខលទាក់ទងភ្លាមៗ"
        >
          <div className="stat-info">
            <span className="stat-label">ចំនួនសិស្សអវត្តមានថ្ងៃនេះ</span>
            <span
              className="stat-value"
              style={{
                color: totalAbsentCount > 0 ? '#dc2626' : '#16a34a'
              }}
            >
              {totalAbsentCount}{' '}
              <span style={{ fontSize: '16px', fontWeight: 500 }}>នាក់</span>
            </span>
            <span
              className="stat-sub"
              style={{
                color: totalAbsentCount > 0 ? '#b91c1c' : '#2e7d32',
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
              backgroundColor: totalAbsentCount > 0 ? '#fee2e2' : '#dcfce7',
              color: totalAbsentCount > 0 ? '#dc2626' : '#16a34a'
            }}
          >
            {totalAbsentCount > 0 ? <PhoneCall size={24} /> : <CheckCircle2 size={24} />}
          </div>
        </div>
      </div>

      {/* Two Column Layout: Class Enrollment & Top Students */}
      <div className="dashboard-columns-grid">
        {/* Class Enrollment Breakdown */}
        <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e5dfd5', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#2b2520' }}>
              ចំនួនសិស្សតាមកម្រិតថ្នាក់ (ទី១ ដល់ ទី៦)
            </h3>
            <button
              onClick={() => setActiveTab('classes')}
              style={{ border: 'none', background: 'transparent', color: '#1976d2', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
            >
              មើលលម្អិត &rarr;
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {classList.slice(0, 6).map((c) => {
              const percentage = Math.min(100, Math.round((c.studentCount / 40) * 100));
              return (
                <div key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ fontWeight: 600 }}>{c.name} ({c.room})</span>
                    <span style={{ color: '#6b635b' }}>
                      <strong>{c.studentCount}</strong> នាក់ (ស្រី {c.femaleCount} នាក់) • {c.shift.split(' ')[0]}
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '8px', backgroundColor: '#eee8df', borderRadius: '4px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${percentage}%`,
                        height: '100%',
                        backgroundColor: '#82101e',
                        borderRadius: '4px',
                        transition: 'width 0.5s ease'
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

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

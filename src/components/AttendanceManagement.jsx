import React, { useState, useEffect } from 'react';
import { useSchool } from '../context/SchoolContext';
import {
  CalendarCheck,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Printer,
  Calendar,
  Save,
  Users,
  FileSpreadsheet
} from 'lucide-react';
import { AttendanceImportModal } from './AttendanceImportModal';
import { getStudentCardTheme } from '../data/cardThemes';
import { formatKhmerClassLabel } from '../utils/khmerCalendar';

export const AttendanceManagement = () => {
  const {
    studentList,
    classList,
    schoolInfo,
    attendanceRecords,
    markAttendance,
    markAllPresent,
    showToast,
    setActiveTab,
    isTeacherScoped
  } = useSchool();

  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedClassId, setSelectedClassId] = useState(() => classList[0]?.id || 'CLS-G1A');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [draftChanges, setDraftChanges] = useState({});
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 768 : false));

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    const onToolbarAction = (e) => {
      if (e.detail === 'filter') {
        setShowMobileFilter((prev) => !prev);
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('attendance-toolbar-action', onToolbarAction);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('attendance-toolbar-action', onToolbarAction);
    };
  }, []);

  const isAllClasses = selectedClassId === 'all';
  const currentClass = isAllClasses
    ? { id: 'all', name: 'គ្រប់កម្រិតថ្នាក់', room: 'គ្រប់បន្ទប់', homeroomTeacher: schoolInfo?.principal || 'គណៈគ្រប់គ្រងសាលា', shift: 'ព្រឹក-រសៀល' }
    : (classList.find((c) => c.id === selectedClassId) || classList[0]);
  const classStudents = isAllClasses
    ? studentList
    : studentList.filter(
        (st) => st.classId === selectedClassId || st.className === currentClass?.name
      );

  const getStudentStatus = (st) => {
    const cId = st.classId || (isAllClasses ? 'CLS-G1A' : selectedClassId);
    const attendanceKey = `${selectedDate}_${cId}`;
    if (draftChanges[attendanceKey]?.[st.id] !== undefined) {
      return draftChanges[attendanceKey][st.id];
    }
    return attendanceRecords[attendanceKey]?.[st.id] || 'present';
  };

  // Calculate statistics
  const total = classStudents.length;
  let presentCount = 0;
  let excusedCount = 0;
  let absentCount = 0;

  classStudents.forEach((st) => {
    const status = getStudentStatus(st);
    if (status === 'present') presentCount++;
    else if (status === 'excused') excusedCount++;
    else if (status === 'absent') absentCount++;
  });

  const attendanceRate = total > 0 ? Math.round((presentCount / total) * 100) : 100;

  const hasUnsavedChanges = Object.values(draftChanges).some(
    (studentMap) => Object.keys(studentMap || {}).length > 0
  );

  const handleMarkOne = (st, status) => {
    const cId = st.classId || (isAllClasses ? 'CLS-G1A' : selectedClassId);
    const attendanceKey = `${selectedDate}_${cId}`;
    setDraftChanges((prev) => ({
      ...prev,
      [attendanceKey]: {
        ...(prev[attendanceKey] || {}),
        [st.id]: status
      }
    }));
  };

  const handleMarkAll = () => {
    setDraftChanges((prev) => {
      const next = { ...prev };
      classStudents.forEach((st) => {
        const cId = st.classId || (isAllClasses ? 'CLS-G1A' : selectedClassId);
        const attendanceKey = `${selectedDate}_${cId}`;
        next[attendanceKey] = {
          ...(next[attendanceKey] || {}),
          [st.id]: 'present'
        };
      });
      return next;
    });
    showToast('បានជ្រើសរើសវត្តមាន "មក" ទាំងអស់ — សូមចុចរក្សាទុក!', 'info');
  };

  const handleSaveAttendance = () => {
    Object.entries(draftChanges).forEach(([key, studentMap]) => {
      const sepIndex = key.indexOf('_');
      const dateStr = key.slice(0, sepIndex);
      const cId = key.slice(sepIndex + 1);
      Object.entries(studentMap).forEach(([studentId, status]) => {
        markAttendance(dateStr, cId, studentId, status);
      });
    });

    if (!hasUnsavedChanges) {
      classStudents.forEach((st) => {
        const cId = st.classId || (isAllClasses ? 'CLS-G1A' : selectedClassId);
        markAttendance(selectedDate, cId, st.id, getStudentStatus(st));
      });
    }

    setDraftChanges({});
    showToast('បានរក្សាទុកទិន្នន័យវត្តមានដោយជោគជ័យ!');
  };

  return (
    <div className="page-content">
      {/* Control Bar (Hidden on mobile by default, toggled via Filter icon in Header) */}
      {(!isMobile || showMobileFilter) && (
      <div className="control-bar no-print">
        <div className="control-bar-left">
          {/* Date Picker */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: '#ffffff',
              padding: isMobile ? '7px 10px' : '6px 12px',
              borderRadius: '10px',
              border: '1px solid #e5dfd5',
              order: 1,
              flex: isMobile ? '1 1 0' : '0 0 auto',
              minWidth: 0
            }}
          >
            <Calendar size={16} color="#82101e" style={{ flexShrink: 0 }} />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                fontFamily: 'inherit',
                fontSize: '13.5px',
                color: '#2b2520',
                width: isMobile ? '100%' : 'auto',
                minWidth: 0
              }}
            />
          </div>

          {/* Class Select */}
          <select
            className="filter-select"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            style={{
              order: isMobile ? 3 : 2,
              ...(isMobile ? { flex: '1 0 100%', width: '100%', padding: '9px 12px' } : {})
            }}
          >
            {!isTeacherScoped && (
              <option value="all">គ្រប់ថ្នាក់ទាំងអស់ (សរុប {studentList.length} នាក់)</option>
            )}
            {classList.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.room}) - គ្រូ៖ {c.homeroomTeacher}
              </option>
            ))}
          </select>

          {/* Mark All Present Button */}
          <button
            onClick={handleMarkAll}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              backgroundColor: '#e8f5e9',
              color: '#2e7d32',
              border: '1px solid #a5d6a7',
              padding: isMobile ? '8px 12px' : '8px 14px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              order: isMobile ? 2 : 3
            }}
          >
            <CheckCircle2 size={16} />
            <span>វត្តមានទាំងអស់</span>
          </button>
        </div>

        <div className="control-bar-right">
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            title="នាំចូលបញ្ជីវត្តមានប្រចាំខែពី Excel"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#047857',
              color: '#ffffff',
              border: 'none',
              padding: '8px 14px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <FileSpreadsheet size={16} />
            <span>នាំចូលវត្តមាន (Excel)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            title="មើលសម្រង់អវត្តមានប្រចាំខែ (A4 Landscape)"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#82101e',
              color: '#ffffff',
              border: 'none',
              padding: '8px 14px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <CalendarCheck size={16} />
            <span>មើលសម្រង់អវត្តមានប្រចាំខែ (A4)</span>
          </button>
          <button className="btn-action-print" onClick={() => window.print()} title="បោះពុម្ពបញ្ជីវត្តមាន">
            <Printer size={16} />
            <span>បោះពុម្ពបញ្ជីវត្តមាន</span>
          </button>
        </div>
      </div>
      )}

      {/* Attendance Summary Banner - 4 Colored Cards in 1 Scrollable Row */}
      <div className="attendance-summary-strip">
        <div
          style={{
            flex: isMobile ? '0 0 220px' : '1 1 0',
            minWidth: isMobile ? '220px' : '180px',
            scrollSnapAlign: 'start',
            background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
            border: '1px solid #bfdbfe',
            padding: '14px 16px',
            borderRadius: '12px',
            boxShadow: '0 2px 6px rgba(30, 64, 175, 0.06)'
          }}
        >
          <span style={{ fontSize: '12px', color: '#1e3a8a', fontWeight: 600 }}>ថ្នាក់រៀន</span>
          <div style={{ fontSize: '16px', fontWeight: 800, color: '#1e40af', marginTop: '2px' }}>
            {currentClass?.name} ({currentClass?.room})
          </div>
          <span style={{ fontSize: '11.5px', color: '#3b82f6' }}>គ្រូប្រចាំថ្នាក់៖ {currentClass?.homeroomTeacher}</span>
        </div>

        <div
          style={{
            flex: isMobile ? '0 0 190px' : '1 1 0',
            minWidth: isMobile ? '190px' : '180px',
            scrollSnapAlign: 'start',
            background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
            border: '1px solid #ddd6fe',
            padding: '14px 16px',
            borderRadius: '12px',
            boxShadow: '0 2px 6px rgba(91, 33, 182, 0.06)'
          }}
        >
          <span style={{ fontSize: '12px', color: '#4c1d95', fontWeight: 600 }}>សិស្សសរុបក្នុងបញ្ជី</span>
          <div style={{ fontSize: '18px', fontWeight: 800, color: '#5b21b6', marginTop: '2px' }}>
            {total} នាក់
          </div>
          <span style={{ fontSize: '11.5px', color: '#7c3aed' }}>វេនសិក្សា៖ {currentClass?.shift.split(' ')[0]}</span>
        </div>

        <div
          style={{
            flex: isMobile ? '0 0 190px' : '1 1 0',
            minWidth: isMobile ? '190px' : '180px',
            scrollSnapAlign: 'start',
            background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
            border: '1px solid #a7f3d0',
            padding: '14px 16px',
            borderRadius: '12px',
            boxShadow: '0 2px 6px rgba(4, 120, 87, 0.06)'
          }}
        >
          <span style={{ fontSize: '12px', color: '#065f46', fontWeight: 600 }}>អត្រាវត្តមាន</span>
          <div style={{ fontSize: '18px', fontWeight: 800, color: attendanceRate >= 90 ? '#047857' : '#c62828', marginTop: '2px' }}>
            {attendanceRate}%
          </div>
          <span style={{ fontSize: '11.5px', color: '#059669' }}>មកវត្តមាន {presentCount} នាក់</span>
        </div>

        <div
          style={{
            flex: isMobile ? '0 0 200px' : '1 1 0',
            minWidth: isMobile ? '200px' : '180px',
            scrollSnapAlign: 'start',
            background: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)',
            border: '1px solid #fecdd3',
            padding: '14px 16px',
            borderRadius: '12px',
            boxShadow: '0 2px 6px rgba(190, 18, 60, 0.06)'
          }}
        >
          <span style={{ fontSize: '12px', color: '#9f1239', fontWeight: 600 }}>អវត្តមានសរុប</span>
          <div style={{ fontSize: '18px', fontWeight: 800, color: (excusedCount + absentCount) > 0 ? '#be123c' : '#881337', marginTop: '2px' }}>
            {excusedCount + absentCount} នាក់
          </div>
          <span style={{ fontSize: '11.5px', color: '#e11d48' }}>
            ច្បាប់៖ {excusedCount} | ឥតច្បាប់៖ {absentCount}
          </span>
        </div>
      </div>

      {/* Desktop Attendance Table */}
      <div className="desktop-table-container">
        <div className="table-card">
          <table className="data-table attendance-table">
            <thead>
              <tr>
                <th style={{ width: '40px', textAlign: 'center', padding: '10px 4px' }}>ល.រ</th>
                <th style={{ padding: '10px 8px' }}>គោត្តនាម និងនាមសិស្ស</th>
                <th style={{ width: '136px', textAlign: 'center', padding: '10px 4px' }}>វត្តមាន (វ ច្ប អ)</th>
              </tr>
            </thead>
            <tbody>
              {classStudents.length === 0 ? (
                <tr>
                  <td colSpan={3} style={{ textAlign: 'center', padding: '36px', color: '#999' }}>
                    មិនមានសិស្សក្នុងថ្នាក់នេះទេ
                  </td>
                </tr>
              ) : (
                classStudents.map((st, index) => {
                  const status = getStudentStatus(st);
                  const theme = getStudentCardTheme(st);

                  return (
                    <tr key={st.id}>
                      <td style={{ textAlign: 'center', color: '#64748b', fontWeight: 600, padding: '10px 4px' }}>{index + 1}</td>
                      <td style={{ padding: '10px 8px' }}>
                        <div className="cell-person-info">
                          <div
                            className="avatar-person"
                            style={{
                              background: `linear-gradient(135deg, ${theme.from}, ${theme.to})`,
                              color: '#ffffff',
                              overflow: 'hidden'
                            }}
                          >
                            {st.photo ? (
                              <img src={st.photo} alt={st.nameKh} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }} />
                            ) : (
                              st.nameKh.charAt(0)
                            )}
                          </div>
                          <div className="person-names">
                            <span className="person-khmer-name" style={{ color: theme.accent }}>
                              {st.nameKh}
                            </span>
                            <span className="person-latin-name">
                              {[
                                formatKhmerClassLabel(st.className),
                                st.gender ? `ភេទ ${st.gender}` : ''
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td style={{ textAlign: 'center', padding: '10px 4px' }}>
                        <div style={{ display: 'inline-flex', gap: '4px', justifyContent: 'center', alignItems: 'center' }}>
                          {/* Present Button: វ */}
                          <button
                            type="button"
                            className={`attendance-status-btn ${status === 'present' ? 'present' : ''}`}
                            onClick={() => handleMarkOne(st, 'present')}
                            title="វត្តមាន (មក)"
                          >
                            វ
                          </button>

                          {/* Excused Button: ច្ប */}
                          <button
                            type="button"
                            className={`attendance-status-btn ${status === 'excused' ? 'excused' : ''}`}
                            onClick={() => handleMarkOne(st, 'excused')}
                            title="អវត្តមានមានច្បាប់ (ច្បាប់)"
                          >
                            ច្ប
                          </button>

                          {/* Absent Button: អ */}
                          <button
                            type="button"
                            className={`attendance-status-btn ${status === 'absent' ? 'absent' : ''}`}
                            onClick={() => handleMarkOne(st, 'absent')}
                            title="អវត្តមានឥតច្បាប់ (អត់ច្បាប់)"
                          >
                            អ
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Contacts-Style Attendance List */}
      <div className="mobile-roster-list contacts-style no-print">
        {classStudents.length === 0 ? (
          <div className="mobile-roster-empty">
            មិនមានសិស្សក្នុងថ្នាក់នេះទេ
          </div>
        ) : (
          classStudents.map((st) => {
            const theme = getStudentCardTheme(st);
            const status = getStudentStatus(st);
            return (
              <div key={st.id} className="mobile-roster-card">
                <div
                  className="mobile-roster-avatar"
                  style={{ background: `linear-gradient(135deg, ${theme.from}, ${theme.to})` }}
                >
                  {st.photo ? (
                    <img src={st.photo} alt={st.nameKh} className="avatar-img-circle" />
                  ) : (
                    <span>{st.nameKh.charAt(0)}</span>
                  )}
                </div>

                <div className="mobile-roster-info">
                  <span className="mobile-roster-name-kh" style={{ color: theme.accent }}>
                    {st.nameKh}
                  </span>
                  <div className="mobile-contact-badges">
                    <span className="mobile-contact-meta-text">
                      {[
                        formatKhmerClassLabel(st.className),
                        st.gender ? `ភេទ ${st.gender}` : ''
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </div>
                </div>

                <div className="mobile-attendance-actions">
                  <button
                    type="button"
                    className={`attendance-status-btn ${status === 'present' ? 'present' : ''}`}
                    onClick={() => handleMarkOne(st, 'present')}
                    title="វត្តមាន (មក)"
                  >
                    វ
                  </button>
                  <button
                    type="button"
                    className={`attendance-status-btn ${status === 'excused' ? 'excused' : ''}`}
                    onClick={() => handleMarkOne(st, 'excused')}
                    title="អវត្តមានមានច្បាប់ (ច្បាប់)"
                  >
                    ច្ប
                  </button>
                  <button
                    type="button"
                    className={`attendance-status-btn ${status === 'absent' ? 'absent' : ''}`}
                    onClick={() => handleMarkOne(st, 'absent')}
                    title="អវត្តមានឥតច្បាប់ (អត់ច្បាប់)"
                  >
                    អ
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Legend & Instructions */}
      <div
        style={{
          display: 'flex',
          gap: '14px',
          flexWrap: 'wrap',
          alignItems: 'center',
          fontSize: '12.5px',
          color: '#475569',
          padding: '10px 14px',
          background: '#f8fafc',
          borderRadius: '10px',
          border: '1px solid #e2e8f0',
          marginTop: '12px'
        }}
      >
        <span style={{ fontWeight: 700, color: '#1e293b' }}>សម្គាល់៖</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <strong style={{ color: '#1b5e20', background: '#e8f5e9', padding: '2px 8px', borderRadius: '6px', border: '1px solid #a5d6a7' }}>« វ »</strong> វត្តមាន (មក)
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <strong style={{ color: '#b78103', background: '#fff8e1', padding: '2px 8px', borderRadius: '6px', border: '1px solid #ffe082' }}>« ច្ប »</strong> អវត្តមានមានច្បាប់ (ច្បាប់)
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <strong style={{ color: '#c62828', background: '#ffebee', padding: '2px 8px', borderRadius: '6px', border: '1px solid #ef9a9a' }}>« អ »</strong> អវត្តមានឥតច្បាប់ (អត់ច្បាប់)
        </span>
      </div>

      {/* Floating Blue Save Button (Bottom Right) */}
      <button
        type="button"
        className="no-print"
        onClick={handleSaveAttendance}
        title="រក្សាទុកទិន្នន័យវត្តមាន"
        style={{
          position: 'fixed',
          bottom: isMobile ? '76px' : '24px',
          right: isMobile ? '16px' : '28px',
          zIndex: 1600,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
          color: '#ffffff',
          border: 'none',
          padding: isMobile ? '11px 18px' : '12px 22px',
          borderRadius: '9999px',
          fontSize: '14px',
          fontWeight: 700,
          fontFamily: 'inherit',
          cursor: 'pointer',
          boxShadow: '0 6px 20px rgba(37, 99, 235, 0.38)'
        }}
      >
        <Save size={18} />
        <span>រក្សាទុក</span>
        {hasUnsavedChanges && (
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#fde047',
              display: 'inline-block'
            }}
          />
        )}
      </button>

      {/* Excel Attendance Import Modal */}
      <AttendanceImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        defaultClassId={selectedClassId}
        onImported={({ classId }) => {
          if (classId) setSelectedClassId(classId);
        }}
      />
    </div>
  );
};

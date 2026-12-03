import React, { useState } from 'react';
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

  const handleMarkOne = (st, status) => {
    const cId = st.classId || (isAllClasses ? 'CLS-G1A' : selectedClassId);
    markAttendance(selectedDate, cId, st.id, status);
  };

  const handleMarkAll = () => {
    if (isAllClasses) {
      const groups = {};
      classStudents.forEach((st) => {
        const cId = st.classId || 'CLS-G1A';
        if (!groups[cId]) groups[cId] = [];
        groups[cId].push(st.id);
      });
      Object.entries(groups).forEach(([cId, ids]) => {
        markAllPresent(selectedDate, cId, ids);
      });
    } else {
      markAllPresent(selectedDate, selectedClassId, classStudents.map((s) => s.id));
    }
    showToast('បានកត់ត្រាវត្តមាន "មក" ទាំងអស់ដោយជោគជ័យ!');
  };

  return (
    <div className="page-content">
      {/* Control Bar */}
      <div className="control-bar no-print">
        <div className="control-bar-left">
          {/* Date Picker */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#ffffff', padding: '6px 12px', borderRadius: '10px', border: '1px solid #e5dfd5' }}>
            <Calendar size={16} color="#82101e" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{ border: 'none', outline: 'none', fontFamily: 'inherit', fontSize: '13.5px', color: '#2b2520' }}
            />
          </div>

          {/* Class Select */}
          <select
            className="filter-select"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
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
              gap: '6px',
              backgroundColor: '#e8f5e9',
              color: '#2e7d32',
              border: '1px solid #a5d6a7',
              padding: '8px 14px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer'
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

      {/* Attendance Summary Banner */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '14px',
          background: '#ffffff',
          padding: '16px 20px',
          borderRadius: '12px',
          border: '1px solid #e5dfd5'
        }}
      >
        <div>
          <span style={{ fontSize: '12px', color: '#777' }}>ថ្នាក់រៀន</span>
          <div style={{ fontSize: '16px', fontWeight: 800, color: '#82101e' }}>
            {currentClass?.name} ({currentClass?.room})
          </div>
          <span style={{ fontSize: '11.5px', color: '#555' }}>គ្រូប្រចាំថ្នាក់៖ {currentClass?.homeroomTeacher}</span>
        </div>

        <div>
          <span style={{ fontSize: '12px', color: '#777' }}>សិស្សសរុបក្នុងបញ្ជី</span>
          <div style={{ fontSize: '18px', fontWeight: 800, color: '#2b2520' }}>
            {total} នាក់
          </div>
          <span style={{ fontSize: '11.5px', color: '#555' }}>វេនសិក្សា៖ {currentClass?.shift.split(' ')[0]}</span>
        </div>

        <div>
          <span style={{ fontSize: '12px', color: '#777' }}>អត្រាវត្តមាន</span>
          <div style={{ fontSize: '18px', fontWeight: 800, color: attendanceRate >= 90 ? '#2e7d32' : '#c62828' }}>
            {attendanceRate}%
          </div>
          <span style={{ fontSize: '11.5px', color: '#2e7d32' }}>មកវត្តមាន {presentCount} នាក់</span>
        </div>

        <div>
          <span style={{ fontSize: '12px', color: '#777' }}>អវត្តមានសរុប</span>
          <div style={{ fontSize: '18px', fontWeight: 800, color: (excusedCount + absentCount) > 0 ? '#c62828' : '#666' }}>
            {excusedCount + absentCount} នាក់
          </div>
          <span style={{ fontSize: '11.5px', color: '#b78103' }}>
            ច្បាប់៖ {excusedCount} | ឥតច្បាប់៖ {absentCount}
          </span>
        </div>
      </div>

      {/* Attendance Table */}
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

                return (
                  <tr key={st.id}>
                    <td style={{ textAlign: 'center', color: '#64748b', fontWeight: 600, padding: '10px 4px' }}>{index + 1}</td>
                    <td style={{ padding: '10px 8px' }}>
                      <div style={{ fontWeight: 700, fontSize: '14.5px', color: '#1e293b', lineHeight: 1.3 }}>
                        {st.nameKh}
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>
                        {st.nameEn} {st.gender ? `• ${st.gender}` : ''} {isAllClasses && st.className ? `• ថ្នាក់ ${st.className}` : ''}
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

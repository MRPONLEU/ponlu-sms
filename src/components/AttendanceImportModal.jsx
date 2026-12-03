import React, { useState, useEffect, useRef } from 'react';
import { useSchool } from '../context/SchoolContext';
import { FileSpreadsheet, Upload, X, Check } from 'lucide-react';
import { parseAttendanceExcel } from '../utils/excelAttendanceParser';

const KHMER_MONTHS = [
  'មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា',
  'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'
];

export const AttendanceImportModal = ({ isOpen, onClose, defaultClassId = '', onImported = null }) => {
  const {
    classList,
    studentList,
    importAttendanceBatch,
    importStudentsBatch,
    showToast
  } = useSchool();

  const [importParseResult, setImportParseResult] = useState(null);
  const [importError, setImportError] = useState('');
  const [importTargetClassId, setImportTargetClassId] = useState('');
  const [importMonth, setImportMonth] = useState(new Date().getMonth() + 1);
  const [importYear, setImportYear] = useState(new Date().getFullYear());
  const [autoCreateMissingStudents, setAutoCreateMissingStudents] = useState(true);
  const importFileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setImportParseResult(null);
      setImportError('');
      setImportTargetClassId(
        defaultClassId && defaultClassId !== 'all' ? defaultClassId : (classList[0]?.id || '')
      );
      if (importFileInputRef.current) importFileInputRef.current.value = '';
    }
  }, [isOpen, defaultClassId, classList]);

  if (!isOpen) return null;

  const handleAttendanceExcelFile = async (file) => {
    if (!file) return;
    setImportError('');
    const result = await parseAttendanceExcel(file, classList, studentList, file.name);
    if (!result.success) {
      setImportParseResult(null);
      setImportError(result.error || 'មិនអាចអានឯកសារ Excel បានទេ');
      return;
    }
    setImportParseResult(result);
    if (result.matchedClassId) setImportTargetClassId(result.matchedClassId);
    if (result.month) setImportMonth(result.month);
    if (result.year) setImportYear(result.year);
  };

  const handleConfirmImportAttendance = () => {
    if (!importParseResult || !importTargetClassId) {
      showToast('សូមជ្រើសរើសថ្នាក់រៀនជាមុនសិន!', 'error');
      return;
    }

    const mm = String(importMonth).padStart(2, '0');
    const yyyy = String(importYear);
    const recordsPatch = {};
    const newStudentsToCreate = [];

    let maxIdNum = 0;
    studentList.forEach((s) => {
      const m = String(s.id || '').match(/\d+$/);
      if (m) {
        const n = parseInt(m[0], 10);
        if (n > maxIdNum) maxIdNum = n;
      }
    });

    const resolvedRows = importParseResult.students.map((row) => {
      let targetStudentId = row.matchedStudentId;
      if (!targetStudentId && autoCreateMissingStudents) {
        maxIdNum += 1;
        targetStudentId = row.excelId || `BT-2026-${String(maxIdNum).padStart(3, '0')}`;
        newStudentsToCreate.push({
          id: targetStudentId,
          nameKh: row.nameKh,
          gender: row.gender,
          classId: importTargetClassId
        });
      }
      return { ...row, resolvedStudentId: targetStudentId };
    });

    if (newStudentsToCreate.length > 0) {
      importStudentsBatch(newStudentsToCreate, { mode: 'append', targetClassId: importTargetClassId });
    }

    let importedStudentsCount = 0;
    let absenceMarksCount = 0;

    resolvedRows.forEach((row) => {
      if (!row.resolvedStudentId) return;
      importedStudentsCount += 1;

      importParseResult.dayNumbers.forEach((dayNum) => {
        const dd = String(dayNum).padStart(2, '0');
        const dateStr = `${yyyy}-${mm}-${dd}`;
        const key = `${dateStr}_${importTargetClassId}`;
        if (!recordsPatch[key]) recordsPatch[key] = {};
        const status = row.dayStatuses[dayNum] || 'present';
        recordsPatch[key][row.resolvedStudentId] = status;
        if (status !== 'present') absenceMarksCount += 1;
      });
    });

    importAttendanceBatch(recordsPatch);
    const monthName = KHMER_MONTHS[importMonth - 1] || mm;
    showToast(
      `បាននាំចូលវត្តមានខែ${monthName}/${yyyy} សម្រាប់សិស្ស ${importedStudentsCount} នាក់ (${absenceMarksCount} អវត្តមាន)!`,
      'success'
    );
    if (onImported) {
      onImported({ classId: importTargetClassId, month: importMonth, monthName, year: importYear });
    }
    onClose();
  };

  return (
    <div className="modal-overlay no-print" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: '820px', width: '95%' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title">
            <FileSpreadsheet size={20} color="#047857" />
            <span>នាំចូលបញ្ជីវត្តមានសិស្សប្រចាំខែពី Excel (តារាង ៣១ ថ្ងៃ)</span>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', padding: '12px 14px', borderRadius: '10px', backgroundColor: '#f0fdf4', border: '1px dashed #34d399' }}>
            <div style={{ fontSize: '12.5px', color: '#065f46' }}>
              <strong>គាំទ្រទម្រង់ Excel ក្រសួង/PLP</strong> (ឧ. <code>បញ្ជីវត្តមានសិស្សប្រចាំ 11-2026-5-ក.xlsx</code>)
              <div style={{ fontSize: '11.5px', color: '#047857', marginTop: '2px' }}>
                សម្គាល់៖ <code>អ</code> = អវត្តមានឥតច្បាប់, <code>ច</code> / <code>ច្ប</code> = មានច្បាប់, ទទេ = មករៀន
              </div>
            </div>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#047857',
                color: '#ffffff',
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <Upload size={15} />
              <span>ជ្រើសរើសឯកសារ Excel</span>
              <input
                ref={importFileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                style={{ display: 'none' }}
                onChange={(e) => handleAttendanceExcelFile(e.target.files?.[0])}
              />
            </label>
          </div>

          {importError && (
            <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '12.5px', fontWeight: 600 }}>
              {importError}
            </div>
          )}

          {importParseResult && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', backgroundColor: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>ថ្នាក់រៀន</label>
                  <select
                    className="form-select"
                    value={importTargetClassId}
                    onChange={(e) => setImportTargetClassId(e.target.value)}
                  >
                    {classList.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>ខែ</label>
                  <select
                    className="form-select"
                    value={importMonth}
                    onChange={(e) => setImportMonth(Number(e.target.value))}
                  >
                    {KHMER_MONTHS.map((m, idx) => (
                      <option key={m} value={idx + 1}>{m} ({idx + 1})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>ឆ្នាំ</label>
                  <input
                    type="number"
                    className="form-input"
                    value={importYear}
                    onChange={(e) => setImportYear(Number(e.target.value))}
                  />
                </div>
              </div>

              {importParseResult.unmatchedCount > 0 && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: '#92400e', backgroundColor: '#fffbeb', border: '1px solid #fde68a', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={autoCreateMissingStudents}
                    onChange={(e) => setAutoCreateMissingStudents(e.target.checked)}
                  />
                  <span>
                    មានសិស្ស <strong>{importParseResult.unmatchedCount} នាក់</strong> មិនទាន់មានឈ្មោះក្នុងប្រព័ន្ធ — បង្កើតឈ្មោះសិស្សទាំងនោះចូលក្នុងថ្នាក់ដោយស្វ័យប្រវត្តិ
                  </span>
                </label>
              )}

              <div style={{ maxHeight: '280px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                <table className="data-table" style={{ fontSize: '12px' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '40px', textAlign: 'center' }}>ល.រ</th>
                      <th>គោត្តនាម និងនាម</th>
                      <th style={{ width: '55px', textAlign: 'center' }}>ភេទ</th>
                      <th style={{ width: '80px', textAlign: 'center' }}>មានច្បាប់ (ច្ប)</th>
                      <th style={{ width: '85px', textAlign: 'center' }}>ឥតច្បាប់ (អ)</th>
                      <th style={{ width: '110px', textAlign: 'center' }}>ស្ថានភាពផ្គូផ្គង</th>
                    </tr>
                  </thead>
                  <tbody>
                    {importParseResult.students.map((st) => (
                      <tr key={st.no}>
                        <td style={{ textAlign: 'center' }}>{st.no}</td>
                        <td style={{ fontWeight: 700 }}>{st.nameKh}</td>
                        <td style={{ textAlign: 'center' }}>{st.gender}</td>
                        <td style={{ textAlign: 'center', color: '#b45309', fontWeight: 700 }}>{st.excusedCount}</td>
                        <td style={{ textAlign: 'center', color: '#dc2626', fontWeight: 700 }}>{st.absentCount}</td>
                        <td style={{ textAlign: 'center' }}>
                          {st.matchedStudentId ? (
                            <span style={{ color: '#047857', fontWeight: 700 }}>✓ មានក្នុងបញ្ជី</span>
                          ) : (
                            <span style={{ color: '#d97706', fontWeight: 600 }}>+ សិស្សថ្មី</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            បោះបង់
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!importParseResult || !importTargetClassId}
            onClick={handleConfirmImportAttendance}
            style={{ opacity: !importParseResult || !importTargetClassId ? 0.5 : 1 }}
          >
            <Check size={16} />
            <span>បញ្ចូលវត្តមាន ({importParseResult?.students?.length || 0} នាក់)</span>
          </button>
        </div>
      </div>
    </div>
  );
};

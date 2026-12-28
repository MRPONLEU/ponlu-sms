import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSchool } from '../context/SchoolContext';
import {
  FileSpreadsheet,
  Upload,
  X,
  Check,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Users,
  Eye,
  EyeOff
} from 'lucide-react';
import { initialSubjectTemplates } from '../data/subjectData';
import {
  KHMER_MONTHS,
  readScoreWorkbook,
  pickDefaultScoreSheet,
  parseScoreSheet,
  rematchStudentsForClass,
  autoMapScoreColumns,
  buildScorePatches,
  serializeColumnMappings
} from '../utils/excelScoreParser';

const MATCH_BADGE_MAP = {
  saved: { label: 'ចងចាំ', bg: '#ede9fe', color: '#6d28d9' },
  exact: { label: 'ត្រូវ ១០០%', bg: '#dcfce7', color: '#166534' },
  alias: { label: 'ស្វ័យប្រវត្តិ', bg: '#dbeafe', color: '#1e40af' },
  fuzzy: { label: 'ស្រដៀង', bg: '#fef3c7', color: '#b45309' },
  ignored: { label: 'រំលងស្វ័យប្រវត្តិ', bg: '#f1f5f9', color: '#64748b' },
  none: { label: 'ត្រូវការជ្រើស', bg: '#fee2e2', color: '#b91c1c' }
};

const STUDENT_MATCH_BADGE = {
  id: { label: 'ត្រូវតាមអត្តលេខ', bg: '#dcfce7', color: '#166534' },
  name: { label: 'ត្រូវតាមឈ្មោះ', bg: '#dcfce7', color: '#166534' },
  name_other_class: { label: 'ឈ្មោះនៅថ្នាក់ផ្សេង', bg: '#dbeafe', color: '#1e40af' },
  fuzzy: { label: 'ឈ្មោះស្រដៀង', bg: '#fef3c7', color: '#b45309' },
  ambiguous: { label: 'ឈ្មោះជាន់គ្នា!', bg: '#fef3c7', color: '#b45309' },
  unmatched: { label: 'មិនមានក្នុងបញ្ជី', bg: '#fee2e2', color: '#b91c1c' }
};

export const ScoreImportModal = ({
  isOpen,
  onClose,
  defaultClassId = '',
  defaultMonth = '',
  onImported = null
}) => {
  const {
    classList,
    studentList,
    subjectConfig,
    importStudentsBatch,
    updateStudentScoresBatch,
    savePlpScoreMapping,
    resetPlpScoreMapping,
    showToast
  } = useSchool();

  const fileInputRef = useRef(null);

  const [step, setStep] = useState(1);
  const [fileName, setFileName] = useState('');
  const [workbookState, setWorkbookState] = useState(null); // { workbook, sheetNames }
  const [selectedSheet, setSelectedSheet] = useState('');
  const [parseResult, setParseResult] = useState(null);
  const [parseError, setParseError] = useState('');

  const [targetClassId, setTargetClassId] = useState('');
  const [targetMonth, setTargetMonth] = useState(new Date().getMonth() + 1);
  const [targetYear, setTargetYear] = useState(new Date().getFullYear());

  const [columnMappings, setColumnMappings] = useState({});
  const [rememberMapping, setRememberMapping] = useState(true);
  const [combineMode, setCombineMode] = useState('sum'); // 'sum' | 'average' | 'replace'
  const [skipBlank, setSkipBlank] = useState(true);
  const [replaceMonth, setReplaceMonth] = useState(true);
  const [showIgnoredCols, setShowIgnoredCols] = useState(false);

  const [studentOverrides, setStudentOverrides] = useState({}); // { [rowIndex]: studentId | '__new__' | '__skip__' }

  // Reset modal when opened
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setFileName('');
      setWorkbookState(null);
      setSelectedSheet('');
      setParseResult(null);
      setParseError('');
      setStudentOverrides({});
      setColumnMappings({});
      setRememberMapping(true);
      setCombineMode('sum');
      setSkipBlank(true);
      setReplaceMonth(false);
      setShowIgnoredCols(false);
      const initClass =
        defaultClassId && defaultClassId !== 'all' ? defaultClassId : classList[0]?.id || '';
      setTargetClassId(initClass);
      const mIdx = KHMER_MONTHS.indexOf(defaultMonth);
      setTargetMonth(mIdx !== -1 ? mIdx + 1 : new Date().getMonth() + 1);
      setTargetYear(new Date().getFullYear());
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [isOpen, defaultClassId, defaultMonth, classList]);

  // Active subjects for the selected target class (mirrors GradingManagement logic)
  const targetClassObj = useMemo(
    () => classList.find((c) => c.id === targetClassId) || classList[0] || null,
    [classList, targetClassId]
  );

  const activeSubjects = useMemo(() => {
    const savedCustom = subjectConfig?.classCustomizations?.[targetClassObj?.id];
    let templates =
      savedCustom?.templates || targetClassObj?.subjects || subjectConfig?.templates || [];
    if (!templates.some((s) => s.name === 'ពិជគណិត')) {
      templates = initialSubjectTemplates;
    }
    const additional =
      savedCustom?.additionalSubjects ||
      targetClassObj?.additionalSubjects ||
      subjectConfig?.additionalSubjects ||
      [];
    return [...templates.filter((s) => s.isSelected), ...additional.filter((s) => s.isSelected)];
  }, [targetClassObj, subjectConfig]);

  const classStudents = useMemo(
    () =>
      studentList.filter(
        (s) =>
          !targetClassId ||
          s.classId === targetClassId ||
          (targetClassObj && s.className === targetClassObj.name)
      ),
    [studentList, targetClassId, targetClassObj]
  );

  // Re-run auto column mapping whenever parseResult/class/activeSubjects change
  const applyAutoMapping = (cols, classIdToUse) => {
    const savedAll = subjectConfig?.plpScoreMappings || {};
    const mapped = autoMapScoreColumns(cols, activeSubjects, savedAll, classIdToUse);
    setColumnMappings(mapped);
  };

  // Handle workbook upload
  const handleFileChange = async (file) => {
    if (!file) return;
    setParseError('');
    setFileName(file.name);
    setStudentOverrides({});
    try {
      const { workbook, sheetNames } = await readScoreWorkbook(file, file.name);
      setWorkbookState({ workbook, sheetNames });
      const sheetName = pickDefaultScoreSheet(sheetNames);
      setSelectedSheet(sheetName);
      const parsed = parseScoreSheet(workbook, sheetName, classList, studentList, file.name);
      if (!parsed.success) {
        setParseResult(null);
        setParseError(parsed.error || 'មិនអាចអានឯកសារ Excel បានទេ');
        return;
      }
      setParseResult(parsed);
      const nextClassId = parsed.matchedClassId || targetClassId || classList[0]?.id || '';
      setTargetClassId(nextClassId);
      if (parsed.month) setTargetMonth(parsed.month);
      if (parsed.year) setTargetYear(parsed.year);
      applyAutoMapping(parsed.columns, nextClassId);
    } catch (err) {
      setParseResult(null);
      setParseError(err.message || 'មានបញ្ហាក្នុងការបើកឯកសារ Excel');
    }
  };

  // Handle switching worksheet
  const handleSheetChange = (nextSheet) => {
    if (!workbookState?.workbook) return;
    setSelectedSheet(nextSheet);
    setParseError('');
    setStudentOverrides({});
    const parsed = parseScoreSheet(
      workbookState.workbook,
      nextSheet,
      classList,
      studentList,
      fileName
    );
    if (!parsed.success) {
      setParseResult(null);
      setParseError(parsed.error || 'មិនអាចអាន Sheet នេះបានទេ');
      return;
    }
    setParseResult(parsed);
    const nextClassId = parsed.matchedClassId || targetClassId || classList[0]?.id || '';
    setTargetClassId(nextClassId);
    applyAutoMapping(parsed.columns, nextClassId);
  };

  // Handle switching target class (rematch students + remap columns for that class)
  const handleTargetClassChange = (nextClassId) => {
    setTargetClassId(nextClassId);
    setStudentOverrides({});
    if (parseResult) {
      const rematched = rematchStudentsForClass(
        parseResult.students,
        nextClassId,
        classList,
        studentList
      );
      setParseResult((prev) => (prev ? { ...prev, students: rematched } : prev));
      applyAutoMapping(parseResult.columns, nextClassId);
    }
  };

  // Update mapping for one Excel column
  const updateColumnMapping = (colIdx, patch) => {
    setColumnMappings((prev) => ({
      ...prev,
      [colIdx]: {
        ...(prev[colIdx] || { targetSubjectId: '', sourceMaxScore: 10, scaleMode: 'keep' }),
        ...patch
      }
    }));
  };

  // Detect duplicate targets (multiple Excel columns mapped to the same SMS subject)
  const duplicateTargetIds = useMemo(() => {
    const counts = {};
    Object.values(columnMappings).forEach((m) => {
      if (m?.targetSubjectId) {
        counts[m.targetSubjectId] = (counts[m.targetSubjectId] || 0) + 1;
      }
    });
    return new Set(Object.keys(counts).filter((id) => counts[id] > 1));
  }, [columnMappings]);

  // Compute preview patches
  const patchResult = useMemo(() => {
    if (!parseResult) {
      return {
        patchesByStudentId: {},
        previewRows: [],
        mappedCols: [],
        clampedCount: 0,
        invalidCount: 0
      };
    }
    return buildScorePatches({
      students: parseResult.students,
      studentOverrides,
      columns: parseResult.columns,
      columnMappings,
      activeSubjects,
      combineMode,
      skipBlank
    });
  }, [parseResult, studentOverrides, columnMappings, activeSubjects, combineMode, skipBlank]);

  // Detect if two different Excel rows resolved to the SAME SMS student ID
  const duplicateStudentIds = useMemo(() => {
    const counts = {};
    patchResult.previewRows.forEach((p) => {
      if (!p.isSkipped && !p.isCreateNew && p.resolvedStudentId) {
        counts[p.resolvedStudentId] = (counts[p.resolvedStudentId] || 0) + 1;
      }
    });
    return new Set(Object.keys(counts).filter((id) => counts[id] > 1));
  }, [patchResult.previewRows]);

  const studentStats = useMemo(() => {
    const rows = patchResult.previewRows;
    return {
      total: rows.length,
      ready: rows.filter((p) => !p.isSkipped && !p.isCreateNew && p.scoreCount > 0).length,
      createNew: rows.filter((p) => p.isCreateNew).length,
      skipped: rows.filter((p) => p.isSkipped).length,
      needsAttention: rows.filter(
        (p) =>
          (p.row.matchType === 'unmatched' || p.row.matchType === 'ambiguous') &&
          studentOverrides[p.row.rowIndex] === undefined
      ).length,
      fuzzy: rows.filter((p) => p.row.matchType === 'fuzzy').length
    };
  }, [patchResult.previewRows, studentOverrides]);

  const visibleColumns = useMemo(() => {
    if (!parseResult) return [];
    return parseResult.columns.filter((col) => {
      if (showIgnoredCols) return true;
      const m = columnMappings[col.colIdx];
      return !col.isIgnoredMeta || Boolean(m?.targetSubjectId);
    });
  }, [parseResult, showIgnoredCols, columnMappings]);

  const hasSavedProfileForClass = Boolean(
    subjectConfig?.plpScoreMappings?.[targetClassId] ||
      subjectConfig?.plpScoreMappings?.default
  );

  // Mark all unmatched rows as create new or skip
  const handleBulkUnmatched = (mode) => {
    if (!parseResult) return;
    setStudentOverrides((prev) => {
      const next = { ...prev };
      parseResult.students.forEach((row) => {
        if (!row.matchedStudentId && next[row.rowIndex] === undefined) {
          next[row.rowIndex] = mode;
        }
      });
      return next;
    });
  };

  // Final confirm & save
  const handleConfirmImport = () => {
    if (!parseResult || !targetClassId) {
      showToast('សូមជ្រើសរើសថ្នាក់រៀនជាមុនសិន!', 'error');
      return;
    }
    if (patchResult.mappedCols.length === 0) {
      showToast('សូមផ្គូផ្គងមុខវិជ្ជាយ៉ាងហោចណាស់ ១ មុខវិជ្ជា!', 'error');
      return;
    }

    const monthName = KHMER_MONTHS[targetMonth - 1] || 'មករា';

    // Save column mapping profile for future months
    if (rememberMapping) {
      const serialized = serializeColumnMappings(parseResult.columns, columnMappings);
      savePlpScoreMapping(targetClassId, serialized);
    }

    // Create any students marked as '__new__'
    const finalPatches = { ...patchResult.patchesByStudentId };
    const newRows = patchResult.previewRows.filter(
      (p) => p.isCreateNew && Object.keys(p.scores).length > 0
    );
    if (newRows.length > 0) {
      let maxIdNum = 0;
      studentList.forEach((s) => {
        const m = String(s.id || '').match(/\d+$/);
        if (m) {
          const n = parseInt(m[0], 10);
          if (n > maxIdNum) maxIdNum = n;
        }
      });
      const existingIds = new Set(studentList.map((s) => String(s.id)));
      const newStudents = newRows.map((p) => {
        let newId = p.row.excelId ? String(p.row.excelId).trim() : '';
        if (!newId || existingIds.has(newId)) {
          maxIdNum += 1;
          newId = `BT-${targetYear}-${String(maxIdNum).padStart(3, '0')}`;
        }
        existingIds.add(newId);
        finalPatches[newId] = p.scores;
        return {
          id: newId,
          nameKh: p.row.nameKh,
          gender: p.row.gender,
          classId: targetClassId
        };
      });
      importStudentsBatch(newStudents, { mode: 'append', targetClassId });
    }

    const updatedCount = updateStudentScoresBatch(finalPatches, {
      month: monthName,
      replaceMonth
    });

    if (updatedCount === 0 && newRows.length === 0) {
      showToast('មិនមានពិន្ទុសិស្សណាមួយត្រូវបាននាំចូលទេ!', 'warning');
      return;
    }

    showToast(
      `បាននាំចូលពិន្ទុខែ${monthName} (${patchResult.mappedCols.length} មុខវិជ្ជា) សម្រាប់សិស្ស ${updatedCount + newRows.length} នាក់ ដោយជោគជ័យ!`,
      'success'
    );

    if (onImported) {
      onImported({
        classId: targetClassId,
        monthName,
        month: targetMonth,
        year: targetYear
      });
    }
    onClose();
  };

  if (!isOpen) return null;

  const canGoStep2 = Boolean(parseResult && targetClassId);
  const canGoStep3 = Boolean(parseResult && patchResult.mappedCols.length > 0);
  const totalReadyToSave = studentStats.ready + studentStats.createNew;

  // Unique mapped SMS subjects in order for Step 3 spreadsheet preview columns
  const mappedSubjectsList = (() => {
    const seen = new Set();
    const list = [];
    patchResult.mappedCols.forEach((col) => {
      const subId = columnMappings[col.colIdx]?.targetSubjectId;
      if (!subId || seen.has(subId)) return;
      const sub = activeSubjects.find((s) => s.id === subId);
      if (sub) {
        seen.add(subId);
        list.push(sub);
      }
    });
    return list;
  })();

  return (
    <div className="modal-overlay no-print" onClick={onClose} style={{ padding: '12px' }}>
      <style>{`
        .sim-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; }
        .sim-table thead th {
          position: sticky; top: 0; z-index: 4;
          background: #f1f5f9; color: #334155; font-weight: 700;
          padding: 7px 8px; border-bottom: 2px solid #cbd5e1; border-right: 1px solid #e2e8f0;
          white-space: nowrap; text-align: center;
        }
        .sim-table tbody td {
          padding: 4px 8px; border-bottom: 1px solid #e2e8f0; border-right: 1px solid #f1f5f9;
          vertical-align: middle; background: #ffffff;
        }
        .sim-table tbody tr:hover td { background: #f8fafc; }
        .sim-table tbody tr.sim-row-warn td { background: #fffbeb; }
        .sim-table tbody tr.sim-row-err td { background: #fef2f2; }
        .sim-table tbody tr.sim-row-skip td { background: #f8fafc; opacity: 0.62; }
        .sim-table .sim-sticky-1 { position: sticky; left: 0; z-index: 2; width: 42px; min-width: 42px; max-width: 42px; }
        .sim-table .sim-sticky-2 { position: sticky; left: 42px; z-index: 2; width: 150px; min-width: 150px; max-width: 150px; overflow: hidden; text-overflow: ellipsis; }
        .sim-table .sim-sticky-3 { position: sticky; left: 192px; z-index: 2; width: 210px; min-width: 210px; max-width: 210px; box-shadow: 2px 0 4px rgba(15,23,42,0.06); }
        .sim-table thead th.sim-sticky-1,
        .sim-table thead th.sim-sticky-2,
        .sim-table thead th.sim-sticky-3 { z-index: 6; background: #e2e8f0; }
        .sim-table .form-select, .sim-table .form-input {
          padding: 3px 6px !important; font-size: 11.5px !important; height: 28px !important; min-height: 28px !important;
        }
      `}</style>

      <div
        className="modal-content"
        style={{
          maxWidth: '1280px',
          width: '98vw',
          height: '94vh',
          maxHeight: '94vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '12px',
          overflow: 'hidden'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Combined Compact Header + Step Bar */}
        <div
          className="modal-header"
          style={{
            padding: '8px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '14.5px', color: '#1e293b' }}>
              <FileSpreadsheet size={18} color="#1d4ed8" />
              <span>នាំចូល Excel (PLP)</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { num: 1, title: '១. ឯកសារ' },
                { num: 2, title: '២. មុខវិជ្ជា' },
                { num: 3, title: '៣. សិស្ស & ពិន្ទុ' }
              ].map((s, idx) => {
                const active = step === s.num;
                const done = step > s.num;
                const disabled = (s.num === 2 && !canGoStep2) || (s.num === 3 && !canGoStep3);
                return (
                  <React.Fragment key={s.num}>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setStep(s.num)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        border: active ? '1px solid #1d4ed8' : '1px solid #cbd5e1',
                        backgroundColor: active ? '#1d4ed8' : done ? '#dcfce7' : '#ffffff',
                        color: active ? '#ffffff' : done ? '#166534' : '#475569',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        opacity: disabled ? 0.5 : 1
                      }}
                    >
                      {done && <Check size={12} />}
                      <span>{s.title}</span>
                    </button>
                    {idx < 2 && <ArrowRight size={12} color="#94a3b8" />}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          <button type="button" className="btn-close-modal" onClick={onClose} style={{ padding: '4px' }}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div
          className="modal-body"
          style={{
            padding: '10px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            flex: 1,
            minHeight: 0,
            overflow: step === 1 ? 'auto' : 'hidden'
          }}
        >
          {/* STEP 1: Upload & Select Class / Month */}
          {step === 1 && (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  padding: '14px 16px',
                  borderRadius: '10px',
                  backgroundColor: '#eff6ff',
                  border: '2px dashed #60a5fa'
                }}
              >
                <div style={{ fontSize: '13px', color: '#1e3a8a', fontWeight: 700 }}>
                  {fileName ? `ឯកសារ៖ ${fileName}` : 'ជ្រើសរើសឯកសារ Excel ពិន្ទុ PLP (.xlsx, .xls, .csv)'}
                </div>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    backgroundColor: '#1d4ed8',
                    color: '#ffffff',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <Upload size={15} />
                  <span>{fileName ? 'ប្តូរឯកសារ' : 'ជ្រើសរើស Excel'}</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    style={{ display: 'none' }}
                    onChange={(e) => handleFileChange(e.target.files?.[0])}
                  />
                </label>
              </div>

              {parseError && (
                <div
                  style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <AlertTriangle size={15} />
                  <span>{parseError}</span>
                </div>
              )}

              {parseResult && (
                <>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                      gap: '10px',
                      backgroundColor: '#f8fafc',
                      padding: '12px',
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0'
                    }}
                  >
                    {workbookState?.sheetNames?.length > 1 && (
                      <div>
                        <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                          សន្លឹក (Sheet)
                        </label>
                        <select
                          className="form-select"
                          value={selectedSheet}
                          onChange={(e) => handleSheetChange(e.target.value)}
                        >
                          {workbookState.sheetNames.map((sName) => (
                            <option key={sName} value={sName}>{sName}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div>
                      <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                        ថ្នាក់រៀន
                      </label>
                      <select
                        className="form-select"
                        value={targetClassId}
                        onChange={(e) => handleTargetClassChange(e.target.value)}
                      >
                        {classList.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                        ខែ
                      </label>
                      <select
                        className="form-select"
                        value={targetMonth}
                        onChange={(e) => setTargetMonth(Number(e.target.value))}
                      >
                        {KHMER_MONTHS.map((m, idx) => (
                          <option key={m} value={idx + 1}>{m} ({idx + 1})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                        ឆ្នាំ
                      </label>
                      <input
                        type="number"
                        className="form-input"
                        value={targetYear}
                        onChange={(e) => setTargetYear(Number(e.target.value))}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    <span style={{ padding: '4px 10px', borderRadius: '8px', backgroundColor: '#dcfce7', color: '#166534', fontSize: '12px', fontWeight: 700 }}>
                      <Users size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                      សិស្ស {parseResult.students.length} នាក់
                    </span>
                    <span style={{ padding: '4px 10px', borderRadius: '8px', backgroundColor: '#dbeafe', color: '#1e40af', fontSize: '12px', fontWeight: 700 }}>
                      មុខវិជ្ជា Excel៖ {parseResult.columns.filter((c) => !c.isIgnoredMeta).length}
                    </span>
                    <span style={{ padding: '4px 10px', borderRadius: '8px', backgroundColor: '#ede9fe', color: '#6d28d9', fontSize: '12px', fontWeight: 700 }}>
                      <Sparkles size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                      ផ្គូផ្គងបាន {patchResult.mappedCols.length}
                    </span>
                    {parseResult.hasTwoRowHeader && (
                      <span style={{ padding: '4px 10px', borderRadius: '8px', backgroundColor: '#fef3c7', color: '#b45309', fontSize: '12px', fontWeight: 700 }}>
                        ២ ជួរក្បាលតារាង
                      </span>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          {/* STEP 2: Full-Height Compact Subject Mapping Table */}
          {step === 2 && parseResult && (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                  flexShrink: 0
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#1e293b' }}>
                    {targetClassObj?.name} ·{' '}
                    <span style={{ color: '#1d4ed8' }}>{patchResult.mappedCols.length}</span>/{visibleColumns.length} មុខវិជ្ជា
                  </span>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', color: '#334155', fontWeight: 600, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={rememberMapping}
                      onChange={(e) => setRememberMapping(e.target.checked)}
                    />
                    <span>ចងចាំទុកប្រើខែក្រោយ</span>
                  </label>
                  {duplicateTargetIds.size > 0 && (
                    <select
                      className="form-select"
                      style={{ width: 'auto', padding: '2px 8px', fontSize: '11.5px', height: '28px', backgroundColor: '#fffbeb', borderColor: '#fbbf24' }}
                      value={combineMode}
                      onChange={(e) => setCombineMode(e.target.value)}
                      title="វិធីគណនាពេលជួរឈរច្រើនចូលមុខវិជ្ជាតែមួយ"
                    >
                      <option value="sum">ជាន់មុខវិជ្ជា → បូកបញ្ចូល (Sum)</option>
                      <option value="average">ជាន់មុខវិជ្ជា → មធ្យមភាគ</option>
                      <option value="replace">ជាន់មុខវិជ្ជា → ជួរចុងក្រោយ</option>
                    </select>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '4px 9px', fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    onClick={() => setShowIgnoredCols((prev) => !prev)}
                  >
                    {showIgnoredCols ? <EyeOff size={13} /> : <Eye size={13} />}
                    <span>{showIgnoredCols ? 'លាក់ជួរសរុប' : 'បង្ហាញជួរសរុប'}</span>
                  </button>
                  {hasSavedProfileForClass && (
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '4px 9px', fontSize: '11.5px', color: '#b45309', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      onClick={() => {
                        resetPlpScoreMapping(targetClassId);
                        applyAutoMapping(parseResult.columns, '');
                      }}
                    >
                      <RotateCcw size={13} />
                      <span>លុបគំរូចងចាំ</span>
                    </button>
                  )}
                </div>
              </div>

              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflow: 'auto',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  backgroundColor: '#ffffff'
                }}
              >
                <table className="sim-table" style={{ minWidth: '720px' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '38px' }}>#</th>
                      <th style={{ textAlign: 'left', minWidth: '210px' }}>ជួរឈរ Excel PLP</th>
                      <th style={{ width: '130px' }}>គំរូ / Max</th>
                      <th style={{ width: '100px' }}>ស្ថានភាព</th>
                      <th style={{ textAlign: 'left', minWidth: '230px' }}>មុខវិជ្ជា SMS</th>
                      <th style={{ width: '175px' }}>បំលែងពិន្ទុ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleColumns.map((col, rowIdx) => {
                      const m = columnMappings[col.colIdx] || {
                        targetSubjectId: '',
                        sourceMaxScore: col.guessedSourceMax || 10,
                        scaleMode: 'keep',
                        matchSource: 'none'
                      };
                      const badge = MATCH_BADGE_MAP[m.matchSource] || MATCH_BADGE_MAP.none;
                      const targetSub = activeSubjects.find((s) => s.id === m.targetSubjectId);
                      const isDup = m.targetSubjectId && duplicateTargetIds.has(m.targetSubjectId);
                      const exceedsTarget =
                        targetSub &&
                        m.scaleMode === 'keep' &&
                        col.maxObserved > (Number(targetSub.maxScore) || 10);

                      return (
                        <tr
                          key={col.colIdx}
                          className={exceedsTarget ? 'sim-row-err' : isDup ? 'sim-row-warn' : ''}
                        >
                          <td style={{ textAlign: 'center', color: '#64748b' }}>{rowIdx + 1}</td>
                          <td style={{ fontWeight: 700, color: '#1e293b', whiteSpace: 'nowrap' }}>
                            {col.label}
                          </td>
                          <td style={{ textAlign: 'center', color: '#475569', whiteSpace: 'nowrap' }}>
                            {col.samples.length > 0 ? (
                              <>
                                <span>{col.samples.join(', ')}</span>
                                <span style={{ color: '#64748b', marginLeft: '6px', fontSize: '11px' }}>
                                  (max <strong>{col.maxObserved}</strong>)
                                </span>
                              </>
                            ) : (
                              <span style={{ color: '#94a3b8' }}>—</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '2px 7px',
                                borderRadius: '999px',
                                fontSize: '10.5px',
                                fontWeight: 700,
                                backgroundColor: badge.bg,
                                color: badge.color,
                                whiteSpace: 'nowrap'
                              }}
                            >
                              {badge.label}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <select
                                className="form-select"
                                value={m.targetSubjectId || ''}
                                onChange={(e) => {
                                  const nextId = e.target.value;
                                  const nextSub = activeSubjects.find((s) => s.id === nextId);
                                  const nextTargetMax = nextSub ? Number(nextSub.maxScore) || 10 : 10;
                                  updateColumnMapping(col.colIdx, {
                                    targetSubjectId: nextId,
                                    matchSource: nextId ? 'exact' : 'ignored',
                                    scaleMode:
                                      nextSub && col.maxObserved > nextTargetMax ? 'scale' : m.scaleMode
                                  });
                                }}
                              >
                                <option value="">-- រំលង --</option>
                                {activeSubjects.map((sub) => (
                                  <option key={sub.id} value={sub.id}>
                                    {sub.name} ({sub.maxScore})
                                  </option>
                                ))}
                              </select>
                              {exceedsTarget && (
                                <span
                                  style={{ color: '#b91c1c', fontSize: '11px', fontWeight: 700, whiteSpace: 'nowrap' }}
                                  title={`មានពិន្ទុ ${col.maxObserved} លើសពិន្ទុពេញ ${targetSub.maxScore}`}
                                >
                                  ⚠ &gt;{targetSub.maxScore}
                                </span>
                              )}
                            </div>
                          </td>
                          <td>
                            {m.targetSubjectId ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <select
                                  className="form-select"
                                  value={m.scaleMode}
                                  onChange={(e) =>
                                    updateColumnMapping(col.colIdx, { scaleMode: e.target.value })
                                  }
                                >
                                  <option value="keep">រក្សាដើម</option>
                                  <option value="scale">បំលែង</option>
                                </select>
                                {m.scaleMode === 'scale' && (
                                  <input
                                    type="number"
                                    min="1"
                                    max="500"
                                    className="form-input"
                                    style={{ width: '54px' }}
                                    title="ពិន្ទុពេញក្នុង Excel"
                                    value={m.sourceMaxScore}
                                    onChange={(e) =>
                                      updateColumnMapping(col.colIdx, {
                                        sourceMaxScore: Number(e.target.value) || 10
                                      })
                                    }
                                  />
                                )}
                              </div>
                            ) : (
                              <span style={{ color: '#94a3b8' }}>—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* STEP 3: Full-Height Spreadsheet Student Matching & Score Preview Table */}
          {step === 3 && parseResult && (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                  flexShrink: 0
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                  <span style={{ padding: '3px 9px', borderRadius: '999px', backgroundColor: '#dcfce7', color: '#166534', fontSize: '11.5px', fontWeight: 700 }}>
                    ត្រៀម៖ {studentStats.ready} នាក់
                  </span>
                  {studentStats.createNew > 0 && (
                    <span style={{ padding: '3px 9px', borderRadius: '999px', backgroundColor: '#dbeafe', color: '#1e40af', fontSize: '11.5px', fontWeight: 700 }}>
                      ថ្មី៖ {studentStats.createNew}
                    </span>
                  )}
                  {studentStats.fuzzy > 0 && (
                    <span style={{ padding: '3px 9px', borderRadius: '999px', backgroundColor: '#fef3c7', color: '#b45309', fontSize: '11.5px', fontWeight: 700 }}>
                      ស្រដៀង៖ {studentStats.fuzzy}
                    </span>
                  )}
                  {studentStats.needsAttention > 0 && (
                    <span style={{ padding: '3px 9px', borderRadius: '999px', backgroundColor: '#fee2e2', color: '#b91c1c', fontSize: '11.5px', fontWeight: 700 }}>
                      មិនឃើញ៖ {studentStats.needsAttention}
                    </span>
                  )}
                  {duplicateStudentIds.size > 0 && (
                    <span style={{ padding: '3px 9px', borderRadius: '999px', backgroundColor: '#fee2e2', color: '#b91c1c', fontSize: '11.5px', fontWeight: 700 }}>
                      ⚠ ជាន់សិស្ស!
                    </span>
                  )}
                  {patchResult.clampedCount > 0 && (
                    <span style={{ padding: '3px 9px', borderRadius: '999px', backgroundColor: '#fff7ed', color: '#c2410c', fontSize: '11.5px', fontWeight: 700 }}>
                      កាត់ពិន្ទុ៖ {patchResult.clampedCount}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', fontSize: '11.5px', color: '#334155' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={!replaceMonth}
                      onChange={(e) => setReplaceMonth(!e.target.checked)}
                    />
                    <span>រក្សាមុខវិជ្ជាផ្សេង</span>
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={skipBlank}
                      onChange={(e) => setSkipBlank(e.target.checked)}
                    />
                    <span>រំលងក្រឡាទទេ</span>
                  </label>
                  {studentStats.needsAttention > 0 && (
                    <>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ fontSize: '11px', padding: '3px 7px' }}
                        onClick={() => handleBulkUnmatched('__new__')}
                      >
                        + ថ្មីទាំងអស់
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ fontSize: '11px', padding: '3px 7px' }}
                        onClick={() => handleBulkUnmatched('__skip__')}
                      >
                        រំលងទាំងអស់
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflow: 'auto',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  backgroundColor: '#ffffff'
                }}
              >
                <table className="sim-table">
                  <thead>
                    <tr>
                      <th className="sim-sticky-1" style={{ width: '42px', minWidth: '42px' }}>ល.រ</th>
                      <th className="sim-sticky-2" style={{ width: '150px', minWidth: '150px', textAlign: 'left' }}>ឈ្មោះ Excel</th>
                      <th className="sim-sticky-3" style={{ width: '210px', minWidth: '210px', textAlign: 'left' }}>ផ្គូផ្គងសិស្ស SMS</th>
                      {mappedSubjectsList.map((sub) => (
                        <th key={sub.id} style={{ minWidth: '64px', fontSize: '10.5px', whiteSpace: 'normal', lineHeight: 1.2 }}>
                          <div>{sub.name}</div>
                          <div style={{ color: '#64748b', fontWeight: 500 }}>({sub.maxScore})</div>
                        </th>
                      ))}
                      <th style={{ width: '64px', minWidth: '64px' }}>សរុប</th>
                      <th style={{ minWidth: '110px' }}>សម្គាល់</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patchResult.previewRows.map((item) => {
                      const { row, resolvedStudentId, isSkipped, isCreateNew, scores, warnings } = item;
                      const badge = STUDENT_MATCH_BADGE[row.matchType] || STUDENT_MATCH_BADGE.unmatched;
                      const isDupStudent =
                        !isSkipped && !isCreateNew && duplicateStudentIds.has(resolvedStudentId);
                      const rowClass = isDupStudent
                        ? 'sim-row-err'
                        : isSkipped
                          ? 'sim-row-skip'
                          : row.matchType === 'fuzzy' || row.matchType === 'ambiguous'
                            ? 'sim-row-warn'
                            : '';
                      const totalImported = Number(
                        Object.values(scores).reduce((acc, v) => acc + (Number(v) || 0), 0).toFixed(2)
                      );

                      return (
                        <tr key={row.rowIndex} className={rowClass}>
                          <td className="sim-sticky-1" style={{ textAlign: 'center', color: '#64748b' }}>
                            {row.excelNo || row.no}
                          </td>
                          <td className="sim-sticky-2" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                            <div>{row.nameKh}</div>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '0px 5px',
                                borderRadius: '999px',
                                fontSize: '9.5px',
                                fontWeight: 700,
                                backgroundColor: badge.bg,
                                color: badge.color
                              }}
                            >
                              {badge.label}
                              {row.matchType === 'fuzzy' ? ` ${Math.round(row.matchConfidence * 100)}%` : ''}
                            </span>
                          </td>
                          <td className="sim-sticky-3">
                            <select
                              className="form-select"
                              value={resolvedStudentId || '__skip__'}
                              onChange={(e) => {
                                const val = e.target.value;
                                setStudentOverrides((prev) => ({
                                  ...prev,
                                  [row.rowIndex]: val
                                }));
                              }}
                            >
                              <option value="__skip__">-- រំលង --</option>
                              <option value="__new__">+ ថ្មី ({row.nameKh})</option>
                              {classStudents.map((st) => (
                                <option key={st.id} value={st.id}>
                                  {st.nameKh} ({st.id})
                                </option>
                              ))}
                              {row.matchedStudent &&
                                !classStudents.some((s) => s.id === row.matchedStudent.id) && (
                                  <option value={row.matchedStudent.id}>
                                    {row.matchedStudent.nameKh} ({row.matchedStudent.className || row.matchedStudent.id})
                                  </option>
                                )}
                            </select>
                          </td>
                          {mappedSubjectsList.map((sub) => {
                            const hasScore = scores[sub.id] !== undefined && scores[sub.id] !== 0;
                            return (
                              <td
                                key={sub.id}
                                style={{
                                  textAlign: 'center',
                                  fontWeight: hasScore ? 600 : 400,
                                  color: hasScore ? '#0f172a' : '#94a3b8'
                                }}
                              >
                                {hasScore ? scores[sub.id] : '-'}
                              </td>
                            );
                          })}
                          <td style={{ textAlign: 'center', fontWeight: 800, color: '#1d4ed8' }}>
                            {totalImported}
                          </td>
                          <td style={{ fontSize: '10.5px', color: isDupStudent ? '#b91c1c' : '#c2410c', whiteSpace: 'nowrap' }}>
                            {isDupStudent ? '⚠ ជាន់សិស្ស!' : warnings.length > 0 ? `⚠ ${warnings.join(', ')}` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Compact Footer */}
        <div
          className="modal-footer"
          style={{
            padding: '8px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div>
            {step > 1 && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setStep((prev) => Math.max(1, prev - 1))}
                style={{ padding: '6px 12px', fontSize: '12.5px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
              >
                <ArrowLeft size={14} />
                <span>ត្រឡប់</span>
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="btn-secondary" onClick={onClose} style={{ padding: '6px 12px', fontSize: '12.5px' }}>
              បោះបង់
            </button>
            {step === 1 && (
              <button
                type="button"
                className="btn-primary"
                disabled={!canGoStep2}
                style={{ padding: '6px 14px', fontSize: '12.5px', opacity: !canGoStep2 ? 0.5 : 1, display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                onClick={() => setStep(2)}
              >
                <span>បន្ទាប់៖ មុខវិជ្ជា</span>
                <ArrowRight size={14} />
              </button>
            )}
            {step === 2 && (
              <button
                type="button"
                className="btn-primary"
                disabled={!canGoStep3}
                style={{ padding: '6px 14px', fontSize: '12.5px', opacity: !canGoStep3 ? 0.5 : 1, display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                onClick={() => setStep(3)}
              >
                <span>បន្ទាប់៖ សិស្ស &amp; ពិន្ទុ ({patchResult.mappedCols.length})</span>
                <ArrowRight size={14} />
              </button>
            )}
            {step === 3 && (
              <button
                type="button"
                className="btn-primary"
                disabled={totalReadyToSave === 0 || patchResult.mappedCols.length === 0}
                style={{
                  padding: '6px 14px',
                  fontSize: '12.5px',
                  opacity: totalReadyToSave === 0 || patchResult.mappedCols.length === 0 ? 0.5 : 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
                onClick={handleConfirmImport}
              >
                <Check size={15} />
                <span>បញ្ចូលពិន្ទុ ({totalReadyToSave} នាក់)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

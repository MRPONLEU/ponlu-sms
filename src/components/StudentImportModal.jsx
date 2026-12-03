import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useSchool } from '../context/SchoolContext';
import {
  FileSpreadsheet,
  Upload,
  X,
  Check,
  AlertTriangle,
  Download,
  Users,
  CheckCircle2,
  Calendar,
  User,
  ArrowRight,
  Info,
  RefreshCw,
  AlertCircle,
  Ban
} from 'lucide-react';
import {
  parseStudentExcel,
  downloadStudentExcelTemplate
} from '../utils/excelStudentParser';

// Utility helper for string normalization
const cleanText = (str) =>
  String(str || '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const cleanGender = (g) => {
  const s = cleanText(g);
  if (s.includes('ស្រី') || s === 'f' || s === 'female') return 'ស្រី';
  if (s.includes('ប្រុស') || s === 'm' || s === 'male') return 'ប្រុស';
  return s;
};

const cleanDob = (d) => {
  if (!d) return '';
  const s = cleanText(d);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const parts = s.split(/[/.-]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
    if (parts[2].length === 4) return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
  }
  return s;
};

// Check duplicate: Same Name, Gender, and Date of Birth against ALL students in the school
const checkIsDuplicate = (st, allSchoolStudents = [], fileList = [], currIdx = -1) => {
  const targetName = cleanText(st.nameKh);
  const targetGender = cleanGender(st.gender);
  const targetDob = cleanDob(st.dob || st.dobDisplay);

  // 1. Check against ALL existing students currently in the school
  const matchedExisting = allSchoolStudents.find((ex) => {
    return (
      cleanText(ex.nameKh) === targetName &&
      cleanGender(ex.gender) === targetGender &&
      cleanDob(ex.dob) === targetDob
    );
  });

  if (matchedExisting) {
    return {
      isDuplicate: true,
      reason: 'in_school',
      matchedWith: matchedExisting,
      matchedClassName: matchedExisting.className || 'ថ្នាក់ផ្សេង'
    };
  }

  // 2. Check if duplicated earlier in the current Excel file
  if (currIdx > 0 && Array.isArray(fileList)) {
    const matchedFile = fileList.slice(0, currIdx).find((other) => {
      return (
        cleanText(other.nameKh) === targetName &&
        cleanGender(other.gender) === targetGender &&
        cleanDob(other.dob || other.dobDisplay) === targetDob
      );
    });
    if (matchedFile) {
      return {
        isDuplicate: true,
        reason: 'in_file',
        matchedWith: matchedFile,
        matchedClassName: 'ក្នុង File ដដែល'
      };
    }
  }

  return { isDuplicate: false, reason: null, matchedWith: null, matchedClassName: '' };
};

export const StudentImportModal = ({ isOpen, onClose, defaultClassId = null }) => {
  const { classList, schoolInfo, studentList, importStudentsBatch, showToast } = useSchool();

  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [parseResult, setParseResult] = useState(null);
  const [parseError, setParseError] = useState(null);

  // Import configuration
  const [targetClassId, setTargetClassId] = useState(defaultClassId || classList[0]?.id || 'CLS-G1A');
  const [importMode, setImportMode] = useState('append'); // 'append' | 'replace_class'
  const [selectedIndices, setSelectedIndices] = useState(new Set());

  const fileInputRef = useRef(null);

  const handleReset = () => {
    setFile(null);
    setParseResult(null);
    setParseError(null);
    setSelectedIndices(new Set());
    setImportMode('append');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  // Reset modal state whenever it closes or opens
  useEffect(() => {
    if (!isOpen) {
      handleReset();
    } else {
      if (defaultClassId) {
        setTargetClassId(defaultClassId);
      } else if (classList[0]?.id) {
        setTargetClassId(classList[0].id);
      }
    }
  }, [isOpen, defaultClassId]);

  // Analyzed students with school-wide duplicate flags
  const studentAnalysis = useMemo(() => {
    if (!parseResult || !parseResult.students) return [];
    return parseResult.students.map((st, idx) => {
      const dupInfo = checkIsDuplicate(st, studentList || [], parseResult.students, idx);
      return {
        ...st,
        originalIndex: idx,
        isDuplicate: dupInfo.isDuplicate,
        duplicateReason: dupInfo.reason,
        matchedStudent: dupInfo.matchedWith,
        matchedClassName: dupInfo.matchedClassName
      };
    });
  }, [parseResult, studentList]);

  const duplicateCount = useMemo(() => {
    return studentAnalysis.filter((item) => item.isDuplicate).length;
  }, [studentAnalysis]);

  const eligibleCount = useMemo(() => {
    return studentAnalysis.filter((item) => !item.isDuplicate).length;
  }, [studentAnalysis]);

  // Automatically select only eligible (non-duplicate) students when file or studentList changes
  useEffect(() => {
    if (parseResult && parseResult.students) {
      const eligible = new Set();
      parseResult.students.forEach((st, idx) => {
        const dupInfo = checkIsDuplicate(st, studentList || [], parseResult.students, idx);
        if (!dupInfo.isDuplicate) {
          eligible.add(idx);
        }
      });
      setSelectedIndices(eligible);
    }
  }, [parseResult, studentList]);

  if (!isOpen) return null;

  const handleProcessFile = async (selectedFile) => {
    if (!selectedFile) return;

    const validExts = ['.xlsx', '.xls', '.csv'];
    const lowerName = selectedFile.name.toLowerCase();
    const isValid = validExts.some((ext) => lowerName.endsWith(ext));

    if (!isValid) {
      showToast('សូមជ្រើសរើសតែឯកសារ Excel (.xlsx, .xls) ឬ CSV ប៉ុណ្ណោះ!', 'error');
      return;
    }

    setFile(selectedFile);
    setIsLoading(true);
    setParseError(null);

    try {
      const res = await parseStudentExcel(selectedFile, classList);
      if (res.success) {
        setParseResult(res);
        // Pre-select matched class if available, or keep default
        if (defaultClassId) {
          setTargetClassId(defaultClassId);
        } else if (res.matchedClassId) {
          setTargetClassId(res.matchedClassId);
        }
        showToast(`បានអានទិន្នន័យជោគជ័យ! រកឃើញសិស្ស ${res.totalInFile} នាក់`, 'success');
      } else {
        setParseError(res.error || 'មិនអាចអានទិន្នន័យពី File នេះបានទេ');
        showToast(res.error || 'មានបញ្ហាក្នុងការអាន File', 'error');
      }
    } catch (err) {
      setParseError(err.message || 'មានបញ្ហាក្នុងការដំណើរការឯកសារ');
      showToast('មានបញ្ហាក្នុងការដំណើរការឯកសារ', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const toggleSelectStudent = (idx) => {
    const item = studentAnalysis[idx];
    if (item?.isDuplicate) {
      showToast(
        `សិស្ស «${item.nameKh}» មានឈ្មោះ ភេទ និងថ្ងៃកំណើតដូចគ្នានឹងសិស្សក្នុងសាលារួចហើយ (${item.matchedClassName})!`,
        'warning'
      );
      return;
    }
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleToggleAll = () => {
    if (!parseResult) return;
    const eligibleIndices = studentAnalysis
      .filter((s) => !s.isDuplicate)
      .map((s) => s.originalIndex);

    if (selectedIndices.size === eligibleIndices.length && eligibleIndices.length > 0) {
      setSelectedIndices(new Set());
    } else {
      setSelectedIndices(new Set(eligibleIndices));
    }
  };

  const handleConfirmImport = () => {
    if (!parseResult || selectedIndices.size === 0) {
      showToast('សូមជ្រើសរើសសិស្សយ៉ាងហោចណាស់ ១ នាក់ដើម្បីនាំចូល!', 'error');
      return;
    }

    // Filter out any duplicate students across the entire school before importing
    const studentsToImport = parseResult.students
      .filter((_, idx) => selectedIndices.has(idx))
      .filter((st, idx) => !checkIsDuplicate(st, studentList || [], parseResult.students, idx).isDuplicate);

    if (studentsToImport.length === 0) {
      showToast('មិនមានសិស្សថ្មីសម្រាប់នាំចូលទេ (សិស្សទាំងអស់មានក្នុងសាលារួចហើយ)!', 'warning');
      return;
    }

    const targetClass = classList.find((c) => c.id === targetClassId);

    importStudentsBatch(studentsToImport, {
      mode: importMode,
      targetClassId,
      targetClassName: targetClass?.name || 'មិនទាន់ចាត់ថ្នាក់'
    });

    // Reset and clear modal state
    handleReset();
    onClose();
  };

  const selectedCount = selectedIndices.size;
  const currentTargetClass = classList.find((c) => c.id === targetClassId);

  return (
    <div className="student-import-overlay" onClick={handleClose}>
      <div
        className="student-import-modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="student-import-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                backdropFilter: 'blur(8px)'
              }}
            >
              <FileSpreadsheet size={22} color="#a7f3d0" />
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                className="student-import-header-title"
                style={{
                  fontSize: '16.5px',
                  fontWeight: 800,
                  fontFamily: "'Khmer OS Muol Light', 'Siemreap', sans-serif",
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                នាំចូលទិន្នន័យសិស្សពី Excel
              </div>
              <div
                className="student-import-header-sub"
                style={{
                  fontSize: '12px',
                  opacity: 0.9,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                គាំទ្រ File Excel MoEYS / PLP (.xlsx, .xls, .csv)
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            style={{
              background: 'rgba(255, 255, 255, 0.15)',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              cursor: 'pointer',
              flexShrink: 0,
              marginLeft: '8px'
            }}
            title="បិទ"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="student-import-body">
          {/* STEP 1: UPLOAD ZONE (When no file is selected yet) */}
          {!parseResult && (
            <div>
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: isDragging ? '2.5px dashed #107c41' : '2px dashed #cbd5e1',
                  borderRadius: '14px',
                  padding: '36px 16px',
                  textAlign: 'center',
                  backgroundColor: isDragging ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
                }}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  accept=".xlsx, .xls, .csv"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleProcessFile(e.target.files[0]);
                    }
                  }}
                />

                <div
                  style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    backgroundColor: isDragging ? '#dcfce7' : '#f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 14px',
                    color: isDragging ? '#107c41' : '#64748b'
                  }}
                >
                  <Upload size={30} />
                </div>

                <div style={{ fontSize: '15.5px', fontWeight: 700, color: '#1e293b' }}>
                  {isDragging ? 'ទម្លាក់ File មកទីនេះ...' : 'ចុចទីនេះ ឬអូសទម្លាក់ File Excel (.xlsx) មកដាក់ទីនេះ'}
                </div>
                <div style={{ fontSize: '12.5px', color: '#64748b', marginTop: '6px' }}>
                  គាំទ្រឯកសារ <strong>.xlsx, .xls, .csv</strong> (គំរូផ្លូវការ MoEYS / PLP សាលាបឋមសិក្សាបុស្សធំ)
                </div>

                <button
                  type="button"
                  style={{
                    marginTop: '16px',
                    backgroundColor: '#107c41',
                    color: '#ffffff',
                    border: 'none',
                    padding: '8px 18px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: '0 2px 6px rgba(16, 124, 65, 0.25)'
                  }}
                >
                  <FileSpreadsheet size={16} />
                  <span>ជ្រើសរើស File ពីឧបករណ៍</span>
                </button>
              </div>

              {/* Error Alert */}
              {parseError && (
                <div
                  style={{
                    marginTop: '14px',
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    padding: '12px 14px',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    color: '#dc2626',
                    fontSize: '13px'
                  }}
                >
                  <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                  <span>{parseError}</span>
                </div>
              )}

              {/* Sample Template Download Notice */}
              <div
                style={{
                  marginTop: '16px',
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: '220px', flex: 1 }}>
                  <Info size={20} color="#0284c7" style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                      ត្រូវការ File គំរូសម្រាប់បំពេញទិន្នន័យ?
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>
                      លោកអ្នកអាចទាញយកឯកសារគំរូ (.xlsx) ដែលរៀបចំតាមទម្រង់ក្រសួងត្រឹមត្រូវ។
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => downloadStudentExcelTemplate(schoolInfo?.nameKh || 'សាលាបឋមសិក្សាបុស្សធំ', '1-ក')}
                  style={{
                    backgroundColor: '#f0fdf4',
                    border: '1px solid #86efac',
                    color: '#15803d',
                    padding: '7px 14px',
                    borderRadius: '7px',
                    fontWeight: 700,
                    fontSize: '12.5px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                  title="ទាញយកគំរូ File Excel"
                >
                  <Download size={15} />
                  <span>ទាញយក File គំរូ (.xlsx)</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: FILE SUMMARY & CONFIGURATION (Once file is parsed) */}
          {parseResult && (
            <div>
              {/* File Info & Detected Metadata Bar */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  padding: '12px 14px',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.03)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      backgroundColor: '#dcfce7',
                      color: '#15803d',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <FileSpreadsheet size={19} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 800,
                        fontSize: '13.5px',
                        color: '#0f172a',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {file?.name || 'បញ្ជីសិស្ស.xlsx'}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b', display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '2px' }}>
                      <span>សន្លឹក៖ <strong>{parseResult.sheetName}</strong></span>
                      <span>ថ្នាក់រកឃើញ៖ <strong style={{ color: '#15803d' }}>{parseResult.detectedClassStr}</strong></span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  style={{
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#475569',
                    padding: '5px 10px',
                    borderRadius: '6px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    flexShrink: 0
                  }}
                  title="ប្តូរ File ផ្សេង"
                >
                  <RefreshCw size={12} />
                  <span>ប្តូរ File</span>
                </button>
              </div>

              {/* Class & Mode Configuration Row */}
              <div
                className="student-import-config-grid"
                style={{
                  marginTop: '10px',
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  border: '1px solid #e2e8f0',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '14px'
                }}
              >
                {/* Target Class Selection */}
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#334155', marginBottom: '5px' }}>
                    🏫 ថ្នាក់រៀនគោលដៅសម្រាប់នាំចូល ៖
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <select
                      value={targetClassId}
                      onChange={(e) => setTargetClassId(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1.5px solid #107c41',
                        fontSize: '13px',
                        fontWeight: 700,
                        color: '#0f172a',
                        backgroundColor: '#f0fdf4'
                      }}
                    >
                      {classList.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.room}) - បច្ចុប្បន្ន {c.studentCount || 0} នាក់
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ fontSize: '11px', color: '#15803d', marginTop: '3px', fontWeight: 600 }}>
                    ✓ ផ្គូផ្គងជាមួយ File ({parseResult.detectedClassStr})
                  </div>
                </div>

                {/* Import Mode: Append vs Replace */}
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#334155', marginBottom: '5px' }}>
                    ⚙️ របៀបនាំចូល (Import Mode) ៖
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <label
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '7px 8px',
                        borderRadius: '6px',
                        border: importMode === 'append' ? '1.5px solid #107c41' : '1px solid #cbd5e1',
                        backgroundColor: importMode === 'append' ? '#f0fdf4' : '#ffffff',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: 700,
                        color: importMode === 'append' ? '#15803d' : '#475569'
                      }}
                    >
                      <input
                        type="radio"
                        name="importMode"
                        value="append"
                        checked={importMode === 'append'}
                        onChange={() => setImportMode('append')}
                      />
                      <span>➕ បញ្ចូលបន្ថែម</span>
                    </label>

                    <label
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '7px 8px',
                        borderRadius: '6px',
                        border: importMode === 'replace_class' ? '1.5px solid #d97706' : '1px solid #cbd5e1',
                        backgroundColor: importMode === 'replace_class' ? '#fffbeb' : '#ffffff',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: 700,
                        color: importMode === 'replace_class' ? '#b45309' : '#475569'
                      }}
                    >
                      <input
                        type="radio"
                        name="importMode"
                        value="replace_class"
                        checked={importMode === 'replace_class'}
                        onChange={() => setImportMode('replace_class')}
                      />
                      <span>🔄 ជំនួសក្នុងថ្នាក់</span>
                    </label>
                  </div>
                  <div style={{ fontSize: '10.5px', color: importMode === 'replace_class' ? '#b45309' : '#64748b', marginTop: '3px' }}>
                    {importMode === 'replace_class'
                      ? '⚠️ សិស្សចាស់ក្នុងថ្នាក់នេះនឹងត្រូវជំនួសដោយបញ្ជីថ្មី'
                      : 'សិស្សថ្មីនឹងត្រូវបន្ថែមបញ្ចូលក្នុងបញ្ជី ដោយរក្សាសិស្សចាស់'}
                  </div>
                </div>
              </div>

              {/* Duplicate Warning Banner (When duplicates are detected) */}
              {duplicateCount > 0 && (
                <div
                  style={{
                    marginTop: '10px',
                    backgroundColor: '#fff1f2',
                    border: '1.5px solid #fecdd3',
                    borderRadius: '10px',
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    color: '#9f1239',
                    fontSize: '12px',
                    lineHeight: '1.4'
                  }}
                >
                  <Ban size={20} style={{ flexShrink: 0, color: '#e11d48' }} />
                  <div>
                    <strong>រកឃើញសិស្សស្ទួនក្នុងសាលាចំនួន {duplicateCount} នាក់ ៖</strong>{' '}
                    សិស្សដែលមាន <strong>ឈ្មោះ ភេទ និងថ្ងៃខែឆ្នាំកំណើត</strong> ដូចគ្នានឹងសិស្សដែលមានស្រាប់ក្នុងសាលារៀន ត្រូវបានចាក់សោរ និង <strong>មិនអនុញ្ញាតឱ្យបញ្ចូលស្ទួនឡើយ</strong>។
                  </div>
                </div>
              )}

              {/* Statistics Summary Row */}
              <div
                className="student-import-stats-row"
                style={{
                  marginTop: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px'
                }}
              >
                <div className="student-import-stats-pills" style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span
                    className="student-import-stats-pill"
                    style={{
                      backgroundColor: '#e0f2fe',
                      color: '#0369a1',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: 800
                    }}
                  >
                    សរុប ៖ {parseResult.totalInFile} នាក់
                  </span>
                  <span
                    className="student-import-stats-pill"
                    style={{
                      backgroundColor: '#f0fdf4',
                      color: '#15803d',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: 800
                    }}
                  >
                    សិស្សថ្មី ៖ {eligibleCount} នាក់
                  </span>
                  {duplicateCount > 0 && (
                    <span
                      className="student-import-stats-pill"
                      style={{
                        backgroundColor: '#fee2e2',
                        color: '#b91c1c',
                        border: '1px solid #fecaca',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: 800
                      }}
                    >
                      ⚠️ ស្ទួនក្នុងសាលា ៖ {duplicateCount} នាក់
                    </span>
                  )}
                  <span
                    className="student-import-stats-pill"
                    style={{
                      backgroundColor: '#dcfce7',
                      color: '#15803d',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: 800
                    }}
                  >
                    ✓ បានរើស ៖ {selectedCount} នាក់
                  </span>
                </div>

                {eligibleCount > 0 && (
                  <button
                    type="button"
                    onClick={handleToggleAll}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#2563eb',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      padding: '2px 0',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {selectedCount === eligibleCount ? 'ដកការជ្រើសទាំងអស់' : `ជ្រើសរើសទាំងអស់ (${eligibleCount})`}
                  </button>
                )}
              </div>

              {/* 1. DESKTOP PREVIEW TABLE (Hidden on mobile screens <= 768px) */}
              <div
                className="student-import-desktop-table"
                style={{
                  marginTop: '10px',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  backgroundColor: '#ffffff',
                  maxHeight: '340px',
                  overflowY: 'auto'
                }}
              >
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '1px solid #cbd5e1', position: 'sticky', top: 0, zIndex: 5 }}>
                      <th style={{ width: '36px', padding: '10px 8px', textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={selectedCount === eligibleCount && eligibleCount > 0}
                          onChange={handleToggleAll}
                          disabled={eligibleCount === 0}
                          style={{ cursor: eligibleCount > 0 ? 'pointer' : 'not-allowed', accentColor: '#107c41' }}
                        />
                      </th>
                      <th style={{ width: '42px', padding: '10px 6px', textAlign: 'center', color: '#475569' }}>ល.រ</th>
                      <th style={{ padding: '10px 10px', textAlign: 'left', color: '#0f172a' }}>នាមត្រកូល និងនាម</th>
                      <th style={{ width: '60px', padding: '10px 8px', textAlign: 'center', color: '#0f172a' }}>ភេទ</th>
                      <th style={{ width: '100px', padding: '10px 8px', textAlign: 'center', color: '#0f172a' }}>ថ្ងៃខែកំណើត</th>
                      <th style={{ padding: '10px 10px', textAlign: 'left', color: '#0f172a' }}>ឪពុក - ម្តាយ</th>
                      <th style={{ padding: '10px 10px', textAlign: 'left', color: '#0f172a' }}>លំនៅដ្ឋាន</th>
                      <th style={{ width: '110px', padding: '10px 8px', textAlign: 'center', color: '#0f172a' }}>ស្ថានភាព</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentAnalysis.map((st, idx) => {
                      const isChecked = selectedIndices.has(idx);
                      const isDup = st.isDuplicate;
                      return (
                        <tr
                          key={st.tempId || idx}
                          onClick={() => !isDup && toggleSelectStudent(idx)}
                          style={{
                            borderBottom: '1px solid #f1f5f9',
                            backgroundColor: isDup ? '#fff5f5' : isChecked ? '#ffffff' : '#f8fafc',
                            opacity: isDup ? 0.75 : isChecked ? 1 : 0.6,
                            cursor: isDup ? 'not-allowed' : 'pointer',
                            transition: 'background 0.15s'
                          }}
                        >
                          <td style={{ padding: '8px', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={isDup}
                              onChange={() => toggleSelectStudent(idx)}
                              style={{ cursor: isDup ? 'not-allowed' : 'pointer', accentColor: '#107c41' }}
                            />
                          </td>
                          <td style={{ padding: '8px 6px', textAlign: 'center', color: '#64748b', fontWeight: 600 }}>
                            {st.no}
                          </td>
                          <td style={{ padding: '8px 10px', color: '#0f172a' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 800 }}>{st.nameKh}</span>
                              {isDup && (
                                <span
                                  style={{
                                    backgroundColor: '#fee2e2',
                                    color: '#b91c1c',
                                    border: '1px solid #fecaca',
                                    padding: '1px 7px',
                                    borderRadius: '4px',
                                    fontSize: '10.5px',
                                    fontWeight: 700
                                  }}
                                  title={`សិស្សនេះមានឈ្មោះ ភេទ និងថ្ងៃកំណើតដូចគ្នានឹងសិស្សក្នុងសាលា (${st.matchedClassName || 'មានក្នុងសាលារួចហើយ'})`}
                                >
                                  ⚠️ មានក្នុងសាលារួចហើយ ({st.matchedClassName || 'ស្ទួន'})
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: '8px', textAlign: 'center' }}>
                            <span
                              style={{
                                padding: '2px 8px',
                                borderRadius: '12px',
                                fontSize: '11px',
                                fontWeight: 800,
                                backgroundColor: st.gender === 'ស្រី' ? '#fce7f3' : '#dbeafe',
                                color: st.gender === 'ស្រី' ? '#be185d' : '#1d4ed8'
                              }}
                            >
                              {st.gender}
                            </span>
                          </td>
                          <td style={{ padding: '8px', textAlign: 'center', color: '#334155', fontSize: '12px' }}>
                            {st.dobDisplay || st.dob}
                          </td>
                          <td style={{ padding: '8px 10px', color: '#334155', fontSize: '11.5px' }}>
                            <div>ឪ៖ {st.fatherName || '-'} ({st.fatherJob || '-'})</div>
                            <div style={{ color: '#64748b' }}>ម្តាយ៖ {st.motherName || '-'} ({st.motherJob || '-'})</div>
                          </td>
                          <td style={{ padding: '8px 10px', color: '#475569', fontSize: '11.5px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={st.address}>
                            {st.address}
                          </td>
                          <td style={{ padding: '8px', textAlign: 'center', fontSize: '11px' }}>
                            {isDup ? (
                              <span style={{ color: '#dc2626', fontWeight: 800, backgroundColor: '#fef2f2', padding: '3px 8px', borderRadius: '6px' }}>
                                🚫 ស្ទួនក្នុងសាលា
                              </span>
                            ) : (
                              <span style={{ color: '#15803d', fontWeight: 700, backgroundColor: '#f0fdf4', padding: '3px 8px', borderRadius: '6px' }}>
                                ✓ សិស្សថ្មី
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* 2. MOBILE STUDENT CARDS LIST (Visible only on mobile <= 768px) */}
              <div className="student-import-mobile-list">
                {studentAnalysis.map((st, idx) => {
                  const isChecked = selectedIndices.has(idx);
                  const isDup = st.isDuplicate;
                  return (
                    <div
                      key={st.tempId || idx}
                      className={`student-import-mobile-card ${isChecked ? 'selected' : ''}`}
                      onClick={() => !isDup && toggleSelectStudent(idx)}
                      style={{
                        border: isDup
                          ? '1.5px solid #fecaca'
                          : isChecked
                          ? '1.5px solid #107c41'
                          : '1.5px solid #e2e8f0',
                        backgroundColor: isDup ? '#fff5f5' : isChecked ? '#f0fdf4' : '#ffffff',
                        cursor: isDup ? 'not-allowed' : 'pointer',
                        opacity: isDup ? 0.8 : 1
                      }}
                    >
                      {/* Top Row: Checkbox, Index, Name, Gender Badge */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={isDup}
                            onChange={() => toggleSelectStudent(idx)}
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              width: '18px',
                              height: '18px',
                              cursor: isDup ? 'not-allowed' : 'pointer',
                              accentColor: '#107c41',
                              flexShrink: 0
                            }}
                          />
                          <span
                            style={{
                              backgroundColor: '#f1f5f9',
                              color: '#475569',
                              fontSize: '11px',
                              fontWeight: 800,
                              padding: '2px 7px',
                              borderRadius: '6px',
                              flexShrink: 0
                            }}
                          >
                            #{st.no}
                          </span>
                          <span
                            style={{
                              fontSize: '15px',
                              fontWeight: 800,
                              color: isDup ? '#991b1b' : '#0f172a',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                          >
                            {st.nameKh}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                          {isDup ? (
                            <span
                              style={{
                                padding: '2px 8px',
                                borderRadius: '12px',
                                fontSize: '11px',
                                fontWeight: 800,
                                backgroundColor: '#fee2e2',
                                color: '#b91c1c',
                                border: '1px solid #fecaca'
                              }}
                            >
                              🚫 ស្ទួនក្នុងសាលា
                            </span>
                          ) : (
                            <span
                              style={{
                                padding: '2px 8px',
                                borderRadius: '12px',
                                fontSize: '11.5px',
                                fontWeight: 800,
                                backgroundColor: st.gender === 'ស្រី' ? '#fce7f3' : '#dbeafe',
                                color: st.gender === 'ស្រី' ? '#be185d' : '#1d4ed8'
                              }}
                            >
                              {st.gender === 'ស្រី' ? '♀ ស្រី' : '♂ ប្រុស'}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Duplicate Warning Callout on Card */}
                      {isDup && (
                        <div
                          style={{
                            marginTop: '6px',
                            marginLeft: '28px',
                            backgroundColor: '#fee2e2',
                            color: '#991b1b',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 700,
                            lineHeight: 1.35
                          }}
                        >
                          ⚠️ មិនអនុញ្ញាត ៖ ឈ្មោះ ភេទ និងថ្ងៃខែឆ្នាំកំណើតមានក្នុងសាលារួចហើយ ({st.matchedClassName || 'ស្ទួន'})
                        </div>
                      )}

                      {/* Details Content */}
                      <div
                        style={{
                          marginTop: '8px',
                          paddingLeft: '28px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px',
                          fontSize: '11.5px',
                          color: '#475569'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Calendar size={13} color="#64748b" style={{ flexShrink: 0 }} />
                          <span>ថ្ងៃកំណើត ៖ <strong style={{ color: '#1e293b' }}>{st.dobDisplay || st.dob}</strong></span>
                        </div>

                        {(st.fatherName || st.motherName) && (
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                            <Users size={13} color="#64748b" style={{ marginTop: '2px', flexShrink: 0 }} />
                            <div style={{ lineHeight: 1.4 }}>
                              {st.fatherName && (
                                <span>ឪ៖ <strong style={{ color: '#1e293b' }}>{st.fatherName}</strong> {st.fatherJob ? `(${st.fatherJob})` : ''} </span>
                              )}
                              {st.fatherName && st.motherName && <span>• </span>}
                              {st.motherName && (
                                <span>ម្តាយ៖ <strong style={{ color: '#1e293b' }}>{st.motherName}</strong> {st.motherJob ? `(${st.motherJob})` : ''}</span>
                              )}
                            </div>
                          </div>
                        )}

                        {st.address && (
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                            <span style={{ flexShrink: 0, fontSize: '11px' }}>📍</span>
                            <span style={{ color: '#64748b', lineHeight: 1.35 }}>{st.address}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="student-import-footer">
          <button
            type="button"
            onClick={handleClose}
            className="student-import-footer-btn-cancel"
            style={{
              padding: '8px 18px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontWeight: 700,
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            បោះបង់
          </button>

          {parseResult && (
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={selectedCount === 0}
              className="student-import-footer-btn-import"
              style={{
                padding: '9px 20px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: selectedCount > 0 ? '#107c41' : '#94a3b8',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '13.5px',
                cursor: selectedCount > 0 ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: selectedCount > 0 ? '0 4px 12px rgba(16, 124, 65, 0.3)' : 'none',
                transition: 'all 0.2s'
              }}
            >
              {selectedCount > 0 ? (
                <>
                  <CheckCircle2 size={17} style={{ flexShrink: 0 }} />
                  <span>
                    នាំចូលសិស្សថ្មី {selectedCount} នាក់ ទៅក្នុង{currentTargetClass?.name || 'ថ្នាក់'}
                  </span>
                </>
              ) : duplicateCount > 0 && eligibleCount === 0 ? (
                <>
                  <Ban size={17} style={{ flexShrink: 0 }} />
                  <span>
                    🚫 សិស្សទាំងអស់មានក្នុងសាលានេះរួចហើយ (ស្ទួន)
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle size={17} style={{ flexShrink: 0 }} />
                  <span>
                    សូមជ្រើសរើសសិស្សដើម្បីនាំចូល
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};


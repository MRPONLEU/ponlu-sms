import React, { useState, useMemo, useEffect } from 'react';
import { useSchool } from '../context/SchoolContext';
import {
  Award,
  Printer,
  Edit3,
  Check,
  MoreVertical,
  X,
  Edit2,
  SlidersHorizontal,
  BookOpen,
  FileSpreadsheet,
  Trash2
} from 'lucide-react';
import { SUBJECT_GROUPS, initialSubjectTemplates, getRubricByAverage } from '../data/subjectData';
import { KingdomFlourish } from './KingdomHeader';
import { findTeacherSignature } from '../utils/teacherSignature';
import { getStudentCardTheme } from '../data/cardThemes';
import { formatKhmerClassLabel } from '../utils/khmerCalendar';
import { ScoreImportModal } from './ScoreImportModal';

export const GradingManagement = () => {
  const {
    studentList,
    classList,
    staffList,
    schoolInfo,
    updateStudentScores,
    clearClassMonthScores,
    showToast,
    subjectConfig,
    setActiveTab,
    sharedClassId,
    setSharedClassId,
    sharedMonth,
    setSharedMonth,
    isTeacherScoped
  } = useSchool();

  const selectedClassId =
    sharedClassId &&
    ((!isTeacherScoped && sharedClassId === 'all') || classList.some((c) => c.id === sharedClassId))
      ? sharedClassId
      : (classList[0]?.id || 'CLS-G1A');
  const setSelectedClassId = setSharedClassId;
  const selectedMonth = sharedMonth || 'មករា';
  const setSelectedMonth = setSharedMonth;
  const [showMobileOptions, setShowMobileOptions] = useState(false);
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [showScoreImportModal, setShowScoreImportModal] = useState(false);
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 768 : false));

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    const onToolbarAction = (e) => {
      if (e.detail === 'filter') {
        setShowMobileFilter((prev) => !prev);
      } else if (e.detail === 'import') {
        setShowScoreImportModal(true);
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('grades-toolbar-action', onToolbarAction);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('grades-toolbar-action', onToolbarAction);
    };
  }, []);
  const [editingScoreStudentId, setEditingScoreStudentId] = useState(null);
  const [tempScores, setTempScores] = useState({});
  const [showHonorsPrint, setShowHonorsPrint] = useState(false);
  const [activeMobileGradeStudent, setActiveMobileGradeStudent] = useState(null);
  const [isMobileScoreModalOpen, setIsMobileScoreModalOpen] = useState(false);

  // View mode: 'detailed' (each active subject/skill) or 'grouped' (grouped by subject category)
  const [scoreViewMode, setScoreViewMode] = useState('detailed');
  // Header orientation: 'vertical' (បញ្ឈរដើម្បីចំណេញទីតាំង) or 'horizontal' (ផ្ដេក)
  const [headerOrientation, setHeaderOrientation] = useState('vertical');

  const isAllClasses = selectedClassId === 'all';
  const currentClass = isAllClasses
    ? {
      id: 'all',
      name: 'គ្រប់កម្រិតថ្នាក់',
      room: 'គ្រប់បន្ទប់',
      homeroomTeacher: schoolInfo.principal || 'គណៈគ្រប់គ្រងសាលា',
      shift: 'ព្រឹក-រសៀល'
    }
    : classList.find((c) => c.id === selectedClassId) || classList[0];

  const classStudents = isAllClasses
    ? studentList
    : studentList.filter(
      (st) => st.classId === selectedClassId || st.className === currentClass?.name
    );

  // 1. Determine active configured subjects for the selected class
  const classConfig = useMemo(() => {
    if (isAllClasses) {
      return {
        templates: subjectConfig?.templates || [],
        additionalSubjects: subjectConfig?.additionalSubjects || []
      };
    }
    const savedCustom = subjectConfig?.classCustomizations?.[currentClass?.id];
    let templates =
      savedCustom?.templates || currentClass?.subjects || subjectConfig?.templates || [];
    if (!templates.some((s) => s.name === 'ពិជគណិត')) {
      templates = initialSubjectTemplates;
    }
    const additional =
      savedCustom?.additionalSubjects ||
      currentClass?.additionalSubjects ||
      subjectConfig?.additionalSubjects ||
      [];
    return { templates, additionalSubjects: additional };
  }, [isAllClasses, currentClass, subjectConfig]);

  // Active subjects list (only those checked / selected)
  const activeSubjects = useMemo(() => {
    const activeTemplates = classConfig.templates.filter((s) => s.isSelected);
    const activeAdditional = (classConfig.additionalSubjects || []).filter((s) => s.isSelected);
    return [...activeTemplates, ...activeAdditional];
  }, [classConfig]);

  // Total maximum points of all active subjects for this class
  const totalMaxScore = useMemo(() => {
    return activeSubjects.reduce((acc, curr) => acc + (Number(curr.maxScore) || 10), 0);
  }, [activeSubjects]);

  // Grouped active subjects by subject category (e.g. ភាសាខ្មែរ, គណិតវិទ្យា...)
  const activeSubjectGroups = useMemo(() => {
    const groupsMap = {};
    activeSubjects.forEach((sub) => {
      const gName = sub.group || 'ផ្សេងៗ';
      if (!groupsMap[gName]) {
        groupsMap[gName] = {
          name: gName,
          groupId: sub.groupId || gName,
          maxScore: 0,
          subjects: []
        };
      }
      groupsMap[gName].maxScore += Number(sub.maxScore) || 10;
      groupsMap[gName].subjects.push(sub);
    });
    return Object.values(groupsMap);
  }, [activeSubjects]);

  // Helper to extract student score (returns null when no score has been entered)
  const getStudentScoreOrNull = (student, subject) => {
    if (!student || !subject) return null;
    const hasPerMonthScores = student.monthlyScores && Object.keys(student.monthlyScores).length > 0;
    const scoreMap = hasPerMonthScores
      ? student.monthlyScores[selectedMonth]
      : student.scores;
    // 1. Direct match by subject ID
    if (scoreMap && Object.prototype.hasOwnProperty.call(scoreMap, subject.id)) {
      const v = scoreMap[subject.id];
      if (v === null || v === undefined || v === '') return null;
      const n = Number(v);
      return Number.isNaN(n) ? null : n;
    }
    // 2. Direct match by subject name
    if (scoreMap && Object.prototype.hasOwnProperty.call(scoreMap, subject.name)) {
      const v = scoreMap[subject.name];
      if (v === null || v === undefined || v === '') return null;
      const n = Number(v);
      return Number.isNaN(n) ? null : n;
    }
    // 3. Fallback from legacy demo mock scores (only if explicitly present)
    if (scoreMap) {
      const max = Number(subject.maxScore) || 10;
      if ((subject.groupId === 'khmer' || subject.group === 'ភាសាខ្មែរ') && scoreMap.khmer !== undefined && scoreMap.khmer !== null && scoreMap.khmer !== '') {
        const base = Number(scoreMap.khmer) || 0;
        return Math.min(max, Math.round((base / 50) * max));
      }
      if ((subject.groupId === 'math' || subject.group === 'គណិតវិទ្យា') && scoreMap.math !== undefined && scoreMap.math !== null && scoreMap.math !== '') {
        const base = Number(scoreMap.math) || 0;
        return Math.min(max, Math.round((base / 50) * max));
      }
      if ((subject.groupId === 'science' || subject.group === 'វិទ្យាសាស្ត្រ') && scoreMap.science !== undefined && scoreMap.science !== null && scoreMap.science !== '') {
        const base = Number(scoreMap.science) || 0;
        return Math.min(max, Math.round((base / 50) * max));
      }
      if ((subject.groupId === 'social' || subject.group === 'សិក្សាសង្គម') && scoreMap.social !== undefined && scoreMap.social !== null && scoreMap.social !== '') {
        const base = Number(scoreMap.social) || 0;
        return Math.min(max, Math.round((base / 50) * max));
      }
      if (
        (subject.groupId === 'pe' ||
          subject.groupId === 'art' ||
          subject.groupId === 'life-skills' ||
          subject.group?.includes('កីឡា') ||
          subject.group?.includes('សិល្បៈ')) &&
        scoreMap.peArts !== undefined &&
        scoreMap.peArts !== null &&
        scoreMap.peArts !== ''
      ) {
        const base = Number(scoreMap.peArts) || 0;
        return Math.min(max, Math.round((base / 50) * max));
      }
    }
    return null;
  };

  // Numeric score helper for totals/averages/ranking
  const getStudentScore = (student, subject) => {
    const val = getStudentScoreOrNull(student, subject);
    return val === null ? 0 : val;
  };

  // Helper for grouped score (returns null if no subject in group has an entered score)
  const getStudentGroupScore = (student, group) => {
    const vals = group.subjects
      .map((sub) => getStudentScoreOrNull(student, sub))
      .filter((v) => v !== null);
    if (vals.length === 0) return null;
    const sum = vals.reduce((acc, v) => acc + v, 0);
    return Number(sum.toFixed(2));
  };

  // Subjects tested by at least one student in the class for the selected month
  const testedSubjectsMeta = useMemo(() => {
    const testedSubjects = activeSubjects.filter((sub) =>
      classStudents.some((st) => getStudentScoreOrNull(st, sub) !== null)
    );
    return {
      testedSubjects,
      count: testedSubjects.length,
      idSet: new Set(testedSubjects.map((sub) => sub.id))
    };
  }, [activeSubjects, classStudents, selectedMonth]);

  // Compute total, average, and rank for each student
  // Any subject tested by other students in this month counts as 0 for students who missed it.
  // Average formula: ពិន្ទុសរុប ÷ ចំនួនមុខវិជ្ជាដែលប្រលងក្នុងខែនេះ
  // Grade formula: calculated ONLY from មធ្យមភាគ (out of 10)
  const rankedStudents = useMemo(() => {
    const divisorCount = testedSubjectsMeta.count;
    return classStudents
      .map((st) => {
        const rawTotal = testedSubjectsMeta.testedSubjects.reduce((acc, sub) => {
          const val = getStudentScoreOrNull(st, sub);
          return acc + (val === null ? 0 : val);
        }, 0);
        const total = Number(rawTotal.toFixed(2));
        const avg = divisorCount > 0 ? Number((total / divisorCount).toFixed(2)) : 0;
        const percent = Number((avg * 10).toFixed(2));

        // Evaluate rubric grade strictly by មធ្យមភាគ
        const rubric = getRubricByAverage(avg, subjectConfig?.rubricTable);

        const grade = rubric.grade; // A, B, C, D, E, F
        const evaluation = rubric.evaluation;
        const gradeColor = rubric.color;
        const passed = rubric.status !== 'ធ្លាក់';

        return {
          ...st,
          total,
          divisorCount,
          percent,
          avg,
          grade,
          evaluation,
          gradeColor,
          passed
        };
      })
      .sort((a, b) => b.total - a.total)
      .reduce((acc, st, index) => {
        const prev = acc[index - 1];
        const rank =
          index > 0 && prev && Math.abs(st.total - prev.total) <= 0.0001
            ? prev.rank
            : index + 1;
        acc.push({ ...st, rank });
        return acc;
      }, []);
  }, [classStudents, testedSubjectsMeta, subjectConfig, selectedMonth]);

  const handleStartEdit = (st) => {
    setEditingScoreStudentId(st.id);
    const initialScores = {};
    activeSubjects.forEach((sub) => {
      const val = getStudentScoreOrNull(st, sub);
      initialScores[sub.id] = val === null ? '' : val;
    });
    setTempScores(initialScores);
  };

  const handleSaveScore = (studentId) => {
    const sanitizedScores = {};
    activeSubjects.forEach((sub) => {
      const raw = tempScores[sub.id];
      if (raw === undefined || raw === null || raw === '') {
        sanitizedScores[sub.id] = null;
      } else {
        const num = parseFloat(raw);
        sanitizedScores[sub.id] = isNaN(num)
          ? null
          : Math.min(sub.maxScore, Math.max(0, Number(num.toFixed(2))));
      }
    });
    updateStudentScores(studentId, sanitizedScores, { month: selectedMonth });
    setEditingScoreStudentId(null);
    showToast(`បានរក្សាទុកពិន្ទុសិស្សប្រចាំខែ${selectedMonth} ដោយជោគជ័យ!`, 'success');
  };

  const months = [
    'មករា',
    'កុម្ភៈ',
    'មីនា',
    'មេសា',
    'ឧសភា',
    'មិថុនា',
    'កក្កដា',
    'សីហា',
    'កញ្ញា',
    'តុលា',
    'វិច្ឆិកា',
    'ធ្នូ'
  ];

  return (
    <div className="page-content">
      {/* Unified Grading Header Card (Hidden on mobile by default, toggled via Filter icon in Header) */}
      {(!isMobile || showMobileFilter) && (
        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '10px 16px',
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            marginBottom: '14px',
            flexWrap: 'wrap',
            gap: '12px',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)'
          }}
        >
        {/* Left Side: Subject Info */}
        {!showHonorsPrint ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: '#eff6ff',
                color: '#1d4ed8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <BookOpen size={17} />
            </div>
            <div>
              <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#1e293b' }}>
                មុខវិជ្ជាកំណត់សម្រាប់ «{currentClass?.name}» ៖{' '}
                <span style={{ color: '#1d4ed8' }}>{activeSubjects.length} មុខវិជ្ជា</span>
                {' '}•{' '}
                {testedSubjectsMeta.count > 0 ? (
                  <span
                    style={{
                      color: '#047857',
                      backgroundColor: '#ecfdf5',
                      border: '1px solid #a7f3d0',
                      padding: '1px 8px',
                      borderRadius: '999px',
                      fontSize: '12.5px'
                    }}
                  >
                    ខែ{selectedMonth} ចែកនឹង {testedSubjectsMeta.count} មុខវិជ្ជា
                  </span>
                ) : (
                  <span style={{ color: '#64748b' }}>
                    ខែ{selectedMonth} មិនទាន់មានពិន្ទុប្រលងទេ (0 មុខវិជ្ជា)
                  </span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: '15px', fontWeight: 700, color: '#82101e' }}>
            តារាងកិត្តិយសសិស្សឆ្នើម ({currentClass?.name})
          </div>
        )}

        {/* Right Side: Dropdown Selectors + Action Buttons */}
        <div
          style={{
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: isMobile ? 'stretch' : 'center',
            gap: '8px',
            flexWrap: 'wrap',
            width: isMobile ? '100%' : 'auto'
          }}
        >
          {/* Dropdown Selectors (ខែ និង ថ្នាក់) */}
          <div
            style={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              alignItems: isMobile ? 'stretch' : 'center',
              gap: '8px',
              width: isMobile ? '100%' : 'auto'
            }}
          >
            <select
              className="filter-select grading-select"
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setEditingScoreStudentId(null);
              }}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '13px',
                fontWeight: 600,
                backgroundColor: '#ffffff',
                cursor: 'pointer',
                width: isMobile ? '100%' : 'auto'
              }}
            >
              {months.map((m) => (
                <option key={m} value={m}>
                  ខែ{m}
                </option>
              ))}
            </select>

            <select
              className="filter-select grading-select"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '13px',
                fontWeight: 600,
                backgroundColor: '#ffffff',
                cursor: 'pointer',
                width: isMobile ? '100%' : 'auto'
              }}
            >
              {!isTeacherScoped && (
                <option value="all">គ្រប់ថ្នាក់ ({studentList.length} នាក់)</option>
              )}
              {classList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.room})
                </option>
              ))}
            </select>
          </div>

          {/* Action Buttons */}
          <div
            style={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              alignItems: isMobile ? 'stretch' : 'center',
              gap: '8px',
              width: isMobile ? '100%' : 'auto'
            }}
          >
            <button
              type="button"
              onClick={() => setShowScoreImportModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #047857',
                backgroundColor: '#047857',
                color: '#ffffff',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                width: isMobile ? '100%' : 'auto'
              }}
              title="នាំចូលពិន្ទុពីឯកសារ Excel (ប្រព័ន្ធ PLP)"
            >
              <FileSpreadsheet size={15} />
              <span>នាំចូល Excel (PLP)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const targetLabel = isAllClasses ? 'គ្រប់ថ្នាក់ទាំងអស់' : (currentClass?.name || 'ថ្នាក់នេះ');
                if (window.confirm(`តើលោកអ្នកពិតជាចង់សម្អាតពិន្ទុចាស់ទាំងអស់ក្នុងខែ${selectedMonth} (${targetLabel}) ដើម្បីទុកនាំចូលថ្មីតាម PLP មែនទេ?`)) {
                  clearClassMonthScores(selectedClassId, selectedMonth);
                }
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                padding: '8px 11px',
                borderRadius: '8px',
                border: '1px solid #fecaca',
                backgroundColor: '#fef2f2',
                color: '#dc2626',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                width: isMobile ? '100%' : 'auto'
              }}
              title="សម្អាតពិន្ទុចាស់ក្នុងខែនេះចេញទាំងអស់"
            >
              <Trash2 size={14} />
              <span>សម្អាតពិន្ទុខែនេះ</span>
            </button>
          </div>
        </div>
        </div>
      )}

      {/* NORMAL TABLE VIEW (Desktop Table vs Mobile Roster) */}
      {!showHonorsPrint ? (
        <>
          {/* Desktop Table View */}
          <div className="desktop-table-container">
            <div className="table-card" style={{ overflowX: 'auto' }}>
              <table
                className="data-table"
                style={{
                  width: '100%',
                  minWidth: headerOrientation === 'vertical' ? '750px' : '950px'
                }}
              >
                <thead>
                  <tr style={{ height: headerOrientation === 'vertical' ? '145px' : 'auto' }}>
                    <th
                      style={{
                        width: '45px',
                        minWidth: '45px',
                        textAlign: 'center',
                        whiteSpace: 'nowrap',
                        verticalAlign: headerOrientation === 'vertical' ? 'middle' : 'inherit'
                      }}
                    >
                      ល.រ
                    </th>
                    <th
                      style={{
                        width: '110px',
                        minWidth: '110px',
                        textAlign: 'center',
                        whiteSpace: 'nowrap',
                        verticalAlign: headerOrientation === 'vertical' ? 'middle' : 'inherit'
                      }}
                    >
                      អត្តលេខ
                    </th>
                    <th
                      style={{
                        minWidth: '140px',
                        textAlign: 'left',
                        paddingLeft: '12px',
                        whiteSpace: 'nowrap',
                        verticalAlign: headerOrientation === 'vertical' ? 'middle' : 'inherit'
                      }}
                    >
                      ឈ្មោះសិស្ស
                    </th>
                    <th
                      style={{
                        width: '46px',
                        minWidth: '46px',
                        textAlign: 'center',
                        whiteSpace: 'nowrap',
                        verticalAlign: headerOrientation === 'vertical' ? 'middle' : 'inherit'
                      }}
                    >
                      ភេទ
                    </th>
                    {isAllClasses && (
                      <th
                        style={{
                          textAlign: 'center',
                          width: '65px',
                          minWidth: '65px',
                          whiteSpace: 'nowrap',
                          verticalAlign: headerOrientation === 'vertical' ? 'middle' : 'inherit'
                        }}
                      >
                        ថ្នាក់
                      </th>
                    )}

                    {/* DYNAMIC SUBJECT COLUMNS (បញ្ឈរ ឬ ផ្ដេក) */}
                    {scoreViewMode === 'detailed' ? (
                      activeSubjects.map((sub) => {
                        if (headerOrientation === 'vertical') {
                          return (
                            <th
                              key={sub.id}
                              className="th-vertical-header"
                              title={`${sub.name} (ពិន្ទុពេញ៖ ${sub.maxScore})`}
                            >
                              <div className="th-vertical-wrapper">
                                <span className="th-vertical-text">{sub.name}</span>
                              </div>
                            </th>
                          );
                        }

                        const isKhmer = sub.group === 'ភាសាខ្មែរ';
                        const isMath = sub.group === 'គណិតវិទ្យា';
                        const isScience = sub.group === 'វិទ្យាសាស្ត្រ';
                        const isSocial = sub.group === 'សិក្សាសង្គម';
                        const groupColor = isKhmer
                          ? '#1d4ed8'
                          : isMath
                            ? '#b45309'
                            : isScience
                              ? '#047857'
                              : isSocial
                                ? '#6d28d9'
                                : '#475569';

                        return (
                          <th
                            key={sub.id}
                            style={{
                              textAlign: 'center',
                              whiteSpace: 'nowrap',
                              minWidth: '85px',
                              padding: '8px 6px'
                            }}
                          >
                            <div style={{ fontSize: '12.5px', fontWeight: 600 }}>{sub.name}</div>
                          </th>
                        );
                      })
                    ) : (
                      activeSubjectGroups.map((g) => {
                        if (headerOrientation === 'vertical') {
                          return (
                            <th
                              key={g.name}
                              className="th-vertical-header"
                              title={`${g.name} (ពិន្ទុពេញ៖ ${g.maxScore})`}
                            >
                              <div className="th-vertical-wrapper">
                                <span className="th-vertical-text">{g.name}</span>
                              </div>
                            </th>
                          );
                        }
                        return (
                          <th
                            key={g.name}
                            style={{
                              textAlign: 'center',
                              whiteSpace: 'nowrap',
                              minWidth: '105px',
                              padding: '8px 10px'
                            }}
                          >
                            <div style={{ fontSize: '13px', fontWeight: 600 }}>{g.name}</div>
                          </th>
                        );
                      })
                    )}

                    {/* SUMMARY COLUMNS MATCHING MOEYS MARK-SHEET SCREENSHOT */}
                    {headerOrientation === 'vertical' ? (
                      <>
                        <th
                          className="th-vertical-header"
                          title={`ពិន្ទុសរុប (ពេញ ${totalMaxScore})`}
                        >
                          <div className="th-vertical-wrapper">
                            <span className="th-vertical-text">ពិន្ទុសរុប</span>
                          </div>
                        </th>
                        <th className="th-vertical-header th-vertical-header-blue" title="មធ្យមភាគ">
                          <div className="th-vertical-wrapper">
                            <span className="th-vertical-text">មធ្យមភាគ</span>
                          </div>
                        </th>
                        <th
                          className="th-vertical-header th-vertical-header-red"
                          title="ចំណាត់ថ្នាក់"
                        >
                          <div className="th-vertical-wrapper">
                            <span className="th-vertical-text">ចំណាត់ថ្នាក់</span>
                          </div>
                        </th>
                        <th className="th-vertical-header" title="និទ្ទេស">
                          <div className="th-vertical-wrapper">
                            <span className="th-vertical-text">និទ្ទេស</span>
                          </div>
                        </th>
                        <th
                          className="th-vertical-header no-print"
                          title="ផ្សេងៗ / កែប្រែពិន្ទុ"
                        >
                          <div className="th-vertical-wrapper">
                            <span className="th-vertical-text">ផ្សេងៗ</span>
                          </div>
                        </th>
                      </>
                    ) : (
                      <>
                        <th style={{ textAlign: 'center', minWidth: '95px' }}>
                          ពិន្ទុសរុប
                        </th>
                        <th style={{ textAlign: 'center', minWidth: '75px', color: '#1565c0' }}>
                          មធ្យមភាគ
                        </th>
                        <th style={{ textAlign: 'center', minWidth: '85px', color: '#d32f2f' }}>
                          ចំណាត់ថ្នាក់
                        </th>
                        <th style={{ textAlign: 'center', minWidth: '95px' }}>និទ្ទេស</th>
                        <th style={{ textAlign: 'center', minWidth: '65px' }} className="no-print">
                          ផ្សេងៗ
                        </th>
                      </>
                    )}
                  </tr>
                </thead>

                <tbody>
                  {rankedStudents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={
                          (scoreViewMode === 'detailed'
                            ? activeSubjects.length
                            : activeSubjectGroups.length) + (isAllClasses ? 9 : 8)
                        }
                        style={{ textAlign: 'center', padding: '36px', color: '#999' }}
                      >
                        មិនមានទិន្នន័យសិស្សក្នុងថ្នាក់នេះទេ
                      </td>
                    </tr>
                  ) : (
                    rankedStudents.map((st, index) => {
                      const isEditing = editingScoreStudentId === st.id;
                      const isTop3 = st.rank <= 3;

                      return (
                        <tr
                          key={st.id}
                          style={{
                            backgroundColor: isTop3 ? '#fffdf7' : undefined,
                            fontWeight: isTop3 ? 500 : undefined
                          }}
                        >
                          {/* ល.រ (លំដាប់លេខរៀង) */}
                          <td
                            style={{
                              textAlign: 'center',
                              fontWeight: 600,
                              color: '#64748b',
                              fontSize: '12.5px',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {index + 1}
                          </td>

                          {/* អត្តលេខ (មិនឱ្យដាច់បន្ទាត់) */}
                          <td
                            style={{
                              fontFamily: 'monospace',
                              fontWeight: 600,
                              fontSize: '12.5px',
                              textAlign: 'center',
                              whiteSpace: 'nowrap',
                              minWidth: '110px',
                              padding: '6px 10px'
                            }}
                          >
                            {st.id}
                          </td>

                          {/* ឈ្មោះសិស្ស (មិនបង្ហាញអក្សរឡាតាំងទេ) */}
                          <td style={{ padding: '6px 12px', whiteSpace: 'nowrap', minWidth: '140px' }}>
                            <div style={{ fontWeight: 700, color: getStudentCardTheme(st).accent, fontSize: '13.5px' }}>
                              {st.nameKh}
                            </div>
                          </td>

                          {/* ភេទ */}
                          <td style={{ textAlign: 'center', fontSize: '12.5px', whiteSpace: 'nowrap' }}>
                            {st.gender}
                          </td>

                          {/* ថ្នាក់ (ពេលមើលគ្រប់ថ្នាក់) */}
                          {isAllClasses && (
                            <td style={{ textAlign: 'center', fontWeight: 500 }}>
                              <span style={{ fontSize: '12px', color: '#64748b' }}>
                                {formatKhmerClassLabel(st.className) || '-'}
                              </span>
                            </td>
                          )}

                          {/* DYNAMIC SCORES RENDERING */}
                          {scoreViewMode === 'detailed' ? (
                            activeSubjects.map((sub) => {
                              if (isEditing) {
                                return (
                                  <td
                                    key={sub.id}
                                    className={
                                      headerOrientation === 'vertical' ? 'score-cell-compact' : ''
                                    }
                                    style={{ textAlign: 'center' }}
                                  >
                                    <input
                                      type="text"
                                      inputMode="decimal"
                                      className={
                                        headerOrientation === 'vertical'
                                          ? 'score-cell-input-compact no-spin-arrows'
                                          : 'no-spin-arrows'
                                      }
                                      value={tempScores[sub.id] ?? (getStudentScoreOrNull(st, sub) ?? '')}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        if (val === '' || /^[0-9]*\.?[0-9]*$/.test(val)) {
                                          const num = parseFloat(val);
                                          if (!isNaN(num) && num > sub.maxScore) {
                                            setTempScores((prev) => ({
                                              ...prev,
                                              [sub.id]: sub.maxScore
                                            }));
                                          } else {
                                            setTempScores((prev) => ({
                                              ...prev,
                                              [sub.id]: val
                                            }));
                                          }
                                        }
                                      }}
                                      onBlur={(e) => {
                                        const raw = e.target.value;
                                        if (raw === '' || isNaN(parseFloat(raw))) {
                                          setTempScores((prev) => ({
                                            ...prev,
                                            [sub.id]: ''
                                          }));
                                        } else {
                                          const num = parseFloat(raw);
                                          const clamped = Math.min(
                                            sub.maxScore,
                                            Math.max(0, Number(num.toFixed(2)))
                                          );
                                          setTempScores((prev) => ({
                                            ...prev,
                                            [sub.id]: clamped
                                          }));
                                        }
                                      }}
                                      style={
                                        headerOrientation === 'vertical'
                                          ? undefined
                                          : {
                                            width: '46px',
                                            padding: '4px',
                                            textAlign: 'center',
                                            border: '1px solid #1976d2',
                                            borderRadius: '4px',
                                            fontWeight: 600
                                          }
                                      }
                                    />
                                  </td>
                                );
                              }
                              const rawCell = getStudentScoreOrNull(st, sub);
                              const isClassTested = testedSubjectsMeta.idSet.has(sub.id);
                              const displayVal = rawCell !== null ? rawCell : isClassTested ? 0 : '-';
                              const isZero = displayVal === 0;
                              const isDash = displayVal === '-';
                              return (
                                <td
                                  key={sub.id}
                                  className={
                                    headerOrientation === 'vertical' ? 'score-cell-compact' : ''
                                  }
                                  style={{
                                    textAlign: 'center',
                                    fontWeight: isDash ? 400 : 500,
                                    color: isDash ? '#94a3b8' : isZero ? '#dc2626' : undefined
                                  }}
                                >
                                  {displayVal}
                                </td>
                              );
                            })
                          ) : (
                            activeSubjectGroups.map((g) => {
                              const gCell = getStudentGroupScore(st, g);
                              const isGroupTested = g.subjects.some((sub) =>
                                testedSubjectsMeta.idSet.has(sub.id)
                              );
                              const displayVal = gCell !== null ? gCell : isGroupTested ? 0 : '-';
                              const isZero = displayVal === 0;
                              const isDash = displayVal === '-';
                              return (
                                <td
                                  key={g.name}
                                  className={
                                    headerOrientation === 'vertical' ? 'score-cell-compact' : ''
                                  }
                                  style={{
                                    textAlign: 'center',
                                    fontWeight: isDash ? 400 : 600,
                                    color: isDash ? '#94a3b8' : isZero ? '#dc2626' : undefined
                                  }}
                                >
                                  {displayVal}
                                </td>
                              );
                            })
                          )}

                          {/* ពិន្ទុសរុប */}
                          <td
                            className={headerOrientation === 'vertical' ? 'score-cell-compact' : ''}
                            style={{
                              textAlign: 'center',
                              fontWeight: 700,
                              color: '#1976d2',
                              fontSize: '13.5px'
                            }}
                          >
                            {isEditing
                              ? Number(
                                  activeSubjects
                                    .reduce((acc, sub) => {
                                      const v = parseFloat(tempScores[sub.id]);
                                      return acc + (isNaN(v) ? 0 : Math.min(sub.maxScore, Math.max(0, v)));
                                    }, 0)
                                    .toFixed(2)
                                )
                              : st.total}
                          </td>

                          {/* មធ្យមភាគ (Blue) */}
                          <td
                            className={headerOrientation === 'vertical' ? 'score-cell-compact' : ''}
                            style={{
                              textAlign: 'center',
                              fontWeight: 800,
                              fontSize: '13.5px',
                              color: '#1565c0'
                            }}
                            title={
                              st.divisorCount > 0
                                ? `ពិន្ទុសរុប ${st.total} ÷ ${st.divisorCount} មុខវិជ្ជា = ${st.avg}`
                                : 'មិនទាន់មានពិន្ទុប្រលង'
                            }
                          >
                            {isEditing
                              ? (() => {
                                  const liveDivisorIds = new Set(testedSubjectsMeta.idSet);
                                  const liveTotal = activeSubjects.reduce((acc, sub) => {
                                    const raw = tempScores[sub.id];
                                    if (raw === undefined || raw === null || raw === '') return acc;
                                    const v = parseFloat(raw);
                                    if (isNaN(v)) return acc;
                                    liveDivisorIds.add(sub.id);
                                    return acc + Math.min(sub.maxScore, Math.max(0, v));
                                  }, 0);
                                  return liveDivisorIds.size > 0
                                    ? Number((liveTotal / liveDivisorIds.size).toFixed(2))
                                    : 0;
                                })()
                              : st.avg}
                          </td>

                          {/* ចំណាត់ថ្នាក់ (Red or Medal Badge) */}
                          <td
                            className={headerOrientation === 'vertical' ? 'score-cell-compact' : ''}
                            style={{ textAlign: 'center' }}
                          >
                            {st.rank <= 3 ? (
                              <span
                                style={{
                                  display: 'inline-block',
                                  width: '24px',
                                  height: '24px',
                                  lineHeight: '24px',
                                  borderRadius: '50%',
                                  backgroundColor:
                                    st.rank === 1
                                      ? '#f59e0b'
                                      : st.rank === 2
                                        ? '#9e9e9e'
                                        : '#b87333',
                                  color: '#ffffff',
                                  fontWeight: 800,
                                  fontSize: '11.5px'
                                }}
                              >
                                {st.rank}
                              </span>
                            ) : (
                              <span
                                style={{
                                  fontWeight: 700,
                                  color: '#d32f2f',
                                  fontSize: '13px'
                                }}
                              >
                                {st.rank}
                              </span>
                            )}
                          </td>

                          {/* និទ្ទេស (ABC) */}
                          <td
                            className={headerOrientation === 'vertical' ? 'score-cell-compact' : ''}
                            style={{ textAlign: 'center' }}
                          >
                            <span
                              style={{
                                fontSize: '13px',
                                fontWeight: 800,
                                padding: '2px 7px',
                                borderRadius: '4px',
                                backgroundColor: st.passed ? '#e8f5e9' : '#ffebee',
                                color: st.gradeColor,
                                display: 'inline-block',
                                minWidth: '22px'
                              }}
                              title={st.evaluation}
                            >
                              {st.grade}
                            </span>
                          </td>

                          {/* ផ្សេងៗ / សកម្មភាព (Edit/Save) */}
                          <td
                            className={headerOrientation === 'vertical' ? 'score-cell-compact' : ''}
                            style={{ textAlign: 'center' }}
                            className="no-print"
                          >
                            {isEditing ? (
                              <button
                                onClick={() => handleSaveScore(st.id)}
                                style={{
                                  backgroundColor: '#2e7d32',
                                  color: '#fff',
                                  border: 'none',
                                  padding: '4px 8px',
                                  borderRadius: '5px',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                  fontSize: '11px',
                                  fontWeight: 600
                                }}
                                title="រក្សាទុកពិន្ទុ"
                              >
                                <Check size={13} />
                              </button>
                            ) : (
                              <button
                                className="btn-icon-edit"
                                title="កែប្រែពិន្ទុ"
                                onClick={() => handleStartEdit(st)}
                              >
                                <Edit3 size={14} />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Contacts-Style Roster List */}
          <div className="mobile-roster-list contacts-style no-print">
            {rankedStudents.length === 0 ? (
              <div className="mobile-roster-empty">មិនមានទិន្នន័យសិស្សក្នុងថ្នាក់នេះទេ</div>
            ) : (
              rankedStudents.map((st) => {
                const theme = getStudentCardTheme(st);
                return (
                  <div
                    key={st.id}
                    className="mobile-roster-card"
                    onClick={() => setActiveMobileGradeStudent(st)}
                  >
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span className="mobile-roster-name-kh" style={{ color: theme.accent }}>
                          {st.nameKh}
                        </span>
                        <span
                          className="mobile-rank-badge"
                          style={{
                            backgroundColor: st.rank <= 3 ? '#fef3c7' : '#f1f5f9',
                            color: st.rank <= 3 ? '#b45309' : '#475569',
                            fontWeight: 700
                          }}
                        >
                          លេខ {st.rank}
                        </span>
                      </div>
                      <div className="mobile-contact-badges">
                        <span className="mobile-contact-meta-text">
                          សរុប៖ <strong>{st.total}/{totalMaxScore}</strong> · មធ្យមភាគ {st.avg} · និទ្ទេស <strong>{st.grade}</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        /* OFFICIAL MOEYS HONORS ROLL PRINT TEMPLATE */
        <div className="print-sheet" style={{ background: '#ffffff', border: '1px solid #ccc' }}>
          <div className="print-header">
            <div className="print-kingdom">ព្រះរាជាណាចក្រកម្ពុជា</div>
            <div className="print-motto">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
            <KingdomFlourish color="#333333" margin="6px auto 14px" />
          </div>

          <div className="print-dept-info">
            <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontWeight: 'normal', lineHeight: 1.6 }}>
              <div>ក្រសួងអប់រំ យុវជន និងកីឡា</div>
              <div>មន្ទីរអប់រំ យុវជន និងកីឡា {schoolInfo.province}</div>
              <div>ការិយាល័យអប់រំ យុវជន និងកីឡា {schoolInfo.district}</div>
              <div style={{ fontWeight: 'normal', marginTop: '4px' }}>{schoolInfo.nameKh}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div>
                ឆ្នាំសិក្សា៖ <strong>{schoolInfo.academicYear}</strong>
              </div>
              <div>វេនសិក្សា៖ {currentClass?.shift}</div>
              <div>កាលបរិច្ឆេទ៖ {new Date().toLocaleDateString('km-KH')}</div>
            </div>
          </div>

          <h2 className="print-title" style={{ fontFamily: 'var(--font-formal)', color: '#82101e' }}>
            តារាងកិត្តិយសសិស្សឆ្នើមប្រចាំខែ {selectedMonth}
          </h2>
          <div
            style={{
              textAlign: 'center',
              fontSize: '14px',
              marginBottom: '18px',
              fontWeight: 600
            }}
          >
            {isAllClasses
              ? `គ្រប់កម្រិតថ្នាក់ (ទូទាំងសាលា) • គណៈគ្រប់គ្រងសាលា • ឆ្នាំសិក្សា៖ ${schoolInfo.academicYear}`
              : `${currentClass?.name} (${currentClass?.room}) • គ្រូប្រចាំថ្នាក់៖ ${currentClass?.homeroomTeacher}`}
          </div>

          <table className="data-table" style={{ border: '1px solid #333' }}>
            <thead>
              <tr style={{ background: '#eee' }}>
                <th style={{ border: '1px solid #333', textAlign: 'center' }}>ចំណាត់ថ្នាក់</th>
                <th style={{ border: '1px solid #333' }}>អត្តលេខ</th>
                <th style={{ border: '1px solid #333' }}>គោត្តនាម និងនាម</th>
                <th style={{ border: '1px solid #333', textAlign: 'center' }}>ភេទ</th>
                {isAllClasses && (
                  <th style={{ border: '1px solid #333', textAlign: 'center' }}>ថ្នាក់</th>
                )}
                <th style={{ border: '1px solid #333', textAlign: 'center' }}>
                  ពិន្ទុសរុប ({totalMaxScore})
                </th>
                <th style={{ border: '1px solid #333', textAlign: 'center' }}>មធ្យមភាគ</th>
                <th style={{ border: '1px solid #333', textAlign: 'center' }}>និទ្ទេស</th>
                <th style={{ border: '1px solid #333', textAlign: 'center' }}>ផ្សេងៗ</th>
              </tr>
            </thead>
            <tbody>
              {rankedStudents.slice(0, 10).map((st) => (
                <tr key={st.id}>
                  <td style={{ border: '1px solid #333', textAlign: 'center', fontWeight: 700 }}>
                    លេខ {st.rank}
                  </td>
                  <td style={{ border: '1px solid #333', fontFamily: 'monospace' }}>{st.id}</td>
                  <td style={{ border: '1px solid #333', fontWeight: 700 }}>{st.nameKh}</td>
                  <td style={{ border: '1px solid #333', textAlign: 'center' }}>{st.gender}</td>
                  {isAllClasses && (
                    <td style={{ border: '1px solid #333', textAlign: 'center', fontWeight: 600 }}>
                      {st.className || '-'}
                    </td>
                  )}
                  <td style={{ border: '1px solid #333', textAlign: 'center', fontWeight: 700 }}>
                    {st.total}
                  </td>
                  <td style={{ border: '1px solid #333', textAlign: 'center', fontWeight: 700 }}>
                    {st.avg}
                  </td>
                  <td style={{ border: '1px solid #333', textAlign: 'center' }}>{st.grade}</td>
                  <td style={{ border: '1px solid #333', textAlign: 'center', fontSize: '12px' }}>
                    {st.rank === 1 ? 'សិស្សឆ្នើមលេខ១' : st.rank <= 3 ? 'តារាងកិត្តិយស' : 'សិស្សល្អ'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="print-signature-section">
            <div className="print-sig-box">
              <span>
                បានឃើញ និងពិនិត្យត្រឹមត្រូវ<br />
                <strong>គ្រូប្រចាំថ្នាក់</strong>
              </span>
              {(() => {
                const teacherSig = findTeacherSignature(staffList, currentClass, currentClass?.homeroomTeacher);
                return teacherSig ? (
                  <img
                    src={teacherSig}
                    alt="ហត្ថលេខាគ្រូប្រចាំថ្នាក់"
                    style={{ width: '175px', height: '56px', objectFit: 'contain', mixBlendMode: 'multiply', margin: '4px auto 2px' }}
                  />
                ) : null;
              })()}
              <span>{currentClass?.homeroomTeacher || '...........................................'}</span>
            </div>

            <div className="print-sig-box">
              <span>
                {schoolInfo.village}, ថ្ងៃទី....... ខែ{selectedMonth} ឆ្នាំ២០២៦<br />
                <strong>នាយកសាលាបឋមសិក្សាបុស្សធំ</strong>
              </span>
              <span style={{ fontWeight: 700 }}>{schoolInfo.principal || 'លោក សុខ ផល្លា'}</span>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Grading Details Sheet (Toggled by 3-dots button) */}
      {activeMobileGradeStudent && !isMobileScoreModalOpen && (
        <div className="modal-overlay no-print" onClick={() => setActiveMobileGradeStudent(null)}>
          <div className="mobile-sheet-content" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-sheet-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  className="mobile-roster-avatar-lg"
                  style={{
                    backgroundColor:
                      activeMobileGradeStudent.rank === 1
                        ? '#f59e0b'
                        : activeMobileGradeStudent.rank === 2
                          ? '#94a3b8'
                          : activeMobileGradeStudent.rank === 3
                            ? '#b45309'
                            : '#82101e'
                  }}
                >
                  {activeMobileGradeStudent.photo ? (
                    <img
                      src={activeMobileGradeStudent.photo}
                      alt={activeMobileGradeStudent.nameKh}
                      className="avatar-img-circle"
                    />
                  ) : (
                    <span>{activeMobileGradeStudent.nameKh.charAt(0)}</span>
                  )}
                </div>
                <div>
                  <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#1e293b' }}>
                    {activeMobileGradeStudent.nameKh}
                  </h3>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    ចំណាត់ថ្នាក់លេខ {activeMobileGradeStudent.rank} • សរុប{' '}
                    {activeMobileGradeStudent.total}/{totalMaxScore} • និទ្ទេស{' '}
                    <strong>{activeMobileGradeStudent.grade}</strong>
                  </span>
                </div>
              </div>
              <button
                className="btn-close-modal"
                onClick={() => setActiveMobileGradeStudent(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="mobile-sheet-body">
              <div className="mobile-score-summary-card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <span style={{ fontSize: '12px', color: '#475569' }}>
                    អត្តលេខ ៖ <strong>{activeMobileGradeStudent.id}</strong>
                  </span>
                  <span style={{ fontSize: '12px', color: '#475569' }}>
                    ភេទ ៖ <strong>{activeMobileGradeStudent.gender}</strong>
                  </span>
                  <span style={{ fontSize: '12px', color: '#475569' }}>
                    ថ្នាក់ ៖{' '}
                    <strong>{activeMobileGradeStudent.className || currentClass?.name}</strong>
                  </span>
                </div>
              </div>

              {/* Dynamic Subject Scores Grid */}
              <div className="mobile-detail-grid">
                {activeSubjects.map((sub) => (
                  <div key={sub.id} className="mobile-detail-cell">
                    <span className="mobile-detail-label">
                      {sub.name} ({sub.maxScore})
                    </span>
                    <span
                      className="mobile-detail-val score"
                      style={
                        (() => {
                          const v = getStudentScoreOrNull(activeMobileGradeStudent, sub);
                          const isClassTested = testedSubjectsMeta.idSet.has(sub.id);
                          const displayVal = v !== null ? v : isClassTested ? 0 : '-';
                          if (displayVal === '-') return { color: '#94a3b8' };
                          if (displayVal === 0) return { color: '#dc2626' };
                          return undefined;
                        })()
                      }
                    >
                      {(() => {
                        const v = getStudentScoreOrNull(activeMobileGradeStudent, sub);
                        return v !== null ? v : testedSubjectsMeta.idSet.has(sub.id) ? 0 : '-';
                      })()}
                    </span>
                  </div>
                ))}
                <div className="mobile-detail-cell highlight">
                  <span className="mobile-detail-label">ពិន្ទុសរុប ({totalMaxScore})</span>
                  <span className="mobile-detail-val total">{activeMobileGradeStudent.total}</span>
                </div>
              </div>
            </div>

            <div className="mobile-sheet-actions">
              <button
                className="btn-action-primary"
                onClick={() => {
                  const initialScores = {};
                  activeSubjects.forEach((sub) => {
                    const val = getStudentScoreOrNull(activeMobileGradeStudent, sub);
                    initialScores[sub.id] = val === null ? '' : val;
                  });
                  setTempScores(initialScores);
                  setIsMobileScoreModalOpen(true);
                }}
              >
                <Edit2 size={16} />
                <span>កែប្រែ / បញ្ចូលពិន្ទុ</span>
              </button>

              <button
                className="btn-action-secondary"
                onClick={() => setActiveMobileGradeStudent(null)}
              >
                បិទផ្ទាំង
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Touch Score Entry Modal */}
      {isMobileScoreModalOpen && activeMobileGradeStudent && (
        <div className="modal-overlay no-print" onClick={() => setIsMobileScoreModalOpen(false)}>
          <div className="mobile-sheet-content" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-sheet-header">
              <div className="modal-title">
                <Edit3 size={18} color="var(--primary-red)" />
                <span>បញ្ចូលពិន្ទុ៖ {activeMobileGradeStudent.nameKh}</span>
              </div>
              <button className="btn-close-modal" onClick={() => setIsMobileScoreModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="mobile-sheet-body">
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  maxHeight: '60vh',
                  overflowY: 'auto'
                }}
              >
                {activeSubjects.map((sub) => (
                  <div key={sub.id} className="form-group">
                    <label className="form-label">
                      {sub.name} (០ - {sub.maxScore})
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      className="form-input no-spin-arrows"
                      value={tempScores[sub.id] ?? (getStudentScoreOrNull(activeMobileGradeStudent, sub) ?? '')}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '' || /^[0-9]*\.?[0-9]*$/.test(val)) {
                          const num = parseFloat(val);
                          if (!isNaN(num) && num > sub.maxScore) {
                            setTempScores((prev) => ({
                              ...prev,
                              [sub.id]: sub.maxScore
                            }));
                          } else {
                            setTempScores((prev) => ({
                              ...prev,
                              [sub.id]: val
                            }));
                          }
                        }
                      }}
                      onBlur={(e) => {
                        const raw = e.target.value;
                        if (raw === '' || isNaN(parseFloat(raw))) {
                          setTempScores((prev) => ({
                            ...prev,
                            [sub.id]: ''
                          }));
                        } else {
                          const num = parseFloat(raw);
                          const clamped = Math.min(
                            sub.maxScore,
                            Math.max(0, Number(num.toFixed(2)))
                          );
                          setTempScores((prev) => ({
                            ...prev,
                            [sub.id]: clamped
                          }));
                        }
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="btn-secondary"
                onClick={() => setIsMobileScoreModalOpen(false)}
              >
                បោះបង់
              </button>
              <button
                className="btn-primary"
                onClick={() => {
                  const sanitizedScores = {};
                  activeSubjects.forEach((sub) => {
                    const raw = tempScores[sub.id];
                    if (raw === undefined || raw === null || raw === '') {
                      sanitizedScores[sub.id] = null;
                    } else {
                      const num = parseFloat(raw);
                      sanitizedScores[sub.id] = isNaN(num)
                        ? null
                        : Math.min(sub.maxScore, Math.max(0, Number(num.toFixed(2))));
                    }
                  });
                  updateStudentScores(activeMobileGradeStudent.id, sanitizedScores, { month: selectedMonth });
                  setIsMobileScoreModalOpen(false);
                  setActiveMobileGradeStudent(null);
                  showToast(
                    `បានបញ្ចូលពិន្ទុប្រចាំខែ${selectedMonth} សម្រាប់ «${activeMobileGradeStudent.nameKh}» ជោគជ័យ!`,
                    'success'
                  );
                }}
              >
                <Check size={16} /> រក្សាទុកពិន្ទុ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PLP Excel Score Import Modal */}
      <ScoreImportModal
        isOpen={showScoreImportModal}
        onClose={() => setShowScoreImportModal(false)}
        defaultClassId={selectedClassId}
        defaultMonth={selectedMonth}
        onImported={({ classId, monthName }) => {
          if (classId) setSelectedClassId(classId);
          if (monthName) setSelectedMonth(monthName);
          setEditingScoreStudentId(null);
        }}
      />
    </div>
  );
};

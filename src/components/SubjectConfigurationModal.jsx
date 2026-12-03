import React, { useState, useMemo } from 'react';
import { useSchool } from '../context/SchoolContext';
import {
  BookOpen,
  X,
  Check,
  Plus,
  Trash2,
  Edit2,
  RotateCcw,
  Save,
  Printer,
  Search,
  Filter,
  CheckSquare,
  Square,
  AlertCircle,
  HelpCircle,
  Sliders,
  Award
} from 'lucide-react';
import { SUBJECT_GROUPS, initialSubjectTemplates } from '../data/subjectData';

export const SubjectConfigurationModal = ({
  isOpen,
  onClose,
  initialClassId = 'all'
}) => {
  const {
    classList,
    schoolInfo,
    subjectConfig,
    updateSubjectConfig,
    toggleSubjectTemplate,
    updateSubjectTemplate,
    setAllSubjectTemplatesSelected,
    addAdditionalSubject,
    updateAdditionalSubject,
    deleteAdditionalSubject,
    toggleAdditionalSubject,
    updateRubricTable,
    resetSubjectConfigToDefault,
    showToast
  } = useSchool();

  // Active Tab:
  // 'templates' = "ពុម្ពមុខវិជ្ជាសម្រាប់កម្រិតថ្នាក់ទាំងអស់"
  // 'additional' = "មុខវិជ្ជាបន្ថែម"
  // 'rubric' = "តារាងសន្ទស្សន៍"
  const [activeTab, setActiveTab] = useState('templates');

  // Selected class or all
  const [targetClassId, setTargetClassId] = useState(initialClassId || 'all');

  // Search & filter in templates tab
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState('all');

  // Additional subject form modal state
  const [isAddSubjectModalOpen, setIsAddSubjectModalOpen] = useState(false);
  const [editingAddSubject, setEditingAddSubject] = useState(null);
  const [addSubjectForm, setAddSubjectForm] = useState({
    name: '',
    group: 'ភាសាបរទេស',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: ''
  });

  // Local copy of templates for inline editing before saving (or auto-sync)
  const currentTemplates = useMemo(() => {
    let list = subjectConfig.templates;
    if (targetClassId !== 'all' && subjectConfig.classCustomizations?.[targetClassId]?.templates) {
      list = subjectConfig.classCustomizations[targetClassId].templates;
    }
    if (!list || !list.some((s) => s.name === 'ពិជគណិត')) {
      list = initialSubjectTemplates;
    }
    return list;
  }, [targetClassId, subjectConfig]);

  // Filtered templates list
  const filteredTemplates = useMemo(() => {
    return currentTemplates.filter((item) => {
      const matchSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.group.toLowerCase().includes(searchQuery.toLowerCase());
      const matchGroup =
        selectedGroupFilter === 'all' ||
        item.groupId === selectedGroupFilter ||
        item.group === selectedGroupFilter;
      return matchSearch && matchGroup;
    });
  }, [currentTemplates, searchQuery, selectedGroupFilter]);

  // Total selected count
  const selectedCount = useMemo(() => {
    return currentTemplates.filter((item) => item.isSelected).length;
  }, [currentTemplates]);

  // Total maximum score of selected subjects
  const totalMaxScore = useMemo(() => {
    const templateSum = currentTemplates
      .filter((item) => item.isSelected)
      .reduce((acc, curr) => acc + (Number(curr.maxScore) || 0), 0);
    const additionalSum = subjectConfig.additionalSubjects
      .filter((item) => item.isSelected)
      .reduce((acc, curr) => acc + (Number(curr.maxScore) || 0), 0);
    return templateSum + additionalSum;
  }, [currentTemplates, subjectConfig.additionalSubjects]);

  // Master checkbox status
  const isAllSelected =
    filteredTemplates.length > 0 && filteredTemplates.every((item) => item.isSelected);
  const isIndeterminate =
    filteredTemplates.some((item) => item.isSelected) && !isAllSelected;

  const handleToggleSelectAll = () => {
    const nextVal = !isAllSelected;
    setAllSubjectTemplatesSelected(nextVal, targetClassId === 'all' ? null : targetClassId);
  };

  const handleToggleSingle = (subjectId) => {
    toggleSubjectTemplate(subjectId, targetClassId === 'all' ? null : targetClassId);
  };

  const handleMaxScoreChange = (subjectId, value) => {
    const num = Math.max(0, Number(value) || 0);
    updateSubjectTemplate(
      subjectId,
      { maxScore: num },
      targetClassId === 'all' ? null : targetClassId
    );
  };

  const handleDeductionChange = (subjectId, value) => {
    updateSubjectTemplate(
      subjectId,
      { deductionScore: value },
      targetClassId === 'all' ? null : targetClassId
    );
  };

  // Additional subjects form handlers
  const handleOpenAddAdditional = () => {
    setEditingAddSubject(null);
    setAddSubjectForm({
      name: '',
      group: 'ភាសាបរទេស',
      maxScore: 10,
      deductionScore: '',
      isSelected: true,
      grades: [1, 2, 3, 4, 5, 6],
      description: ''
    });
    setIsAddSubjectModalOpen(true);
  };

  const handleOpenEditAdditional = (sub) => {
    setEditingAddSubject(sub);
    setAddSubjectForm({
      name: sub.name,
      group: sub.group,
      maxScore: sub.maxScore,
      deductionScore: sub.deductionScore || '',
      isSelected: sub.isSelected,
      grades: sub.grades || [1, 2, 3, 4, 5, 6],
      description: sub.description || ''
    });
    setIsAddSubjectModalOpen(true);
  };

  const handleSaveAdditional = (e) => {
    e.preventDefault();
    if (!addSubjectForm.name.trim()) {
      showToast('សូមបញ្ចូលឈ្មោះមុខវិជ្ជាបន្ថែម!', 'error');
      return;
    }

    if (editingAddSubject) {
      updateAdditionalSubject(editingAddSubject.id, {
        ...addSubjectForm,
        maxScore: Number(addSubjectForm.maxScore) || 10
      });
    } else {
      addAdditionalSubject({
        ...addSubjectForm,
        maxScore: Number(addSubjectForm.maxScore) || 10
      });
    }
    setIsAddSubjectModalOpen(false);
  };

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1050 }}>
      <div
        className="modal-content modal-content-lg subject-config-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '1080px',
          width: '95%',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          borderRadius: '10px',
          overflow: 'hidden',
          backgroundColor: '#ffffff',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
        }}
      >
        {/* Modal Header */}
        <div
          className="modal-header no-print"
          style={{
            padding: '16px 24px',
            backgroundColor: '#ffffff',
            borderBottom: '1px solid #e5e7eb',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '8px',
                backgroundColor: '#eff6ff',
                color: '#1d4ed8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <BookOpen size={22} />
            </div>
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: '18px',
                  fontWeight: 700,
                  color: '#1e293b'
                }}
              >
                ការកំណត់មុខវិជ្ជា និងពុម្ពពិន្ទុ (Subject Settings)
              </h2>
              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                {schoolInfo.nameKh} • ឆ្នាំសិក្សា {schoolInfo.academicYear}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Class target selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '13px', color: '#475569', fontWeight: 500 }}>
                អនុវត្តចំពោះ៖
              </span>
              <select
                value={targetClassId}
                onChange={(e) => setTargetClassId(e.target.value)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '13px',
                  backgroundColor: '#f8fafc',
                  color: '#1e293b',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <option value="all">គ្រប់កម្រិតថ្នាក់ទាំងអស់ (ថ្នាក់ទី១ ដល់ ទី៦)</option>
                {classList.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.room})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={onClose}
              className="btn-close-modal"
              style={{
                background: 'transparent',
                border: 'none',
                padding: '6px',
                cursor: 'pointer',
                borderRadius: '6px',
                color: '#64748b'
              }}
              title="បិទ"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* 3 Tabs Header - Matching User Screenshot */}
        <div
          className="no-print"
          style={{
            display: 'flex',
            gap: '24px',
            padding: '0 24px',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#ffffff'
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            style={{
              padding: '14px 4px',
              fontSize: '14px',
              fontWeight: activeTab === 'templates' ? 600 : 500,
              color: activeTab === 'templates' ? '#1976d2' : '#64748b',
              border: 'none',
              borderBottom: activeTab === 'templates' ? '3px solid #1976d2' : '3px solid transparent',
              background: 'transparent',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span>ពុម្ពមុខវិជ្ជាសម្រាប់កម្រិតថ្នាក់ទាំងអស់</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('additional')}
            style={{
              padding: '14px 4px',
              fontSize: '14px',
              fontWeight: activeTab === 'additional' ? 600 : 500,
              color: activeTab === 'additional' ? '#1976d2' : '#64748b',
              border: 'none',
              borderBottom: activeTab === 'additional' ? '3px solid #1976d2' : '3px solid transparent',
              background: 'transparent',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span>មុខវិជ្ជាបន្ថែម</span>
            {subjectConfig.additionalSubjects.length > 0 && (
              <span
                style={{
                  fontSize: '11px',
                  backgroundColor: '#e2e8f0',
                  color: '#475569',
                  padding: '1px 6px',
                  borderRadius: '10px'
                }}
              >
                {subjectConfig.additionalSubjects.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('rubric')}
            style={{
              padding: '14px 4px',
              fontSize: '14px',
              fontWeight: activeTab === 'rubric' ? 600 : 500,
              color: activeTab === 'rubric' ? '#1976d2' : '#64748b',
              border: 'none',
              borderBottom: activeTab === 'rubric' ? '3px solid #1976d2' : '3px solid transparent',
              background: 'transparent',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span>តារាងសន្ទស្សន៍</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '20px 24px',
            backgroundColor: '#fafbfc'
          }}
        >
          {/* TAB 1: ពុម្ពមុខវិជ្ជាសម្រាប់កម្រិតថ្នាក់ទាំងអស់ */}
          {activeTab === 'templates' && (
            <div>
              {/* Row below tabs matching user screenshot: "ចំនួនសរុបនៃមុខវិជ្ជាបានជ្រើសរើស: 20" */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '14px',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}
              >
                <div
                  style={{
                    fontSize: '14px',
                    fontWeight: 600,
                    color: '#334155'
                  }}
                >
                  ចំនួនសរុបនៃមុខវិជ្ជាបានជ្រើសរើស: <span style={{ color: '#1976d2', fontWeight: 700 }}>{selectedCount}</span>
                  {selectedCount !== currentTemplates.length && (
                    <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 400, marginLeft: '6px' }}>
                      (ក្នុងចំណោម {currentTemplates.length} មុខវិជ្ជា/សមត្ថភាព)
                    </span>
                  )}
                </div>

                {/* Filter & Search Bar */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  {/* Subject Group Filter Dropdown */}
                  <select
                    value={selectedGroupFilter}
                    onChange={(e) => setSelectedGroupFilter(e.target.value)}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12.5px',
                      backgroundColor: '#ffffff',
                      color: '#334155'
                    }}
                  >
                    {SUBJECT_GROUPS.map((g) => (
                      <option key={g.id} value={g.id}>
                        ក្រុម: {g.name}
                      </option>
                    ))}
                  </select>

                  {/* Search Input */}
                  <div style={{ position: 'relative' }}>
                    <Search
                      size={14}
                      style={{
                        position: 'absolute',
                        left: '9px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#94a3b8'
                      }}
                    />
                    <input
                      type="text"
                      placeholder="ស្វែងរកមុខវិជ្ជា..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      style={{
                        padding: '5px 10px 5px 28px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        fontSize: '12.5px',
                        width: '160px',
                        backgroundColor: '#ffffff'
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Subject Templates Table - Matching User Screenshot Table Layout */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)'
                }}
              >
                <div style={{ maxHeight: '420px', overflowY: 'auto' }}>
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      fontSize: '13.5px',
                      textAlign: 'left'
                    }}
                  >
                    <thead
                      style={{
                        position: 'sticky',
                        top: 0,
                        backgroundColor: '#ffffff',
                        zIndex: 2,
                        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
                        borderBottom: '1px solid #e2e8f0'
                      }}
                    >
                      <tr>
                        {/* Checkbox column */}
                        <th
                          style={{
                            width: '46px',
                            padding: '12px 14px',
                            textAlign: 'center'
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isAllSelected}
                            ref={(el) => {
                              if (el) el.indeterminate = isIndeterminate;
                            }}
                            onChange={handleToggleSelectAll}
                            style={{
                              width: '16px',
                              height: '16px',
                              cursor: 'pointer',
                              accentColor: '#1976d2'
                            }}
                            title="ជ្រើសទាំងអស់ / ដកចេញទាំងអស់"
                          />
                        </th>

                        {/* Subject Column */}
                        <th
                          style={{
                            padding: '12px 14px',
                            fontWeight: 600,
                            color: '#334155'
                          }}
                        >
                          មុខវិជ្ជា
                        </th>

                        {/* Subject Group Column */}
                        <th
                          style={{
                            padding: '12px 14px',
                            fontWeight: 600,
                            color: '#334155',
                            width: '180px'
                          }}
                        >
                          ក្រុមមុខវិជ្ជា
                        </th>

                        {/* Max Score Column */}
                        <th
                          style={{
                            padding: '12px 14px',
                            fontWeight: 600,
                            color: '#334155',
                            textAlign: 'center',
                            width: '140px'
                          }}
                        >
                          ពិន្ទុអតិបរមា
                        </th>

                        {/* Deduction Score Column */}
                        <th
                          style={{
                            padding: '12px 14px',
                            fontWeight: 600,
                            color: '#334155',
                            textAlign: 'center',
                            width: '140px'
                          }}
                        >
                          ពិន្ទុដកចេញ
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredTemplates.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            style={{
                              textAlign: 'center',
                              padding: '36px',
                              color: '#94a3b8'
                            }}
                          >
                            មិនមានមុខវិជ្ជាត្រូវនឹងលក្ខខណ្ឌស្វែងរកឡើយ
                          </td>
                        </tr>
                      ) : (
                        filteredTemplates.map((sub, index) => {
                          const isKhmer = sub.group === 'ភាសាខ្មែរ';
                          const isMath = sub.group === 'គណិតវិទ្យា';
                          const isScience = sub.group === 'វិទ្យាសាស្ត្រ';
                          const isSocial = sub.group === 'សិក្សាសង្គម';

                          return (
                            <tr
                              key={sub.id}
                              style={{
                                borderBottom: '1px solid #f1f5f9',
                                backgroundColor: sub.isSelected
                                  ? index % 2 === 0
                                    ? '#ffffff'
                                    : '#fcfdfd'
                                  : '#f8fafc',
                                transition: 'background-color 0.15s ease'
                              }}
                            >
                              {/* Checkbox */}
                              <td
                                style={{
                                  padding: '10px 14px',
                                  textAlign: 'center'
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={sub.isSelected}
                                  onChange={() => handleToggleSingle(sub.id)}
                                  style={{
                                    width: '16px',
                                    height: '16px',
                                    cursor: 'pointer',
                                    accentColor: '#1976d2'
                                  }}
                                />
                              </td>

                              {/* Subject Name */}
                              <td style={{ padding: '10px 14px' }}>
                                <div
                                  style={{
                                    fontWeight: sub.isSelected ? 600 : 400,
                                    color: sub.isSelected ? '#1e293b' : '#94a3b8'
                                  }}
                                >
                                  {sub.name}
                                </div>
                                {sub.description && (
                                  <div
                                    style={{
                                      fontSize: '11px',
                                      color: '#94a3b8',
                                      marginTop: '2px'
                                    }}
                                  >
                                    {sub.description}
                                  </div>
                                )}
                              </td>

                              {/* Subject Group */}
                              <td style={{ padding: '10px 14px' }}>
                                <span
                                  style={{
                                    display: 'inline-block',
                                    padding: '3px 9px',
                                    borderRadius: '4px',
                                    fontSize: '12px',
                                    fontWeight: 500,
                                    backgroundColor: isKhmer
                                      ? '#eff6ff'
                                      : isMath
                                      ? '#fefce8'
                                      : isScience
                                      ? '#ecfdf5'
                                      : isSocial
                                      ? '#f5f3ff'
                                      : '#f1f5f9',
                                    color: isKhmer
                                      ? '#1d4ed8'
                                      : isMath
                                      ? '#b45309'
                                      : isScience
                                      ? '#047857'
                                      : isSocial
                                      ? '#6d28d9'
                                      : '#475569'
                                  }}
                                >
                                  {sub.group}
                                </span>
                              </td>

                              {/* Max Score (Editable) */}
                              <td
                                style={{
                                  padding: '10px 14px',
                                  textAlign: 'center'
                                }}
                              >
                                <input
                                  type="number"
                                  min="1"
                                  max="100"
                                  value={sub.maxScore}
                                  disabled={!sub.isSelected}
                                  onChange={(e) =>
                                    handleMaxScoreChange(sub.id, e.target.value)
                                  }
                                  style={{
                                    width: '65px',
                                    padding: '4px 6px',
                                    borderRadius: '5px',
                                    border: '1px solid #cbd5e1',
                                    textAlign: 'center',
                                    fontSize: '13px',
                                    fontWeight: 600,
                                    color: sub.isSelected ? '#1e293b' : '#94a3b8',
                                    backgroundColor: sub.isSelected ? '#ffffff' : '#f1f5f9'
                                  }}
                                />
                              </td>

                              {/* Deduction Score (Editable) */}
                              <td
                                style={{
                                  padding: '10px 14px',
                                  textAlign: 'center'
                                }}
                              >
                                <input
                                  type="text"
                                  placeholder="-"
                                  value={sub.deductionScore || ''}
                                  disabled={!sub.isSelected}
                                  onChange={(e) =>
                                    handleDeductionChange(sub.id, e.target.value)
                                  }
                                  style={{
                                    width: '65px',
                                    padding: '4px 6px',
                                    borderRadius: '5px',
                                    border: '1px solid #cbd5e1',
                                    textAlign: 'center',
                                    fontSize: '13px',
                                    color: sub.isSelected ? '#1e293b' : '#94a3b8',
                                    backgroundColor: sub.isSelected ? '#ffffff' : '#f1f5f9'
                                  }}
                                />
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Table Footer Info */}
                <div
                  style={{
                    padding: '10px 16px',
                    backgroundColor: '#f8fafc',
                    borderTop: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12.5px',
                    color: '#64748b'
                  }}
                >
                  <div>
                    ពិន្ទុអតិបរមាសរុបនៃមុខវិជ្ជាជ្រើសរើស៖{' '}
                    <strong style={{ color: '#1d4ed8', fontSize: '13.5px' }}>
                      {totalMaxScore} ពិន្ទុ
                    </strong>
                  </div>
                  <div>
                    <span>ស្ដង់ដារបឋមសិក្សា៖ ភាសាខ្មែរ (៥ សមត្ថភាព), គណិតវិទ្យា (៥ សមត្ថភាព)</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: មុខវិជ្ជាបន្ថែម */}
          {activeTab === 'additional' && (
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '16px'
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', color: '#1e293b', fontWeight: 600 }}>
                    បញ្ជីមុខវិជ្ជាបន្ថែម / មុខវិជ្ជាជ្រើសរើស
                  </h3>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                    មុខវិជ្ជាក្រៅកម្មវិធីសិក្សាគោល ឬមុខវិជ្ជាជំនាញពិសេស (ភាសាបរទេស កុំព្យូទ័រ សិល្បៈ...)
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleOpenAddAdditional}
                  style={{
                    backgroundColor: '#1976d2',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '8px 14px',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 1px 2px rgba(25, 118, 210, 0.2)'
                  }}
                >
                  <Plus size={16} />
                  <span>បន្ថែមមុខវិជ្ជាថ្មី</span>
                </button>
              </div>

              {/* Additional Subjects Table */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  overflow: 'hidden'
                }}
              >
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '13.5px',
                    textAlign: 'left'
                  }}
                >
                  <thead
                    style={{
                      backgroundColor: '#f8fafc',
                      borderBottom: '1px solid #e2e8f0'
                    }}
                  >
                    <tr>
                      <th style={{ width: '50px', padding: '12px 14px', textAlign: 'center' }}>
                        អនុវត្ត
                      </th>
                      <th style={{ padding: '12px 14px' }}>ឈ្មោះមុខវិជ្ជា</th>
                      <th style={{ padding: '12px 14px' }}>ក្រុមមុខវិជ្ជា</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>កម្រិតថ្នាក់</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>ពិន្ទុអតិបរមា</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>ពិន្ទុដកចេញ</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center', width: '90px' }}>
                        សកម្មភាព
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {subjectConfig.additionalSubjects.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          style={{
                            textAlign: 'center',
                            padding: '36px',
                            color: '#94a3b8'
                          }}
                        >
                          មិនទាន់មានមុខវិជ្ជាបន្ថែមនៅឡើយទេ សូមចុចប៊ូតុង «បន្ថែមមុខវិជ្ជាថ្មី»
                        </td>
                      </tr>
                    ) : (
                      subjectConfig.additionalSubjects.map((sub) => (
                        <tr
                          key={sub.id}
                          style={{
                            borderBottom: '1px solid #f1f5f9',
                            backgroundColor: sub.isSelected ? '#ffffff' : '#f8fafc'
                          }}
                        >
                          <td style={{ textAlign: 'center', padding: '10px 14px' }}>
                            <input
                              type="checkbox"
                              checked={sub.isSelected}
                              onChange={() => toggleAdditionalSubject(sub.id)}
                              style={{
                                width: '16px',
                                height: '16px',
                                cursor: 'pointer',
                                accentColor: '#1976d2'
                              }}
                            />
                          </td>
                          <td style={{ padding: '10px 14px' }}>
                            <div style={{ fontWeight: 600, color: '#1e293b' }}>{sub.name}</div>
                            {sub.description && (
                              <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                                {sub.description}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '10px 14px' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '3px 8px',
                                borderRadius: '4px',
                                fontSize: '12px',
                                backgroundColor: '#f1f5f9',
                                color: '#475569'
                              }}
                            >
                              {sub.group}
                            </span>
                          </td>
                          <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                            <span style={{ fontSize: '12px', color: '#334155' }}>
                              {sub.grades && sub.grades.length === 6
                                ? 'គ្រប់ថ្នាក់ (១-៦)'
                                : `ថ្នាក់ទី ${sub.grades?.join(', ')}`}
                            </span>
                          </td>
                          <td style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 600 }}>
                            {sub.maxScore}
                          </td>
                          <td style={{ padding: '10px 14px', textAlign: 'center', color: '#64748b' }}>
                            {sub.deductionScore || '-'}
                          </td>
                          <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                            <div style={{ display: 'flex', justifyContent: 'center', gap: '6px' }}>
                              <button
                                type="button"
                                onClick={() => handleOpenEditAdditional(sub)}
                                style={{
                                  border: 'none',
                                  background: '#f1f5f9',
                                  padding: '5px',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  color: '#1d4ed8'
                                }}
                                title="កែប្រែ"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`តើលោកនាយកពិតជាចង់លុបមុខវិជ្ជា "${sub.name}" មែនទេ?`)) {
                                    deleteAdditionalSubject(sub.id);
                                  }
                                }}
                                style={{
                                  border: 'none',
                                  background: '#fee2e2',
                                  padding: '5px',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  color: '#dc2626'
                                }}
                                title="លុប"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: តារាងសន្ទស្សន៍ */}
          {activeTab === 'rubric' && (
            <div>
              {/* Top Banner & KPI cards */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '12px',
                  marginBottom: '18px'
                }}
              >
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                >
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    ពិន្ទុអតិបរមាសរុបនៃមុខវិជ្ជាសកម្ម
                  </span>
                  <span style={{ fontSize: '22px', fontWeight: 700, color: '#1d4ed8', marginTop: '4px' }}>
                    {totalMaxScore} ពិន្ទុ
                  </span>
                  <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                    ផ្អែកលើមុខវិជ្ជាសកម្មចំនួន {selectedCount}
                  </span>
                </div>

                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                >
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    ពិន្ទុអប្បបរមាសម្រាប់ជាប់ (៥០%)
                  </span>
                  <span style={{ fontSize: '22px', fontWeight: 700, color: '#16a34a', marginTop: '4px' }}>
                    {(totalMaxScore * 0.5).toFixed(1)} ពិន្ទុ
                  </span>
                  <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                    ចាប់ពីនិទ្ទេស D (មធ្យម) ឡើងទៅ
                  </span>
                </div>

                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                >
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    កម្រិតសន្ទស្សន៍វាយតម្លៃ
                  </span>
                  <span style={{ fontSize: '22px', fontWeight: 700, color: '#7c3aed', marginTop: '4px' }}>
                    ៦ កម្រិត (A-F)
                  </span>
                  <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                    តាមប្រព័ន្ធវាយតម្លៃស្តង់ដារ MoEYS
                  </span>
                </div>
              </div>

              {/* Rubric Table */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    padding: '12px 16px',
                    backgroundColor: '#f8fafc',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div style={{ fontWeight: 600, color: '#1e293b', fontSize: '14px' }}>
                    តារាងសន្ទស្សន៍ពិន្ទុ និងនិទ្ទេសវាយតម្លៃសមត្ថភាពសិស្ស
                  </div>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    ពិន្ទុគណនាជាក់ស្តែងផ្អែកលើពិន្ទុអតិបរមាសរុប ({totalMaxScore} ពិន្ទុ)
                  </span>
                </div>

                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '13px',
                    textAlign: 'left'
                  }}
                >
                  <thead
                    style={{
                      backgroundColor: '#f8fafc',
                      borderBottom: '1px solid #e2e8f0'
                    }}
                  >
                    <tr>
                      <th style={{ width: '80px', padding: '10px 14px', textAlign: 'center' }}>
                        និទ្ទេស
                      </th>
                      <th style={{ padding: '10px 14px' }}>កម្រិតវាយតម្លៃ</th>
                      <th style={{ padding: '10px 14px', textAlign: 'center', width: '130px' }}>
                        ភាគរយ (%)
                      </th>
                      <th style={{ padding: '10px 14px', textAlign: 'center', width: '160px' }}>
                        សន្ទស្សន៍ពិន្ទុជាក់ស្តែង
                      </th>
                      <th style={{ padding: '10px 14px', textAlign: 'center', width: '110px' }}>
                        លទ្ធផល
                      </th>
                      <th style={{ padding: '10px 14px' }}>ការបរិយាយកម្រិតសមត្ថភាព</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subjectConfig.rubricTable.map((r) => {
                      const calculatedMin = (totalMaxScore * (r.minPercent / 100)).toFixed(1);
                      const calculatedMax = (totalMaxScore * (r.maxPercent / 100)).toFixed(1);

                      return (
                        <tr
                          key={r.grade}
                          style={{
                            borderBottom: '1px solid #f1f5f9'
                          }}
                        >
                          <td style={{ textAlign: 'center', padding: '12px 14px' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                width: '32px',
                                height: '32px',
                                lineHeight: '32px',
                                borderRadius: '50%',
                                backgroundColor: r.bgColor,
                                color: r.color,
                                fontWeight: 700,
                                fontSize: '14px',
                                border: `1px solid ${r.badgeBorder || r.color}`
                              }}
                            >
                              {r.grade}
                            </span>
                          </td>
                          <td style={{ padding: '12px 14px', fontWeight: 600, color: r.color }}>
                            {r.evaluation}
                          </td>
                          <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 500 }}>
                            {r.minPercent}% - {Math.floor(r.maxPercent)}%
                          </td>
                          <td
                            style={{
                              padding: '12px 14px',
                              textAlign: 'center',
                              fontWeight: 600,
                              color: '#1e293b'
                            }}
                          >
                            <span
                              style={{
                                backgroundColor: '#f1f5f9',
                                padding: '3px 8px',
                                borderRadius: '4px'
                              }}
                            >
                              {calculatedMin} - {calculatedMax}
                            </span>
                          </td>
                          <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '3px 10px',
                                borderRadius: '12px',
                                fontSize: '11.5px',
                                fontWeight: 600,
                                backgroundColor: r.status === 'ជាប់' ? '#dcfce7' : r.status === 'ធ្លាក់' ? '#fee2e2' : '#fef3c7',
                                color: r.status === 'ជាប់' ? '#15803d' : r.status === 'ធ្លាក់' ? '#b91c1c' : '#b45309'
                              }}
                            >
                              {r.status}
                            </span>
                          </td>
                          <td style={{ padding: '12px 14px', color: '#64748b' }}>
                            {r.description}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div
          className="modal-footer no-print"
          style={{
            padding: '14px 24px',
            backgroundColor: '#ffffff',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('តើលោកនាយកពិតជាចង់កំណត់មុខវិជ្ជា និងសន្ទស្សន៍ដើមឡើងវិញមែនទេ?')) {
                  resetSubjectConfigToDefault(targetClassId === 'all' ? null : targetClassId);
                }
              }}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                padding: '7px 12px',
                fontSize: '12.5px',
                color: '#475569',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}
              title="កំណត់ឡើងវិញតាមស្ដង់ដារ MoEYS"
            >
              <RotateCcw size={14} />
              <span>កំណត់ឡើងវិញដើម</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                padding: '7px 12px',
                fontSize: '12.5px',
                color: '#475569',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}
              title="បោះពុម្ពបញ្ជីមុខវិជ្ជា"
            >
              <Printer size={14} />
              <span>បោះពុម្ព</span>
            </button>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                backgroundColor: '#f1f5f9',
                border: 'none',
                borderRadius: '6px',
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 600,
                color: '#475569',
                cursor: 'pointer'
              }}
            >
              បិទ
            </button>
            <button
              type="button"
              onClick={() => {
                showToast('បានរក្សាទុកការកំណត់មុខវិជ្ជារួចរាល់!', 'success');
                onClose();
              }}
              style={{
                backgroundColor: '#1976d2',
                border: 'none',
                borderRadius: '6px',
                padding: '8px 20px',
                fontSize: '13px',
                fontWeight: 600,
                color: '#ffffff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 2px 4px rgba(25, 118, 210, 0.2)'
              }}
            >
              <Save size={15} />
              <span>រក្សាទុកការកំណត់</span>
            </button>
          </div>
        </div>

        {/* Modal to Add / Edit Additional Subject */}
        {isAddSubjectModalOpen && (
          <div
            className="modal-overlay"
            style={{ zIndex: 1100 }}
            onClick={() => setIsAddSubjectModalOpen(false)}
          >
            <div
              className="modal-content"
              style={{ maxWidth: '480px', width: '90%' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <div className="modal-title">
                  <BookOpen size={18} color="#1976d2" />
                  <span>
                    {editingAddSubject ? 'កែប្រែមុខវិជ្ជាបន្ថែម' : 'បន្ថែមមុខវិជ្ជាថ្មី'}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn-close-modal"
                  onClick={() => setIsAddSubjectModalOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSaveAdditional}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="form-label">ឈ្មោះមុខវិជ្ជា *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="ឧ. ភាសាអង់គ្លេស, កុំព្យូទ័រ..."
                      value={addSubjectForm.name}
                      onChange={(e) =>
                        setAddSubjectForm({ ...addSubjectForm, name: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">ក្រុមមុខវិជ្ជា</label>
                    <select
                      className="form-select"
                      value={addSubjectForm.group}
                      onChange={(e) =>
                        setAddSubjectForm({ ...addSubjectForm, group: e.target.value })
                      }
                    >
                      <option value="ភាសាបរទេស">ភាសាបរទេស</option>
                      <option value="ព័ត៌មានវិទ្យា">ព័ត៌មានវិទ្យា / កុំព្យូទ័រ</option>
                      <option value="អប់រំសិល្បៈ">អប់រំសិល្បៈ / របាំ / តន្ត្រី</option>
                      <option value="សកម្មភាពសង្គម">សកម្មភាពសង្គម / កាយរឹទ្ធិ</option>
                      <option value="បំណិនជីវិត">បំណិនជីវិត</option>
                      <option value="ភាសាខ្មែរ">ភាសាខ្មែរ</option>
                      <option value="គណិតវិទ្យា">គណិតវិទ្យា</option>
                      <option value="ផ្សេងៗ">ផ្សេងៗ</option>
                    </select>
                  </div>

                  <div className="form-grid-2">
                    <div className="form-group">
                      <label className="form-label">ពិន្ទុអតិបរមា</label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        className="form-input"
                        value={addSubjectForm.maxScore}
                        onChange={(e) =>
                          setAddSubjectForm({ ...addSubjectForm, maxScore: e.target.value })
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">ពិន្ទុដកចេញ (ប្រសិនបើមាន)</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="-"
                        value={addSubjectForm.deductionScore}
                        onChange={(e) =>
                          setAddSubjectForm({ ...addSubjectForm, deductionScore: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">កម្រិតថ្នាក់អនុវត្ត</label>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
                      {[0, 1, 2, 3, 4, 5, 6].map((gradeNum) => {
                        const isChecked = addSubjectForm.grades?.includes(gradeNum);
                        return (
                          <label
                            key={gradeNum}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '12.5px',
                              backgroundColor: isChecked ? '#eff6ff' : '#f8fafc',
                              border: isChecked ? '1px solid #93c5fd' : '1px solid #cbd5e1',
                              padding: '4px 10px',
                              borderRadius: '4px',
                              cursor: 'pointer'
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                const curr = addSubjectForm.grades || [];
                                const next = curr.includes(gradeNum)
                                  ? curr.filter((g) => g !== gradeNum)
                                  : [...curr, gradeNum];
                                setAddSubjectForm({ ...addSubjectForm, grades: next.sort((a, b) => a - b) });
                              }}
                            />
                            <span>{gradeNum === 0 ? 'មត្តេយ្យ' : `ថ្នាក់ទី${gradeNum}`}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">ការពិពណ៌នា / កត់សម្គាល់</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="ឧ. មូលដ្ឋានគ្រឹះកុមារ..."
                      value={addSubjectForm.description}
                      onChange={(e) =>
                        setAddSubjectForm({ ...addSubjectForm, description: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setIsAddSubjectModalOpen(false)}
                  >
                    បោះបង់
                  </button>
                  <button type="submit" className="btn-primary">
                    {editingAddSubject ? 'រក្សាទុកការកែប្រែ' : 'បន្ថែមមុខវិជ្ជា'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


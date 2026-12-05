import React, { useState, useMemo } from 'react';
import { useSchool } from '../context/SchoolContext';
import {
  BookOpen,
  Plus,
  Users,
  Printer,
  Edit2,
  Trash2,
  X,
  FileSpreadsheet,
  Search,
  Check,
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { StudentImportModal } from './StudentImportModal';
import { SubjectConfigurationModal } from './SubjectConfigurationModal';
import { SUBJECT_GROUPS, initialSubjectTemplates } from '../data/subjectData';

const CLASS_CARD_THEMES = [
  {
    from: '#d473b8',
    to: '#8a47a8',
    shadow: 'rgba(138, 71, 168, 0.32)',
    accent: '#7e22ce',
    tint: '#faf5ff',
    border: '#e9d5ff'
  },
  {
    from: '#38bdf8',
    to: '#2563eb',
    shadow: 'rgba(37, 99, 235, 0.28)',
    accent: '#1d4ed8',
    tint: '#eff6ff',
    border: '#bfdbfe'
  },
  {
    from: '#34d399',
    to: '#059669',
    shadow: 'rgba(5, 150, 105, 0.28)',
    accent: '#047857',
    tint: '#ecfdf5',
    border: '#a7f3d0'
  },
  {
    from: '#fb923c',
    to: '#ea580c',
    shadow: 'rgba(234, 88, 12, 0.28)',
    accent: '#c2410c',
    tint: '#fff7ed',
    border: '#fed7aa'
  },
  {
    from: '#818cf8',
    to: '#4f46e5',
    shadow: 'rgba(79, 70, 229, 0.28)',
    accent: '#4338ca',
    tint: '#eef2ff',
    border: '#c7d2fe'
  },
  {
    from: '#fb7185',
    to: '#e11d48',
    shadow: 'rgba(225, 29, 72, 0.28)',
    accent: '#be123c',
    tint: '#fff1f2',
    border: '#fecdd3'
  },
  {
    from: '#2dd4bf',
    to: '#0d9488',
    shadow: 'rgba(13, 148, 136, 0.28)',
    accent: '#0f766e',
    tint: '#f0fdfa',
    border: '#99f6e4'
  },
  {
    from: '#fbbf24',
    to: '#d97706',
    shadow: 'rgba(217, 119, 6, 0.28)',
    accent: '#b45309',
    tint: '#fffbeb',
    border: '#fde68a'
  }
];

export const ClassManagement = () => {
  const {
    classList,
    addClass,
    updateClass,
    deleteClass,
    studentList,
    staffList,
    showToast,
    subjectConfig,
    updateSubjectConfig,
    syncAllClassesToDefaultSubjects
  } = useSchool();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [viewingClassRoster, setViewingClassRoster] = useState(null);
  const [importClassModal, setImportClassModal] = useState({ isOpen: false, classId: null });
  const [subjectModal, setSubjectModal] = useState({ isOpen: false, classId: 'all' });

  // Modal navigation tab: 'info' | 'subjects' | 'additional' | 'rubric'
  const [modalActiveTab, setModalActiveTab] = useState('info');
  const [subjectSearchQuery, setSubjectSearchQuery] = useState('');
  const [subjectGroupFilter, setSubjectGroupFilter] = useState('all');

  // Modal to add a new additional subject
  const [isAddAdditionalModalOpen, setIsAddAdditionalModalOpen] = useState(false);
  const [newSubjectForm, setNewSubjectForm] = useState({
    name: '',
    group: 'ភាសាបរទេស',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: ''
  });

  const [formData, setFormData] = useState({
    name: '',
    grade: 1,
    section: 'ក',
    room: 'បន្ទប់ ០១',
    shift: 'វេនព្រឹក (07:00 - 11:00)',
    homeroomTeacher: '',
    teacherPhone: '',
    studentCount: 30,
    femaleCount: 15,
    subjects: [],
    additionalSubjects: []
  });

  const handleOpenAdd = () => {
    setEditingClass(null);
    setModalActiveTab('info');
    setSubjectSearchQuery('');
    setSubjectGroupFilter('all');

    const defaultSubjects = (subjectConfig.templates || []).map((s) => ({
      ...s,
      isSelected: true
    }));
    const defaultAdditional = (subjectConfig.additionalSubjects || []).map((s) => ({
      ...s
    }));

    setFormData({
      name: `ថ្នាក់ទី១${classList.filter((c) => c.grade === 1).length === 0 ? 'ក' : 'ខ'}`,
      grade: 1,
      section: 'ក',
      room: `បន្ទប់ ${String(classList.length + 1).padStart(2, '0')}`,
      shift: 'វេនព្រឹក (07:00 - 11:00)',
      homeroomTeacher: staffList[0]?.nameKh || 'អ្នកគ្រូ លី ស្រីនិច',
      teacherPhone: staffList[0]?.phone || '012 345 678',
      studentCount: 30,
      femaleCount: 15,
      subjects: defaultSubjects,
      additionalSubjects: defaultAdditional
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (cls, initialTab = 'info') => {
    setEditingClass(cls);
    setModalActiveTab(initialTab);
    setSubjectSearchQuery('');
    setSubjectGroupFilter('all');

    const existingCustom = subjectConfig.classCustomizations?.[cls.id];
    let classTemplates =
      existingCustom?.templates || cls.subjects || subjectConfig.templates || [];
    if (!classTemplates.some((s) => s.name === 'ពិជគណិត')) {
      classTemplates = initialSubjectTemplates.map((s) => ({ ...s }));
    }
    const classAdditional =
      existingCustom?.additionalSubjects ||
      cls.additionalSubjects ||
      subjectConfig.additionalSubjects ||
      [];

    setFormData({
      ...cls,
      subjects: classTemplates.map((s) => ({ ...s })),
      additionalSubjects: classAdditional.map((s) => ({ ...s }))
    });
    setIsAddModalOpen(true);
  };

  // Calculations for current subjects in formData
  const currentSubjects = formData.subjects || [];
  const currentAdditional = formData.additionalSubjects || [];

  const selectedCount = currentSubjects.filter((s) => s.isSelected).length;

  const totalMaxScore = useMemo(() => {
    const tSum = currentSubjects
      .filter((s) => s.isSelected)
      .reduce((acc, curr) => acc + (Number(curr.maxScore) || 0), 0);
    const aSum = currentAdditional
      .filter((s) => s.isSelected)
      .reduce((acc, curr) => acc + (Number(curr.maxScore) || 0), 0);
    return tSum + aSum;
  }, [currentSubjects, currentAdditional]);

  const filteredSubjects = useMemo(() => {
    return currentSubjects.filter((item) => {
      const matchSearch =
        item.name.toLowerCase().includes(subjectSearchQuery.toLowerCase()) ||
        item.group.toLowerCase().includes(subjectSearchQuery.toLowerCase());
      const matchGroup =
        subjectGroupFilter === 'all' ||
        item.groupId === subjectGroupFilter ||
        item.group === subjectGroupFilter;
      return matchSearch && matchGroup;
    });
  }, [currentSubjects, subjectSearchQuery, subjectGroupFilter]);

  const isAllSubjectsSelected =
    filteredSubjects.length > 0 && filteredSubjects.every((item) => item.isSelected);
  const isIndeterminate =
    filteredSubjects.some((item) => item.isSelected) && !isAllSubjectsSelected;

  // Handlers for subject checkboxes and inputs in form
  const handleToggleSubject = (subjectId) => {
    setFormData((prev) => ({
      ...prev,
      subjects: (prev.subjects || []).map((s) =>
        s.id === subjectId ? { ...s, isSelected: !s.isSelected } : s
      )
    }));
  };

  const handleToggleAllSubjects = () => {
    const nextVal = !isAllSubjectsSelected;
    setFormData((prev) => ({
      ...prev,
      subjects: (prev.subjects || []).map((s) => ({ ...s, isSelected: nextVal }))
    }));
  };

  const handleSubjectMaxScoreChange = (subjectId, value) => {
    const num = Math.max(0, Number(value) || 0);
    setFormData((prev) => ({
      ...prev,
      subjects: (prev.subjects || []).map((s) =>
        s.id === subjectId ? { ...s, maxScore: num } : s
      )
    }));
  };

  const handleSubjectDeductionChange = (subjectId, value) => {
    setFormData((prev) => ({
      ...prev,
      subjects: (prev.subjects || []).map((s) =>
        s.id === subjectId ? { ...s, deductionScore: value } : s
      )
    }));
  };

  const handleToggleAdditional = (subjectId) => {
    setFormData((prev) => ({
      ...prev,
      additionalSubjects: (prev.additionalSubjects || []).map((s) =>
        s.id === subjectId ? { ...s, isSelected: !s.isSelected } : s
      )
    }));
  };

  const handleSaveNewSubject = (e) => {
    e.preventDefault();
    if (!newSubjectForm.name.trim()) {
      showToast('សូមបញ្ចូលឈ្មោះមុខវិជ្ជាបន្ថែម!', 'error');
      return;
    }
    const item = {
      ...newSubjectForm,
      id: `add-subj-${Date.now()}`,
      maxScore: Number(newSubjectForm.maxScore) || 10
    };
    setFormData((prev) => ({
      ...prev,
      additionalSubjects: [...(prev.additionalSubjects || []), item]
    }));
    setIsAddAdditionalModalOpen(false);
    showToast(`បានបន្ថែមមុខវិជ្ជា «${item.name}» ចូលក្នុងថ្នាក់!`, 'success');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name) {
      showToast('សូមបញ្ចូលឈ្មោះថ្នាក់រៀន!', 'error');
      return;
    }

    const classId = editingClass
      ? editingClass.id
      : `CLS-G${formData.grade}${formData.section !== 'ទូទៅ' ? formData.section : ''}-${Date.now()}`;

    const updatedClassData = {
      ...formData,
      id: classId,
      subjects: formData.subjects,
      additionalSubjects: formData.additionalSubjects
    };

    if (editingClass) {
      updateClass(editingClass.id, updatedClassData);
      setEditingClass(null);
    } else {
      addClass(updatedClassData);
      setIsAddModalOpen(false);
    }

    // Persist class subject customization in SchoolContext
    updateSubjectConfig({
      classCustomizations: {
        ...(subjectConfig.classCustomizations || {}),
        [classId]: {
          templates: formData.subjects,
          additionalSubjects: formData.additionalSubjects
        }
      }
    });

    showToast(
      editingClass
        ? `បានកែប្រែព័ត៌មានថ្នាក់ «${formData.name}» និងមុខវិជ្ជារួចរាល់!`
        : `បានបង្កើតថ្នាក់ «${formData.name}» និងកំណត់មុខវិជ្ជាដោយជោគជ័យ!`,
      'success'
    );
  };

  const handleViewRoster = (cls) => {
    setViewingClassRoster(cls);
  };

  const classStudents = viewingClassRoster
    ? studentList.filter(
        (st) => st.classId === viewingClassRoster.id || st.className === viewingClassRoster.name
      )
    : [];

  return (
    <div className="page-content">
      {/* Top Controls */}
      <div className="control-bar classes-control-bar no-print">
        <div className="control-bar-left" style={{ flex: 1 }}>
          <div
            className="classes-summary-stat-card"
            style={{
              background: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
              borderRadius: '16px',
              padding: '16px 20px',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              boxShadow: '0 10px 24px -6px rgba(180, 83, 9, 0.45)',
              width: '100%'
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'rgba(255, 255, 255, 0.92)' }}>
                ថ្នាក់រៀនសរុប
              </span>
              <div style={{ fontSize: '28px', fontWeight: 800, lineHeight: 1.15, color: '#ffffff' }}>
                {classList.length}{' '}
                <span style={{ fontSize: '15px', fontWeight: 600 }}>ថ្នាក់</span>
              </div>
              <span style={{ fontSize: '12px', fontWeight: 500, color: 'rgba(255, 255, 255, 0.88)' }}>
                ចាប់ពី ថ្នាក់ទី១ ដល់ ថ្នាក់ទី៦
              </span>
            </div>
            <div
              style={{
                width: '48px',
                height: '48px',
                minWidth: '48px',
                borderRadius: '14px',
                backgroundColor: 'rgba(255, 255, 255, 0.22)',
                border: '1px solid rgba(255, 255, 255, 0.28)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <BookOpen size={24} />
            </div>
          </div>
        </div>

        <div className="control-bar-right">
          <button
            className="btn-action-primary"
            style={{ backgroundColor: '#0284c7', display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => {
              if (window.confirm('តើលោកអ្នកចង់កំណត់មុខវិជ្ជាថ្មីទាំង ២០ មុខ ទៅគ្រប់ថ្នាក់ទាំងអស់មែនទេ?')) {
                syncAllClassesToDefaultSubjects();
              }
            }}
            title="ធ្វើបច្ចុប្បន្នភាពមុខវិជ្ជាស្តង់ដារ ២០ មុខ ទៅគ្រប់ថ្នាក់ទាំងអស់"
          >
            <RefreshCw size={15} />
            <span>កំណត់មុខវិជ្ជាគ្រប់ថ្នាក់ (២០មុខ)</span>
          </button>
          <button
            className="btn-action-primary"
            style={{ backgroundColor: '#1976d2', display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => setSubjectModal({ isOpen: true, classId: 'all' })}
            title="ការកំណត់មុខវិជ្ជា និងពុម្ពពិន្ទុទូទៅ"
          >
            <BookOpen size={16} />
            <span>ការកំណត់មុខវិជ្ជាទូទៅ</span>
          </button>
          <button
            className="btn-action-primary"
            style={{ backgroundColor: '#107c41', display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => setImportClassModal({ isOpen: true, classId: null })}
            title="នាំចូលសិស្សពី Excel (MoEYS / PLP)"
          >
            <FileSpreadsheet size={16} />
            <span>នាំចូលសិស្សពី Excel</span>
          </button>
          <button className="btn-action-print" onClick={() => window.print()} title="បោះពុម្ពបញ្ជីថ្នាក់">
            <Printer size={16} />
            <span>បោះពុម្ពតារាងថ្នាក់</span>
          </button>
          <button className="btn-action-primary" onClick={handleOpenAdd} title="បង្កើតថ្នាក់ថ្មី & រើសមុខវិជ្ជា">
            <Plus size={18} />
            <span>បង្កើតថ្នាក់ថ្មី</span>
          </button>
        </div>
      </div>

      {/* Class Cards Grid */}
      <div className="cards-grid">
        {classList.map((cls, idx) => {
          const matchingStudents = studentList.filter(
            (st) => st.classId === cls.id || st.className === cls.name
          );
          const currentCount = matchingStudents.length > 0 ? matchingStudents.length : cls.studentCount;
          const femaleInClass = matchingStudents.length > 0
            ? matchingStudents.filter((st) => st.gender === 'ស្រី').length
            : cls.femaleCount;
          const theme = CLASS_CARD_THEMES[idx % CLASS_CARD_THEMES.length];

          return (
            <div
              key={cls.id}
              className="class-card modern-class-card"
              style={{ boxShadow: `0 12px 26px -8px ${theme.shadow}` }}
            >
              {/* Modern Gradient Hero Header */}
              <div
                className="modern-class-hero"
                style={{
                  background: `linear-gradient(135deg, ${theme.from} 0%, ${theme.to} 100%)`
                }}
              >
                {/* Decorative Floral / Petal Watermark */}
                <svg
                  className="modern-class-floral"
                  viewBox="0 0 120 120"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <circle cx="96" cy="96" r="14" />
                  <ellipse cx="96" cy="64" rx="7" ry="16" />
                  <ellipse cx="96" cy="64" rx="7" ry="16" transform="rotate(-30 96 96)" />
                  <ellipse cx="96" cy="64" rx="7" ry="16" transform="rotate(-60 96 96)" />
                  <ellipse cx="96" cy="64" rx="7" ry="16" transform="rotate(-90 96 96)" />
                  <ellipse cx="96" cy="40" rx="4" ry="8" transform="rotate(-15 96 96)" />
                  <ellipse cx="96" cy="40" rx="4" ry="8" transform="rotate(-45 96 96)" />
                  <ellipse cx="96" cy="40" rx="4" ry="8" transform="rotate(-75 96 96)" />
                </svg>

                <div className="modern-class-hero-top">
                  <div>
                    <h3 className="modern-class-title">{cls.name}</h3>
                    <div className="modern-class-meta">
                      <span>{cls.room}</span>
                      <span>•</span>
                      <span>{cls.shift.split(' ')[0]}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="modern-class-play-btn"
                    onClick={() => handleViewRoster(cls)}
                    title={`បើកបញ្ជីសិស្ស ${cls.name}`}
                    aria-label={`បើកបញ្ជីសិស្ស ${cls.name}`}
                  >
                    <svg width="11" height="12" viewBox="0 0 11 12" fill="currentColor" aria-hidden="true">
                      <path d="M1.5 1.1C1.5 0.65 2.0 0.38 2.38 0.62L9.88 5.52C10.22 5.74 10.22 6.26 9.88 6.48L2.38 11.38C2.0 11.62 1.5 11.35 1.5 10.9V1.1Z" />
                    </svg>
                  </button>
                </div>

                <div className="modern-class-hero-stats">
                  <span className="modern-class-big-num">{currentCount}</span>
                  <span className="modern-class-sub-num">/ {femaleInClass} ស្រី</span>
                </div>
              </div>

              <div className="class-card-body">
                <div className="class-info-row">
                  <span className="class-info-label">គ្រូប្រចាំថ្នាក់៖</span>
                  <span className="class-info-val" style={{ color: theme.accent, fontWeight: 700 }}>
                    {cls.homeroomTeacher || 'មិនទាន់ចាត់តាំង'}
                  </span>
                </div>

                <div className="class-info-row">
                  <span className="class-info-label">លេខទូរស័ព្ទគ្រូ៖</span>
                  <span className="class-info-val">{cls.teacherPhone || '-'}</span>
                </div>

                <div className="class-info-row">
                  <span className="class-info-label">វេនសិក្សា៖</span>
                  <span className="class-info-val" style={{ fontSize: '12px' }}>{cls.shift}</span>
                </div>
              </div>

              <div className="class-card-footer">
                <button
                  style={{
                    border: `1px solid ${theme.border}`,
                    background: theme.tint,
                    color: theme.accent,
                    padding: '6px 11px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}
                  onClick={() => handleViewRoster(cls)}
                >
                  <Users size={14} /> បញ្ជីសិស្ស
                </button>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    style={{
                      border: '1px solid #bbf7d0',
                      background: '#f0fdf4',
                      color: '#15803d',
                      padding: '5px 9px',
                      borderRadius: '8px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                    onClick={() => setImportClassModal({ isOpen: true, classId: cls.id })}
                    title={`នាំចូលសិស្សពី Excel ចូលក្នុង ${cls.name}`}
                  >
                    <FileSpreadsheet size={13} /> នាំចូល
                  </button>
                  <button
                    className="btn-icon-edit"
                    onClick={() => handleOpenEdit(cls, 'info')}
                    title="កែប្រែព័ត៌មានថ្នាក់ & មុខវិជ្ជា"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    className="btn-icon-delete"
                    onClick={() => {
                      if (window.confirm(`តើលោកនាយកពិតជាចង់លុបថ្នាក់ "${cls.name}" មែនទេ?`)) {
                        deleteClass(cls.id);
                      }
                    }}
                    title="លុប"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* COMBINED ADD / EDIT CLASS & SUBJECT CONFIGURATION MODAL */}
      {(isAddModalOpen || editingClass) && (
        <div
          className="modal-overlay"
          onClick={() => {
            setIsAddModalOpen(false);
            setEditingClass(null);
          }}
          style={{ zIndex: 1050 }}
        >
          <div
            className="modal-content modal-content-lg"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '1000px',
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
              className="modal-header"
              style={{
                padding: '16px 24px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    backgroundColor: '#eff6ff',
                    color: '#1d4ed8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <BookOpen size={20} />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#1e293b' }}>
                    {editingClass
                      ? `កែប្រែព័ត៌មានថ្នាក់រៀន & មុខវិជ្ជា (${formData.name})`
                      : 'បង្កើតថ្នាក់រៀនថ្មី & កំណត់មុខវិជ្ជា'}
                  </h2>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                    បញ្ចូលព័ត៌មានថ្នាក់ និងជ្រើសរើសមុខវិជ្ជាសិក្សាព្រមគ្នាក្នុងជំហានតែមួយ
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="btn-close-modal"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingClass(null);
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Navigation Tabs (Matching user design) */}
            <div
              style={{
                display: 'flex',
                gap: '20px',
                padding: '0 24px',
                borderBottom: '1px solid #e2e8f0',
                backgroundColor: '#ffffff'
              }}
            >
              <button
                type="button"
                onClick={() => setModalActiveTab('info')}
                style={{
                  padding: '12px 4px',
                  fontSize: '13.5px',
                  fontWeight: modalActiveTab === 'info' ? 600 : 500,
                  color: modalActiveTab === 'info' ? '#1976d2' : '#64748b',
                  border: 'none',
                  borderBottom:
                    modalActiveTab === 'info' ? '3px solid #1976d2' : '3px solid transparent',
                  background: 'transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span>១. ព័ត៌មានថ្នាក់រៀន</span>
              </button>

              <button
                type="button"
                onClick={() => setModalActiveTab('subjects')}
                style={{
                  padding: '12px 4px',
                  fontSize: '13.5px',
                  fontWeight: modalActiveTab === 'subjects' ? 600 : 500,
                  color: modalActiveTab === 'subjects' ? '#1976d2' : '#64748b',
                  border: 'none',
                  borderBottom:
                    modalActiveTab === 'subjects' ? '3px solid #1976d2' : '3px solid transparent',
                  background: 'transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span>២. ពុម្ពមុខវិជ្ជា</span>
                <span
                  style={{
                    fontSize: '11px',
                    backgroundColor: modalActiveTab === 'subjects' ? '#1976d2' : '#e2e8f0',
                    color: modalActiveTab === 'subjects' ? '#ffffff' : '#475569',
                    padding: '1px 7px',
                    borderRadius: '10px',
                    fontWeight: 700
                  }}
                >
                  {selectedCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setModalActiveTab('additional')}
                style={{
                  padding: '12px 4px',
                  fontSize: '13.5px',
                  fontWeight: modalActiveTab === 'additional' ? 600 : 500,
                  color: modalActiveTab === 'additional' ? '#1976d2' : '#64748b',
                  border: 'none',
                  borderBottom:
                    modalActiveTab === 'additional' ? '3px solid #1976d2' : '3px solid transparent',
                  background: 'transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span>៣. មុខវិជ្ជាបន្ថែម</span>
                {currentAdditional.length > 0 && (
                  <span
                    style={{
                      fontSize: '11px',
                      backgroundColor: '#e2e8f0',
                      color: '#475569',
                      padding: '1px 6px',
                      borderRadius: '10px'
                    }}
                  >
                    {currentAdditional.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setModalActiveTab('rubric')}
                style={{
                  padding: '12px 4px',
                  fontSize: '13.5px',
                  fontWeight: modalActiveTab === 'rubric' ? 600 : 500,
                  color: modalActiveTab === 'rubric' ? '#1976d2' : '#64748b',
                  border: 'none',
                  borderBottom:
                    modalActiveTab === 'rubric' ? '3px solid #1976d2' : '3px solid transparent',
                  background: 'transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span>៤. តារាងសន្ទស្សន៍</span>
              </button>
            </div>

            {/* Form wrapping all tabs so submit works from any tab */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div
                className="modal-body"
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: '20px 24px',
                  backgroundColor: '#fafbfc'
                }}
              >
                {/* TAB 1: ព័ត៌មានទូទៅនៃថ្នាក់រៀន */}
                {modalActiveTab === 'info' && (
                  <div>
                    <div className="form-grid-2">
                      <div className="form-group">
                        <label className="form-label">ឈ្មោះថ្នាក់រៀន *</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="ឧ. ថ្នាក់ទី១ក"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">កម្រិតថ្នាក់ (Grade)</label>
                        <select
                          className="form-select"
                          value={formData.grade}
                          onChange={(e) => {
                            const newGrade = Number(e.target.value);
                            const suffix = formData.section && formData.section !== 'ទូទៅ' ? formData.section : 'ក';
                            const nextName =
                              newGrade === 0
                                ? `ថ្នាក់មត្តេយ្យ${suffix}`
                                : (formData.name.startsWith('ថ្នាក់ទី') || formData.name.startsWith('ថ្នាក់មត្តេយ្យ') || !formData.name)
                                ? `ថ្នាក់ទី${newGrade}${suffix}`
                                : formData.name;
                            setFormData({
                              ...formData,
                              grade: newGrade,
                              name: nextName
                            });
                          }}
                        >
                          <option value={0}>ថ្នាក់មត្តេយ្យ</option>
                          <option value={1}>ថ្នាក់ទី១</option>
                          <option value={2}>ថ្នាក់ទី២</option>
                          <option value={3}>ថ្នាក់ទី៣</option>
                          <option value={4}>ថ្នាក់ទី៤</option>
                          <option value={5}>ថ្នាក់ទី៥</option>
                          <option value={6}>ថ្នាក់ទី៦</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-grid-2">
                      <div className="form-group">
                        <label className="form-label">បន្ទប់រៀន</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="ឧ. បន្ទប់ ០១"
                          value={formData.room}
                          onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">វេនសិក្សា</label>
                        <select
                          className="form-select"
                          value={formData.shift}
                          onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                        >
                          <option value="វេនព្រឹក (07:00 - 11:00)">វេនព្រឹក (07:00 - 11:00)</option>
                          <option value="វេនរសៀល (13:00 - 17:00)">វេនរសៀល (13:00 - 17:00)</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-grid-2">
                      <div className="form-group">
                        <label className="form-label">គ្រូប្រចាំថ្នាក់</label>
                        <select
                          className="form-select"
                          value={formData.homeroomTeacher}
                          onChange={(e) => {
                            const selectedTeacher = staffList.find((s) => s.nameKh === e.target.value);
                            setFormData({
                              ...formData,
                              homeroomTeacher: e.target.value,
                              teacherPhone: selectedTeacher ? selectedTeacher.phone : formData.teacherPhone
                            });
                          }}
                        >
                          <option value="">-- ជ្រើសរើសគ្រូបង្រៀន --</option>
                          {staffList.map((st) => (
                            <option key={st.id} value={st.nameKh}>
                              {st.nameKh} ({st.position})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">លេខទូរស័ព្ទគ្រូ</label>
                        <input
                          type="text"
                          className="form-input"
                          value={formData.teacherPhone}
                          onChange={(e) => setFormData({ ...formData, teacherPhone: e.target.value })}
                          placeholder="012 345 678"
                        />
                      </div>
                    </div>

                    <div className="form-grid-2">
                      <div className="form-group">
                        <label className="form-label">ចំនួនសិស្សសរុប (ប៉ាន់ស្មាន)</label>
                        <input
                          type="number"
                          className="form-input"
                          value={formData.studentCount}
                          onChange={(e) => setFormData({ ...formData, studentCount: Number(e.target.value) })}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">ក្នុងនោះសិស្សស្រី</label>
                        <input
                          type="number"
                          className="form-input"
                          value={formData.femaleCount}
                          onChange={(e) => setFormData({ ...formData, femaleCount: Number(e.target.value) })}
                        />
                      </div>
                    </div>

                    {/* Integrated Subject Overview Box */}
                    <div
                      style={{
                        marginTop: '18px',
                        padding: '16px',
                        borderRadius: '8px',
                        border: '1px solid #bfdbfe',
                        backgroundColor: '#eff6ff'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '10px',
                          flexWrap: 'wrap',
                          gap: '10px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <BookOpen size={18} color="#1d4ed8" />
                          <span style={{ fontWeight: 700, fontSize: '14px', color: '#1e3a8a' }}>
                            មុខវិជ្ជាសិក្សាសម្រាប់ថ្នាក់នេះ៖
                          </span>
                          <span style={{ fontSize: '13px', color: '#1d4ed8', fontWeight: 600 }}>
                            បានជ្រើសរើស {selectedCount} មុខវិជ្ជា (ពិន្ទុអតិបរមាសរុប៖ {totalMaxScore} ពិន្ទុ)
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setModalActiveTab('subjects')}
                          style={{
                            backgroundColor: '#1976d2',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '6px',
                            padding: '6px 14px',
                            fontSize: '12.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            boxShadow: '0 1px 2px rgba(25, 118, 210, 0.2)'
                          }}
                        >
                          <span>រើស ឬកែប្រែមុខវិជ្ជាលម្អិត</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>

                      {/* Summary badges of active subjects by group */}
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '12px', padding: '4px 10px', background: '#dbeafe', color: '#1e40af', borderRadius: '4px', fontWeight: 500 }}>
                          ភាសាខ្មែរ: {currentSubjects.filter((s) => s.group === 'ភាសាខ្មែរ' && s.isSelected).length}/5 សមត្ថភាព
                        </span>
                        <span style={{ fontSize: '12px', padding: '4px 10px', background: '#fef3c7', color: '#b45309', borderRadius: '4px', fontWeight: 500 }}>
                          គណិតវិទ្យា: {currentSubjects.filter((s) => s.group === 'គណិតវិទ្យា' && s.isSelected).length}/5 សមត្ថភាព
                        </span>
                        <span style={{ fontSize: '12px', padding: '4px 10px', background: '#d1fae5', color: '#047857', borderRadius: '4px', fontWeight: 500 }}>
                          វិទ្យាសាស្ត្រ: {currentSubjects.filter((s) => s.group === 'វិទ្យាសាស្ត្រ' && s.isSelected).length}/2 សមត្ថភាព
                        </span>
                        <span style={{ fontSize: '12px', padding: '4px 10px', background: '#ede9fe', color: '#6d28d9', borderRadius: '4px', fontWeight: 500 }}>
                          សិក្សាសង្គម: {currentSubjects.filter((s) => s.group === 'សិក្សាសង្គម' && s.isSelected).length}/4 សមត្ថភាព
                        </span>
                        <span style={{ fontSize: '12px', padding: '4px 10px', background: '#fee2e2', color: '#b91c1c', borderRadius: '4px', fontWeight: 500 }}>
                          អប់រំកាយ: {currentSubjects.filter((s) => s.group === 'អប់រំកាយ និងកីឡា' && s.isSelected).length}/1
                        </span>
                        <span style={{ fontSize: '12px', padding: '4px 10px', background: '#fce7f3', color: '#be185d', borderRadius: '4px', fontWeight: 500 }}>
                          អប់រំសិល្បៈ: {currentSubjects.filter((s) => s.group === 'អប់រំសិល្បៈ' && s.isSelected).length}/2
                        </span>
                        <span style={{ fontSize: '12px', padding: '4px 10px', background: '#cffafe', color: '#0e7490', borderRadius: '4px', fontWeight: 500 }}>
                          បំណិនជីវិត: {currentSubjects.filter((s) => s.group === 'បំណិនជីវិត' && s.isSelected).length}/1
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: ពុម្ពមុខវិជ្ជា (Exact Match to User Reference Screenshot) */}
                {modalActiveTab === 'subjects' && (
                  <div>
                    {/* Header line matching user screenshot */}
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
                      <div style={{ fontSize: '14px', fontWeight: 600, color: '#334155' }}>
                        ចំនួនសរុបនៃមុខវិជ្ជាបានជ្រើសរើស: <span style={{ color: '#1976d2', fontWeight: 700 }}>{selectedCount}</span>
                        {selectedCount !== currentSubjects.length && (
                          <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 400, marginLeft: '6px' }}>
                            (ក្នុងចំណោម {currentSubjects.length} មុខវិជ្ជា/សមត្ថភាព)
                          </span>
                        )}
                      </div>

                      {/* Filter & Search Bar */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <select
                          value={subjectGroupFilter}
                          onChange={(e) => setSubjectGroupFilter(e.target.value)}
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
                            value={subjectSearchQuery}
                            onChange={(e) => setSubjectSearchQuery(e.target.value)}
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

                    {/* Table matching user reference screenshot */}
                    <div
                      style={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)'
                      }}
                    >
                      <div style={{ maxHeight: '380px', overflowY: 'auto' }}>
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
                              <th style={{ width: '46px', padding: '12px 14px', textAlign: 'center' }}>
                                <input
                                  type="checkbox"
                                  checked={isAllSubjectsSelected}
                                  ref={(el) => {
                                    if (el) el.indeterminate = isIndeterminate;
                                  }}
                                  onChange={handleToggleAllSubjects}
                                  style={{
                                    width: '16px',
                                    height: '16px',
                                    cursor: 'pointer',
                                    accentColor: '#1976d2'
                                  }}
                                  title="ជ្រើសទាំងអស់ / ដកចេញទាំងអស់"
                                />
                              </th>
                              <th style={{ padding: '12px 14px', fontWeight: 600, color: '#334155' }}>
                                មុខវិជ្ជា
                              </th>
                              <th style={{ padding: '12px 14px', fontWeight: 600, color: '#334155', width: '180px' }}>
                                ក្រុមមុខវិជ្ជា
                              </th>
                              <th style={{ padding: '12px 14px', fontWeight: 600, color: '#334155', textAlign: 'center', width: '140px' }}>
                                ពិន្ទុអតិបរមា
                              </th>
                              <th style={{ padding: '12px 14px', fontWeight: 600, color: '#334155', textAlign: 'center', width: '140px' }}>
                                ពិន្ទុដកចេញ
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredSubjects.length === 0 ? (
                              <tr>
                                <td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: '#94a3b8' }}>
                                  មិនមានមុខវិជ្ជាត្រូវនឹងលក្ខខណ្ឌស្វែងរកឡើយ
                                </td>
                              </tr>
                            ) : (
                              filteredSubjects.map((sub, index) => {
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
                                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                                      <input
                                        type="checkbox"
                                        checked={sub.isSelected}
                                        onChange={() => handleToggleSubject(sub.id)}
                                        style={{
                                          width: '16px',
                                          height: '16px',
                                          cursor: 'pointer',
                                          accentColor: '#1976d2'
                                        }}
                                      />
                                    </td>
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
                                        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
                                          {sub.description}
                                        </div>
                                      )}
                                    </td>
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
                                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                                      <input
                                        type="number"
                                        min="1"
                                        max="100"
                                        value={sub.maxScore}
                                        disabled={!sub.isSelected}
                                        onChange={(e) => handleSubjectMaxScoreChange(sub.id, e.target.value)}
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
                                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                                      <input
                                        type="text"
                                        placeholder="-"
                                        value={sub.deductionScore || ''}
                                        disabled={!sub.isSelected}
                                        onChange={(e) => handleSubjectDeductionChange(sub.id, e.target.value)}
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

                      {/* Footer Info */}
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

                {/* TAB 3: មុខវិជ្ជាបន្ថែម */}
                {modalActiveTab === 'additional' && (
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
                          មុខវិជ្ជាបន្ថែមសម្រាប់ {formData.name}
                        </h3>
                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                          ជ្រើសរើសមុខវិជ្ជាភាសាបរទេស បច្ចេកវិទ្យា ឬមុខវិជ្ជាក្រៅកម្មវិធីសិក្សាគោល
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsAddAdditionalModalOpen(true)}
                        style={{
                          backgroundColor: '#1976d2',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '7px 12px',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <Plus size={15} />
                        <span>បន្ថែមមុខវិជ្ជាថ្មី</span>
                      </button>
                    </div>

                    <div
                      style={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        overflow: 'hidden'
                      }}
                    >
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
                        <thead style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                          <tr>
                            <th style={{ width: '50px', padding: '10px 14px', textAlign: 'center' }}>
                              រើស
                            </th>
                            <th style={{ padding: '10px 14px' }}>ឈ្មោះមុខវិជ្ជា</th>
                            <th style={{ padding: '10px 14px' }}>ក្រុមមុខវិជ្ជា</th>
                            <th style={{ padding: '10px 14px', textAlign: 'center' }}>ពិន្ទុអតិបរមា</th>
                            <th style={{ padding: '10px 14px', textAlign: 'center' }}>ពិន្ទុដកចេញ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {currentAdditional.length === 0 ? (
                            <tr>
                              <td colSpan={5} style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                                មិនទាន់មានមុខវិជ្ជាបន្ថែមនៅឡើយទេ
                              </td>
                            </tr>
                          ) : (
                            currentAdditional.map((sub) => (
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
                                    onChange={() => handleToggleAdditional(sub.id)}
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
                                <td style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 600 }}>
                                  {sub.maxScore}
                                </td>
                                <td style={{ padding: '10px 14px', textAlign: 'center', color: '#64748b' }}>
                                  {sub.deductionScore || '-'}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* TAB 4: តារាងសន្ទស្សន៍ */}
                {modalActiveTab === 'rubric' && (
                  <div>
                    <div
                      style={{
                        padding: '12px 16px',
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        marginBottom: '14px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '14px' }}>
                          តារាងសន្ទស្សន៍ពិន្ទុសម្រាប់ថ្នាក់នេះ (សរុប {totalMaxScore} ពិន្ទុ)
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          ពិន្ទុមធ្យមភាគជាប់ (៥០%) គឺ {(totalMaxScore * 0.5).toFixed(1)} ពិន្ទុ
                        </div>
                      </div>
                      <span
                        style={{
                          backgroundColor: '#eff6ff',
                          color: '#1d4ed8',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '12.5px',
                          fontWeight: 600
                        }}
                      >
                        {selectedCount} មុខវិជ្ជាសកម្ម
                      </span>
                    </div>

                    <div
                      style={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        overflow: 'hidden'
                      }}
                    >
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                        <thead style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                          <tr>
                            <th style={{ width: '80px', padding: '10px 14px', textAlign: 'center' }}>
                              និទ្ទេស
                            </th>
                            <th style={{ padding: '10px 14px' }}>កម្រិតវាយតម្លៃ</th>
                            <th style={{ padding: '10px 14px', textAlign: 'center' }}>ភាគរយ (%)</th>
                            <th style={{ padding: '10px 14px', textAlign: 'center' }}>សន្ទស្សន៍ពិន្ទុ</th>
                            <th style={{ padding: '10px 14px', textAlign: 'center' }}>លទ្ធផល</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(subjectConfig.rubricTable || []).map((r) => {
                            const calculatedMin = (totalMaxScore * (r.minPercent / 100)).toFixed(1);
                            const calculatedMax = (totalMaxScore * (r.maxPercent / 100)).toFixed(1);

                            return (
                              <tr key={r.grade} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                <td style={{ textAlign: 'center', padding: '10px 14px' }}>
                                  <span
                                    style={{
                                      display: 'inline-block',
                                      width: '28px',
                                      height: '28px',
                                      lineHeight: '28px',
                                      borderRadius: '50%',
                                      backgroundColor: r.bgColor,
                                      color: r.color,
                                      fontWeight: 700,
                                      fontSize: '13px',
                                      border: `1px solid ${r.badgeBorder || r.color}`
                                    }}
                                  >
                                    {r.grade}
                                  </span>
                                </td>
                                <td style={{ padding: '10px 14px', fontWeight: 600, color: r.color }}>
                                  {r.evaluation}
                                </td>
                                <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                                  {r.minPercent}% - {Math.floor(r.maxPercent)}%
                                </td>
                                <td style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 600 }}>
                                  <span
                                    style={{
                                      backgroundColor: '#f1f5f9',
                                      padding: '2px 8px',
                                      borderRadius: '4px'
                                    }}
                                  >
                                    {calculatedMin} - {calculatedMax}
                                  </span>
                                </td>
                                <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                                  <span
                                    style={{
                                      display: 'inline-block',
                                      padding: '2px 8px',
                                      borderRadius: '10px',
                                      fontSize: '11px',
                                      fontWeight: 600,
                                      backgroundColor:
                                        r.status === 'ជាប់'
                                          ? '#dcfce7'
                                          : r.status === 'ធ្លាក់'
                                          ? '#fee2e2'
                                          : '#fef3c7',
                                      color:
                                        r.status === 'ជាប់'
                                          ? '#15803d'
                                          : r.status === 'ធ្លាក់'
                                          ? '#b91c1c'
                                          : '#b45309'
                                    }}
                                  >
                                    {r.status}
                                  </span>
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
                className="modal-footer"
                style={{
                  padding: '14px 24px',
                  backgroundColor: '#ffffff',
                  borderTop: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setIsAddModalOpen(false);
                      setEditingClass(null);
                    }}
                  >
                    បោះបង់
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  {modalActiveTab === 'info' ? (
                    <button
                      type="button"
                      onClick={() => setModalActiveTab('subjects')}
                      style={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #1976d2',
                        borderRadius: '6px',
                        padding: '8px 16px',
                        fontSize: '13px',
                        fontWeight: 600,
                        color: '#1976d2',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <span>បន្ទាប់៖ ពិនិត្យមុខវិជ្ជា</span>
                      <ArrowRight size={14} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setModalActiveTab('info')}
                      style={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        padding: '8px 16px',
                        fontSize: '13px',
                        fontWeight: 600,
                        color: '#475569',
                        cursor: 'pointer'
                      }}
                    >
                      ⬅ ព័ត៌មានថ្នាក់
                    </button>
                  )}

                  <button
                    type="submit"
                    className="btn-primary"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: '#1976d2'
                    }}
                  >
                    <Check size={16} />
                    <span>
                      {editingClass
                        ? 'រក្សាទុកការកែប្រែថ្នាក់ & មុខវិជ្ជា'
                        : 'បង្កើតថ្នាក់រៀន & រក្សាទុកមុខវិជ្ជា'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Additional Subject Sub-Modal */}
      {isAddAdditionalModalOpen && (
        <div
          className="modal-overlay"
          style={{ zIndex: 1150 }}
          onClick={() => setIsAddAdditionalModalOpen(false)}
        >
          <div
            className="modal-content"
            style={{ maxWidth: '440px', width: '90%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="modal-title">
                <BookOpen size={18} color="#1976d2" />
                <span>បន្ថែមមុខវិជ្ជាថ្មីសម្រាប់ថ្នាក់</span>
              </div>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setIsAddAdditionalModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveNewSubject}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">ឈ្មោះមុខវិជ្ជា *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="ឧ. ភាសាអង់គ្លេស, កុំព្យូទ័រ..."
                    value={newSubjectForm.name}
                    onChange={(e) =>
                      setNewSubjectForm({ ...newSubjectForm, name: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">ក្រុមមុខវិជ្ជា</label>
                  <select
                    className="form-select"
                    value={newSubjectForm.group}
                    onChange={(e) =>
                      setNewSubjectForm({ ...newSubjectForm, group: e.target.value })
                    }
                  >
                    <option value="ភាសាបរទេស">ភាសាបរទេស</option>
                    <option value="ព័ត៌មានវិទ្យា">ព័ត៌មានវិទ្យា / កុំព្យូទ័រ</option>
                    <option value="អប់រំសិល្បៈ">អប់រំសិល្បៈ / របាំ</option>
                    <option value="សកម្មភាពសង្គម">សកម្មភាពសង្គម / កាយរឹទ្ធិ</option>
                    <option value="បំណិនជីវិត">បំណិនជីវិត</option>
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
                      value={newSubjectForm.maxScore}
                      onChange={(e) =>
                        setNewSubjectForm({ ...newSubjectForm, maxScore: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">ពិន្ទុដកចេញ</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="-"
                      value={newSubjectForm.deductionScore}
                      onChange={(e) =>
                        setNewSubjectForm({ ...newSubjectForm, deductionScore: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">ការពិពណ៌នា</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="ឧ. មូលដ្ឋានគ្រឹះ..."
                    value={newSubjectForm.description}
                    onChange={(e) =>
                      setNewSubjectForm({ ...newSubjectForm, description: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsAddAdditionalModalOpen(false)}
                >
                  បោះបង់
                </button>
                <button type="submit" className="btn-primary">
                  បន្ថែមមុខវិជ្ជា
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Class Roster Modal */}
      {viewingClassRoster && (
        <div className="modal-overlay" onClick={() => setViewingClassRoster(null)}>
          <div className="modal-content modal-content-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <Users size={20} color="#82101e" />
                <span>
                  បញ្ជីឈ្មោះសិស្ស {viewingClassRoster.name} ({viewingClassRoster.room})
                </span>
              </div>
              <button className="btn-close-modal" onClick={() => setViewingClassRoster(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: '12px'
                }}
              >
                <span style={{ fontSize: '13.5px', color: '#555' }}>
                  គ្រូប្រចាំថ្នាក់៖ <strong>{viewingClassRoster.homeroomTeacher}</strong> | {viewingClassRoster.shift}
                </span>
                <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#82101e' }}>
                  សិស្សក្នុងថ្នាក់នេះ៖ {classStudents.length} នាក់
                </span>
              </div>

              {classStudents.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', color: '#888' }}>
                  មិនទាន់មានសិស្សត្រូវបានចាត់បញ្ចូលក្នុងថ្នាក់នេះនៅឡើយទេ
                </div>
              ) : (
                <div className="table-card">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th style={{ width: '40px' }}>ល.រ</th>
                        <th>អត្តលេខសិស្ស</th>
                        <th>គោត្តនាម-នាម</th>
                        <th>ភេទ</th>
                        <th>ថ្ងៃខែឆ្នាំកំណើត</th>
                        <th>អាណាព្យាបាល</th>
                        <th>លេខទូរស័ព្ទ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classStudents.map((st, i) => (
                        <tr key={st.id}>
                          <td style={{ textAlign: 'center' }}>{i + 1}</td>
                          <td style={{ fontFamily: 'monospace' }}>{st.id}</td>
                          <td style={{ fontWeight: 600 }}>{st.nameKh}</td>
                          <td>{st.gender}</td>
                          <td>{st.dob}</td>
                          <td>{st.fatherName || st.motherName || '-'}</td>
                          <td>{st.guardianPhone}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn-action-print" onClick={() => window.print()}>
                <Printer size={16} /> បោះពុម្ពបញ្ជីសិស្សថ្នាក់នេះ
              </button>
              <button className="btn-primary" onClick={() => setViewingClassRoster(null)}>
                បិទ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Import Modal */}
      <StudentImportModal
        isOpen={importClassModal.isOpen}
        onClose={() => setImportClassModal({ isOpen: false, classId: null })}
        defaultClassId={importClassModal.classId}
      />

      {/* Global Subject Configuration Modal */}
      <SubjectConfigurationModal
        isOpen={subjectModal.isOpen}
        onClose={() => setSubjectModal({ isOpen: false, classId: 'all' })}
        initialClassId={subjectModal.classId}
      />
    </div>
  );
};

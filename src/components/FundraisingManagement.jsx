import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSchool } from '../context/SchoolContext';
import { KingdomHeader, KingdomFlourish } from './KingdomHeader';
import * as XLSX from 'xlsx';
import {
  Wallet,
  Plus,
  Edit2,
  Trash2,
  Printer,
  FileSpreadsheet,
  Check,
  Users,
  CheckCircle2,
  X,
  Eye,
  Calendar,
  TrendingUp,
  Smartphone,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

const formatKHR = (num) => `${Number(num || 0).toLocaleString('en-US')} ៛`;

export const FundraisingManagement = () => {
  const {
    schoolInfo,
    classList,
    studentList,
    isTeacherScoped,
    fundraisingProjects,
    addFundraisingProject,
    updateFundraisingProject,
    deleteFundraisingProject,
    recordStudentContribution,
    showToast,
    currentUser
  } = useSchool();

  const isTeacherOnly = Boolean(currentUser && !currentUser.isAdmin && currentUser.role === 'គ្រូបង្រៀន');
  const [roleView, setRoleView] = useState(() => (isTeacherOnly ? 'teacher' : 'principal')); // 'principal' | 'teacher'
  const [selectedProjectId, setSelectedProjectId] = useState(() => fundraisingProjects[0]?.id || '');
  const [teacherClassId, setTeacherClassId] = useState(() => classList[0]?.id || '');
  const [collectionDate, setCollectionDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [searchQuery, setSearchQuery] = useState('');

  // Create / Edit Project Modal
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [projectForm, setProjectForm] = useState({
    title: '',
    description: '',
    targetAmountPerStudent: 20000,
    dueDate: new Date().toISOString().split('T')[0],
    targetClassIds: []
  });

  // Report Modal (Principal View)
  const [reportProject, setReportProject] = useState(null);
  const [reportFilterClassId, setReportFilterClassId] = useState('all');
  const [reportZoom, setReportZoom] = useState(1);
  const reportScrollRef = useRef(null);

  const handleReportZoomIn = () => setReportZoom((prev) => Math.min(2.0, +(prev + 0.1).toFixed(2)));
  const handleReportZoomOut = () => setReportZoom((prev) => Math.max(0.25, +(prev - 0.1).toFixed(2)));
  const handleReportResetZoom = () => {
    setReportZoom(1);
    showToast('បានកំណត់ទៅទំហំដើម (១០០%)', 'info');
  };
  const handleReportFitScreen = (isManual = false) => {
    const container = reportScrollRef.current;
    const isMobile = window.innerWidth <= 768;
    const availWidth = container
      ? container.clientWidth - (isMobile ? 16 : 40)
      : window.innerWidth - (isMobile ? 24 : 300);
    const ratio = +(availWidth / 794).toFixed(2);
    const safeRatio = Math.max(0.25, Math.min(1.0, ratio));
    setReportZoom(safeRatio);
    if (isManual) {
      showToast(`បានកំណត់ទំហំសមអេក្រង់ (${Math.round(safeRatio * 100)}%)`, 'info');
    }
  };

  useEffect(() => {
    if (reportProject) {
      setTimeout(() => {
        if (window.innerWidth <= 768) {
          handleReportFitScreen(false);
        } else {
          setReportZoom(1);
        }
      }, 40);
    }
  }, [reportProject]);

  // Mobile responsive detection & tap-to-pay modal state
  const [isMobileScreen, setIsMobileScreen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );
  const [mobilePayStudent, setMobilePayStudent] = useState(null);
  const [mobilePayForm, setMobilePayForm] = useState({ amount: '', date: '', note: '' });

  useEffect(() => {
    const handleResize = () => setIsMobileScreen(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const activeProjects = useMemo(
    () => (fundraisingProjects || []).filter((p) => p.status !== 'closed'),
    [fundraisingProjects]
  );

  // Compute statistics for any project
  const getProjectStats = (project) => {
    const targetIds = project.targetClassIds || [];
    const targetClasses = classList.filter((c) => targetIds.includes(c.id));
    const targetStudents = studentList.filter((st) => targetIds.includes(st.classId));
    const cols = project.collections || {};

    let paidCount = 0;
    let totalCollected = 0;

    const classBreakdown = targetClasses.map((cls) => {
      const clsStudents = targetStudents.filter((s) => s.classId === cls.id);
      let clsPaid = 0;
      let clsAmount = 0;
      clsStudents.forEach((st) => {
        const entry = cols[st.id];
        if (entry?.paid || Number(entry?.amount || 0) > 0) {
          clsPaid += 1;
          clsAmount += Number(entry.amount || 0);
        }
      });
      paidCount += clsPaid;
      totalCollected += clsAmount;
      return {
        classInfo: cls,
        totalStudents: clsStudents.length,
        paidCount: clsPaid,
        unpaidCount: Math.max(0, clsStudents.length - clsPaid),
        totalAmount: clsAmount
      };
    });

    return {
      totalStudents: targetStudents.length,
      paidCount,
      unpaidCount: Math.max(0, targetStudents.length - paidCount),
      totalCollected,
      rate: targetStudents.length > 0 ? Math.round((paidCount / targetStudents.length) * 100) : 0,
      classBreakdown
    };
  };

  // Teacher's visible projects for selected class
  const teacherVisibleProjects = useMemo(() => {
    return activeProjects.filter((p) => (p.targetClassIds || []).includes(teacherClassId));
  }, [activeProjects, teacherClassId]);

  const activeTeacherProject = useMemo(() => {
    return (
      teacherVisibleProjects.find((p) => p.id === selectedProjectId) ||
      teacherVisibleProjects[0] ||
      null
    );
  }, [teacherVisibleProjects, selectedProjectId]);

  const teacherClassStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return studentList
      .filter((st) => st.classId === teacherClassId)
      .filter((st) => !q || (st.nameKh || '').toLowerCase().includes(q) || (st.id || '').toLowerCase().includes(q));
  }, [studentList, teacherClassId, searchQuery]);

  // Open Create / Edit Modal
  const handleOpenCreateModal = () => {
    setEditingProject(null);
    setProjectForm({
      title: '',
      description: '',
      targetAmountPerStudent: 20000,
      dueDate: new Date().toISOString().split('T')[0],
      targetClassIds: classList.map((c) => c.id)
    });
    setIsProjectModalOpen(true);
  };

  const handleOpenEditModal = (project) => {
    setEditingProject(project);
    setProjectForm({
      title: project.title || '',
      description: project.description || '',
      targetAmountPerStudent: Number(project.targetAmountPerStudent || 0),
      dueDate: project.dueDate || new Date().toISOString().split('T')[0],
      targetClassIds: [...(project.targetClassIds || [])]
    });
    setIsProjectModalOpen(true);
  };

  const toggleClassInForm = (clsId) => {
    setProjectForm((prev) => {
      const exists = prev.targetClassIds.includes(clsId);
      return {
        ...prev,
        targetClassIds: exists
          ? prev.targetClassIds.filter((id) => id !== clsId)
          : [...prev.targetClassIds, clsId]
      };
    });
  };

  const handleSaveProject = (e) => {
    e.preventDefault();
    if (!projectForm.title.trim()) {
      showToast('សូមបញ្ចូលឈ្មោះគម្រោងប្រមូលថវិកា!', 'error');
      return;
    }
    if (projectForm.targetClassIds.length === 0) {
      showToast('សូមជ្រើសរើសថ្នាក់រៀនយ៉ាងហោចណាស់ ១ ថ្នាក់!', 'error');
      return;
    }

    if (editingProject) {
      updateFundraisingProject(editingProject.id, {
        title: projectForm.title.trim(),
        description: projectForm.description.trim(),
        targetAmountPerStudent: Number(projectForm.targetAmountPerStudent || 0),
        dueDate: projectForm.dueDate,
        targetClassIds: projectForm.targetClassIds
      });
    } else {
      addFundraisingProject({
        title: projectForm.title.trim(),
        description: projectForm.description.trim(),
        targetAmountPerStudent: Number(projectForm.targetAmountPerStudent || 0),
        dueDate: projectForm.dueDate,
        targetClassIds: projectForm.targetClassIds
      });
    }
    setIsProjectModalOpen(false);
  };

  // Export Principal Report to Excel
  const handleExportReportExcel = (project) => {
    const stats = getProjectStats(project);
    const wb = XLSX.utils.book_new();

    // Sheet 1: Summary by class
    const summaryRows = [
      [schoolInfo?.nameKh || 'សាលាបឋមសិក្សាបុស្សធំ'],
      [`របាយការណ៍ប្រមូលថវិកា៖ ${project.title}`],
      [`ទឹកប្រាក់កំណត់/សិស្ស៖ ${project.targetAmountPerStudent > 0 ? formatKHR(project.targetAmountPerStudent) : 'តាមសទ្ធា'}`],
      [],
      ['ល.រ', 'ថ្នាក់រៀន', 'គ្រូប្រចាំថ្នាក់', 'សិស្សសរុប', 'បានបង់ (នាក់)', 'មិនទាន់បង់ (នាក់)', 'ទឹកប្រាក់ប្រមូលបាន (រៀល)'],
      ...stats.classBreakdown.map((row, idx) => [
        idx + 1,
        row.classInfo.name,
        row.classInfo.homeroomTeacher || '-',
        row.totalStudents,
        row.paidCount,
        row.unpaidCount,
        row.totalAmount
      ]),
      ['', 'សរុបរួម', '', stats.totalStudents, stats.paidCount, stats.unpaidCount, stats.totalCollected]
    ];
    const ws1 = XLSX.utils.aoa_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(wb, ws1, 'សង្ខេបតាមថ្នាក់');

    // Sheet 2: Detailed student list
    const cols = project.collections || {};
    const targetStudents = studentList.filter((s) => (project.targetClassIds || []).includes(s.classId));
    const detailRows = [
      ['ល.រ', 'អត្តលេខ', 'គោត្តនាម និងនាម', 'ភេទ', 'ថ្នាក់', 'ស្ថានភាព', 'ទឹកប្រាក់ (រៀល)', 'ថ្ងៃបង់ប្រាក់', 'កំណត់សម្គាល់'],
      ...targetStudents.map((st, idx) => {
        const entry = cols[st.id];
        const isPaid = Boolean(entry?.paid || Number(entry?.amount || 0) > 0);
        return [
          idx + 1,
          st.id,
          st.nameKh,
          st.gender,
          st.className || '',
          isPaid ? 'បានបង់' : 'មិនទាន់បង់',
          isPaid ? Number(entry?.amount || 0) : 0,
          isPaid ? (entry?.date || '') : '',
          entry?.note || ''
        ];
      })
    ];
    const ws2 = XLSX.utils.aoa_to_sheet(detailRows);
    XLSX.utils.book_append_sheet(wb, ws2, 'លម្អិតតាមសិស្ស');

    XLSX.writeFile(wb, `របាយការណ៍ប្រមូលថវិកា_${project.title.slice(0, 25)}.xlsx`);
    showToast('បានទាញយករបាយការណ៍ Excel ដោយជោគជ័យ!', 'success');
  };

  return (
    <div className="page-content">
      {/* Top Action Bar (Only shown on Principal Project List) */}
      {roleView === 'principal' && !reportProject && (
        <div className="control-bar no-print" style={{ marginBottom: '16px', justifyContent: 'flex-end' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-action-primary"
              onClick={handleOpenCreateModal}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#82101e',
                color: '#ffffff',
                border: 'none',
                padding: '9px 16px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <Plus size={16} />
              <span>បង្កើតគម្រោងប្រមូលថវិកាថ្មី</span>
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW 1: PRINCIPAL VIEW (គម្រោងទាំងអស់ & របាយការណ៍គ្រប់ថ្នាក់)
         ===================================================================== */}
      {roleView === 'principal' && !reportProject && (
        <div className="no-print">
          {fundraisingProjects.length === 0 ? (
            <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '48px 20px', textAlign: 'center' }}>
              <Wallet size={44} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#1e293b', margin: '0 0 6px' }}>
                មិនទាន់មានគម្រោងប្រមូលថវិកានៅឡើយទេ
              </h3>
              <p style={{ fontSize: '13px', color: '#64748b', margin: '0 0 18px' }}>
                សូមចុចប៊ូតុង «បង្កើតគម្រោងប្រមូលថវិកាថ្មី» (ឧ. ទិញឈុតកីឡា) រួចជ្រើសរើសថ្នាក់រៀនដែលត្រូវប្រមូល។
              </p>
              <button
                type="button"
                onClick={handleOpenCreateModal}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#82101e',
                  color: '#ffffff',
                  border: 'none',
                  padding: '10px 18px',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <Plus size={16} />
                <span>បង្កើតគម្រោងដំបូង</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: '16px' }}>
              {fundraisingProjects.map((project) => {
                const stats = getProjectStats(project);
                return (
                  <div
                    key={project.id}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      padding: '18px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                      <div>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 8px',
                            borderRadius: '12px',
                            fontSize: '11px',
                            fontWeight: 700,
                            backgroundColor: project.status === 'closed' ? '#f1f5f9' : '#ecfdf5',
                            color: project.status === 'closed' ? '#64748b' : '#047857',
                            marginBottom: '6px'
                          }}
                        >
                          {project.status === 'closed' ? 'បានបិទគម្រោង' : 'កំពុងដំណើរការ'}
                        </span>
                        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#1e293b' }}>
                          {project.title}
                        </h3>
                        {project.description && (
                          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#64748b' }}>
                            {project.description}
                          </p>
                        )}
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>កំណត់/សិស្ស</div>
                        <div style={{ fontSize: '14px', fontWeight: 800, color: '#82101e' }}>
                          {project.targetAmountPerStudent > 0 ? formatKHR(project.targetAmountPerStudent) : 'តាមសទ្ធា'}
                        </div>
                      </div>
                    </div>

                    {/* Progress Summary */}
                    <div style={{ backgroundColor: '#f8fafc', borderRadius: '8px', padding: '10px 12px', border: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '6px' }}>
                        <span>សរុបប្រមូលបាន ៖ <strong style={{ color: '#047857', fontSize: '14px' }}>{formatKHR(stats.totalCollected)}</strong></span>
                        <span>បានបង់ <strong>{stats.paidCount}/{stats.totalStudents}</strong> នាក់ ({stats.rate}%)</span>
                      </div>
                      <div style={{ width: '100%', height: '7px', backgroundColor: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ width: `${stats.rate}%`, height: '100%', backgroundColor: '#059669', transition: 'width 0.3s ease' }} />
                      </div>
                    </div>

                    {/* Assigned Classes Badges */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                      {stats.classBreakdown.map((cb) => (
                        <span
                          key={cb.classInfo.id}
                          style={{
                            fontSize: '11px',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            backgroundColor: '#eff6ff',
                            color: '#1d4ed8',
                            border: '1px solid #bfdbfe',
                            fontWeight: 600
                          }}
                        >
                          {cb.classInfo.name} ({cb.paidCount}/{cb.totalStudents})
                        </span>
                      ))}
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '8px', borderTop: '1px solid #f1f5f9', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProjectId(project.id);
                            if (project.targetClassIds?.[0]) setTeacherClassId(project.targetClassIds[0]);
                            setRoleView('teacher');
                          }}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '6px',
                            border: '1px solid #a7f3d0',
                            backgroundColor: '#ecfdf5',
                            color: '#047857',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          ប្រមូលតាមថ្នាក់
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReportFilterClassId('all');
                            setReportProject(project);
                          }}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '6px',
                            border: '1px solid #bfdbfe',
                            backgroundColor: '#eff6ff',
                            color: '#1d4ed8',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <Eye size={13} />
                          <span>របាយការណ៍</span>
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="btn-icon-edit"
                          onClick={() => handleOpenEditModal(project)}
                          title="កែប្រែគម្រោង"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn-icon-delete"
                          onClick={() => {
                            if (window.confirm(`តើពិតជាចង់លុបគម្រោង "${project.title}" មែនទេ?`)) {
                              deleteFundraisingProject(project.id);
                            }
                          }}
                          title="លុបគម្រោង"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          PRINCIPAL PRINTABLE REPORT VIEW (គ្រប់ថ្នាក់ + លម្អិតសិស្ស)
         ===================================================================== */}
      {roleView === 'principal' && reportProject && (() => {
        const stats = getProjectStats(reportProject);
        const cols = reportProject.collections || {};
        const filteredStudents = studentList.filter(
          (st) =>
            (reportProject.targetClassIds || []).includes(st.classId) &&
            (reportFilterClassId === 'all' || st.classId === reportFilterClassId)
        );

        return (
          <div>
            <div className="control-bar no-print" style={{ marginBottom: '16px' }}>
              <div className="control-bar-left" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setReportProject(null)}
                >
                  ← ត្រឡប់ក្រោយ
                </button>
                <select
                  className="filter-select"
                  value={reportFilterClassId}
                  onChange={(e) => setReportFilterClassId(e.target.value)}
                >
                  {!isTeacherScoped && (
                    <option value="all">គ្រប់ថ្នាក់ទាំងអស់ ({stats.classBreakdown.length} ថ្នាក់)</option>
                  )}
                  {stats.classBreakdown.map((cb) => (
                    <option key={cb.classInfo.id} value={cb.classInfo.id}>
                      {cb.classInfo.name} ({cb.paidCount}/{cb.totalStudents} នាក់)
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => handleExportReportExcel(reportProject)}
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
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <FileSpreadsheet size={16} />
                  <span>ទាញយក Excel</span>
                </button>
                <button
                  type="button"
                  className="btn-action-print"
                  onClick={() => window.print()}
                >
                  <Printer size={16} />
                  <span>បោះពុម្ពរបាយការណ៍</span>
                </button>
              </div>
            </div>

            {/* Printable A4 Sheet with Zoom Stage */}
            <div ref={reportScrollRef} style={{ width: '100%', overflowX: 'auto', paddingBottom: '72px' }}>
              <div
                style={{
                  zoom: reportZoom,
                  transform: (typeof CSS !== 'undefined' && CSS.supports && CSS.supports('zoom', '1')) ? 'none' : `scale(${reportZoom})`,
                  transformOrigin: 'top left',
                  width: '794px',
                  margin: '0 auto'
                }}
              >
            <div
              className="print-sheet"
              style={{
                backgroundColor: '#ffffff',
                padding: '28px 34px',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                width: '794px',
                boxSizing: 'border-box',
                margin: '0 auto'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', serif", fontSize: '12px', lineHeight: 1.7, paddingTop: '20px' }}>
                  <div>ការិយាល័យអប់រំ យុវជន និងកីឡា</div>
                  <div>ស្រុក{(schoolInfo?.district || 'សូទ្រនិគម').replace(/^ស្រុក\s*/, '')}</div>
                  <div>សាលាបឋមសិក្សា{(schoolInfo?.nameKh || 'បុស្សធំ').replace(/^សាលាបឋមសិក្សា\s*/, '')}</div>
                </div>
                <KingdomHeader
                  titleSize={12}
                  mottoSize={12}
                  color="#111827"
                  fontFamily="'Khmer OS Muol Light', 'Khmer OS Muol', serif"
                  lineHeight={1.7}
                />
              </div>

              <div style={{ textAlign: 'center', margin: '8px 0 18px' }}>
                <div style={{ fontFamily: 'var(--font-formal)', fontSize: '20px', color: '#0288d1' }}>
                  របាយការណ៍លទ្ធផលប្រមូលថវិកា
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#0288d1', marginTop: '2px' }}>
                  «{reportProject.title}»
                </div>
                <KingdomFlourish color="#0288d1" width={140} margin="4px auto 0" />
              </div>

              {/* Summary Table by Class */}
              <h4 style={{ fontSize: '13px', fontWeight: 800, color: '#1e293b', margin: '0 0 8px' }}>
                ១. សង្ខេបតាមថ្នាក់រៀន
              </h4>
              <div style={{ width: '100%', overflowX: 'auto', marginBottom: '18px' }}>
              <table style={{ width: '100%', minWidth: '580px', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f1f5f9' }}>
                    <th style={{ border: '1px solid #cbd5e1', padding: '7px', textAlign: 'center', width: '42px' }}>ល.រ</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '7px', textAlign: 'left' }}>ថ្នាក់រៀន</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '7px', textAlign: 'left' }}>គ្រូប្រចាំថ្នាក់</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '7px', textAlign: 'center' }}>សិស្សសរុប</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '7px', textAlign: 'center' }}>បានបង់</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '7px', textAlign: 'center' }}>មិនទាន់បង់</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '7px', textAlign: 'right' }}>ទឹកប្រាក់ប្រមូលបាន</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.classBreakdown.map((cb, idx) => (
                    <tr key={cb.classInfo.id}>
                      <td style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'center' }}>{idx + 1}</td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '6px', fontWeight: 700 }}>{cb.classInfo.name}</td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '6px' }}>{cb.classInfo.homeroomTeacher || '-'}</td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'center' }}>{cb.totalStudents} នាក់</td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'center', color: '#047857', fontWeight: 700 }}>{cb.paidCount}</td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'center', color: '#dc2626' }}>{cb.unpaidCount}</td>
                      <td style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'right', fontWeight: 700 }}>{formatKHR(cb.totalAmount)}</td>
                    </tr>
                  ))}
                  <tr style={{ backgroundColor: '#f8fafc', fontWeight: 800 }}>
                    <td colSpan={3} style={{ border: '1px solid #cbd5e1', padding: '7px', textAlign: 'center' }}>សរុបរួម</td>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px', textAlign: 'center' }}>{stats.totalStudents} នាក់</td>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px', textAlign: 'center', color: '#047857' }}>{stats.paidCount}</td>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px', textAlign: 'center', color: '#dc2626' }}>{stats.unpaidCount}</td>
                    <td style={{ border: '1px solid #cbd5e1', padding: '7px', textAlign: 'right', color: '#82101e' }}>{formatKHR(stats.totalCollected)}</td>
                  </tr>
                </tbody>
              </table>
              </div>

              {/* Detailed Student List if filtered or small */}
              <h4 style={{ fontSize: '13px', fontWeight: 800, color: '#1e293b', margin: '0 0 8px' }}>
                ២. បញ្ជីឈ្មោះសិស្សបង់ប្រាក់លម្អិត
              </h4>
              <div style={{ width: '100%', overflowX: 'auto', marginBottom: '24px' }}>
              <table style={{ width: '100%', minWidth: '580px', borderCollapse: 'collapse', fontSize: '11.5px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f1f5f9' }}>
                    <th style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'center', width: '36px' }}>ល.រ</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'left' }}>គោត្តនាម និងនាម</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'center' }}>ថ្នាក់</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'center' }}>ស្ថានភាព</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'right' }}>ទឹកប្រាក់</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'center' }}>ថ្ងៃបង់</th>
                    <th style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'left' }}>កំណត់សម្គាល់</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((st, idx) => {
                    const entry = cols[st.id];
                    const isPaid = Boolean(entry?.paid || Number(entry?.amount || 0) > 0);
                    return (
                      <tr key={st.id}>
                        <td style={{ border: '1px solid #cbd5e1', padding: '5px', textAlign: 'center' }}>{idx + 1}</td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '5px', fontWeight: 600 }}>{st.nameKh}</td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '5px', textAlign: 'center' }}>{st.className}</td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '5px', textAlign: 'center', color: isPaid ? '#047857' : '#dc2626', fontWeight: 700 }}>
                          {isPaid ? '✓ បានបង់' : 'មិនទាន់បង់'}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '5px', textAlign: 'right' }}>
                          {isPaid ? formatKHR(entry?.amount || 0) : '-'}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '5px', textAlign: 'center' }}>
                          {isPaid ? (entry?.date || '-') : '-'}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '5px' }}>{entry?.note || ''}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </div>
              </div>
            </div>

            {/* Floating Glassmorphism Zoom Bar (ដូចរបាយការណ៍) */}
            <div className="report-floating-zoom-bar no-print">
              <button
                type="button"
                onClick={() => handleReportFitScreen(true)}
                className="meeting-floating-zoom-btn fit-btn"
                title="បង្រួមសមស្របនឹងអេក្រង់ (Fit to Screen)"
              >
                <Smartphone size={13} />
                <span>សមអេក្រង់</span>
              </button>
              <div className="meeting-floating-zoom-divider" />
              <button
                type="button"
                onClick={handleReportZoomOut}
                disabled={reportZoom <= 0.25}
                className="meeting-floating-zoom-btn icon-btn"
                title="បង្រួមតូច (-)"
              >
                <ZoomOut size={14} />
              </button>
              <button
                type="button"
                onClick={handleReportResetZoom}
                className="meeting-floating-zoom-btn val-btn"
                title="ចុចដើម្បីត្រឡប់ទៅទំហំ ១០០%"
              >
                {Math.round(reportZoom * 100)}%
              </button>
              <button
                type="button"
                onClick={handleReportZoomIn}
                disabled={reportZoom >= 2.0}
                className="meeting-floating-zoom-btn icon-btn"
                title="ពង្រីកធំ (+)"
              >
                <ZoomIn size={14} />
              </button>
            </div>
          </div>
        );
      })()}

      {/* =====================================================================
          VIEW 2: TEACHER VIEW (គ្រូបង្រៀនប្រមូលថវិកាប្រចាំថ្ងៃតាមថ្នាក់)
         ===================================================================== */}
      {roleView === 'teacher' && (
        <div>
          <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '14px 18px', marginBottom: '16px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {!isTeacherOnly && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setRoleView('principal')}
                >
                  ← ត្រឡប់ក្រោយ
                </button>
              )}
              <select
                className="filter-select"
                value={teacherClassId}
                onChange={(e) => setTeacherClassId(e.target.value)}
              >
                {classList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — គ្រូ៖ {c.homeroomTeacher || '-'}
                  </option>
                ))}
              </select>

              <select
                className="filter-select"
                value={activeTeacherProject?.id || ''}
                onChange={(e) => setSelectedProjectId(e.target.value)}
              >
                {teacherVisibleProjects.length === 0 ? (
                  <option value="">-- គ្មានគម្រោងសម្រាប់ថ្នាក់នេះទេ --</option>
                ) : (
                  teacherVisibleProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.targetAmountPerStudent > 0 ? formatKHR(p.targetAmountPerStudent) : 'តាមសទ្ធា'})
                    </option>
                  ))
                )}
              </select>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#f8fafc', padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                <Calendar size={15} color="#047857" />
                <input
                  type="date"
                  value={collectionDate}
                  onChange={(e) => setCollectionDate(e.target.value)}
                  style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '13px' }}
                />
              </div>
            </div>

            <input
              type="text"
              className="form-input"
              placeholder="ស្វែងរកឈ្មោះសិស្ស..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ flex: '1 1 200px', maxWidth: '100%' }}
            />
          </div>

          {!activeTeacherProject ? (
            <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '40px 20px', textAlign: 'center', color: '#64748b' }}>
              មិនទាន់មានគម្រោងប្រមូលថវិកាដែលនាយកសាលាបានជ្រើសរើសសម្រាប់ថ្នាក់នេះទេ។
            </div>
          ) : (() => {
            const cols = activeTeacherProject.collections || {};
            let classPaid = 0;
            let classTotalMoney = 0;
            teacherClassStudents.forEach((s) => {
              const e = cols[s.id];
              if (e?.paid || Number(e?.amount || 0) > 0) {
                classPaid += 1;
                classTotalMoney += Number(e?.amount || 0);
              }
            });

            return (
              <div className="table-card" style={{ overflow: 'hidden' }}>
                <div style={{ padding: '12px 16px', backgroundColor: '#ecfdf5', borderBottom: '1px solid #a7f3d0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#065f46' }}>
                    {activeTeacherProject.title}
                  </div>
                  <div style={{ display: 'flex', gap: '12px', fontSize: '13px', fontWeight: 700, flexWrap: 'wrap' }}>
                    <span style={{ color: '#047857' }}>បានបង់៖ {classPaid} / {teacherClassStudents.length} នាក់</span>
                    <span style={{ color: '#82101e' }}>ប្រមូលបានក្នុងថ្នាក់៖ {formatKHR(classTotalMoney)}</span>
                  </div>
                </div>

                {isMobileScreen ? (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {teacherClassStudents.length === 0 ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
                        មិនមានសិស្សក្នុងថ្នាក់នេះទេ
                      </div>
                    ) : (
                      teacherClassStudents.map((st, idx) => {
                        const entry = cols[st.id] || {};
                        const isPaid = Boolean(entry.paid || Number(entry.amount || 0) > 0);
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              setMobilePayStudent(st);
                              setMobilePayForm({
                                amount: isPaid
                                  ? String(entry.amount || 0)
                                  : String(activeTeacherProject.targetAmountPerStudent || ''),
                                date: entry.date || collectionDate,
                                note: entry.note || ''
                              });
                            }}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '10px',
                              width: '100%',
                              padding: '12px 14px',
                              border: 'none',
                              borderBottom: '1px solid #f1f5f9',
                              backgroundColor: isPaid ? '#f0fdf4' : '#ffffff',
                              textAlign: 'left',
                              cursor: 'pointer'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                              <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#64748b', minWidth: '22px' }}>
                                {idx + 1}.
                              </span>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {st.nameKh}
                                </div>
                                {isPaid && (
                                  <div style={{ fontSize: '11.5px', color: '#047857', fontWeight: 600, marginTop: '2px' }}>
                                    បានបង់ {formatKHR(entry.amount)} • {entry.date || collectionDate}
                                  </div>
                                )}
                              </div>
                            </div>

                            {isPaid ? (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  width: '28px',
                                  height: '28px',
                                  borderRadius: '50%',
                                  backgroundColor: '#059669',
                                  color: '#ffffff',
                                  flexShrink: 0
                                }}
                                title="បានបង់រួចរាល់"
                              >
                                <Check size={16} strokeWidth={3} />
                              </span>
                            ) : (
                              <span
                                style={{
                                  fontSize: '11.5px',
                                  fontWeight: 700,
                                  color: '#64748b',
                                  padding: '4px 10px',
                                  borderRadius: '14px',
                                  border: '1px solid #cbd5e1',
                                  backgroundColor: '#f8fafc',
                                  flexShrink: 0
                                }}
                              >
                                បញ្ចូល
                              </span>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                ) : (
                <div style={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                <table className="data-table" style={{ minWidth: '760px', width: '100%' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '44px', textAlign: 'center', whiteSpace: 'nowrap' }}>ល.រ</th>
                      <th style={{ width: '115px', whiteSpace: 'nowrap' }}>អត្តលេខ</th>
                      <th style={{ minWidth: '140px', whiteSpace: 'nowrap' }}>គោត្តនាម និងនាម</th>
                      <th style={{ width: '56px', textAlign: 'center', whiteSpace: 'nowrap' }}>ភេទ</th>
                      <th style={{ width: '74px', textAlign: 'center', whiteSpace: 'nowrap' }}>គ្រីសបង់</th>
                      <th style={{ width: '130px', whiteSpace: 'nowrap' }}>ទឹកប្រាក់ (រៀល)</th>
                      <th style={{ width: '135px', whiteSpace: 'nowrap' }}>ថ្ងៃបង់ប្រាក់</th>
                      <th style={{ minWidth: '130px', whiteSpace: 'nowrap' }}>កំណត់សម្គាល់</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teacherClassStudents.map((st, idx) => {
                      const entry = cols[st.id] || {};
                      const isPaid = Boolean(entry.paid || Number(entry.amount || 0) > 0);
                      return (
                        <tr key={st.id} style={{ backgroundColor: isPaid ? '#f0fdf4' : '#ffffff' }}>
                          <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{idx + 1}</td>
                          <td style={{ fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{st.id}</td>
                          <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{st.nameKh}</td>
                          <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{st.gender}</td>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={isPaid}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                recordStudentContribution(activeTeacherProject.id, st.id, {
                                  paid: checked,
                                  amount: checked ? (Number(entry.amount) || Number(activeTeacherProject.targetAmountPerStudent || 0)) : 0,
                                  date: collectionDate
                                });
                              }}
                              style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#047857' }}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              className="form-input"
                              min={0}
                              step={500}
                              value={isPaid ? (entry.amount ?? '') : ''}
                              placeholder={String(activeTeacherProject.targetAmountPerStudent || 0)}
                              onChange={(e) => {
                                const val = Number(e.target.value || 0);
                                recordStudentContribution(activeTeacherProject.id, st.id, {
                                  paid: val > 0,
                                  amount: val,
                                  date: entry.date || collectionDate
                                });
                              }}
                              style={{ padding: '4px 8px', fontSize: '13px', fontWeight: 700 }}
                            />
                          </td>
                          <td>
                            <input
                              type="date"
                              className="form-input"
                              value={isPaid ? (entry.date || collectionDate) : ''}
                              disabled={!isPaid}
                              onChange={(e) => {
                                recordStudentContribution(activeTeacherProject.id, st.id, {
                                  paid: isPaid,
                                  amount: entry.amount,
                                  date: e.target.value
                                });
                              }}
                              style={{ padding: '4px 6px', fontSize: '12px' }}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="form-input"
                              placeholder="កំណត់សម្គាល់..."
                              value={entry.note || ''}
                              onChange={(e) => {
                                recordStudentContribution(activeTeacherProject.id, st.id, {
                                  paid: isPaid,
                                  amount: entry.amount || 0,
                                  note: e.target.value
                                });
                              }}
                              style={{ padding: '4px 8px', fontSize: '12.5px' }}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* =====================================================================
          CREATE / EDIT PROJECT MODAL (នាយកសាលា)
         ===================================================================== */}
      {isProjectModalOpen && (
        <div className="modal-overlay" onClick={() => setIsProjectModalOpen(false)}>
          <div className="modal-content" style={{ maxWidth: '620px', width: '95%' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <Wallet size={20} color="#82101e" />
                <span>{editingProject ? 'កែប្រែគម្រោងប្រមូលថវិកា' : 'បង្កើតគម្រោងប្រមូលថវិកាថ្មី'}</span>
              </div>
              <button type="button" className="btn-close-modal" onClick={() => setIsProjectModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProject}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">ឈ្មោះគម្រោងប្រមូលថវិកា *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="ឧ. ប្រមូលថវិកាទិញឈុតកីឡា"
                    value={projectForm.title}
                    onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                    required
                  />
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">ទឹកប្រាក់ក្នុងសិស្ស ១ នាក់ (រៀល)</label>
                    <input
                      type="number"
                      className="form-input"
                      min={0}
                      step={500}
                      placeholder="20000 (ដាក់ 0 បើតាមសទ្ធា)"
                      value={projectForm.targetAmountPerStudent}
                      onChange={(e) => setProjectForm({ ...projectForm, targetAmountPerStudent: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">កាលបរិច្ឆេទផុតកំណត់</label>
                    <input
                      type="date"
                      className="form-input"
                      value={projectForm.dueDate}
                      onChange={(e) => setProjectForm({ ...projectForm, dueDate: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">ការពិពណ៌នាបន្ថែម</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="ព័ត៌មានលម្អិតសម្រាប់គ្រូប្រចាំថ្នាក់..."
                    value={projectForm.description}
                    onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label className="form-label" style={{ marginBottom: 0 }}>
                      ជ្រើសរើសថ្នាក់រៀនដែលត្រូវប្រមូល * ({projectForm.targetClassIds.length} ថ្នាក់)
                    </label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => setProjectForm({ ...projectForm, targetClassIds: classList.map((c) => c.id) })}
                        style={{ fontSize: '11.5px', color: '#047857', fontWeight: 700, background: 'transparent', border: 'none', cursor: 'pointer' }}
                      >
                        ជ្រើសទាំងអស់
                      </button>
                      <button
                        type="button"
                        onClick={() => setProjectForm({ ...projectForm, targetClassIds: [] })}
                        style={{ fontSize: '11.5px', color: '#dc2626', fontWeight: 700, background: 'transparent', border: 'none', cursor: 'pointer' }}
                      >
                        ដកទាំងអស់
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '8px', maxHeight: '180px', overflowY: 'auto', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc' }}>
                    {classList.map((cls) => {
                      const checked = projectForm.targetClassIds.includes(cls.id);
                      return (
                        <label
                          key={cls.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '6px 8px',
                            borderRadius: '6px',
                            backgroundColor: checked ? '#fef2f2' : '#ffffff',
                            border: checked ? '1px solid #fca5a5' : '1px solid #e2e8f0',
                            cursor: 'pointer',
                            fontSize: '12.5px',
                            fontWeight: checked ? 700 : 500
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleClassInForm(cls.id)}
                          />
                          <span>{cls.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setIsProjectModalOpen(false)}>
                  បោះបង់
                </button>
                <button type="submit" className="btn-primary">
                  <Check size={16} />
                  <span>{editingProject ? 'រក្សាទុកការកែប្រែ' : 'បង្កើតគម្រោង'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MOBILE TAP-TO-PAY MODAL (ចុចលើឈ្មោះសិស្សដើម្បីបញ្ចូលទឹកប្រាក់)
         ===================================================================== */}
      {mobilePayStudent && activeTeacherProject && (() => {
        const currentEntry = activeTeacherProject.collections?.[mobilePayStudent.id] || {};
        const currentlyPaid = Boolean(currentEntry.paid || Number(currentEntry.amount || 0) > 0);
        return (
          <div className="modal-overlay" onClick={() => setMobilePayStudent(null)}>
            <div className="modal-content" style={{ maxWidth: '420px', width: '94%' }} onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div className="modal-title">
                  <Wallet size={19} color="#047857" />
                  <span>បញ្ចូលថវិកា៖ {mobilePayStudent.nameKh}</span>
                </div>
                <button type="button" className="btn-close-modal" onClick={() => setMobilePayStudent(null)}>
                  <X size={18} />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = Number(mobilePayForm.amount || 0);
                  recordStudentContribution(activeTeacherProject.id, mobilePayStudent.id, {
                    paid: amt > 0,
                    amount: amt,
                    date: mobilePayForm.date || collectionDate,
                    note: mobilePayForm.note
                  });
                  showToast(
                    amt > 0
                      ? `បានកត់ត្រា «${mobilePayStudent.nameKh}» បង់ ${formatKHR(amt)}`
                      : `បានកំណត់ «${mobilePayStudent.nameKh}» មិនទាន់បង់`,
                    amt > 0 ? 'success' : 'info'
                  );
                  setMobilePayStudent(null);
                }}
              >
                <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ fontSize: '12.5px', color: '#475569', backgroundColor: '#f8fafc', padding: '8px 12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    គម្រោង៖ <strong style={{ color: '#065f46' }}>{activeTeacherProject.title}</strong>
                  </div>

                  <div className="form-group">
                    <label className="form-label">ទឹកប្រាក់បង់ (រៀល) *</label>
                    <input
                      type="number"
                      className="form-input"
                      min={0}
                      step={500}
                      autoFocus
                      placeholder="បញ្ចូលទឹកប្រាក់..."
                      value={mobilePayForm.amount}
                      onChange={(e) => setMobilePayForm({ ...mobilePayForm, amount: e.target.value })}
                      style={{ fontSize: '16px', fontWeight: 800, color: '#047857' }}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">ថ្ងៃបង់ប្រាក់</label>
                    <input
                      type="date"
                      className="form-input"
                      value={mobilePayForm.date}
                      onChange={(e) => setMobilePayForm({ ...mobilePayForm, date: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">កំណត់សម្គាល់</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="កំណត់សម្គាល់ (បើមាន)..."
                      value={mobilePayForm.note}
                      onChange={(e) => setMobilePayForm({ ...mobilePayForm, note: e.target.value })}
                    />
                  </div>
                </div>

                <div className="modal-footer" style={{ justifyContent: 'space-between', gap: '8px' }}>
                  {currentlyPaid ? (
                    <button
                      type="button"
                      onClick={() => {
                        recordStudentContribution(activeTeacherProject.id, mobilePayStudent.id, {
                          paid: false,
                          amount: 0,
                          date: ''
                        });
                        showToast(`បានដកការបង់ប្រាក់របស់ «${mobilePayStudent.nameKh}»`, 'info');
                        setMobilePayStudent(null);
                      }}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #fecaca',
                        backgroundColor: '#fef2f2',
                        color: '#dc2626',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      មិនទាន់បង់
                    </button>
                  ) : (
                    <button type="button" className="btn-secondary" onClick={() => setMobilePayStudent(null)}>
                      បោះបង់
                    </button>
                  )}

                  <button type="submit" className="btn-primary" style={{ backgroundColor: '#047857' }}>
                    <Check size={16} />
                    <span>រក្សាទុក</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import { useSchool } from '../context/SchoolContext';
import {
  Search,
  Printer,
  Plus,
  UserPlus,
  Edit2,
  Trash2,
  Eye,
  X,
  GraduationCap,
  Phone,
  Home,
  User,
  Calendar,
  Award,
  FileText,
  FileSpreadsheet,
  MoreVertical,
  Filter,
  RotateCcw,
  Camera,
  Upload,
  CreditCard
} from 'lucide-react';
import { StudentImportModal } from './StudentImportModal';
import { ModernProfileModal } from './ModernProfileModal';
import { getStudentCardTheme } from '../data/cardThemes';
import { formatKhmerClassLabel } from '../utils/khmerCalendar';

const compressImageToDataUrl = (file, maxDim = 400, quality = 0.82) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('មិនអាចអានឯកសារបានទេ'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('ទម្រង់រូបភាពមិនត្រឹមត្រូវ'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

export const StudentManagement = () => {
  const {
    studentList,
    classList,
    addStudent,
    updateStudent,
    deleteStudent,
    setActiveTab,
    showToast,
    isTeacherScoped
  } = useSchool();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState(() => (isTeacherScoped ? (classList[0]?.id || 'all') : 'all'));
  const [selectedGender, setSelectedGender] = useState('all');
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 768 : false));
  const handleOpenAddRef = useRef(null);

  const hasActiveFilter = selectedClass !== 'all' || selectedGender !== 'all';

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [viewingStudent, setViewingStudent] = useState(null);
  const [sameAsPob, setSameAsPob] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    nameKh: '',
    nameEn: '',
    gender: 'ប្រុស',
    dob: '2016-01-01',
    classId: classList[0]?.id || 'CLS-G1A',
    className: classList[0]?.name || 'ថ្នាក់ទី១ក',
    pob: 'ភូមិបុស្សធំ',
    fatherName: '',
    fatherJob: '',
    motherName: '',
    motherJob: '',
    guardianPhone: '',
    address: 'ភូមិបុស្សធំ',
    village: 'ភូមិបុស្សធំ',
    status: 'active',
    photo: '',
    isPoor: false,
    isOrphan: false,
    isDisability: false,
    note: '',
    idPoorType: '',
    idPoorExpiry: '',
    idPoorFile: '',
    idPoorFileName: ''
  });

  const getAgeDisplay = (dobStr) => {
    if (!dobStr) return '-';
    const birthYear = parseInt(String(dobStr).split('-')[0], 10);
    if (isNaN(birthYear)) return '-';
    const age = new Date().getFullYear() - birthYear;
    return age >= 0 ? `${age} ឆ្នាំ` : '-';
  };

  // Filter students
  const filteredStudents = studentList.filter((st) => {
    const matchesSearch =
      st.nameKh.toLowerCase().includes(searchTerm.toLowerCase()) ||
      st.nameEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      st.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (st.fatherName && st.fatherName.includes(searchTerm)) ||
      (st.motherName && st.motherName.includes(searchTerm)) ||
      (st.guardianPhone && st.guardianPhone.includes(searchTerm));

    const matchesClass =
      selectedClass === 'all' || st.classId === selectedClass || st.className === selectedClass;

    const matchesGender =
      selectedGender === 'all' || st.gender === selectedGender;

    return matchesSearch && matchesClass && matchesGender;
  });

  const handleOpenAdd = () => {
    setEditingStudent(null);
    setSameAsPob(false);
    setFormData({
      nameKh: '',
      nameEn: '',
      gender: 'ប្រុស',
      dob: '2016-01-01',
      classId: classList[0]?.id || 'CLS-G1A',
      className: classList[0]?.name || 'ថ្នាក់ទី១ក',
      pob: 'ភូមិបុស្សធំ',
      fatherName: '',
      fatherJob: 'កសិករ',
      motherName: '',
      motherJob: 'មេផ្ទះ',
      guardianPhone: '',
      address: 'ភូមិបុស្សធំ',
      village: 'ភូមិបុស្សធំ',
      status: 'active',
      photo: '',
      isPoor: false,
      isOrphan: false,
      isDisability: false,
      note: '',
      idPoorType: '',
      idPoorExpiry: '',
      idPoorFile: '',
      idPoorFileName: ''
    });
    setIsAddModalOpen(true);
  };
  handleOpenAddRef.current = handleOpenAdd;

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    const onToolbarAction = (e) => {
      if (e.detail === 'search') {
        setShowMobileSearch((prev) => !prev);
      } else if (e.detail === 'import') {
        setIsImportModalOpen(true);
      } else if (e.detail === 'add') {
        handleOpenAddRef.current?.();
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('students-toolbar-action', onToolbarAction);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('students-toolbar-action', onToolbarAction);
    };
  }, []);

  const handleOpenEdit = (st) => {
    setEditingStudent(st);
    const stPob = st.pob || st.birthPlace || st.village || 'ភូមិបុស្សធំ';
    const stAddr = st.address || st.village || 'ភូមិបុស្សធំ';
    setSameAsPob(Boolean(stPob && stAddr && stPob === stAddr));
    setFormData({
      nameKh: st.nameKh,
      nameEn: st.nameEn || '',
      gender: st.gender,
      dob: st.dob,
      classId: st.classId,
      className: st.className,
      pob: st.pob || st.birthPlace || st.village || 'ភូមិបុស្សធំ',
      fatherName: st.fatherName || '',
      fatherJob: st.fatherJob || '',
      motherName: st.motherName || '',
      motherJob: st.motherJob || '',
      guardianPhone: st.guardianPhone || '',
      address: st.address || st.village || 'ភូមិបុស្សធំ',
      village: st.village || st.address || 'ភូមិបុស្សធំ',
      status: st.status || 'active',
      photo: st.photo || '',
      isPoor: Boolean(st.isPoor || st.idPoorType),
      isOrphan: Boolean(st.isOrphan),
      isDisability: Boolean(st.isDisability),
      note: st.note || '',
      idPoorType: st.idPoorType || '',
      idPoorExpiry: st.idPoorExpiry || '',
      idPoorFile: st.idPoorFile || '',
      idPoorFileName: st.idPoorFileName || ''
    });
  };

  const handleStudentPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 360, 0.82);
      setFormData((prev) => ({ ...prev, photo: dataUrl }));
      showToast('បានបញ្ចូលរូបថតសិស្សរួចរាល់!', 'success');
    } catch (err) {
      showToast(err.message || 'មិនអាចបញ្ចូលរូបថតបានទេ!', 'error');
    }
    e.target.value = '';
  };

  const handleIdPoorFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        if (file.size > 2 * 1024 * 1024) {
          showToast('ឯកសារ PDF ធំពេក (សូមជ្រើសឯកសារតូចជាង 2MB)!', 'error');
          e.target.value = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => {
          setFormData((prev) => ({
            ...prev,
            idPoorFile: ev.target.result,
            idPoorFileName: file.name
          }));
          showToast('បានបញ្ចូលឯកសារ PDF បណ្ណក្រីក្ររួចរាល់!', 'success');
        };
        reader.readAsDataURL(file);
      } else {
        const dataUrl = await compressImageToDataUrl(file, 1000, 0.82);
        setFormData((prev) => ({
          ...prev,
          idPoorFile: dataUrl,
          idPoorFileName: file.name
        }));
        showToast('បានបញ្ចូលរូបភាពបណ្ណក្រីក្ររួចរាល់!', 'success');
      }
    } catch (err) {
      showToast(err.message || 'មិនអាចបញ្ចូលឯកសារបណ្ណក្រីក្របានទេ!', 'error');
    }
    e.target.value = '';
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.nameKh) {
      showToast('សូមបញ្ចូលឈ្មោះសិស្សជាភាសាខ្មែរ!', 'error');
      return;
    }

    const matchedClass = classList.find((c) => c.id === formData.classId);
    const finalData = {
      ...formData,
      birthPlace: formData.pob || '',
      village: formData.address || formData.village || 'ភូមិបុស្សធំ',
      isPoor: Boolean(formData.isPoor || formData.idPoorType),
      className: matchedClass ? matchedClass.name : formData.className
    };

    if (editingStudent) {
      updateStudent(editingStudent.id, finalData);
      setEditingStudent(null);
    } else {
      addStudent(finalData);
      setIsAddModalOpen(false);
    }
  };

  return (
    <div className="page-content">
      {/* Control Bar (Hidden on mobile by default, toggled via Search icon in Header) */}
      {(!isMobile || showMobileSearch) && (
        <div className="control-bar mobile-red-banner no-print">
          {/* Mobile Expandable Search Panel (Full Width) */}
          {showMobileSearch && (
          <div className="mobile-expandable-search-panel">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              className="mobile-search-input"
              placeholder="ស្វែងរកឈ្មោះ អត្តលេខ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              autoFocus
            />
            {searchTerm && (
              <button
                type="button"
                className="mobile-search-clear"
                onClick={() => setSearchTerm('')}
                title="សម្អាត"
              >
                <X size={15} />
              </button>
            )}
          </div>
        )}

        <div className="control-bar-left">
          {/* Desktop Search Box (visible on desktop) */}
          <div className="search-box-wrapper desktop-search-box">
            <Search className="search-icon" size={16} />
            <input
              type="text"
              className="search-input"
              placeholder="ស្វែងរកឈ្មោះ អត្តលេខ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Filters & Actions (Hidden inside Search toggle on mobile; Always visible inline on desktop) */}
          <div className={`filter-group-collapsible student-filters-bar ${showMobileSearch ? 'expanded' : ''}`}>
            <select
              className="filter-select"
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
            >
              {!isTeacherScoped && (
                <option value="all">គ្រប់កម្រិតថ្នាក់ (ទី១-ទី៦)</option>
              )}
              {classList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.room})
                </option>
              ))}
            </select>

            <select
              className="filter-select"
              value={selectedGender}
              onChange={(e) => setSelectedGender(e.target.value)}
            >
              <option value="all">ភេទទាំងអស់</option>
              <option value="ប្រុស">ប្រុស</option>
              <option value="ស្រី">ស្រី</option>
            </select>

            {(hasActiveFilter || searchTerm) && (
              <button
                type="button"
                className="btn-clear-filters"
                onClick={() => {
                  setSelectedClass('all');
                  setSelectedGender('all');
                  setSearchTerm('');
                }}
                title="សម្អាតការស្វែងរក និងតម្រង"
              >
                <RotateCcw size={13} />
                <span>សម្អាតការស្វែងរក និងតម្រង</span>
              </button>
            )}
          </div>
        </div>

        <div className="control-bar-right desktop-only">
          <button
            className="btn-action-primary"
            style={{ backgroundColor: '#107c41', display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => setIsImportModalOpen(true)}
            title="នាំចូលទិន្នន័យសិស្សពី Excel (MoEYS / PLP)"
          >
            <FileSpreadsheet size={18} />
            <span>នាំចូលពី Excel</span>
          </button>

          <button
            className="btn-action-primary"
            style={{ backgroundColor: 'var(--sidebar-bg-dark, #0a1d37)', display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => setActiveTab('reports')}
            title="ទៅកាន់របាយការណ៍ជីវប្រវត្តិសង្ខេបរបស់សិស្ស"
          >
            <FileText size={16} />
            <span>📋 ជីវប្រវត្តិសង្ខេប</span>
          </button>

          <button className="btn-action-primary" onClick={handleOpenAdd} title="ចុះឈ្មោះសិស្សថ្មី">
            <UserPlus size={18} />
            <span>ចុះឈ្មោះសិស្សថ្មី</span>
          </button>
        </div>
        </div>
      )}

      {/* Vivid Summary Card (សិស្សានុសិស្សសរុប) */}
      {(() => {
        const totalCount = filteredStudents.length;
        const femaleCount = filteredStudents.filter((s) => s.gender === 'ស្រី').length;
        const maleCount = totalCount - femaleCount;
        const femalePct = totalCount > 0 ? Math.round((femaleCount / totalCount) * 100) : 0;
        return (
          <div
            className="no-print"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '14px 16px',
              marginBottom: '12px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 55%, #0284c7 100%)',
              color: '#ffffff',
              boxShadow: '0 8px 20px rgba(37, 99, 235, 0.28)'
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'rgba(255, 255, 255, 0.92)' }}>
                សិស្សានុសិស្សសរុប
              </span>
              <span style={{ fontSize: '24px', fontWeight: 800, lineHeight: 1.15, color: '#ffffff' }}>
                {totalCount} <span style={{ fontSize: '15px', fontWeight: 600 }}>នាក់</span>
              </span>
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255, 255, 255, 0.92)' }}>
                សិស្សស្រី៖ {femaleCount} នាក់ ({femalePct}%) · ប្រុស៖ {maleCount} នាក់
              </span>
            </div>
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '12px',
                background: 'rgba(255, 255, 255, 0.2)',
                border: '1px solid rgba(255, 255, 255, 0.28)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <GraduationCap size={24} color="#ffffff" />
            </div>
          </div>
        );
      })()}

      {/* Desktop Table View */}
      <div className="desktop-table-container">
        <div className="table-card">
          <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: '40px', textAlign: 'center' }}>
                <input
                  type="checkbox"
                  checked={
                    filteredStudents.length > 0 &&
                    selectedStudentIds.length === filteredStudents.length
                  }
                  onChange={(e) => {
                    if (e.target.checked) setSelectedStudentIds(filteredStudents.map((s) => s.id));
                    else setSelectedStudentIds([]);
                  }}
                  style={{ cursor: 'pointer' }}
                />
              </th>
              <th>អត្តលេខសិស្ស</th>
              <th>សិស្សានុសិស្ស</th>
              <th>ភេទ</th>
              <th>ថ្ងៃខែឆ្នាំកំណើត</th>
              <th>ថ្នាក់រៀន</th>
              <th>អាណាព្យាបាល</th>
              <th>លេខទូរស័ព្ទ</th>
              <th style={{ textAlign: 'center' }}>សកម្មភាព</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '36px', color: '#999' }}>
                  មិនមានទិន្នន័យសិស្សស្របតាមការស្វែងរកទេ
                </td>
              </tr>
            ) : (
              filteredStudents.map((st) => {
                const isSelected = selectedStudentIds.includes(st.id);
                const theme = getStudentCardTheme(st);
                return (
                  <tr key={st.id} style={{ backgroundColor: isSelected ? '#f5f8ff' : undefined }}>
                    <td style={{ textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {
                          setSelectedStudentIds((prev) =>
                            prev.includes(st.id) ? prev.filter((id) => id !== st.id) : [...prev, st.id]
                          );
                        }}
                        style={{ cursor: 'pointer' }}
                      />
                    </td>

                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#1976d2' }}>
                      {st.id}
                    </td>

                    <td onClick={() => setViewingStudent(st)} style={{ cursor: 'pointer' }}>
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
                          <span className="person-khmer-name" style={{ color: theme.accent }}>{st.nameKh}</span>
                          <span className="person-latin-name">{st.nameEn || 'Student'}</span>
                        </div>
                      </div>
                    </td>

                    <td>{st.gender}</td>
                    <td>{st.dob}</td>
                    <td>
                      <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#475569' }}>
                        {formatKhmerClassLabel(st.className)}
                      </span>
                    </td>
                    <td>{st.fatherName || st.motherName || 'អាណាព្យាបាល'}</td>
                    <td>{st.guardianPhone || '-'}</td>

                    <td>
                      <div className="cell-actions" style={{ justifyContent: 'center' }}>
                        <button
                          className="btn-icon-edit"
                          title="កែប្រែ"
                          onClick={() => handleOpenEdit(st)}
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          className="btn-icon-delete"
                          title="លុប"
                          onClick={() => {
                            if (window.confirm(`តើលោកនាយកពិតជាចង់លុបសិស្ស "${st.nameKh}" មែនទេ?`)) {
                              deleteStudent(st.id);
                            }
                          }}
                        >
                          <Trash2 size={15} />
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

      {/* Mobile Contacts-Style List */}
      <div className="mobile-roster-list contacts-style no-print">
        {filteredStudents.length === 0 ? (
          <div className="mobile-roster-empty">
            មិនមានទិន្នន័យសិស្សស្របតាមការស្វែងរកទេ
          </div>
        ) : (
          filteredStudents.map((st) => {
            const theme = getStudentCardTheme(st);
            const hasSpecialStatus = Boolean(st.idPoorType || st.isPoor || st.isOrphan || st.isDisability);
            return (
              <div
                key={st.id}
                className="mobile-roster-card"
                onClick={() => setViewingStudent(st)}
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
                    {hasSpecialStatus && (
                      <span
                        className="mobile-contact-pill"
                        style={{ background: '#fffbeb', color: '#b45309' }}
                      >
                        {st.idPoorType || (st.isPoor ? 'ក្រីក្រ' : st.isOrphan ? 'កំព្រា' : 'ពិការ')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Student Modal */}
      {(isAddModalOpen || editingStudent) && (
        <div className="modal-overlay" onClick={() => { setIsAddModalOpen(false); setEditingStudent(null); }}>
          <div className="modal-content modal-content-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <GraduationCap size={20} color="var(--primary-red, #82101e)" />
                <span>{editingStudent ? 'កែប្រែព័ត៌មានសិស្ស' : 'ចុះឈ្មោះសិស្សថ្មី'}</span>
              </div>
              <button className="btn-close-modal" onClick={() => { setIsAddModalOpen(false); setEditingStudent(null); }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {/* Student Photo Upload (3:3 Portrait Card with Curved Bottom-Left Cutout) */}
                <div
                  style={{
                    width: '100%',
                    maxWidth: '380px',
                    aspectRatio: '1 / 1',
                    margin: '0 auto 6px',
                    borderRadius: '20px',
                    overflow: 'hidden',
                    position: 'relative',
                    background: formData.photo
                      ? '#475569'
                      : (formData.gender === 'ស្រី'
                        ? 'linear-gradient(135deg, #f472b6 0%, #db2777 100%)'
                        : 'linear-gradient(135deg, #64748b 0%, #334155 100%)'),
                    flexShrink: 0
                  }}
                >
                  <label
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '100%',
                      height: '100%',
                      cursor: 'pointer',
                      color: '#ffffff'
                    }}
                    title="ចុចដើម្បីបញ្ចូល ឬប្តូររូបថតសិស្ស"
                  >
                    {formData.photo ? (
                      <img
                        src={formData.photo}
                        alt="រូបថតសិស្ស"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center', display: 'block' }}
                      />
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', textAlign: 'center', padding: '12px' }}>
                        <div
                          style={{
                            width: '64px',
                            height: '64px',
                            borderRadius: '50%',
                            backgroundColor: 'rgba(255, 255, 255, 0.2)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '28px',
                            fontWeight: 800
                          }}
                        >
                          {(formData.nameKh || 'ស').charAt(0)}
                        </div>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 700, backgroundColor: 'rgba(15, 23, 42, 0.45)', padding: '5px 12px', borderRadius: '999px' }}>
                          <Camera size={14} />
                          <span>បញ្ចូលរូបថតសិស្ស</span>
                        </div>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleStudentPhotoUpload}
                    />
                    {/* Curved white bottom-left cutout matching mockup */}
                    <svg
                      viewBox="0 0 300 72"
                      preserveAspectRatio="none"
                      style={{
                        position: 'absolute',
                        bottom: '-1px',
                        left: '-1px',
                        width: 'calc(100% + 2px)',
                        height: '58px',
                        pointerEvents: 'none',
                        zIndex: 1
                      }}
                    >
                      <path
                        d="M 0 22 L 58 22 C 95 22, 112 72, 165 72 L 0 72 Z"
                        fill="#ffffff"
                      />
                    </svg>
                    {formData.photo && (
                      <span
                        title="ប្តូររូបថត"
                        style={{
                          position: 'absolute',
                          top: '10px',
                          left: '12px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: 'transparent',
                          color: '#ffffff',
                          padding: '4px',
                          filter: 'drop-shadow(0 1px 3px rgba(0, 0, 0, 0.7))',
                          zIndex: 2
                        }}
                      >
                        <Camera size={20} />
                      </span>
                    )}
                  </label>
                  {formData.photo && (
                    <button
                      type="button"
                      title="លុបរូប"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setFormData((prev) => ({ ...prev, photo: '' }));
                      }}
                      style={{
                        position: 'absolute',
                        top: '10px',
                        right: '12px',
                        padding: '4px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        color: '#ffffff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        filter: 'drop-shadow(0 1px 3px rgba(0, 0, 0, 0.7))',
                        cursor: 'pointer',
                        zIndex: 2
                      }}
                    >
                      <Trash2 size={19} />
                    </button>
                  )}
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">គោត្តនាម និងនាម (ខ្មែរ) *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="ឧ. សុខ វិបុល"
                      value={formData.nameKh}
                      onChange={(e) => setFormData({ ...formData, nameKh: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">ឈ្មោះជាឡាតាំង</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="ឧ. Sok Vibol"
                      value={formData.nameEn}
                      onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">ភេទ</label>
                    <select
                      className="form-select"
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    >
                      <option value="ប្រុស">ប្រុស</option>
                      <option value="ស្រី">ស្រី</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>ថ្ងៃ/ខែ/ឆ្នាំកំណើត</span>
                      <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#1d4ed8', background: '#eff6ff', padding: '1px 7px', borderRadius: '6px' }}>
                        អាយុ៖ {getAgeDisplay(formData.dob)}
                      </span>
                    </label>
                    <input
                      type="date"
                      className="form-input"
                      value={formData.dob}
                      onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">ថ្នាក់រៀន *</label>
                    <select
                      className="form-select"
                      value={formData.classId}
                      onChange={(e) => {
                        const sel = classList.find((c) => c.id === e.target.value);
                        setFormData({
                          ...formData,
                          classId: e.target.value,
                          className: sel ? sel.name : formData.className
                        });
                      }}
                    >
                      {classList.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.room})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">ទីកន្លែងកំណើត</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.pob}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData((prev) => ({
                          ...prev,
                          pob: val,
                          ...(sameAsPob ? { address: val, village: val } : {})
                        }));
                      }}
                      placeholder="ភូមិ ឃុំ ស្រុក ខេត្ត"
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '8px', flexWrap: 'wrap' }}>
                    <label className="form-label" style={{ marginBottom: 0 }}>អាសយដ្ឋានសព្វថ្ងៃ</label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer', fontSize: '12px', fontWeight: 600, color: '#1d4ed8' }}>
                      <input
                        type="checkbox"
                        checked={sameAsPob}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setSameAsPob(checked);
                          if (checked) {
                            setFormData((prev) => ({ ...prev, address: prev.pob, village: prev.pob }));
                          }
                        }}
                      />
                      <span>យកតាមទីកន្លែងកំណើត</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.address}
                    onChange={(e) => {
                      if (sameAsPob) setSameAsPob(false);
                      setFormData({ ...formData, address: e.target.value, village: e.target.value });
                    }}
                    placeholder="ភូមិ ឃុំ ស្រុក ខេត្ត"
                  />
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">ឈ្មោះឪពុក</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.fatherName}
                      onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                      placeholder="ឧ. សុខ សុវណ្ណ"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">មុខរបរឪពុក</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.fatherJob}
                      onChange={(e) => setFormData({ ...formData, fatherJob: e.target.value })}
                      placeholder="ឧ. កសិករ"
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">ឈ្មោះម្តាយ</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.motherName}
                      onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
                      placeholder="ឧ. គង់ សារ៉េត"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">មុខរបរម្តាយ</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.motherJob}
                      onChange={(e) => setFormData({ ...formData, motherJob: e.target.value })}
                      placeholder="ឧ. មេផ្ទះ"
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">លេខទូរស័ព្ទអាណាព្យាបាល</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.guardianPhone}
                      onChange={(e) => setFormData({ ...formData, guardianPhone: e.target.value })}
                      placeholder="ឧ. 012 998 877"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">ស្ថានភាពសិក្សា</label>
                    <select
                      className="form-select"
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    >
                      <option value="active">កំពុងសិក្សា</option>
                      <option value="transferred">ផ្ទេរចេញទៅសាលាផ្សេង</option>
                      <option value="dropped">បោះបង់ការសិក្សា</option>
                    </select>
                  </div>
                </div>

                {/* Special Statuses (ក្រីក្រ / កំព្រា / ពិការ) & Notes (ផ្សេងៗ) */}
                <div
                  style={{
                    marginTop: '12px',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0'
                  }}
                >
                  <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#334155', marginBottom: '8px' }}>
                    ស្ថានភាពពិសេស (សម្រាប់របាយការណ៍ជីវប្រវត្តិ)
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginBottom: '10px' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: '#b91c1c' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(formData.isPoor)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setFormData((prev) => ({
                            ...prev,
                            isPoor: checked,
                            ...(checked ? {} : { idPoorType: '', idPoorExpiry: '', idPoorFile: '', idPoorFileName: '' })
                          }));
                        }}
                      />
                      <span>ក្រីក្រ</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: '#b45309' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(formData.isOrphan)}
                        onChange={(e) => setFormData({ ...formData, isOrphan: e.target.checked })}
                      />
                      <span>កំព្រា</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: '#4338ca' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(formData.isDisability)}
                        onChange={(e) => setFormData({ ...formData, isDisability: e.target.checked })}
                      />
                      <span>ពិការ</span>
                    </label>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">ផ្សេងៗ (សេចក្តីផ្សេងៗ)</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.note}
                      onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                      placeholder="បញ្ចូលកំណត់សម្គាល់បន្ថែម..."
                    />
                  </div>
                </div>

                {/* IDPoor Card Section (បណ្ណក្រីក្រ) — Shown only when ក្រីក្រ is checked */}
                {formData.isPoor && (
                  <div
                    style={{
                      marginTop: '12px',
                      padding: '14px',
                      borderRadius: '10px',
                      backgroundColor: '#fffbeb',
                      border: '1px solid #fde68a'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 800, color: '#92400e', marginBottom: '10px' }}>
                      <CreditCard size={15} />
                      <span>ព័ត៌មានបណ្ណក្រីក្រ (IDPoor)</span>
                    </div>
                    <div className="form-grid-2">
                      <div className="form-group">
                        <label className="form-label">កម្រិតបណ្ណក្រីក្រ</label>
                        <select
                          className="form-select"
                          value={formData.idPoorType}
                          onChange={(e) => setFormData({ ...formData, idPoorType: e.target.value })}
                        >
                          <option value="">គ្មានបណ្ណក្រីក្រ</option>
                          <option value="ក្រ១">ក្រ១ (បណ្ណក្រីក្រកម្រិត ១)</option>
                          <option value="ក្រ២">ក្រ២ (បណ្ណក្រីក្រកម្រិត ២)</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">ថ្ងៃផុតកំណត់បណ្ណ</label>
                        <input
                          type="date"
                          className="form-input"
                          value={formData.idPoorExpiry}
                          onChange={(e) => setFormData({ ...formData, idPoorExpiry: e.target.value })}
                        />
                      </div>
                    </div>

                    <div style={{ marginTop: '6px' }}>
                      <label className="form-label">រូបភាពបណ្ណ ឬ ឯកសារ PDF</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            backgroundColor: '#b45309',
                            color: '#ffffff',
                            padding: '7px 12px',
                            borderRadius: '7px',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          <Upload size={14} />
                          <span>{formData.idPoorFile ? 'ប្តូររូបបណ្ណ / PDF' : 'បញ្ចូលរូបបណ្ណ ឬ PDF'}</span>
                          <input
                            type="file"
                            accept="image/*,.pdf,application/pdf"
                            style={{ display: 'none' }}
                            onChange={handleIdPoorFileUpload}
                          />
                        </label>

                        {formData.idPoorFile && (
                          <>
                            <a
                              href={formData.idPoorFile}
                              target="_blank"
                              rel="noreferrer"
                              download={formData.idPoorFileName || 'idpoor-card'}
                              style={{
                                fontSize: '12px',
                                fontWeight: 700,
                                color: '#1d4ed8',
                                textDecoration: 'underline'
                              }}
                            >
                              {formData.idPoorFileName || 'មើល / ទាញយកឯកសារ'}
                            </a>
                            <button
                              type="button"
                              onClick={() => setFormData((prev) => ({ ...prev, idPoorFile: '', idPoorFileName: '' }))}
                              style={{
                                padding: '5px 9px',
                                borderRadius: '6px',
                                border: '1px solid #fecaca',
                                backgroundColor: '#fef2f2',
                                color: '#dc2626',
                                fontSize: '11.5px',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              លុបឯកសារ
                            </button>
                          </>
                        )}
                      </div>

                      {formData.idPoorFile && formData.idPoorFile.startsWith('data:image/') && (
                        <div style={{ marginTop: '8px' }}>
                          <img
                            src={formData.idPoorFile}
                            alt="រូបបណ្ណក្រីក្រ"
                            style={{
                              maxHeight: '110px',
                              borderRadius: '8px',
                              border: '1px solid #fcd34d',
                              objectFit: 'contain'
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => { setIsAddModalOpen(false); setEditingStudent(null); }}
                >
                  បោះបង់
                </button>
                <button type="submit" className="btn-primary">
                  {editingStudent ? 'រក្សាទុកការកែប្រែ' : 'ចុះឈ្មោះសិស្ស'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Student Profile Modal */}
      {viewingStudent && (() => {
        const studentTheme = getStudentCardTheme(viewingStudent);
        const statusSummary = [
          (viewingStudent.idPoorType || viewingStudent.isPoor) ? (viewingStudent.idPoorType || 'ក្រីក្រ') : null,
          viewingStudent.isOrphan ? 'កំព្រា' : null,
          viewingStudent.isDisability ? 'ពិការ' : null
        ].filter(Boolean).join(' • ') || 'ធម្មតា';

        return (
          <ModernProfileModal
            isOpen={!!viewingStudent}
            onClose={() => setViewingStudent(null)}
            theme={studentTheme}
            headerIcon={<GraduationCap size={14} />}
            headerLabel="ជីវប្រវត្តិសង្ខេប"
            photo={viewingStudent.photo}
            nameKh={viewingStudent.nameKh}
            subtitle={`${viewingStudent.nameEn ? `${viewingStudent.nameEn} • ` : ''}ភេទ៖ ${viewingStudent.gender}`}
            badges={[
              { text: viewingStudent.className },
              { text: viewingStudent.id, mono: true }
            ]}
            rows={[
              { label: 'អត្តលេខសិស្ស៖', value: viewingStudent.id, accent: true, mono: true },
              {
                label: 'ថ្ងៃខែឆ្នាំកំណើត / អាយុ៖',
                value: `${viewingStudent.dob} (${getAgeDisplay(viewingStudent.dob)})`
              },
              {
                label: 'ទីកន្លែងកំណើត៖',
                value: viewingStudent.pob || viewingStudent.birthPlace || viewingStudent.village || 'ភូមិបុស្សធំ'
              },
              {
                label: 'អាសយដ្ឋានសព្វថ្ងៃ៖',
                value: viewingStudent.address || viewingStudent.village || 'ភូមិបុស្សធំ'
              },
              {
                label: 'ឪពុក និងមុខរបរ៖',
                value: `${viewingStudent.fatherName || '-'} (${viewingStudent.fatherJob || 'កសិករ'})`
              },
              {
                label: 'ម្តាយ និងមុខរបរ៖',
                value: `${viewingStudent.motherName || '-'} (${viewingStudent.motherJob || 'មេផ្ទះ'})`
              },
              {
                label: 'លេខទូរស័ព្ទអាណាព្យាបាល៖',
                render: () =>
                  viewingStudent.guardianPhone ? (
                    <a
                      href={`tel:${viewingStudent.guardianPhone}`}
                      style={{ color: studentTheme.accent, textDecoration: 'none', fontWeight: 700 }}
                    >
                      {viewingStudent.guardianPhone}
                    </a>
                  ) : (
                    '-'
                  )
              },
              { label: 'ស្ថានភាព (ក្រីក្រ / កំព្រា / ពិការ)៖', value: statusSummary },
              { label: 'ផ្សេងៗ៖', value: viewingStudent.note || '-' },
              {
                label: 'បណ្ណក្រីក្រ (IDPoor)៖',
                render: () => (
                  <div>
                    <span style={{ color: viewingStudent.idPoorType ? '#b45309' : '#64748b', fontWeight: 700 }}>
                      {viewingStudent.idPoorType
                        ? `${viewingStudent.idPoorType}${viewingStudent.idPoorExpiry ? ` • ផុតកំណត់ ${viewingStudent.idPoorExpiry}` : ''}`
                        : 'គ្មាន'}
                    </span>
                    {viewingStudent.idPoorFile && (
                      <div>
                        <a
                          href={viewingStudent.idPoorFile}
                          target="_blank"
                          rel="noreferrer"
                          download={viewingStudent.idPoorFileName || 'idpoor-card'}
                          style={{ fontSize: '12px', color: studentTheme.accent, fontWeight: 700, textDecoration: 'underline' }}
                        >
                          មើល / ទាញយកបណ្ណ
                        </a>
                      </div>
                    )}
                  </div>
                )
              }
            ]}
            onEdit={() => {
              const target = viewingStudent;
              setViewingStudent(null);
              handleOpenEdit(target);
            }}
            onDelete={() => {
              const target = viewingStudent;
              setViewingStudent(null);
              if (window.confirm(`តើលោកនាយកពិតជាចង់លុបសិស្ស "${target.nameKh}" មែនទេ?`)) {
                deleteStudent(target.id);
              }
            }}
          />
        );
      })()}

      {/* Student Import from Excel Modal */}
      <StudentImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        defaultClassId={selectedClass !== 'all' ? selectedClass : null}
      />
    </div>
  );
};

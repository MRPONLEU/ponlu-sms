import React, { useState } from 'react';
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

  const hasActiveFilter = selectedClass !== 'all' || selectedGender !== 'all';

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [viewingStudent, setViewingStudent] = useState(null);
  const [activeMobileStudent, setActiveMobileStudent] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    nameKh: '',
    nameEn: '',
    gender: 'ប្រុស',
    dob: '2016-01-01',
    classId: classList[0]?.id || 'CLS-G1A',
    className: classList[0]?.name || 'ថ្នាក់ទី១ក',
    fatherName: '',
    fatherJob: '',
    motherName: '',
    motherJob: '',
    guardianPhone: '',
    village: 'ភូមិបុស្សធំ',
    status: 'active',
    photo: '',
    idPoorType: '',
    idPoorExpiry: '',
    idPoorFile: '',
    idPoorFileName: ''
  });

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
    setFormData({
      nameKh: '',
      nameEn: '',
      gender: 'ប្រុស',
      dob: '2016-01-01',
      classId: classList[0]?.id || 'CLS-G1A',
      className: classList[0]?.name || 'ថ្នាក់ទី១ក',
      fatherName: '',
      fatherJob: 'កសិករ',
      motherName: '',
      motherJob: 'មេផ្ទះ',
      guardianPhone: '',
      village: 'ភូមិបុស្សធំ',
      status: 'active',
      photo: '',
      idPoorType: '',
      idPoorExpiry: '',
      idPoorFile: '',
      idPoorFileName: ''
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (st) => {
    setEditingStudent(st);
    setFormData({
      nameKh: st.nameKh,
      nameEn: st.nameEn || '',
      gender: st.gender,
      dob: st.dob,
      classId: st.classId,
      className: st.className,
      fatherName: st.fatherName || '',
      fatherJob: st.fatherJob || '',
      motherName: st.motherName || '',
      motherJob: st.motherJob || '',
      guardianPhone: st.guardianPhone || '',
      village: st.village || 'ភូមិបុស្សធំ',
      status: st.status || 'active',
      photo: st.photo || '',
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
      {/* Control Bar */}
      <div className="control-bar mobile-red-banner no-print">
        {/* Top Header Row on Mobile: Title on Left, Action Icons on Right */}
        <div className="mobile-banner-top-row">
          <div className="mobile-bar-title">គ្រប់គ្រងសិស្ស</div>

          {/* Mobile Action Icons Group (Search & Filter Icon, Add Icon) */}
          <div className="mobile-action-icons-group">
            {/* Search & Filter Toggle Icon */}
            <button
              type="button"
              className={`mobile-circle-btn ${showMobileSearch || searchTerm || hasActiveFilter ? 'active' : ''}`}
              onClick={() => setShowMobileSearch(!showMobileSearch)}
              title="ស្វែងរក និងត្រងទិន្នន័យសិស្ស"
              aria-label="ស្វែងរក និងត្រងទិន្នន័យសិស្ស"
            >
              <Search size={17} strokeWidth={2.2} />
              {(searchTerm || hasActiveFilter) && <span className="filter-badge-dot"></span>}
            </button>

            {/* Import Excel Icon */}
            <button
              type="button"
              className="mobile-circle-btn import-excel-btn"
              onClick={() => setIsImportModalOpen(true)}
              title="នាំចូលសិស្សពី Excel (MoEYS / PLP)"
              aria-label="នាំចូលសិស្សពី Excel"
              style={{ backgroundColor: '#107c41', color: '#ffffff' }}
            >
              <FileSpreadsheet size={18} strokeWidth={2.2} />
            </button>

            {/* Add Student Icon */}
            <button
              type="button"
              className="mobile-circle-btn add-btn"
              onClick={handleOpenAdd}
              title="ចុះឈ្មោះសិស្សថ្មី"
              aria-label="ចុះឈ្មោះសិស្សថ្មី"
            >
              <UserPlus size={19} strokeWidth={2.2} />
            </button>
          </div>
        </div>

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

                    <td>
                      <div className="cell-person-info">
                        <div
                          className="avatar-person"
                          style={{
                            backgroundColor: st.gender === 'ស្រី' ? '#f06292' : '#64b5f6',
                            color: '#ffffff',
                            overflow: 'hidden'
                          }}
                        >
                          {st.photo ? (
                            <img src={st.photo} alt={st.nameKh} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            st.nameKh.charAt(0)
                          )}
                        </div>
                        <div className="person-names">
                          <span className="person-khmer-name">{st.nameKh}</span>
                          <span className="person-latin-name">{st.nameEn || 'Student'}</span>
                        </div>
                      </div>
                    </td>

                    <td>{st.gender}</td>
                    <td>{st.dob}</td>
                    <td>
                      <span style={{ fontWeight: 600, color: 'var(--primary-red, #82101e)' }}>{st.className}</span>
                    </td>
                    <td>{st.fatherName || st.motherName || 'អាណាព្យាបាល'}</td>
                    <td>{st.guardianPhone || '-'}</td>

                    <td>
                      <div className="cell-actions" style={{ justifyContent: 'center' }}>
                        <button
                          className="btn-icon-view"
                          title="មើលប្រវត្តិរូបសិស្ស"
                          onClick={() => setViewingStudent(st)}
                        >
                          <Eye size={15} />
                        </button>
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

      {/* Mobile Roster List (Circle Avatar + Name + 3-dots Menu Button) */}
      <div className="mobile-roster-list no-print">
        {filteredStudents.length === 0 ? (
          <div className="mobile-roster-empty">
            មិនមានទិន្នន័យសិស្សស្របតាមការស្វែងរកទេ
          </div>
        ) : (
          filteredStudents.map((st) => (
            <div
              key={st.id}
              className="mobile-roster-card"
              onClick={() => setActiveMobileStudent(st)}
            >
              {/* Circle Avatar (អក្សរតំណាង ឬ រូបថតនៅក្នុងរង្វង់) */}
              <div
                className="mobile-roster-avatar"
                style={{ backgroundColor: st.gender === 'ស្រី' ? '#ec4899' : '#3b82f6' }}
              >
                {st.photo ? (
                  <img src={st.photo} alt={st.nameKh} className="avatar-img-circle" />
                ) : (
                  <span>{st.nameKh.charAt(0)}</span>
                )}
              </div>

              {/* Name (ឈ្មោះ) */}
              <div className="mobile-roster-info">
                <span className="mobile-roster-name-kh">{st.nameKh}</span>
                <span className="mobile-roster-name-sub">
                  {st.nameEn || 'Student'} • {st.className} ({st.gender})
                </span>
              </div>

              {/* 3-dots button (សញ្ញាចំណុច ៣ នៅខាងចុងខាងស្ដាំ) */}
              <button
                className="mobile-roster-dots-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveMobileStudent(st);
                }}
                aria-label="បង្ហាញព័ត៌មានផ្សេងៗ"
                title="បង្ហាញព័ត៌មានផ្សេងៗ"
              >
                <MoreVertical size={20} />
              </button>
            </div>
          ))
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
                {/* Student Photo Upload */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    marginBottom: '14px',
                    flexWrap: 'wrap'
                  }}
                >
                  <div
                    style={{
                      width: '64px',
                      height: '64px',
                      borderRadius: '12px',
                      backgroundColor: formData.gender === 'ស្រី' ? '#f06292' : '#64b5f6',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '24px',
                      fontWeight: 800,
                      overflow: 'hidden',
                      flexShrink: 0,
                      border: '2px solid #ffffff',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
                    }}
                  >
                    {formData.photo ? (
                      <img src={formData.photo} alt="រូបថតសិស្ស" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      (formData.nameKh || 'ស').charAt(0)
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: '180px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b', marginBottom: '4px' }}>
                      រូបថតសិស្ស
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          backgroundColor: '#1d4ed8',
                          color: '#ffffff',
                          padding: '6px 12px',
                          borderRadius: '7px',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        <Camera size={14} />
                        <span>{formData.photo ? 'ប្តូររូបថត' : 'បញ្ចូលរូបថតសិស្ស'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={handleStudentPhotoUpload}
                        />
                      </label>
                      {formData.photo && (
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, photo: '' }))}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '7px',
                            border: '1px solid #fecaca',
                            backgroundColor: '#fef2f2',
                            color: '#dc2626',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          លុបរូប
                        </button>
                      )}
                    </div>
                  </div>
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
                    <label className="form-label">ថ្ងៃខែឆ្នាំកំណើត</label>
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
                    <label className="form-label">ទីកន្លែងកំណើត / ភូមិ</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.village}
                      onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                      placeholder="ភូមិបុស្សធំ"
                    />
                  </div>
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

                {/* IDPoor Card Section (បណ្ណក្រីក្រ) */}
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
      {viewingStudent && (
        <div className="modal-overlay" onClick={() => setViewingStudent(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <GraduationCap size={20} color="var(--primary-red, #82101e)" />
                <span>ជីវប្រវត្តិសង្ខេបសិស្ស (សាលាបឋមសិក្សាបុស្សធំ)</span>
              </div>
              <button className="btn-close-modal" onClick={() => setViewingStudent(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', paddingBottom: '16px', borderBottom: '1px solid #eee' }}>
                <div
                  className="avatar-person"
                  style={{
                    width: '64px',
                    height: '64px',
                    fontSize: '24px',
                    backgroundColor: viewingStudent.gender === 'ស្រី' ? '#f06292' : '#64b5f6',
                    color: '#fff',
                    overflow: 'hidden'
                  }}
                >
                  {viewingStudent.photo ? (
                    <img src={viewingStudent.photo} alt={viewingStudent.nameKh} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    viewingStudent.nameKh.charAt(0)
                  )}
                </div>
                <div>
                  <h3 style={{ fontSize: '19px', fontWeight: 800 }}>{viewingStudent.nameKh}</h3>
                  <div style={{ fontSize: '13px', color: '#666' }}>{viewingStudent.nameEn} • ភេទ៖ {viewingStudent.gender}</div>
                  <div style={{ fontSize: '13px', color: 'var(--primary-red, #82101e)', fontWeight: 700, marginTop: '2px' }}>
                    {viewingStudent.className}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', paddingTop: '10px' }}>
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>អត្តលេខសិស្ស</span>
                  <div style={{ fontWeight: 700, fontFamily: 'monospace', color: '#1976d2' }}>{viewingStudent.id}</div>
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>ថ្ងៃខែឆ្នាំកំណើត</span>
                  <div style={{ fontWeight: 700 }}>{viewingStudent.dob}</div>
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>ឪពុក</span>
                  <div style={{ fontWeight: 700 }}>{viewingStudent.fatherName || '-'} ({viewingStudent.fatherJob || 'កសិករ'})</div>
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>ម្តាយ</span>
                  <div style={{ fontWeight: 700 }}>{viewingStudent.motherName || '-'} ({viewingStudent.motherJob || 'មេផ្ទះ'})</div>
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>លេខទូរស័ព្ទអាណាព្យាបាល</span>
                  <div style={{ fontWeight: 700 }}>{viewingStudent.guardianPhone || '-'}</div>
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>អាសយដ្ឋាន</span>
                  <div style={{ fontWeight: 700 }}>{viewingStudent.village || 'ភូមិបុស្សធំ'}</div>
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>បណ្ណក្រីក្រ (IDPoor)</span>
                  <div style={{ fontWeight: 700, color: viewingStudent.idPoorType ? '#b45309' : '#64748b' }}>
                    {viewingStudent.idPoorType
                      ? `${viewingStudent.idPoorType}${viewingStudent.idPoorExpiry ? ` • ផុតកំណត់ ${viewingStudent.idPoorExpiry}` : ''}`
                      : 'គ្មាន'}
                  </div>
                  {viewingStudent.idPoorFile && (
                    <a
                      href={viewingStudent.idPoorFile}
                      target="_blank"
                      rel="noreferrer"
                      download={viewingStudent.idPoorFileName || 'idpoor-card'}
                      style={{ fontSize: '12px', color: '#1d4ed8', fontWeight: 700, textDecoration: 'underline' }}
                    >
                      មើល / ទាញយកបណ្ណ
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="btn-action-print"
                onClick={() => window.print()}
              >
                <Printer size={16} /> បោះពុម្ពប័ណ្ណសិស្ស
              </button>
              <button className="btn-primary" onClick={() => setViewingStudent(null)}>
                បិទ
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Mobile Student Details Sheet Modal (Toggled by 3-dots button) */}
      {activeMobileStudent && (
        <div className="modal-overlay no-print" onClick={() => setActiveMobileStudent(null)}>
          <div className="mobile-sheet-content" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-sheet-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  className="mobile-roster-avatar-lg"
                  style={{ backgroundColor: activeMobileStudent.gender === 'ស្រី' ? '#ec4899' : '#3b82f6' }}
                >
                  {activeMobileStudent.photo ? (
                    <img src={activeMobileStudent.photo} alt={activeMobileStudent.nameKh} className="avatar-img-circle" />
                  ) : (
                    <span>{activeMobileStudent.nameKh.charAt(0)}</span>
                  )}
                </div>
                <div>
                  <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#1e293b' }}>
                    {activeMobileStudent.nameKh}
                  </h3>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    {activeMobileStudent.nameEn || 'Student'} • {activeMobileStudent.className}
                  </span>
                </div>
              </div>
              <button className="btn-close-modal" onClick={() => setActiveMobileStudent(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="mobile-sheet-body">
              <div className="mobile-detail-grid">
                <div className="mobile-detail-cell">
                  <span className="mobile-detail-label">អត្តលេខសិស្ស</span>
                  <span className="mobile-detail-val" style={{ fontFamily: 'monospace', color: '#1976d2' }}>
                    {activeMobileStudent.id}
                  </span>
                </div>
                <div className="mobile-detail-cell">
                  <span className="mobile-detail-label">ភេទ</span>
                  <span className="mobile-detail-val">{activeMobileStudent.gender}</span>
                </div>
                <div className="mobile-detail-cell">
                  <span className="mobile-detail-label">ថ្ងៃខែឆ្នាំកំណើត</span>
                  <span className="mobile-detail-val">{activeMobileStudent.dob || '-'}</span>
                </div>
                <div className="mobile-detail-cell">
                  <span className="mobile-detail-label">ថ្នាក់រៀន</span>
                  <span className="mobile-detail-val" style={{ fontWeight: 700, color: 'var(--primary-red)' }}>
                    {activeMobileStudent.className}
                  </span>
                </div>
                <div className="mobile-detail-cell">
                  <span className="mobile-detail-label">អាណាព្យាបាល</span>
                  <span className="mobile-detail-val">
                    {activeMobileStudent.fatherName || activeMobileStudent.motherName || 'អាណាព្យាបាល'}
                  </span>
                </div>
                <div className="mobile-detail-cell">
                  <span className="mobile-detail-label">លេខទូរស័ព្ទ</span>
                  {activeMobileStudent.guardianPhone && activeMobileStudent.guardianPhone !== '-' ? (
                    <a
                      href={`tel:${activeMobileStudent.guardianPhone}`}
                      className="mobile-phone-link"
                    >
                      <Phone size={14} />
                      <span>{activeMobileStudent.guardianPhone}</span>
                    </a>
                  ) : (
                    <span className="mobile-detail-val">-</span>
                  )}
                </div>
                <div className="mobile-detail-cell" style={{ gridColumn: 'span 2' }}>
                  <span className="mobile-detail-label">ទីកន្លែងកំណើត / អាសយដ្ឋាន</span>
                  <span className="mobile-detail-val">
                    {activeMobileStudent.pob || activeMobileStudent.address || 'ភូមិបុស្សធំ ឃុំបុស្សខ្នុរ ស្រុកចំការលើ ខេត្តកំពង់ចាម'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mobile-sheet-actions">
              <button
                className="btn-action-primary"
                onClick={() => {
                  const target = activeMobileStudent;
                  setActiveMobileStudent(null);
                  handleOpenEdit(target);
                }}
              >
                <Edit2 size={16} />
                <span>កែប្រែព័ត៌មាន</span>
              </button>

              <button
                className="btn-action-primary"
                style={{ backgroundColor: '#1976d2' }}
                onClick={() => {
                  const target = activeMobileStudent;
                  setActiveMobileStudent(null);
                  setViewingStudent(target);
                }}
              >
                <Eye size={16} />
                <span>មើលជីវប្រវត្តិ</span>
              </button>

              <button
                className="btn-action-primary"
                style={{ backgroundColor: '#c62828' }}
                onClick={() => {
                  const target = activeMobileStudent;
                  setActiveMobileStudent(null);
                  if (window.confirm(`តើលោកនាយកពិតជាចង់លុបសិស្ស "${target.nameKh}" មែនទេ?`)) {
                    deleteStudent(target.id);
                  }
                }}
              >
                <Trash2 size={16} />
                <span>លុប</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Import from Excel Modal */}
      <StudentImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        defaultClassId={selectedClass !== 'all' ? selectedClass : null}
      />
    </div>
  );
};

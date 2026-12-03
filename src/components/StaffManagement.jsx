import React, { useState } from 'react';
import { useSchool } from '../context/SchoolContext';
import {
  Search,
  Printer,
  List,
  Grid,
  Plus,
  UserPlus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  Camera,
  X,
  UserCheck,
  Phone,
  Mail,
  Award,
  BookOpen,
  MoreVertical,
  Filter,
  RotateCcw,
  Send,
  Upload
} from 'lucide-react';
import { fetchTelegramRecentChats } from '../utils/telegramNotifier';

const compressImageToDataUrl = (file, maxDim = 400, quality = 0.82, asPng = false) =>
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
        resolve(asPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

export const StaffManagement = () => {
  const { staffList, addStaff, updateStaff, deleteStaff, showToast, schoolInfo } = useSchool();

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [positionFilter, setPositionFilter] = useState('all');
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'grid'
  const [selectedStaffIds, setSelectedStaffIds] = useState([]);

  const hasActiveFilter = statusFilter !== 'all' || positionFilter !== 'all';

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [viewingStaff, setViewingStaff] = useState(null);
  const [activeMobileStaff, setActiveMobileStaff] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showViewPassword, setShowViewPassword] = useState(false);
  const [tgChats, setTgChats] = useState([]);
  const [isFetchingTgChats, setIsFetchingTgChats] = useState(false);

  const handleFetchTelegramChats = async () => {
    setIsFetchingTgChats(true);
    const res = await fetchTelegramRecentChats(schoolInfo?.telegramBotToken);
    setIsFetchingTgChats(false);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    setTgChats(res.privateUsers || []);
    if (!res.privateUsers || res.privateUsers.length === 0) {
      showToast('មិនទាន់មានបុគ្គលិកចុច /start លើ Bot សាលានៅឡើយទេ!', 'info');
    } else {
      showToast(`រកឃើញគណនី Telegram ចំនួន ${res.privateUsers.length} នាក់!`, 'success');
    }
  };

  // Form state
  const [formData, setFormData] = useState({
    nameKh: '',
    nameEn: '',
    gender: 'ប្រុស',
    position: 'គ្រូបង្រៀន',
    phone: '',
    status: 'active',
    education: 'គរុកោសល្យបឋម (12+2)',
    assignedClass: 'ថ្នាក់ទី១ក',
    joinDate: new Date().toISOString().split('T')[0],
    username: '',
    password: '',
    telegramChatId: '',
    photo: '',
    signature: ''
  });

  // Filter staff list
  const filteredStaff = staffList.filter((staff) => {
    const matchesSearch =
      staff.nameKh.toLowerCase().includes(searchTerm.toLowerCase()) ||
      staff.nameEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      staff.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      staff.phone.includes(searchTerm);

    const matchesStatus =
      statusFilter === 'all' || staff.status === statusFilter;

    const matchesPosition =
      positionFilter === 'all' || staff.position.includes(positionFilter);

    return matchesSearch && matchesStatus && matchesPosition;
  });

  // Checkbox selection
  const toggleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedStaffIds(filteredStaff.map((s) => s.id));
    } else {
      setSelectedStaffIds([]);
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedStaffIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Open Edit Modal
  const handleOpenEdit = (staff) => {
    setEditingStaff(staff);
    setShowPassword(false);
    setFormData({
      nameKh: staff.nameKh,
      nameEn: staff.nameEn,
      gender: staff.gender,
      position: staff.position,
      phone: staff.phone,
      status: staff.status,
      education: staff.education || 'គរុកោសល្យបឋម',
      assignedClass: staff.assignedClass || '-',
      joinDate: staff.joinDate || '',
      username: staff.username || '',
      password: staff.password || '',
      telegramChatId: staff.telegramChatId || '',
      photo: staff.photo || '',
      signature: staff.signature || ''
    });
  };

  const handleStaffPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 360, 0.82, false);
      setFormData((prev) => ({ ...prev, photo: dataUrl }));
      showToast('បានបញ្ចូលរូបថតគ្រូ/បុគ្គលិករួចរាល់!', 'success');
    } catch (err) {
      showToast(err.message || 'មិនអាចបញ្ចូលរូបថតបានទេ!', 'error');
    }
    e.target.value = '';
  };

  const handleStaffSignatureUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 420, 0.9, true);
      setFormData((prev) => ({ ...prev, signature: dataUrl }));
      showToast('បានបញ្ចូលហត្ថលេខាគ្រូ/បុគ្គលិករួចរាល់!', 'success');
    } catch (err) {
      showToast(err.message || 'មិនអាចបញ្ចូលហត្ថលេខាបានទេ!', 'error');
    }
    e.target.value = '';
  };

  // Submit form
  const handleSaveStaff = (e) => {
    e.preventDefault();
    if (!formData.nameKh) {
      showToast('សូមបញ្ចូលឈ្មោះបុគ្គលិកជាភាសាខ្មែរ!', 'error');
      return;
    }

    if (editingStaff) {
      updateStaff(editingStaff.id, formData);
      setEditingStaff(null);
    } else {
      addStaff(formData);
      setIsAddModalOpen(false);
    }

    // Reset form
    setShowPassword(false);
    setFormData({
      nameKh: '',
      nameEn: '',
      gender: 'ប្រុស',
      position: 'គ្រូបង្រៀន',
      phone: '',
      status: 'active',
      education: 'គរុកោសល្យបឋម (12+2)',
      assignedClass: 'ថ្នាក់ទី១ក',
      joinDate: new Date().toISOString().split('T')[0],
      username: '',
      password: '',
      telegramChatId: '',
      photo: '',
      signature: ''
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="page-content">
      {/* Control Bar (Search, Filters, Print, View, Add) */}
      <div className="control-bar mobile-red-banner no-print">
        {/* Top Header Row on Mobile: Title on Left, Action Icons on Right */}
        <div className="mobile-banner-top-row">
          <div className="mobile-bar-title">គ្រប់គ្រងបុគ្គលិក</div>

          {/* Mobile Action Icons Group (Search & Filter Icon, Add Icon) */}
          <div className="mobile-action-icons-group">
            {/* Search & Filter Toggle Icon */}
            <button
              type="button"
              className={`mobile-circle-btn ${showMobileSearch || searchTerm || hasActiveFilter ? 'active' : ''}`}
              onClick={() => setShowMobileSearch(!showMobileSearch)}
              title="ស្វែងរក និងត្រងទិន្នន័យបុគ្គលិក"
              aria-label="ស្វែងរក និងត្រងទិន្នន័យបុគ្គលិក"
            >
              <Search size={17} strokeWidth={2.2} />
              {(searchTerm || hasActiveFilter) && <span className="filter-badge-dot"></span>}
            </button>

            {/* Add Staff Icon */}
            <button
              type="button"
              className="mobile-circle-btn add-btn"
              onClick={() => {
                setEditingStaff(null);
                setIsAddModalOpen(true);
              }}
              title="បន្ថែមបុគ្គលិកថ្មី"
              aria-label="បន្ថែមបុគ្គលិកថ្មី"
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
              placeholder="ស្វែងរកឈ្មោះ តួនាទី..."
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
              placeholder="ស្វែងរកឈ្មោះ តួនាទី..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Filters & Print (Hidden on mobile by default, toggled together with Search; Always visible on desktop) */}
          <div className={`filter-group-collapsible ${showMobileSearch ? 'expanded' : ''}`}>
            {/* Status Dropdown */}
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">ស្ថានភាពទាំងអស់</option>
              <option value="active">កំពុងបម្រើការងារ</option>
              <option value="inactive">ឈប់បម្រើការងារ</option>
            </select>

            {/* Position Dropdown */}
            <select
              className="filter-select"
              value={positionFilter}
              onChange={(e) => setPositionFilter(e.target.value)}
            >
              <option value="all">ជ្រើសរើសតួនាទី</option>
              <option value="នាយក">នាយក / នាយករង</option>
              <option value="គ្រូបង្រៀន">គ្រូបង្រៀន</option>
              <option value="គណនេយ្យករ">គណនេយ្យករ</option>
              <option value="អ្នកគ្រប់គ្រង">អ្នកគ្រប់គ្រង</option>
              <option value="បណ្ណារក្ស">បណ្ណារក្ស</option>
            </select>

            {/* Print Button */}
            <button className="btn-action-print" onClick={handlePrint} title="បោះពុម្ពបញ្ជី">
              <Printer size={16} />
              <span>បោះពុម្ព</span>
            </button>

            {(hasActiveFilter || searchTerm) && (
              <button
                type="button"
                className="btn-clear-filters"
                onClick={() => {
                  setStatusFilter('all');
                  setPositionFilter('all');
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
          {/* View Toggle */}
          <div className="view-mode-toggle">
            <button
              className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              title="ទម្រង់តារាង"
            >
              <List size={17} />
            </button>
            <button
              className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              title="ទម្រង់ក្រឡា"
            >
              <Grid size={17} />
            </button>
          </div>

          {/* Add Button (Desktop) */}
          <button
            className="btn-action-primary"
            onClick={() => {
              setEditingStaff(null);
              setIsAddModalOpen(true);
            }}
            title="បន្ថែមបុគ្គលិកថ្មី"
          >
            <UserPlus size={18} />
            <span>បន្ថែមថ្មី</span>
          </button>
        </div>
      </div>

      {/* Roster Table (Desktop) or Mobile List (Phone) or Grid */}
      {viewMode === 'list' ? (
        <>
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
                          filteredStaff.length > 0 &&
                          selectedStaffIds.length === filteredStaff.length
                        }
                        onChange={toggleSelectAll}
                        style={{ cursor: 'pointer' }}
                      />
                    </th>
                    <th>បុគ្គលិក</th>
                    <th>លេខកូដបុគ្គលិក</th>
                    <th>មុខតំណែង</th>
                    <th>លេខទូរស័ព្ទ</th>
                    <th>ស្ថានភាព</th>
                    <th style={{ textAlign: 'center' }}>សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '36px', color: '#999' }}>
                        មិនមានទិន្នន័យបុគ្គលិកស្របតាមការស្វែងរកទេ
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((staff) => {
                      const isSelected = selectedStaffIds.includes(staff.id);
                      const isCurrentActive = staff.status === 'active';

                      return (
                        <tr key={staff.id} style={{ backgroundColor: isSelected ? '#f5f8ff' : undefined }}>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectOne(staff.id)}
                              style={{ cursor: 'pointer' }}
                            />
                          </td>

                          <td>
                            <div className="cell-person-info">
                              <div
                                className="avatar-person"
                                style={{
                                  backgroundColor: staff.avatarColor || '#cfd8dc',
                                  color: '#ffffff',
                                  overflow: 'hidden'
                                }}
                              >
                                {staff.photo ? (
                                  <img src={staff.photo} alt={staff.nameKh} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                  staff.nameKh.charAt(0)
                                )}
                              </div>
                              <div className="person-names">
                                <span className="person-khmer-name">{staff.nameKh}</span>
                                <span className="person-latin-name">{staff.nameEn || 'Staff Member'}</span>
                              </div>
                            </div>
                          </td>

                          <td style={{ fontFamily: 'monospace', fontSize: '12.5px', color: '#555' }}>
                            {staff.id}
                          </td>

                          <td>
                            <span style={{ fontWeight: 600, color: '#333' }}>{staff.position}</span>
                            {staff.assignedClass && staff.assignedClass !== '-' && (
                              <span style={{ fontSize: '11px', color: '#6b635b', display: 'block' }}>
                                ({staff.assignedClass})
                              </span>
                            )}
                          </td>

                          <td style={{ fontSize: '13px', color: '#444' }}>
                            {staff.phone}
                          </td>

                          <td>
                            <span className={`status-pill ${isCurrentActive ? 'active' : 'inactive'}`}>
                              <span className="status-dot"></span>
                              <span>{isCurrentActive ? 'កំពុងបម្រើការងារ' : 'ឈប់បម្រើការងារ'}</span>
                            </span>
                          </td>

                          <td>
                            <div className="cell-actions" style={{ justifyContent: 'center' }}>
                              <button
                                className="btn-icon-view"
                                title="មើលព័ត៌មានលម្អិត"
                                onClick={() => setViewingStaff(staff)}
                              >
                                <Eye size={15} />
                              </button>
                              <button
                                className="btn-icon-edit"
                                title="កែប្រែ"
                                onClick={() => handleOpenEdit(staff)}
                              >
                                <Edit2 size={15} />
                              </button>
                              <button
                                className="btn-icon-delete"
                                title="លុប"
                                onClick={() => {
                                  if (window.confirm(`តើលោកនាយកពិតជាចង់លុប "${staff.nameKh}" មែនទេ?`)) {
                                    deleteStaff(staff.id);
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
            {filteredStaff.length === 0 ? (
              <div className="mobile-roster-empty">
                មិនមានទិន្នន័យបុគ្គលិកស្របតាមការស្វែងរកទេ
              </div>
            ) : (
              filteredStaff.map((staff) => (
                <div
                  key={staff.id}
                  className="mobile-roster-card"
                  onClick={() => setActiveMobileStaff(staff)}
                >
                  {/* Circle Avatar (អក្សរតំណាង ឬ រូបថតនៅក្នុងរង្វង់) */}
                  <div
                    className="mobile-roster-avatar"
                    style={{ backgroundColor: staff.avatarColor || 'var(--primary-red)' }}
                  >
                    {staff.photo ? (
                      <img src={staff.photo} alt={staff.nameKh} className="avatar-img-circle" />
                    ) : (
                      <span>{staff.nameKh.charAt(0)}</span>
                    )}
                  </div>

                  {/* Name (ឈ្មោះ) */}
                  <div className="mobile-roster-info">
                    <span className="mobile-roster-name-kh">{staff.nameKh}</span>
                    <span className="mobile-roster-name-sub">
                      {staff.nameEn || staff.position} • {staff.position}
                    </span>
                  </div>

                  {/* 3-dots button (សញ្ញាចំណុច ៣ នៅខាងចុងខាងស្ដាំ) */}
                  <button
                    className="mobile-roster-dots-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveMobileStaff(staff);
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
        </>
      ) : (
        /* Grid View */
        <div className="cards-grid">
          {filteredStaff.map((staff) => (
            <div key={staff.id} className="class-card">
              <div className="class-card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    className="avatar-person"
                    style={{ backgroundColor: staff.avatarColor || '#cfd8dc', color: '#fff' }}
                  >
                    {staff.nameKh.charAt(0)}
                  </div>
                  <div>
                    <h4 style={{ fontSize: '15px', fontWeight: 700 }}>{staff.nameKh}</h4>
                    <span style={{ fontSize: '11.5px', color: '#666' }}>{staff.nameEn}</span>
                  </div>
                </div>
                <span className={`status-pill ${staff.status === 'active' ? 'active' : 'inactive'}`}>
                  <span className="status-dot"></span>
                </span>
              </div>

              <div className="class-card-body">
                <div className="class-info-row">
                  <span className="class-info-label">លេខកូដ៖</span>
                  <span className="class-info-val" style={{ fontFamily: 'monospace' }}>{staff.id}</span>
                </div>
                <div className="class-info-row">
                  <span className="class-info-label">មុខតំណែង៖</span>
                  <span className="class-info-val">{staff.position}</span>
                </div>
                <div className="class-info-row">
                  <span className="class-info-label">ថ្នាក់ទទួលខុសត្រូវ៖</span>
                  <span className="class-info-val">{staff.assignedClass}</span>
                </div>
                <div className="class-info-row">
                  <span className="class-info-label">ទូរស័ព្ទ៖</span>
                  <span className="class-info-val">{staff.phone}</span>
                </div>
              </div>

              <div className="class-card-footer">
                <span style={{ fontSize: '12px', color: '#777' }}>{staff.education}</span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button className="btn-icon-view" onClick={() => setViewingStaff(staff)}>
                    <Eye size={14} />
                  </button>
                  <button className="btn-icon-edit" onClick={() => handleOpenEdit(staff)}>
                    <Edit2 size={14} />
                  </button>
                  <button
                    className="btn-icon-delete"
                    onClick={() => {
                      if (window.confirm(`តើលោកនាយកពិតជាចង់លុប "${staff.nameKh}" មែនទេ?`)) {
                        deleteStaff(staff.id);
                      }
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {(isAddModalOpen || editingStaff) && (
        <div className="modal-overlay" onClick={() => { setIsAddModalOpen(false); setEditingStaff(null); }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <UserCheck size={20} color="var(--primary-red, #82101e)" />
                <span>{editingStaff ? 'កែប្រែព័ត៌មានបុគ្គលិក' : 'បន្ថែមបុគ្គលិកថ្មី'}</span>
              </div>
              <button
                className="btn-close-modal"
                onClick={() => { setIsAddModalOpen(false); setEditingStaff(null); }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveStaff}>
              <div className="modal-body">
                {/* Teacher Photo & Signature Upload */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '12px',
                    marginBottom: '14px'
                  }}
                >
                  {/* Teacher Photo */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0'
                    }}
                  >
                    <div
                      style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '10px',
                        backgroundColor: '#cbd5e1',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '20px',
                        fontWeight: 800,
                        overflow: 'hidden',
                        flexShrink: 0
                      }}
                    >
                      {formData.photo ? (
                        <img src={formData.photo} alt="រូបថតគ្រូ" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        (formData.nameKh || 'គ').charAt(0)
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#1e293b', marginBottom: '4px' }}>
                        រូបថតគ្រូ / បុគ្គលិក
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            backgroundColor: '#1d4ed8',
                            color: '#ffffff',
                            padding: '5px 10px',
                            borderRadius: '6px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          <Camera size={13} />
                          <span>{formData.photo ? 'ប្តូររូប' : 'បញ្ចូលរូបថត'}</span>
                          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleStaffPhotoUpload} />
                        </label>
                        {formData.photo && (
                          <button
                            type="button"
                            onClick={() => setFormData((prev) => ({ ...prev, photo: '' }))}
                            style={{
                              padding: '5px 8px',
                              borderRadius: '6px',
                              border: '1px solid #fecaca',
                              backgroundColor: '#fef2f2',
                              color: '#dc2626',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            លុប
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Teacher Signature */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0'
                    }}
                  >
                    <div
                      style={{
                        width: '76px',
                        height: '56px',
                        borderRadius: '8px',
                        backgroundColor: '#ffffff',
                        border: '1px dashed #cbd5e1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        flexShrink: 0,
                        fontSize: '11px',
                        color: '#94a3b8'
                      }}
                    >
                      {formData.signature ? (
                        <img src={formData.signature} alt="ហត្ថលេខាគ្រូ" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                      ) : (
                        <span>ហត្ថលេខា</span>
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#1e293b', marginBottom: '4px' }}>
                        ហត្ថលេខាគ្រូ / បុគ្គលិក
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            backgroundColor: '#047857',
                            color: '#ffffff',
                            padding: '5px 10px',
                            borderRadius: '6px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          <Upload size={13} />
                          <span>{formData.signature ? 'ប្តូរហត្ថលេខា' : 'បញ្ចូលហត្ថលេខា'}</span>
                          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleStaffSignatureUpload} />
                        </label>
                        {formData.signature && (
                          <button
                            type="button"
                            onClick={() => setFormData((prev) => ({ ...prev, signature: '' }))}
                            style={{
                              padding: '5px 8px',
                              borderRadius: '6px',
                              border: '1px solid #fecaca',
                              backgroundColor: '#fef2f2',
                              color: '#dc2626',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            លុប
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">ឈ្មោះជាភាសាខ្មែរ *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="ឧ. សុខ ដារ៉ា"
                      value={formData.nameKh}
                      onChange={(e) => setFormData({ ...formData, nameKh: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">ឈ្មោះជាអក្សរឡាតាំង</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="ឧ. Sok Dara"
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
                    <label className="form-label">មុខតំណែង *</label>
                    <select
                      className="form-select"
                      value={formData.position}
                      onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    >
                      <option value="នាយកសាលា">នាយកសាលា</option>
                      <option value="នាយករងសាលា">នាយករងសាលា</option>
                      <option value="គ្រូបង្រៀន">គ្រូបង្រៀន</option>
                      <option value="អ្នកគ្រប់គ្រង">អ្នកគ្រប់គ្រង</option>
                      <option value="គណនេយ្យករ">គណនេយ្យករ</option>
                      <option value="បណ្ណារក្ស / រដ្ឋបាល">បណ្ណារក្ស / រដ្ឋបាល</option>
                      <option value="បុគ្គលិកអនាម័យ / សន្តិសុខ">បុគ្គលិកអនាម័យ / សន្តិសុខ</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">លេខទូរស័ព្ទ *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="ឧ. 012 345 678"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">ស្ថានភាពបម្រើការងារ</label>
                    <select
                      className="form-select"
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    >
                      <option value="active">កំពុងបម្រើការងារ</option>
                      <option value="inactive">ឈប់បម្រើការងារ</option>
                      <option value="leave">ច្បាប់សម្រាកព្យាបាល/មាតុភាព</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">កម្រិតវប្បធម៌ / គរុកោសល្យ</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="ឧ. គរុកោសល្យបឋម (12+2)"
                      value={formData.education}
                      onChange={(e) => setFormData({ ...formData, education: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">ថ្នាក់ទទួលបន្ទុក</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="ឧ. ថ្នាក់ទី១ក ឬ គ្រប់គ្រងទូទៅ"
                      value={formData.assignedClass}
                      onChange={(e) => setFormData({ ...formData, assignedClass: e.target.value })}
                    />
                  </div>
                </div>

                {/* Account Credentials Section: User & Password */}
                <div
                  style={{
                    marginTop: '12px',
                    padding: '14px',
                    borderRadius: '10px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 800, color: '#1e3a8a', marginBottom: '10px' }}>
                    <Lock size={15} />
                    <span>ព័ត៌មានគណនីចូលប្រើប្រាស់ (User & Password)</span>
                  </div>
                  <div className="form-grid-2">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">ឈ្មោះគណនី (User)</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="ឧ. sok.dara"
                        autoComplete="off"
                        value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">ពាក្យសម្ងាត់ (Password)</label>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          className="form-input"
                          placeholder="បញ្ចូលពាក្យសម្ងាត់..."
                          autoComplete="new-password"
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          style={{ paddingRight: '38px', width: '100%' }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          style={{
                            position: 'absolute',
                            right: '10px',
                            background: 'transparent',
                            border: 'none',
                            color: '#64748b',
                            cursor: 'pointer',
                            padding: '2px',
                            display: 'flex',
                            alignItems: 'center'
                          }}
                          title={showPassword ? 'លាក់ពាក្យសម្ងាត់' : 'បង្ហាញពាក្យសម្ងាត់'}
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="form-group" style={{ marginTop: '10px', marginBottom: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                      <label className="form-label" style={{ marginBottom: 0 }}>
                        Telegram Chat ID (សម្រាប់ផ្ញើសារផ្ទាល់ 1-to-1)
                      </label>
                      <button
                        type="button"
                        onClick={handleFetchTelegramChats}
                        disabled={isFetchingTgChats}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: '1px solid #bae6fd',
                          backgroundColor: '#e0f2fe',
                          color: '#0369a1',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: isFetchingTgChats ? 'wait' : 'pointer'
                        }}
                      >
                        <Send size={12} />
                        <span>{isFetchingTgChats ? 'កំពុងទាញ...' : 'ទាញយក Chat ID ស្វ័យប្រវត្តិ'}</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="ឧ. 123456789 (គ្រូត្រូវចុច /start លើ Bot មុន រួចចុចប៊ូតុងខាងលើ)"
                      value={formData.telegramChatId}
                      onChange={(e) => setFormData({ ...formData, telegramChatId: e.target.value })}
                      style={{ fontFamily: 'monospace' }}
                    />
                    {tgChats.length > 0 && (
                      <div style={{ marginTop: '8px', padding: '8px', borderRadius: '8px', backgroundColor: '#ffffff', border: '1px solid #bae6fd', maxHeight: '140px', overflowY: 'auto' }}>
                        <div style={{ fontSize: '11px', fontWeight: 700, color: '#0369a1', marginBottom: '6px' }}>
                          ចុចជ្រើសរើសគណនី Telegram ខាងក្រោមដើម្បីបំពេញ Chat ID៖
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {tgChats.map((u) => (
                            <button
                              key={u.chatId}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, telegramChatId: u.chatId }));
                                showToast(`បានជ្រើសរើស ${u.fullName} (${u.chatId})`, 'success');
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '5px 8px',
                                borderRadius: '6px',
                                border: formData.telegramChatId === u.chatId ? '1.5px solid #0284c7' : '1px solid #e2e8f0',
                                backgroundColor: formData.telegramChatId === u.chatId ? '#e0f2fe' : '#f8fafc',
                                fontSize: '12px',
                                cursor: 'pointer',
                                textAlign: 'left'
                              }}
                            >
                              <span>
                                <strong>{u.fullName}</strong> {u.username && <span style={{ color: '#64748b' }}>({u.username})</span>}
                                {u.lastText && <span style={{ color: '#047857', marginLeft: '6px' }}>— «{u.lastText.slice(0, 20)}»</span>}
                              </span>
                              <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0369a1' }}>{u.chatId}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => { setIsAddModalOpen(false); setEditingStaff(null); }}
                >
                  បោះបង់
                </button>
                <button type="submit" className="btn-primary">
                  {editingStaff ? 'រក្សាទុកការកែប្រែ' : 'បញ្ចូលបុគ្គលិក'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Staff Details Modal */}
      {viewingStaff && (
        <div className="modal-overlay" onClick={() => setViewingStaff(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <UserCheck size={20} color="var(--primary-red, #82101e)" />
                <span>ព័ត៌មានលម្អិតបុគ្គលិក</span>
              </div>
              <button className="btn-close-modal" onClick={() => setViewingStaff(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', paddingBottom: '16px', borderBottom: '1px solid #eee' }}>
                <div
                  className="avatar-person"
                  style={{ width: '60px', height: '60px', fontSize: '24px', backgroundColor: viewingStaff.avatarColor || '#cfd8dc', color: '#fff', overflow: 'hidden' }}
                >
                  {viewingStaff.photo ? (
                    <img src={viewingStaff.photo} alt={viewingStaff.nameKh} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    viewingStaff.nameKh.charAt(0)
                  )}
                </div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 800 }}>{viewingStaff.nameKh}</h3>
                  <div style={{ fontSize: '13px', color: '#666' }}>{viewingStaff.nameEn} • ភេទ៖ {viewingStaff.gender}</div>
                  <span className={`status-pill ${viewingStaff.status === 'active' ? 'active' : 'inactive'}`} style={{ marginTop: '6px' }}>
                    <span className="status-dot"></span>
                    <span>{viewingStaff.status === 'active' ? 'កំពុងបម្រើការងារ' : 'ឈប់បម្រើការងារ'}</span>
                  </span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', paddingTop: '10px' }}>
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>លេខកូដបុគ្គលិក</span>
                  <div style={{ fontWeight: 700, fontFamily: 'monospace' }}>{viewingStaff.id}</div>
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>មុខតំណែង</span>
                  <div style={{ fontWeight: 700 }}>{viewingStaff.position}</div>
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>លេខទូរស័ព្ទ</span>
                  <div style={{ fontWeight: 700 }}>{viewingStaff.phone}</div>
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>ថ្នាក់ទទួលបន្ទុក</span>
                  <div style={{ fontWeight: 700 }}>{viewingStaff.assignedClass || '-'}</div>
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>កម្រិតវប្បធម៌/គរុកោសល្យ</span>
                  <div style={{ fontWeight: 700 }}>{viewingStaff.education || 'គរុកោសល្យបឋម'}</div>
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>កាលបរិច្ឆេទចូលបម្រើការងារ</span>
                  <div style={{ fontWeight: 700 }}>{viewingStaff.joinDate || '2020-01-01'}</div>
                </div>
                {viewingStaff.signature && (
                  <div style={{ gridColumn: 'span 2' }}>
                    <span style={{ fontSize: '12px', color: '#777' }}>ហត្ថលេខា</span>
                    <div style={{ marginTop: '4px', padding: '6px', borderRadius: '6px', border: '1px solid #e2e8f0', display: 'inline-block', backgroundColor: '#fff' }}>
                      <img src={viewingStaff.signature} alt="ហត្ថលេខា" style={{ maxHeight: '60px', objectFit: 'contain' }} />
                    </div>
                  </div>
                )}
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>ឈ្មោះគណនី (User)</span>
                  <div style={{ fontWeight: 700, fontFamily: 'monospace' }}>{viewingStaff.username || '-'}</div>
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: '#777' }}>ពាក្យសម្ងាត់ (Password)</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontFamily: 'monospace' }}>
                    <span>{viewingStaff.password ? (showViewPassword ? viewingStaff.password : '••••••••') : '-'}</span>
                    {viewingStaff.password && (
                      <button
                        type="button"
                        onClick={() => setShowViewPassword((prev) => !prev)}
                        style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center' }}
                        title={showViewPassword ? 'លាក់ពាក្យសម្ងាត់' : 'បង្ហាញពាក្យសម្ងាត់'}
                      >
                        {showViewPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="btn-secondary"
                onClick={() => {
                  const staffToEdit = viewingStaff;
                  setViewingStaff(null);
                  handleOpenEdit(staffToEdit);
                }}
              >
                កែប្រែព័ត៌មាន
              </button>
              <button className="btn-primary" onClick={() => setViewingStaff(null)}>
                បិទផ្ទាំង
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Mobile Staff Details Sheet Modal (Toggled by 3-dots button) */}
      {activeMobileStaff && (
        <div className="modal-overlay no-print" onClick={() => setActiveMobileStaff(null)}>
          <div className="mobile-sheet-content" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-sheet-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  className="mobile-roster-avatar-lg"
                  style={{ backgroundColor: activeMobileStaff.avatarColor || 'var(--primary-red)' }}
                >
                  {activeMobileStaff.photo ? (
                    <img src={activeMobileStaff.photo} alt={activeMobileStaff.nameKh} className="avatar-img-circle" />
                  ) : (
                    <span>{activeMobileStaff.nameKh.charAt(0)}</span>
                  )}
                </div>
                <div>
                  <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#1e293b' }}>
                    {activeMobileStaff.nameKh}
                  </h3>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    {activeMobileStaff.nameEn || 'Staff Member'} • {activeMobileStaff.position}
                  </span>
                </div>
              </div>
              <button className="btn-close-modal" onClick={() => setActiveMobileStaff(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="mobile-sheet-body">
              <div className="mobile-detail-grid">
                <div className="mobile-detail-cell">
                  <span className="mobile-detail-label">លេខកូដបុគ្គលិក</span>
                  <span className="mobile-detail-val" style={{ fontFamily: 'monospace' }}>
                    {activeMobileStaff.id}
                  </span>
                </div>
                <div className="mobile-detail-cell">
                  <span className="mobile-detail-label">ភេទ</span>
                  <span className="mobile-detail-val">{activeMobileStaff.gender}</span>
                </div>
                <div className="mobile-detail-cell">
                  <span className="mobile-detail-label">មុខតំណែង</span>
                  <span className="mobile-detail-val" style={{ fontWeight: 700, color: 'var(--primary-red)' }}>
                    {activeMobileStaff.position}
                  </span>
                </div>
                <div className="mobile-detail-cell">
                  <span className="mobile-detail-label">ថ្នាក់ទទួលបន្ទុក</span>
                  <span className="mobile-detail-val">{activeMobileStaff.assignedClass || '-'}</span>
                </div>
                <div className="mobile-detail-cell">
                  <span className="mobile-detail-label">លេខទូរស័ព្ទ</span>
                  <a
                    href={`tel:${activeMobileStaff.phone}`}
                    className="mobile-phone-link"
                  >
                    <Phone size={14} />
                    <span>{activeMobileStaff.phone}</span>
                  </a>
                </div>
                <div className="mobile-detail-cell">
                  <span className="mobile-detail-label">កម្រិតវប្បធម៌</span>
                  <span className="mobile-detail-val">{activeMobileStaff.education || '-'}</span>
                </div>
                <div className="mobile-detail-cell">
                  <span className="mobile-detail-label">ឈ្មោះគណនី (User)</span>
                  <span className="mobile-detail-val" style={{ fontFamily: 'monospace' }}>{activeMobileStaff.username || '-'}</span>
                </div>
                <div className="mobile-detail-cell">
                  <span className="mobile-detail-label">ពាក្យសម្ងាត់</span>
                  <span className="mobile-detail-val" style={{ fontFamily: 'monospace' }}>{activeMobileStaff.password ? '••••••••' : '-'}</span>
                </div>
                <div className="mobile-detail-cell" style={{ gridColumn: 'span 2' }}>
                  <span className="mobile-detail-label">ស្ថានភាពការងារ</span>
                  <span className={`status-pill ${activeMobileStaff.status === 'active' ? 'active' : 'inactive'}`}>
                    <span className="status-dot"></span>
                    <span>{activeMobileStaff.status === 'active' ? 'កំពុងបម្រើការងារ' : 'ឈប់បម្រើការងារ'}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="mobile-sheet-actions">
              <button
                className="btn-action-primary"
                onClick={() => {
                  const target = activeMobileStaff;
                  setActiveMobileStaff(null);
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
                  const target = activeMobileStaff;
                  setActiveMobileStaff(null);
                  setViewingStaff(target);
                }}
              >
                <Eye size={16} />
                <span>មើលលម្អិត</span>
              </button>

              <button
                className="btn-action-primary"
                style={{ backgroundColor: '#c62828' }}
                onClick={() => {
                  const target = activeMobileStaff;
                  setActiveMobileStaff(null);
                  if (window.confirm(`តើលោកនាយកពិតជាចង់លុប "${target.nameKh}" មែនទេ?`)) {
                    deleteStaff(target.id);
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
    </div>
  );
};

import React, { useState } from 'react';
import { useSchool } from '../context/SchoolContext';
import {
  Settings,
  Save,
  Download,
  Upload,
  RefreshCw,
  Shield,
  Monitor,
  CheckCircle,
  FileSpreadsheet,
  Palette,
  Sparkles,
  Stamp,
  Trash2,
  Users,
  Send
} from 'lucide-react';
import { sendTelegramTestMessage, fetchTelegramRecentChats } from '../utils/telegramNotifier';

export const SettingsAndBackup = () => {
  const {
    schoolInfo,
    setSchoolInfo,
    exportBackup,
    importBackup,
    resetToDefault,
    clearAllDataForProduction,
    showToast,
    currentTheme,
    changeTheme,
    systemThemes,
    currentUser,
    rolePermissions,
    systemModules,
    toggleRolePermission,
    resetRolePermissions
  } = useSchool();

  const [formData, setFormData] = useState({ ...schoolInfo });
  const [selectedPermissionRole, setSelectedPermissionRole] = useState('គ្រូបង្រៀន');
  const [isTestingTelegram, setIsTestingTelegram] = useState(false);
  const [tgGroups, setTgGroups] = useState([]);
  const [isFetchingTgGroups, setIsFetchingTgGroups] = useState(false);

  const handleFetchTelegramGroups = async () => {
    setIsFetchingTgGroups(true);
    const res = await fetchTelegramRecentChats(formData.telegramBotToken);
    setIsFetchingTgGroups(false);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    setTgGroups(res.groups || []);
    if (!res.groups || res.groups.length === 0) {
      showToast('មិនទាន់ឃើញ Group ទេ — សូមដាក់ Bot ចូល Group រួចសាកល្បងសរសេរសារ ១ ក្នុង Group សិន!', 'info');
    } else {
      showToast(`រកឃើញ Group ចំនួន ${res.groups.length}!`, 'success');
    }
  };

  const handleSaveTelegramSettings = () => {
    setSchoolInfo({
      ...schoolInfo,
      telegramEnabled: Boolean(formData.telegramEnabled),
      telegramBotToken: (formData.telegramBotToken || '').trim(),
      telegramChatId: (formData.telegramChatId || '').trim()
    });
    showToast('បានរក្សាទុកការកំណត់ Telegram Bot រួចរាល់!', 'success');
  };

  const handleTestTelegram = async () => {
    setIsTestingTelegram(true);
    const res = await sendTelegramTestMessage({
      botToken: formData.telegramBotToken,
      chatId: formData.telegramChatId,
      schoolName: formData.nameKh || schoolInfo.nameKh
    });
    setIsTestingTelegram(false);
    if (res.ok) {
      showToast('ផ្ញើសារសាកល្បងចូល Group Telegram ជោគជ័យ!', 'success');
    } else {
      showToast(`បរាជ័យក្នុងការផ្ញើទៅ Telegram៖ ${res.error}`, 'error');
    }
  };

  const handleSaveInfo = (e) => {
    e.preventDefault();
    setSchoolInfo(formData);
    showToast('បានរក្សាទុកព័ត៌មានសាលារៀនដោយជោគជ័យ!');
  };

  const handleStampUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      showToast('ទំហំរូបភាពធំពេក! សូមជ្រើសរើសរូបភាពក្រោម 3MB', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const stampDataUrl = event.target.result;
      const updated = { ...formData, schoolStamp: stampDataUrl };
      setFormData(updated);
      setSchoolInfo(updated);
      showToast('បានបញ្ចូលត្រាសាលារៀនដោយជោគជ័យ!');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveStamp = () => {
    const updated = { ...formData, schoolStamp: '' };
    setFormData(updated);
    setSchoolInfo(updated);
    showToast('បានលុបត្រាសាលារៀនរួចរាល់!');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result);
        const success = importBackup(json);
        if (success) {
          setFormData(json.schoolInfo || schoolInfo);
        }
      } catch (err) {
        showToast('ឯកសារមិនត្រឹមត្រូវ សូមជ្រើសរើសឯកសារ JSON នៃប្រព័ន្ធ SMS!', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // reset file input
  };

  return (
    <div className="page-content">
      {/* =========================================================================
          SYSTEM THEME & COLOR SELECTOR
          ========================================================================= */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '14px',
          border: '1px solid var(--border-light)',
          padding: '24px',
          boxShadow: 'var(--shadow-sm)',
          marginBottom: '24px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, var(--sidebar-bg-main) 0%, var(--sidebar-bg-dark) 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                boxShadow: '0 4px 10px rgba(0, 0, 0, 0.15)'
              }}
            >
              <Palette size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                កំណត់ពណ៌ស្បែកកម្មវិធី (System Color Theme)
              </h3>
              <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', margin: '3px 0 0' }}>
                ជ្រើសរើសពណ៌ប្រព័ន្ធដែលលោកអ្នកពេញចិត្ត (ដូចជា ពណ៌ខៀវចាស់, បៃតងចាស់, ស្វាយរាជវាំង ឬក្រហមឈាមជ្រូកដើម)
              </p>
            </div>
          </div>

          <div
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              background: 'var(--bg-app)',
              border: '1px solid var(--border-light)',
              fontSize: '12.5px',
              fontWeight: 700,
              color: 'var(--primary-red)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Sparkles size={14} />
            <span>ស្បែកបច្ចុប្បន្ន ៖ {systemThemes?.find((t) => t.id === currentTheme)?.nameKh || 'ពណ៌ក្រហមឈាមជ្រូក'}</span>
          </div>
        </div>

        {/* Theme Cards Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
            gap: '14px'
          }}
        >
          {systemThemes?.map((theme) => {
            const isSelected = currentTheme === theme.id;
            return (
              <div
                key={theme.id}
                onClick={() => changeTheme(theme.id)}
                style={{
                  border: isSelected ? '2px solid var(--primary-red)' : '1px solid var(--border-light)',
                  borderRadius: '12px',
                  padding: '12px',
                  cursor: 'pointer',
                  backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.95)' : '#ffffff',
                  boxShadow: isSelected ? '0 4px 14px rgba(0, 0, 0, 0.12)' : '0 1px 3px rgba(0,0,0,0.03)',
                  transition: 'all 0.2s ease',
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                {/* Visual Palette Preview */}
                <div
                  style={{
                    height: '52px',
                    borderRadius: '8px',
                    background: theme.sidebarGradient,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0 14px',
                    boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.2)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '20px', height: '20px', borderRadius: '5px', background: '#ffffff', opacity: 0.95 }} />
                    <div style={{ width: '45px', height: '6px', borderRadius: '3px', background: '#ffffff', opacity: 0.7 }} />
                  </div>
                  <div
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      background: theme.accentColor,
                      border: '2px solid #ffffff',
                      boxShadow: '0 2px 5px rgba(0,0,0,0.25)'
                    }}
                  />
                </div>

                {/* Name & Details */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '6px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 800, color: isSelected ? 'var(--primary-red)' : 'var(--text-main)' }}>
                      {theme.nameKh}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px', lineHeight: 1.35 }}>
                      {theme.descKh}
                    </div>
                  </div>

                  {isSelected ? (
                    <div
                      style={{
                        color: 'var(--primary-red)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}
                    >
                      <CheckCircle size={18} />
                    </div>
                  ) : (
                    <div
                      style={{
                        width: '16px',
                        height: '16px',
                        borderRadius: '50%',
                        border: '1.5px solid var(--border-light)',
                        flexShrink: 0,
                        marginTop: '2px'
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="settings-two-col-grid">
        {/* School Profile Settings */}
        <div
          style={{
            background: '#ffffff',
            borderRadius: '14px',
            border: '1px solid #e5dfd5',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
            <Settings size={22} color="var(--primary-red)" />
            <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#2b2520' }}>
              ព័ត៌មានទូទៅរបស់សាលាបឋមសិក្សាបុស្សធំ
            </h3>
          </div>

          <form onSubmit={handleSaveInfo}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group">
                <label className="form-label">ឈ្មោះសាលារៀន (ភាសាខ្មែរ)</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.nameKh}
                  onChange={(e) => setFormData({ ...formData, nameKh: e.target.value })}
                  required
                />
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">ឈ្មោះជាអក្សរឡាតាំង</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.nameEn}
                    onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">ឈ្មោះនាយកសាលា / នាយិកាសាលា</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.principal}
                    onChange={(e) => setFormData({ ...formData, principal: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">តួនាទីនាយកសាលា</label>
                  <select
                    className="form-select"
                    value={formData.principalTitle || (formData.principal && (formData.principal.includes('ស្រី') || formData.principal.includes('នាយិកា')) ? 'នាយិកាសាលា' : 'នាយកសាលា')}
                    onChange={(e) => setFormData({ ...formData, principalTitle: e.target.value })}
                  >
                    <option value="នាយិកាសាលា">នាយិកាសាលា (Principal - លោកស្រីនាយិកា)</option>
                    <option value="នាយកសាលា">នាយកសាលា (Principal - លោកនាយក)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">ពាក្យបញ្ជាក់លើត្រា (Approval Heading)</label>
                  <select
                    className="form-select"
                    value={formData.principalApprovalText || 'បានឃើញ និងពិនិត្យ'}
                    onChange={(e) => setFormData({ ...formData, principalApprovalText: e.target.value })}
                  >
                    <option value="បានឃើញ និងពិនិត្យ">បានឃើញ និងពិនិត្យ (Seen and Verified)</option>
                    <option value="បានឃើញ និងឯកភាព">បានឃើញ និងឯកភាព (Seen and Approved)</option>
                  </select>
                </div>
              </div>

              {/* School Official Stamp Section (បញ្ចូលត្រាសាលារៀន) */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1.5px dashed #cbd5e1',
                  borderRadius: '12px',
                  padding: '16px',
                  marginTop: '4px',
                  marginBottom: '4px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: '1 1 200px' }}>
                    <Stamp size={20} color="#dc2626" style={{ flexShrink: 0 }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#1e293b' }}>
                        ត្រាសាលារៀន (School Official Stamp)
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                        សម្រាប់បង្ហាញលើរបាយការណ៍ សៀវភៅតាមដានការសិក្សា ប័ណ្ណសរសើរ និងលិខិតផ្លូវការ
                      </div>
                    </div>
                  </div>
                  {formData.schoolStamp && (
                    <span style={{ fontSize: '11px', backgroundColor: '#dcfce7', color: '#166534', padding: '3px 10px', borderRadius: '12px', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}>
                      ✓ មានត្រារួចរាល់
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
                  {/* Preview Slot */}
                  <div
                    style={{
                      width: '95px',
                      height: '95px',
                      borderRadius: '10px',
                      border: '1.5px solid #cbd5e1',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      position: 'relative',
                      boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.06)'
                    }}
                  >
                    {formData.schoolStamp ? (
                      <img
                        src={formData.schoolStamp}
                        alt="ត្រាសាលារៀន"
                        style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '6px' }}
                      />
                    ) : (
                      <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '11px', padding: '4px' }}>
                        <Stamp size={30} style={{ margin: '0 auto 4px', opacity: 0.35 }} />
                        <span>គ្មានត្រា</span>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons & Details */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: '1 1 180px', minWidth: 0 }}>
                    <div style={{ fontSize: '12px', color: '#475569', lineHeight: 1.45 }}>
                      សូមជ្រើសរើសឯកសាររូបភាពត្រាសាលារៀន (អនុសាសន៍ ៖ ប្រភេទ <strong>PNG ផ្ទៃថ្លា (Transparent)</strong> ឬ <strong>JPG</strong>, ទំហំអតិបរមា 3MB)
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          backgroundColor: '#0284c7',
                          color: '#ffffff',
                          padding: '7px 14px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          boxShadow: '0 1px 2px rgba(0,0,0,0.08)'
                        }}
                      >
                        <Upload size={14} /> {formData.schoolStamp ? 'ប្ដូរត្រាថ្មី' : 'បញ្ចូលត្រាសាលា'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          style={{ display: 'none' }}
                          onChange={handleStampUpload}
                        />
                      </label>
                      {formData.schoolStamp && (
                        <button
                          type="button"
                          onClick={handleRemoveStamp}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            backgroundColor: '#fee2e2',
                            color: '#dc2626',
                            border: '1px solid #fecaca',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            cursor: 'pointer'
                          }}
                        >
                          <Trash2 size={13} /> លុបត្រាចេញ
                        </button>
                      )}
                    </div>

                    {/* Stamp Size Control (ពង្រីក / បង្រួមទំហំត្រា) */}
                    <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed #e2e8f0' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>
                          ទំហំពង្រីកត្រា (Stamp Size) ៖
                        </span>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#0284c7' }}>
                          {formData.stampSize || 185}px ({(formData.stampSize || 185) >= 180 ? 'ធំ២ដង' : 'ទំហំធម្មតា'})
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <input
                          type="range"
                          min="90"
                          max="260"
                          step="5"
                          value={formData.stampSize || 185}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            const updated = { ...formData, stampSize: val };
                            setFormData(updated);
                            setSchoolInfo(updated);
                          }}
                          style={{ flex: 1, accentColor: '#dc2626', cursor: 'pointer' }}
                        />
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = { ...formData, stampSize: 92 };
                              setFormData(updated);
                              setSchoolInfo(updated);
                            }}
                            style={{
                              padding: '2px 8px',
                              fontSize: '11px',
                              borderRadius: '4px',
                              border: '1px solid #cbd5e1',
                              backgroundColor: (formData.stampSize || 185) === 92 ? '#e2e8f0' : '#ffffff',
                              cursor: 'pointer'
                            }}
                          >
                            1x (92px)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = { ...formData, stampSize: 185 };
                              setFormData(updated);
                              setSchoolInfo(updated);
                            }}
                            style={{
                              padding: '2px 8px',
                              fontSize: '11px',
                              borderRadius: '4px',
                              border: '1px solid #0284c7',
                              backgroundColor: (formData.stampSize || 185) === 185 ? '#e0f2fe' : '#ffffff',
                              color: '#0284c7',
                              fontWeight: (formData.stampSize || 185) === 185 ? 700 : 400,
                              cursor: 'pointer'
                            }}
                          >
                            2x ធំ២ដង (185px)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = { ...formData, stampSize: 230 };
                              setFormData(updated);
                              setSchoolInfo(updated);
                            }}
                            style={{
                              padding: '2px 8px',
                              fontSize: '11px',
                              borderRadius: '4px',
                              border: '1px solid #cbd5e1',
                              backgroundColor: (formData.stampSize || 185) === 230 ? '#e2e8f0' : '#ffffff',
                              cursor: 'pointer'
                            }}
                          >
                            2.5x (230px)
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">លេខទូរស័ព្ទទំនាក់ទំនង</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">អ៊ីមែលសាលា</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">ឆ្នាំសិក្សា</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.academicYear}
                    onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">គណៈគ្រប់គ្រងសាលា</label>
                  <select
                    className="form-select"
                    value={formData.principalTitle || 'នាយិកាសាលា'}
                    onChange={(e) => setFormData({ ...formData, principalTitle: e.target.value })}
                  >
                    <option value="នាយកសាលា">នាយកសាលា</option>
                    <option value="នាយិកាសាលា">នាយិកាសាលា</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">អាស័យដ្ឋាន</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="ឧ. ភូមិបុស្សធំ ឃុំខ្នារពោធិ៍ ស្រុកសូទ្រនិគម ខេត្តសៀមរាប"
                  value={
                    formData.address !== undefined
                      ? formData.address
                      : [formData.village, formData.commune, formData.district, formData.province]
                          .filter(Boolean)
                          .join(', ')
                  }
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">បាវចនាសាលារៀន</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.motto}
                  onChange={(e) => setFormData({ ...formData, motto: e.target.value })}
                />
              </div>

              <div style={{ marginTop: '10px' }}>
                <button type="submit" className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Save size={16} /> រក្សាទុកព័ត៌មាន
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Backup & Restore Section */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Backup Box */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e5dfd5',
              padding: '22px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <Shield size={20} color="#2e7d32" />
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#2b2520' }}>
                ការបម្រុងទុក និងការពារទិន្នន័យ (Data Backup)
              </h3>
            </div>

            <p style={{ fontSize: '13px', color: '#6b635b', lineHeight: 1.5, marginBottom: '16px' }}>
              ទិន្នន័យសិស្ស ថ្នាក់រៀន ពិន្ទុ និងបុគ្គលិកទាំងអស់ ត្រូវបានរក្សាទុកដោយស្វ័យប្រវត្តិក្នងម៉ាស៊ីនកុំព្យូទ័រនេះ។ លោកនាយកអាចទាញយកឯកសារបម្រុងទុក (Backup File) ដាក់ក្នុង Flash Drive (USB) ដើម្បីការពារកុំឱ្យបាត់បង់។
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {/* Export Backup Button */}
              <button
                onClick={exportBackup}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  backgroundColor: 'var(--primary-red)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '11px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '13.5px',
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.2)'
                }}
              >
                <Download size={17} />
                <span>ទាញយកឯកសារបម្រុងទុក (Export Backup JSON)</span>
              </button>

              {/* Import File Picker */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  backgroundColor: '#ffffff',
                  color: '#1976d2',
                  border: '1.5px dashed #1976d2',
                  padding: '11px',
                  borderRadius: '10px',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                <Upload size={17} />
                <span>ជ្រើសរើសឯកសារបម្រុងទុកដើម្បីស្តារទិន្នន័យ (Restore)</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
              </label>

              {/* Clear all old/sample data to start with real data */}
              <button
                onClick={clearAllDataForProduction}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  backgroundColor: '#fef2f2',
                  color: '#dc2626',
                  border: '1px solid #fecaca',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  marginTop: '8px'
                }}
              >
                <Trash2 size={15} />
                <span>លុបទិន្នន័យចាស់ទាំងអស់ (ចាប់ផ្តើមទិន្នន័យពិត)</span>
              </button>

              {/* Reset to default */}
              <button
                onClick={resetToDefault}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  backgroundColor: '#f5f5f5',
                  color: '#666',
                  border: '1px solid #ddd',
                  padding: '8px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  cursor: 'pointer',
                  marginTop: '8px'
                }}
              >
                <RefreshCw size={13} />
                <span>កំណត់ទិន្នន័យគំរូដើមឡើងវិញ (Reset to Default)</span>
              </button>
            </div>
          </div>

          {/* Role Permissions Card (នាយក / នាយករង កំណត់សិទ្ធិប្រើប្រាស់របស់ User) */}
          {(currentUser?.isAdmin || currentUser?.role?.includes('នាយក')) && (
            <div
              style={{
                background: '#ffffff',
                borderRadius: '14px',
                border: '1px solid #e0d8cc',
                padding: '22px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1e3a8a', fontWeight: 700, fontSize: '15px' }}>
                  <Users size={18} />
                  <span>កំណត់សិទ្ធិប្រើប្រាស់តាមតួនាទី (User Permissions)</span>
                </div>
                <button
                  type="button"
                  onClick={resetRolePermissions}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#f8fafc',
                    color: '#475569',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <RefreshCw size={12} />
                  <span>សិទ្ធិដើម</span>
                </button>
              </div>
              <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '12px', lineHeight: 1.5 }}>
                នាយក/នាយករង អាចបិទ ឬបើកមុខងារដែលតួនាទីនីមួយៗ (គ្រូបង្រៀន, បណ្ណារក្ស...) អាចចូលប្រើប្រាស់បាន។ (នាយកសាលាមានសិទ្ធិពេញលេញជានិច្ច)
              </p>

              {/* Role Tabs */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px' }}>
                {Object.keys(rolePermissions || {}).map((roleName) => {
                  const isActive = selectedPermissionRole === roleName;
                  return (
                    <button
                      key={roleName}
                      type="button"
                      onClick={() => setSelectedPermissionRole(roleName)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: isActive ? '1.5px solid #1e3a8a' : '1px solid #cbd5e1',
                        backgroundColor: isActive ? '#1e3a8a' : '#f8fafc',
                        color: isActive ? '#ffffff' : '#334155',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {roleName}
                    </button>
                  );
                })}
              </div>

              {/* Feature Toggle Switches */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '8px' }}>
                {(systemModules || []).map((mod) => {
                  const enabledList = rolePermissions?.[selectedPermissionRole] || [];
                  const isEnabled = enabledList.includes(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => toggleRolePermission(selectedPermissionRole, mod.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: isEnabled ? '1px solid #86efac' : '1px solid #e2e8f0',
                        backgroundColor: isEnabled ? '#f0fdf4' : '#f8fafc',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      <span style={{ fontSize: '12.5px', fontWeight: 700, color: isEnabled ? '#166534' : '#64748b' }}>
                        {mod.label}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          width: '38px',
                          height: '20px',
                          borderRadius: '12px',
                          padding: '2px',
                          backgroundColor: isEnabled ? '#059669' : '#cbd5e1',
                          justifyContent: isEnabled ? 'flex-end' : 'flex-start',
                          transition: 'all 0.15s ease',
                          flexShrink: 0
                        }}
                      >
                        <span
                          style={{
                            width: '16px',
                            height: '16px',
                            borderRadius: '50%',
                            backgroundColor: '#ffffff',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
                          }}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Telegram Bot Integration Card (ផ្ញើសេចក្តីជូនដំណឹងចូល Group Telegram សាលា) */}
          {(currentUser?.isAdmin || currentUser?.role?.includes('នាយក')) && (
            <div
              style={{
                background: '#ffffff',
                borderRadius: '14px',
                border: '1px solid #bae6fd',
                padding: '22px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0369a1', fontWeight: 700, fontSize: '15px' }}>
                  <Send size={18} />
                  <span>ភ្ជាប់ Telegram Bot (ផ្ញើចូល Group សាលា)</span>
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12.5px', fontWeight: 700, color: formData.telegramEnabled ? '#047857' : '#64748b' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(formData.telegramEnabled)}
                    onChange={(e) => setFormData({ ...formData, telegramEnabled: e.target.checked })}
                    style={{ width: '16px', height: '16px', accentColor: '#0284c7' }}
                  />
                  <span>{formData.telegramEnabled ? 'កំពុងបើកដំណើរការ' : 'បានបិទ'}</span>
                </label>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '12px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Telegram Bot Token (ពី @BotFather)</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="ឧ. 7123456789:AAHxxxxxxxxxxxxxxxxxxxxxxxx"
                    value={formData.telegramBotToken || ''}
                    onChange={(e) => setFormData({ ...formData, telegramBotToken: e.target.value })}
                    style={{ fontFamily: 'monospace', fontSize: '12.5px' }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                    <label className="form-label" style={{ marginBottom: 0 }}>Group Chat ID</label>
                    <button
                      type="button"
                      onClick={handleFetchTelegramGroups}
                      disabled={isFetchingTgGroups}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: '1px solid #bae6fd',
                        backgroundColor: '#e0f2fe',
                        color: '#0369a1',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: isFetchingTgGroups ? 'wait' : 'pointer'
                      }}
                    >
                      <Send size={12} />
                      <span>{isFetchingTgGroups ? 'កំពុងរក...' : 'ទាញយក Group ID ស្វ័យប្រវត្តិ'}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="ឧ. -1001234567890"
                    value={formData.telegramChatId || ''}
                    onChange={(e) => setFormData({ ...formData, telegramChatId: e.target.value })}
                    style={{ fontFamily: 'monospace', fontSize: '12.5px' }}
                  />
                  {tgGroups.length > 0 && (
                    <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {tgGroups.map((g) => (
                        <button
                          key={g.chatId}
                          type="button"
                          onClick={() => {
                            setFormData((prev) => ({ ...prev, telegramChatId: g.chatId }));
                            showToast(`បានជ្រើសរើស Group «${g.title}» (${g.chatId})`, 'success');
                          }}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '6px 10px',
                            borderRadius: '6px',
                            border: formData.telegramChatId === g.chatId ? '1.5px solid #0284c7' : '1px solid #cbd5e1',
                            backgroundColor: formData.telegramChatId === g.chatId ? '#e0f2fe' : '#f8fafc',
                            fontSize: '12px',
                            cursor: 'pointer'
                          }}
                        >
                          <strong>{g.title}</strong>
                          <span style={{ fontFamily: 'monospace', color: '#0369a1', fontWeight: 700 }}>{g.chatId}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                <button
                  type="button"
                  onClick={handleSaveTelegramSettings}
                  className="btn-primary"
                  style={{ backgroundColor: '#0284c7', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Save size={15} />
                  <span>រក្សាទុកការកំណត់ Telegram</span>
                </button>
                <button
                  type="button"
                  onClick={handleTestTelegram}
                  disabled={isTestingTelegram}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: '1px solid #a7f3d0',
                    backgroundColor: '#ecfdf5',
                    color: '#047857',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: isTestingTelegram ? 'wait' : 'pointer'
                  }}
                >
                  <Send size={14} />
                  <span>{isTestingTelegram ? 'កំពុងសាកល្បង...' : 'សាកល្បងផ្ញើសារទៅ Group'}</span>
                </button>
              </div>

              <div style={{ padding: '10px 12px', borderRadius: '8px', backgroundColor: '#f0f9ff', border: '1px solid #e0f2fe', fontSize: '11.5px', color: '#0c4a6e', lineHeight: 1.6 }}>
                <strong>របៀបរៀបចំរហ័ស៖</strong>
                <div>១. បើក Telegram → ស្វែងរក <code>@BotFather</code> → វាយ <code>/newbot</code> ដើម្បីទទួលបាន <strong>Bot Token</strong>។</div>
                <div>២. បន្ថែម Bot នោះចូលក្នុង <strong>Group Telegram របស់សាលា</strong> (ដំឡើងជា Admin ឬអនុញ្ញាតឲ្យផ្ញើសារ)។</div>
                <div>៣. រក <strong>Group Chat ID</strong> (ជាលេខចាប់ផ្តើមដោយ <code>-100...</code> តាមរយៈ <code>@RawDataBot</code> ឬ <code>@userinfobot</code>) រួចដាក់ខាងលើ។</div>
              </div>
            </div>
          )}

          {/* Desktop App Notice */}
          <div
            style={{
              background: '#f0fdf4',
              borderRadius: '14px',
              border: '1px solid #bbf7d0',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#166534', fontWeight: 700, fontSize: '14px' }}>
              <Monitor size={18} />
              <span>របៀបប្រើប្រាស់ជាកម្មវិធី Desktop លើ Windows</span>
            </div>
            <p style={{ fontSize: '12.5px', color: '#14532d', lineHeight: 1.5 }}>
              ដើម្បីបើកប្រើប្រាស់កម្មវិធីនេះផ្ទាល់លើអេក្រង់កុំព្យូទ័រ (Desktop) លោកនាយកគ្រាន់តែចុចទ្វេដងលើឯកសារ <strong>«បើកប្រព័ន្ធគ្រប់គ្រងសាលា.bat»</strong> នោះកម្មវិធីនឹងបើកពេញអេក្រង់ដោយស្វ័យប្រវត្តិតែម្តង។
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

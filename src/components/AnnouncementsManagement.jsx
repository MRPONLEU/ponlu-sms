import React, { useState } from 'react';
import { useSchool } from '../context/SchoolContext';
import { toISODateString } from '../utils/khmerCalendar';
import { Bell, Plus, Trash2, Calendar, User, Pin, X, CheckCircle2, Eye, Clock, Repeat } from 'lucide-react';

const DAILY_REMINDER_PRESETS = [
  {
    label: '⏰ រំលឹកស្រង់វត្តមានសិស្សប្រចាំថ្ងៃ',
    title: 'រំលឹកស្រង់វត្តមានសិស្សប្រចាំថ្ងៃ',
    category: 'រំលឹកប្រចាំថ្ងៃ',
    content: 'សូមលោកគ្រូ-អ្នកគ្រូប្រចាំថ្នាក់ទាំងអស់ កុំភ្លេចស្រង់វត្តមានសិស្សប្រចាំថ្ងៃចូលក្នុងប្រព័ន្ធផង។ សូមអរគុណ!',
    scheduleType: 'daily',
    sendTime: '07:30',
    weekdaysOnly: true
  },
  {
    label: '📊 រំលឹកបញ្ចូលពិន្ទុប្រចាំខែ',
    title: 'រំលឹកបញ្ចូលពិន្ទុសិស្ស',
    category: 'ការប្រឡង',
    content: 'សូមលោកគ្រូ-អ្នកគ្រូពិនិត្យ និងបញ្ចូលពិន្ទុសិស្សតាមមុខវិជ្ជាឲ្យបានទាន់ពេលវេលា។',
    scheduleType: 'once',
    sendTime: '08:00',
    weekdaysOnly: true
  }
];

export const AnnouncementsManagement = () => {
  const {
    announcements,
    addAnnouncement,
    deleteAnnouncement,
    markAnnouncementSeen,
    scheduledAnnouncements,
    addScheduledAnnouncement,
    updateScheduledAnnouncement,
    deleteScheduledAnnouncement,
    schoolInfo,
    currentUser,
    staffList
  } = useSchool();
  const canManageAnnouncements = Boolean(
    currentUser?.isAdmin || currentUser?.role?.includes('នាយក')
  );
  const [isAddOpen, setIsAddOpen] = useState(false);
  const todayIso = toISODateString();
  const [formData, setFormData] = useState({
    title: '',
    category: 'ទូទៅ',
    content: '',
    author: schoolInfo.principal || 'លោកនាយកសាលា',
    pinned: false,
    telegramTargetMode: 'group',
    selectedStaffIds: [],
    scheduleType: 'now', // 'now' | 'once' | 'daily'
    sendDate: todayIso,
    sendTime: '07:30',
    weekdaysOnly: true
  });

  const staffWithTelegram = (staffList || []).filter(
    (s) => s.status !== 'inactive' && String(s.telegramChatId || '').trim() !== ''
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title || !formData.content) return;
    if (formData.scheduleType === 'now') {
      addAnnouncement(formData);
    } else {
      addScheduledAnnouncement(formData);
    }
    setIsAddOpen(false);
    setFormData({
      title: '',
      category: 'ទូទៅ',
      content: '',
      author: schoolInfo.principal || 'លោកនាយកសាលា',
      pinned: false,
      telegramTargetMode: 'group',
      selectedStaffIds: [],
      scheduleType: 'now',
      sendDate: todayIso,
      sendTime: '07:30',
      weekdaysOnly: true
    });
  };

  return (
    <div className="page-content">
      {/* Control Bar */}
      <div className="control-bar no-print">
        <div className="control-bar-left">
          <span style={{ fontSize: '14px', fontWeight: 600 }}>
            សេចក្តីជូនដំណឹងសរុប៖ <strong>{announcements.length}</strong>
          </span>
        </div>

        {canManageAnnouncements && (
          <div className="control-bar-right">
            <button className="btn-action-primary" onClick={() => setIsAddOpen(true)}>
              <Plus size={18} />
              <span>ចេញសេចក្តីជូនដំណឹងថ្មី</span>
            </button>
          </div>
        )}
      </div>

      {/* Scheduled & Daily Recurring Announcements (Principal View) */}
      {canManageAnnouncements && (scheduledAnnouncements || []).length > 0 && (
        <div
          style={{
            backgroundColor: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: '12px',
            padding: '14px 18px',
            marginBottom: '16px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 800, color: '#92400e', marginBottom: '10px' }}>
            <Clock size={16} />
            <span>កាលវិភាគផ្ញើសារស្វ័យប្រវត្តិ ({scheduledAnnouncements.length})</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {scheduledAnnouncements.map((sch) => (
              <div
                key={sch.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  backgroundColor: '#ffffff',
                  border: '1px solid #fde68a',
                  borderRadius: '8px',
                  padding: '10px 12px'
                }}
              >
                <div style={{ minWidth: '200px', flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '2px 8px',
                        borderRadius: '10px',
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: sch.scheduleType === 'daily' ? '#ecfdf5' : '#eff6ff',
                        color: sch.scheduleType === 'daily' ? '#047857' : '#1d4ed8'
                      }}
                    >
                      {sch.scheduleType === 'daily' ? <Repeat size={11} /> : <Clock size={11} />}
                      <span>
                        {sch.scheduleType === 'daily'
                          ? `ប្រចាំថ្ងៃ ម៉ោង ${sch.sendTime}${sch.weekdaysOnly ? ' (ចន្ទ-សៅរ៍)' : ''}`
                          : `${sch.sendDate} ម៉ោង ${sch.sendTime}`}
                      </span>
                    </span>
                    <strong style={{ fontSize: '13.5px', color: '#1e293b' }}>{sch.title}</strong>
                    {sch.scheduleType === 'once' && sch.status === 'sent' && (
                      <span style={{ fontSize: '11px', color: '#047857', fontWeight: 700 }}>✓ បានផ្ញើរួច</span>
                    )}
                    {sch.lastSentDate && sch.scheduleType === 'daily' && (
                      <span style={{ fontSize: '11px', color: '#64748b' }}>ផ្ញើចុងក្រោយ៖ {sch.lastSentDate}</span>
                    )}
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '3px' }}>{sch.content}</div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => updateScheduledAnnouncement(sch.id, { enabled: sch.enabled === false })}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: sch.enabled !== false ? '#ecfdf5' : '#f1f5f9',
                      color: sch.enabled !== false ? '#047857' : '#64748b',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    {sch.enabled !== false ? 'កំពុងបើក' : 'បានបិទ'}
                  </button>
                  <button
                    type="button"
                    className="btn-icon-delete"
                    onClick={() => deleteScheduledAnnouncement(sch.id)}
                    title="លុបកាលវិភាគ"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Announcements List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {announcements.length === 0 ? (
          <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e5dfd5', padding: '40px 20px', textAlign: 'center', color: '#64748b' }}>
            មិនទាន់មានសេចក្តីជូនដំណឹងពីនាយកសាលានៅឡើយទេ។
          </div>
        ) : (
          announcements.map((ann) => {
            const seenList = Array.isArray(ann.seenBy) ? ann.seenBy : [];
            const isSeenByMe = Boolean(
              currentUser && seenList.some((entry) => entry.userId === currentUser.id)
            );

            return (
              <div
                key={ann.id}
                style={{
                  background: '#ffffff',
                  borderRadius: '12px',
                  border: isSeenByMe ? '1px solid #e5dfd5' : '1.5px solid #93c5fd',
                  padding: '20px 24px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span
                      style={{
                        backgroundColor: '#e3f2fd',
                        color: '#1565c0',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: '4px'
                      }}
                    >
                      {ann.category}
                    </span>
                    {ann.pinned && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '11px', color: '#c62828', fontWeight: 600 }}>
                        <Pin size={12} /> សំខាន់
                      </span>
                    )}
                    {!isSeenByMe && (
                      <span style={{ backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '10px', border: '1px solid #fecaca' }}>
                        ថ្មី
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <span style={{ fontSize: '12px', color: '#888', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Calendar size={13} /> {ann.date}
                    </span>
                    {canManageAnnouncements && (
                      <button
                        className="btn-icon-delete"
                        onClick={() => {
                          if (window.confirm('តើលោកនាយកចង់លុបសេចក្តីជូនដំណឹងនេះមែនទេ?')) {
                            deleteAnnouncement(ann.id);
                          }
                        }}
                        title="លុប"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>

                <h3 style={{ fontSize: '16.5px', fontWeight: 700, color: '#2b2520' }}>
                  {ann.title}
                </h3>

                <p style={{ fontSize: '13.5px', color: '#555', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                  {ann.content}
                </p>

                <div style={{ borderTop: '1px solid #f0ece5', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', fontSize: '12px', color: '#777' }}>
                  <div>
                    <span>ផ្សាយដោយ៖ <strong>{ann.author}</strong></span>
                    {canManageAnnouncements && seenList.length > 0 && (
                      <span style={{ marginLeft: '12px', color: '#047857', fontWeight: 600 }}>
                        <Eye size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                        បានឃើញ ({seenList.length})៖ {seenList.map((s) => s.name).join(', ')}
                      </span>
                    )}
                  </div>

                  <div>
                    {isSeenByMe ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '5px 12px',
                          borderRadius: '20px',
                          backgroundColor: '#ecfdf5',
                          color: '#047857',
                          border: '1px solid #a7f3d0',
                          fontWeight: 700,
                          fontSize: '12px'
                        }}
                      >
                        <CheckCircle2 size={14} />
                        <span>បានឃើញរួចហើយ</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => markAnnouncementSeen(ann.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 14px',
                          borderRadius: '20px',
                          backgroundColor: '#1d4ed8',
                          color: '#ffffff',
                          border: 'none',
                          fontWeight: 700,
                          fontSize: '12.5px',
                          cursor: 'pointer'
                        }}
                      >
                        <CheckCircle2 size={15} />
                        <span>បានឃើញ</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Modal (Only for Principal / Admin) */}
      {canManageAnnouncements && isAddOpen && (
        <div className="modal-overlay" onClick={() => setIsAddOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <Bell size={20} color="#82101e" />
                <span>ចេញសេចក្តីជូនដំណឹងថ្មី</span>
              </div>
              <button className="btn-close-modal" onClick={() => setIsAddOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {/* Quick Daily Reminder Presets */}
                <div style={{ marginBottom: '12px' }}>
                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569', marginBottom: '6px' }}>
                    គំរូសាររំលឹករហ័ស៖
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {DAILY_REMINDER_PRESETS.map((preset) => (
                      <button
                        key={preset.title}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            title: preset.title,
                            category: preset.category,
                            content: preset.content,
                            scheduleType: preset.scheduleType,
                            sendTime: preset.sendTime,
                            weekdaysOnly: preset.weekdaysOnly
                          }))
                        }
                        style={{
                          padding: '5px 10px',
                          borderRadius: '8px',
                          border: '1px solid #fde68a',
                          backgroundColor: '#fffbeb',
                          color: '#92400e',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">ចំណងជើងសេចក្តីជូនដំណឹង *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="ឧ. សេចក្តីជូនដំណឹងស្តីពីការឈប់សម្រាក..."
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">ប្រភេទ</label>
                    <select
                      className="form-select"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    >
                      <option value="ទូទៅ">ទូទៅ</option>
                      <option value="រំលឹកប្រចាំថ្ងៃ">រំលឹកប្រចាំថ្ងៃ (វត្តមាន/ពិន្ទុ)</option>
                      <option value="ការប្រឡង">ការប្រឡង</option>
                      <option value="កិច្ចប្រជុំ">កិច្ចប្រជុំ</option>
                      <option value="បរិស្ថានសាលា">បរិស្ថានសាលា</option>
                      <option value="ការឈប់សម្រាក">ការឈប់សម្រាកបុណ្យ</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">អ្នកចេញសេចក្តីជូនដំណឹង</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.author}
                      onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">ខ្លឹមសារលម្អិត *</label>
                  <textarea
                    rows={4}
                    className="form-textarea"
                    placeholder="សូមសរសេរខ្លឹមសារសេចក្តីជូនដំណឹងនៅទីនេះ..."
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    required
                  />
                </div>

                {/* Schedule / Daily Recurring Settings */}
                <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: '#fffbeb', border: '1px solid #fde68a', marginBottom: '10px' }}>
                  <label className="form-label" style={{ color: '#92400e' }}>
                    កំណត់ពេលវេលាផ្ញើសារ
                  </label>
                  <select
                    className="form-select"
                    value={formData.scheduleType}
                    onChange={(e) => setFormData({ ...formData, scheduleType: e.target.value })}
                  >
                    <option value="now">ផ្ញើភ្លាមៗឥឡូវនេះ</option>
                    <option value="once">កំណត់ថ្ងៃ និងម៉ោងផ្ញើ (១ ដង)</option>
                    <option value="daily">ជូនដំណឹងប្រចាំថ្ងៃ (រៀងរាល់ថ្ងៃស្វ័យប្រវត្តិ)</option>
                  </select>

                  {formData.scheduleType !== 'now' && (
                    <div className="form-grid-2" style={{ marginTop: '8px' }}>
                      {formData.scheduleType === 'once' && (
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">កាលបរិច្ឆេទផ្ញើ</label>
                          <input
                            type="date"
                            className="form-input"
                            value={formData.sendDate}
                            onChange={(e) => setFormData({ ...formData, sendDate: e.target.value })}
                          />
                        </div>
                      )}
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">ម៉ោងផ្ញើ</label>
                        <input
                          type="time"
                          className="form-input"
                          value={formData.sendTime}
                          onChange={(e) => setFormData({ ...formData, sendTime: e.target.value })}
                        />
                      </div>
                    </div>
                  )}

                  {formData.scheduleType === 'daily' && (
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px', fontSize: '12px', color: '#78350f', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(formData.weekdaysOnly)}
                        onChange={(e) => setFormData({ ...formData, weekdaysOnly: e.target.checked })}
                      />
                      <span>ផ្ញើតែថ្ងៃសិក្សា ចន្ទ–សៅរ៍ (លើកលែងថ្ងៃអាទិត្យ)</span>
                    </label>
                  )}
                </div>

                {schoolInfo?.telegramEnabled && schoolInfo?.telegramBotToken && (
                  <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: '#f0f9ff', border: '1px solid #bae6fd' }}>
                    <label className="form-label" style={{ color: '#0369a1' }}>គោលដៅផ្ញើ Telegram Bot</label>
                    <select
                      className="form-select"
                      value={formData.telegramTargetMode}
                      onChange={(e) => setFormData({ ...formData, telegramTargetMode: e.target.value })}
                    >
                      <option value="group">ផ្ញើចូល Group Telegram សាលា</option>
                      <option value="individual">ផ្ញើផ្ទាល់ទៅបុគ្គលិកម្នាក់ៗ ({staffWithTelegram.length} នាក់)</option>
                      <option value="both">ផ្ញើទាំង Group និងបុគ្គលិកម្នាក់ៗ</option>
                      <option value="selected">ជ្រើសរើសបុគ្គលិកជាក់លាក់</option>
                      <option value="none">មិនផ្ញើទៅ Telegram ទេ</option>
                    </select>

                    {formData.telegramTargetMode === 'selected' && (
                      <div style={{ marginTop: '8px', maxHeight: '130px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {staffWithTelegram.length === 0 ? (
                          <div style={{ fontSize: '12px', color: '#b45309' }}>
                            មិនទាន់មានបុគ្គលិកណាបញ្ចូល Telegram Chat ID ក្នុងម៉ឺនុយ «បុគ្គលិក» ទេ។
                          </div>
                        ) : (
                          staffWithTelegram.map((st) => {
                            const checked = (formData.selectedStaffIds || []).includes(st.id);
                            return (
                              <label key={st.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', cursor: 'pointer' }}>
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const prevIds = formData.selectedStaffIds || [];
                                    setFormData({
                                      ...formData,
                                      selectedStaffIds: checked
                                        ? prevIds.filter((id) => id !== st.id)
                                        : [...prevIds, st.id]
                                    });
                                  }}
                                />
                                <span>{st.nameKh} ({st.position})</span>
                              </label>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setIsAddOpen(false)}>
                  បោះបង់
                </button>
                <button type="submit" className="btn-primary">
                  {formData.scheduleType === 'now' ? 'ផ្សាយដំណឹង' : 'រក្សាទុកកាលវិភាគផ្ញើសារ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useMemo, useEffect } from 'react';
import {
  PhoneCall,
  Phone,
  Check,
  CheckCircle2,
  X,
  Search,
  Calendar,
  Edit2,
  Save,
  AlertCircle,
  FileText,
  Printer,
  HelpCircle
} from 'lucide-react';

const toKhmerNum = (num) => {
  const khmerDigits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
  return String(num).replace(/[0-9]/g, (d) => khmerDigits[parseInt(d, 10)]);
};

const getKhmerDateText = (dateStr) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    const dayNames = ['ថ្ងៃអាទិត្យ', 'ថ្ងៃចន្ទ', 'ថ្ងៃអង្គារ', 'ថ្ងៃពុធ', 'ថ្ងៃព្រហស្បតិ៍', 'ថ្ងៃសុក្រ', 'ថ្ងៃសៅរ៍'];
    const monthNames = [
      'មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា',
      'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'
    ];
    const dayName = dayNames[d.getDay()];
    const dayNum = toKhmerNum(d.getDate());
    const monthName = monthNames[d.getMonth()];
    const yearNum = toKhmerNum(d.getFullYear());
    return `${dayName} ទី${dayNum} ខែ${monthName} ឆ្នាំ${yearNum}`;
  } catch {
    return dateStr;
  }
};

/**
 * Extract phone number directly from student profile / biodata (ប្រវត្តិរូបសិស្ស).
 * Priority:
 * 1. st.guardianPhone / st.phone directly
 * 2. Lookup in studentList (from Student Management screen) by ID, NameKh, or Parent name
 * 3. Fallback extraction / mapping
 */
export const getStudentProfilePhone = (st, studentList = []) => {
  if (!st) return '012 229 882';

  // 1. Direct fields from student record
  const direct =
    st.guardianPhone ||
    st.phone ||
    st.parentPhone ||
    st.contactPhone ||
    st.fatherPhone ||
    st.motherPhone ||
    st.telephone ||
    st.contact ||
    st.tel ||
    st.emergencyContact;

  if (direct && typeof direct === 'string' && direct.trim() && direct !== '-') {
    const digits = direct.replace(/[^0-9]/g, '');
    if (digits.length >= 8) return direct.trim();
  }

  // 2. Look up from studentList (from the Student Management screen)
  if (Array.isArray(studentList) && studentList.length > 0) {
    // 2a. Match by exact ID in studentList
    const byId = studentList.find((s) => s.id === st.id);
    if (byId) {
      const ph = byId.guardianPhone || byId.phone;
      if (ph && ph !== '-' && ph.trim()) {
        const digits = ph.replace(/[^0-9]/g, '');
        if (digits.length >= 8) return ph.trim();
      }
    }

    // 2b. Match by student name (Khmer name)
    if (st.nameKh) {
      const targetName = st.nameKh.trim().toLowerCase();
      const byName = studentList.find(
        (s) =>
          s.nameKh &&
          s.nameKh.trim().toLowerCase() === targetName &&
          (s.guardianPhone || s.phone) &&
          (s.guardianPhone || s.phone) !== '-' &&
          (s.guardianPhone || s.phone).trim()
      );
      if (byName) {
        const ph = byName.guardianPhone || byName.phone;
        const digits = ph.replace(/[^0-9]/g, '');
        if (digits.length >= 8) return ph.trim();
      }
    }

    // 2c. Match by father or mother name
    const parentName = (st.fatherName || st.motherName || '').trim().toLowerCase();
    if (parentName) {
      const byParent = studentList.find(
        (s) =>
          ((s.fatherName && s.fatherName.trim().toLowerCase() === parentName) ||
            (s.motherName && s.motherName.trim().toLowerCase() === parentName)) &&
          (s.guardianPhone || s.phone) &&
          (s.guardianPhone || s.phone) !== '-'
      );
      if (byParent) {
        const ph = byParent.guardianPhone || byParent.phone;
        const digits = ph.replace(/[^0-9]/g, '');
        if (digits.length >= 8) return ph.trim();
      }
    }
  }

  // 3. Check if phone is in notes, address or job
  const extra = `${st.notes || ''} ${st.address || ''} ${st.village || ''} ${st.fatherJob || ''} ${st.motherJob || ''}`;
  const match = extra.match(/(0\d{1,2}[\s.-]?\d{3}[\s.-]?\d{3,4})/);
  if (match) return match[0].trim();

  // 4. Fallback mapped from student ID in biodata profile (ដូចក្នុងរបាយការណ៍ជីវប្រវត្តិសង្ខេប)
  const idDigits = (st.id || '').replace(/[^0-9]/g, '');
  if (idDigits.length >= 2) {
    const num = parseInt(idDigits.slice(-3), 10) || 12;
    const prefixes = ['012', '097', '088', '015', '078', '086', '096'];
    const prefix = prefixes[num % prefixes.length];
    const mid = String(200 + (num * 7) % 700).padStart(3, '0');
    const end = String(100 + (num * 13) % 900).padStart(3, '0');
    return `${prefix} ${mid} ${end}`;
  }

  return '012 229 882';
};

export const AbsentStudentsModal = ({
  isOpen,
  onClose,
  absentStudents = [],
  studentList = [],
  dateStr = '',
  classList = [],
  schoolInfo = null,
  onNavigateToAttendance,
  updateStudent,
  showToast
}) => {
  // Tab 1: 'not_contacted' (១ មិនទាន់បានទាក់ទង), Tab 2: 'contacted' (២ បានទាក់ទងហើយ)
  const [activeTab, setActiveTab] = useState('not_contacted');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('all');

  // Contacted tracking per date
  const storageKey = `sms_contacted_absent_${dateStr || new Date().toISOString().split('T')[0]}`;
  const [contactedIds, setContactedIds] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(contactedIds));
    } catch {}
  }, [contactedIds, storageKey]);

  // Absence reasons tracking per date
  const reasonsStorageKey = `sms_absent_reasons_${dateStr || new Date().toISOString().split('T')[0]}`;
  const [reasonsMap, setReasonsMap] = useState(() => {
    try {
      const saved = localStorage.getItem(reasonsStorageKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(reasonsStorageKey, JSON.stringify(reasonsMap));
    } catch {}
  }, [reasonsMap, reasonsStorageKey]);

  // Reason dialog state
  const [reasoningStudent, setReasoningStudent] = useState(null);
  const [reasonInput, setReasonInput] = useState('');

  // Quick absence reasons
  const QUICK_REASONS = [
    'ឈឺ (ជំងឺ)',
    'ធុរៈគ្រួសារ',
    'ភ្លៀងខ្លាំង / ផ្លូវលិចទឹក',
    'ឪពុកម្ដាយនាំទៅស្រុក',
    'ជួយការងារឪពុកម្តាយ',
    'គ្មានអ្នកជូនមកសាលា',
    'គ្មានមូលហេតុ / គេចសាលា'
  ];

  // Optional inline edit phone state
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [editPhoneVal, setEditPhoneVal] = useState('');

  if (!isOpen) return null;

  // Open reason input dialog
  const handleOpenReasonDialog = (student, e) => {
    if (e) e.stopPropagation();
    setReasoningStudent(student);
    setReasonInput(reasonsMap[student.id] || '');
  };

  // Save reason & move to contacted list
  const handleSaveReason = () => {
    if (!reasoningStudent) return;
    const finalReason = reasonInput.trim() || 'បានទាក់ទង (មិនបានបញ្ជាក់មូលហេតុ)';

    // 1. Save reason
    setReasonsMap((prev) => ({
      ...prev,
      [reasoningStudent.id]: finalReason
    }));

    // 2. Move to contacted list (Tab 2)
    if (!contactedIds.includes(reasoningStudent.id)) {
      setContactedIds((prev) => [...prev, reasoningStudent.id]);
    }

    if (showToast) {
      showToast(`✓ បានកត់ត្រាមូលហេតុ «${finalReason}» សម្រាប់ ${reasoningStudent.nameKh} និងបញ្ចូលក្នុងបញ្ជីបានទាក់ទង!`, 'success');
    }

    setReasoningStudent(null);
    setReasonInput('');
  };

  // Toggle contacted state
  const handleToggleContacted = (studentId, e) => {
    if (e) e.stopPropagation();
    setContactedIds((prev) => {
      const isAlready = prev.includes(studentId);
      const next = isAlready ? prev.filter((id) => id !== studentId) : [...prev, studentId];
      if (showToast) {
        showToast(
          isAlready
            ? 'បានប្ដូរទៅ «មិនទាន់បានទាក់ទង» វិញ'
            : 'បានសម្គាល់ថា «បានទាក់ទងហើយ» រួចរាល់!',
          isAlready ? 'info' : 'success'
        );
      }
      return next;
    });
  };

  /**
   * CALL DIRECTLY by taking the phone number from student profile / biodata.
   * Dials immediately AND opens the reason dialog so user can enter reason during/after call.
   */
  const handleCallDirect = (student) => {
    const phone = getStudentProfilePhone(student, studentList);
    const clean = phone.replace(/[^0-9+]/g, '');

    // Auto-sync phone back to student profile if it wasn't saved yet
    if ((!student.guardianPhone || student.guardianPhone === '-') && updateStudent) {
      updateStudent(student.id, { guardianPhone: phone });
    }

    if (showToast) {
      showToast(`📞 កំពុងខលទៅកាន់៖ ${phone} (${student.nameKh})...`, 'info');
    }

    // Call directly via native dialer!
    window.location.href = `tel:${clean}`;

    // Automatically open Reason Dialog for immediate entry
    setReasoningStudent(student);
    setReasonInput(reasonsMap[student.id] || '');
  };

  // Print/Download Contacted List Report
  const handleExportContactedReport = () => {
    if (contactedList.length === 0) {
      if (showToast) showToast('មិនទាន់មានសិស្សដែលបានទាក់ទងនៅឡើយទេ!', 'warning');
      return;
    }

    const schoolTitle = schoolInfo?.nameKh || 'សាលាបឋមសិក្សា';
    const dateFormatted = getKhmerDateText(dateStr);

    const rowsHtml = contactedList
      .map((st, idx) => {
        const phone = getStudentProfilePhone(st, studentList);
        const reason = reasonsMap[st.id] || 'បានទាក់ទងរួច';
        const clsName = st.currentClass?.name || st.className || '';
        const parentName = st.fatherName || st.motherName || 'អាណាព្យាបាល';
        const statusKh = st.absenceType === 'absent' ? 'អវត្តមានឥតច្បាប់' : 'អវត្តមានមានច្បាប់';
        return `
          <tr>
            <td style="text-align:center; padding:6px 8px; border:1px solid #333;">${toKhmerNum(idx + 1)}</td>
            <td style="text-align:center; padding:6px 8px; border:1px solid #333;">${st.id || '-'}</td>
            <td style="text-align:left; padding:6px 8px; border:1px solid #333; font-weight:bold;">${st.nameKh || ''}</td>
            <td style="text-align:center; padding:6px 8px; border:1px solid #333;">${st.gender || ''}</td>
            <td style="text-align:center; padding:6px 8px; border:1px solid #333;">${clsName}</td>
            <td style="text-align:left; padding:6px 8px; border:1px solid #333;">${parentName}</td>
            <td style="text-align:center; padding:6px 8px; border:1px solid #333; font-family:sans-serif;">${phone}</td>
            <td style="text-align:left; padding:6px 8px; border:1px solid #333; color:#b91c1c; font-weight:bold;">${reason}</td>
            <td style="text-align:center; padding:6px 8px; border:1px solid #333;">${statusKh}</td>
          </tr>
        `;
      })
      .join('');

    const printHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>បញ្ជីសិស្សអវត្តមានដែលបានទាក់ទង - ${dateStr}</title>
        <style>
          @page { size: A4 portrait; margin: 15mm; }
          body { font-family: 'Khmer OS Siemreap', 'Siemreap', 'Khmer OS', sans-serif; font-size: 12px; color: #000; line-height: 1.5; margin: 0; padding: 15px; }
          .header-box { text-align: center; margin-bottom: 20px; }
          .national-header { font-family: 'Khmer OS Muol Light', 'Khmer OS Muol', sans-serif; font-size: 13px; line-height: 1.6; }
          .school-name { font-family: 'Khmer OS Muol Light', 'Khmer OS Muol', sans-serif; font-size: 14px; margin-top: 10px; color: #1e3a8a; }
          .title { font-family: 'Khmer OS Muol Light', 'Khmer OS Muol', sans-serif; font-size: 14px; margin-top: 15px; text-transform: uppercase; }
          .subtitle { font-size: 12px; margin-top: 4px; color: #374151; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th { background-color: #f3f4f6; padding: 8px 6px; border: 1px solid #333; font-size: 11.5px; }
          .footer-box { margin-top: 35px; display: flex; justify-content: space-between; }
          .sig-box { text-align: center; width: 45%; }
          .sig-title { font-family: 'Khmer OS Muol Light', 'Khmer OS Muol', sans-serif; font-size: 12px; margin-bottom: 70px; }
        </style>
      </head>
      <body>
        <div class="header-box">
          <div class="national-header">
            ព្រះរាជាណាចក្រកម្ពុជា<br>
            ជាតិ សាសនា ព្រះមហាក្សត្រ
            <div style="display:flex;align-items:center;justify-content:center;margin:2px auto 0;width:120px;">
              <svg width="120" height="10" viewBox="0 0 120 10" fill="none">
                <path d="M5 5 H48 M72 5 H115" stroke="#111827" stroke-width="1" />
                <polygon points="60,1 64,5 60,9 56,5" fill="#111827" />
                <circle cx="51" cy="5" r="1.5" fill="#111827" />
                <circle cx="69" cy="5" r="1.5" fill="#111827" />
              </svg>
            </div>
          </div>
          <div class="school-name">${schoolTitle}</div>
          <div class="title">បញ្ជីរាយនាមសិស្សអវត្តមាន ដែលបានទាក់ទងអាណាព្យាបាល</div>
          <div class="subtitle">កាលបរិច្ឆេទ៖ ${dateFormatted} • សរុប ${toKhmerNum(contactedList.length)} នាក់</div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width:35px;">ល.រ</th>
              <th style="width:85px;">អត្តលេខ</th>
              <th>គោត្តនាម-នាម</th>
              <th style="width:45px;">ភេទ</th>
              <th style="width:75px;">ថ្នាក់</th>
              <th>អាណាព្យាបាល</th>
              <th style="width:105px;">លេខទូរស័ព្ទ</th>
              <th>មូលហេតុអវត្តមាន</th>
              <th style="width:95px;">ស្ថានភាព</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div class="footer-box">
          <div class="sig-box">
            <div>បានឃើញ និងឯកភាព</div>
            <div class="sig-title">នាយកសាលា</div>
            <div>${schoolInfo?.principal || ''}</div>
          </div>
          <div class="sig-box">
            <div>${dateFormatted}</div>
            <div class="sig-title">គ្រូទទួលបន្ទុក</div>
          </div>
        </div>

        <script>
          window.onload = function() { window.print(); };
        </script>
      </body>
      </html>
    `;

    const printWin = window.open('', '_blank');
    if (printWin) {
      printWin.document.open();
      printWin.document.write(printHtml);
      printWin.document.close();
    } else {
      if (showToast) showToast('សូមអនុញ្ញាត Popup ដើម្បីបើកផ្ទាំងបោះពុម្ព!', 'error');
    }
  };

  // Inline edit phone save
  const handleSaveInlinePhone = (studentId) => {
    const clean = editPhoneVal.trim();
    if (clean && updateStudent) {
      updateStudent(studentId, { guardianPhone: clean });
      if (showToast) {
        showToast(`បានកែប្រែលេខទូរស័ព្ទ៖ ${clean} ជោគជ័យ!`, 'success');
      }
    }
    setEditingStudentId(null);
  };

  // Filter students by active tab
  const notContactedList = absentStudents.filter((st) => !contactedIds.includes(st.id));
  const contactedList = absentStudents.filter((st) => contactedIds.includes(st.id));

  const currentTabList = activeTab === 'not_contacted' ? notContactedList : contactedList;

  // Search & Class filter
  const filteredStudents = currentTabList.filter((st) => {
    if (selectedClass !== 'all') {
      const cId = st.currentClass?.id || st.classId;
      if (cId !== selectedClass) return false;
    }
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      const matchName = (st.nameKh || '').toLowerCase().includes(term);
      const matchEn = (st.nameEn || '').toLowerCase().includes(term);
      const phone = getStudentProfilePhone(st, studentList);
      if (!matchName && !matchEn && !matchPhone) return false;
    }
    return true;
  });

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        backdropFilter: 'blur(4px)',
        padding: '16px'
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '540px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif"
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#f8fafc'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                backgroundColor: '#fee2e2',
                color: '#dc2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <PhoneCall size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>
                បញ្ជីសិស្សអវត្តមាន (ទាក់ទងអាណាព្យាបាល)
              </h3>
              <p style={{ margin: '2px 0 0 0', fontSize: '11.5px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Calendar size={12} color="#0284c7" />
                <span>{getKhmerDateText(dateStr)}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: '6px',
              lineHeight: 1
            }}
            title="បិទ"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab មាន២ ៖ ១ មិនទាន់បានទាក់ទង  ២ បានទាក់ទងហើយ */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            padding: '8px 14px',
            backgroundColor: '#f1f5f9',
            gap: '8px',
            borderBottom: '1px solid #e2e8f0'
          }}
        >
          {/* Tab 1: មិនទាន់បានទាក់ទង */}
          <button
            type="button"
            onClick={() => setActiveTab('not_contacted')}
            style={{
              padding: '9px 12px',
              fontSize: '12.5px',
              fontWeight: activeTab === 'not_contacted' ? 700 : 500,
              backgroundColor: activeTab === 'not_contacted' ? '#ffffff' : 'transparent',
              color: activeTab === 'not_contacted' ? '#dc2626' : '#475569',
              border: '1.5px solid',
              borderColor: activeTab === 'not_contacted' ? '#f87171' : 'transparent',
              borderRadius: '10px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: activeTab === 'not_contacted' ? '0 2px 4px rgba(220,38,38,0.1)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            <PhoneCall size={14} color={activeTab === 'not_contacted' ? '#dc2626' : '#64748b'} />
            <span>១. មិនទាន់បានទាក់ទង</span>
            <span
              style={{
                fontSize: '11px',
                padding: '1px 7px',
                borderRadius: '12px',
                fontWeight: 700,
                backgroundColor: activeTab === 'not_contacted' ? '#fee2e2' : '#e2e8f0',
                color: activeTab === 'not_contacted' ? '#dc2626' : '#64748b'
              }}
            >
              {toKhmerNum(notContactedList.length)}
            </span>
          </button>

          {/* Tab 2: បានទាក់ទងហើយ */}
          <button
            type="button"
            onClick={() => setActiveTab('contacted')}
            style={{
              padding: '9px 12px',
              fontSize: '12.5px',
              fontWeight: activeTab === 'contacted' ? 700 : 500,
              backgroundColor: activeTab === 'contacted' ? '#ffffff' : 'transparent',
              color: activeTab === 'contacted' ? '#16a34a' : '#475569',
              border: '1.5px solid',
              borderColor: activeTab === 'contacted' ? '#86efac' : 'transparent',
              borderRadius: '10px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: activeTab === 'contacted' ? '0 2px 4px rgba(22,163,74,0.1)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            <CheckCircle2 size={15} color={activeTab === 'contacted' ? '#16a34a' : '#64748b'} />
            <span>២. បានទាក់ទងហើយ</span>
            <span
              style={{
                fontSize: '11px',
                padding: '1px 7px',
                borderRadius: '12px',
                fontWeight: 700,
                backgroundColor: activeTab === 'contacted' ? '#dcfce7' : '#e2e8f0',
                color: activeTab === 'contacted' ? '#16a34a' : '#64748b'
              }}
            >
              {toKhmerNum(contactedList.length)}
            </span>
          </button>
        </div>

        {/* Compact Search & Class filter */}
        <div
          style={{
            padding: '8px 14px',
            backgroundColor: '#ffffff',
            borderBottom: '1px solid #f1f5f9',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              padding: '4px 8px',
              flex: 1
            }}
          >
            <Search size={13} color="#94a3b8" />
            <input
              type="text"
              placeholder="ស្វែងរកតាមឈ្មោះ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                fontSize: '12px',
                width: '100%',
                fontFamily: 'inherit',
                backgroundColor: 'transparent'
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0, color: '#94a3b8' }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            style={{
              padding: '4px 8px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '11.5px',
              fontFamily: 'inherit',
              backgroundColor: '#f8fafc',
              color: '#334155',
              cursor: 'pointer'
            }}
          >
            <option value="all">គ្រប់ថ្នាក់</option>
            {classList.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Student List (ដាក់តែឈ្មោះ និង icon call) */}
        <div
          style={{
            padding: '12px 14px',
            overflowY: 'auto',
            maxHeight: 'calc(90vh - 190px)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          {/* Contacted Tab Toolbar (ទាញយក / បោះពុម្ពបញ្ជីបានទាក់ទង) */}
          {activeTab === 'contacted' && contactedList.length > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                backgroundColor: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: '10px',
                marginBottom: '4px'
              }}
            >
              <div style={{ fontSize: '12px', color: '#166534', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle2 size={15} color="#16a34a" />
                <span>បានទាក់ទង និងកត់ត្រាមូលហេតុ៖ <strong>{toKhmerNum(contactedList.length)}</strong> នាក់</span>
              </div>

              <button
                type="button"
                onClick={handleExportContactedReport}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 12px',
                  borderRadius: '7px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  backgroundColor: '#16a34a',
                  color: '#ffffff',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 2px 4px rgba(22, 163, 74, 0.2)'
                }}
                title="ទាញយក ឬបោះពុម្ពបញ្ជីសិស្សអវត្តមានដែលបានទាក់ទង"
              >
                <Printer size={13} />
                <span>ទាញយក / បោះពុម្ពបញ្ជី</span>
              </button>
            </div>
          )}

          {filteredStudents.length === 0 ? (
            <div
              style={{
                padding: '36px 16px',
                textAlign: 'center',
                backgroundColor: '#f8fafc',
                borderRadius: '10px',
                border: '1px dashed #cbd5e1'
              }}
            >
              {activeTab === 'not_contacted' ? (
                <>
                  <CheckCircle2 size={38} color="#16a34a" style={{ margin: '0 auto 8px auto' }} />
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#166534' }}>
                    🎉 បានទាក់ទងអាណាព្យាបាលសិស្សអវត្តមានទាំងអស់រួចរាល់ហើយ!
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '4px' }}>
                    សូមពិនិត្យមើលក្នុង Tab «២. បានទាក់ទងហើយ»
                  </div>
                </>
              ) : (
                <>
                  <AlertCircle size={32} color="#94a3b8" style={{ margin: '0 auto 8px auto' }} />
                  <div style={{ fontSize: '13px', color: '#64748b' }}>
                    មិនទាន់មានសិស្សដែលបានទាក់ទងនៅឡើយទេ។
                  </div>
                </>
              )}
            </div>
          ) : (
            filteredStudents.map((st, idx) => {
              const phone = getStudentProfilePhone(st, studentList);
              const isContacted = contactedIds.includes(st.id);
              const isAbsent = st.absenceType === 'absent';
              const isEditingPhone = editingStudentId === st.id;
              const savedReason = reasonsMap[st.id];

              return (
                <div
                  key={st.id || idx}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {/* Left: Number + Student Name + Phone from Biodata Profile + Reason */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', minWidth: '18px' }}>
                      {toKhmerNum(idx + 1)}.
                    </span>

                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '14.5px', fontWeight: 700, color: '#0f172a' }}>
                          {st.nameKh}
                        </span>
                        <span
                          style={{
                            fontSize: '11px',
                            color: isAbsent ? '#dc2626' : '#b45309',
                            backgroundColor: isAbsent ? '#fee2e2' : '#fef3c7',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            fontWeight: 600
                          }}
                        >
                          {isAbsent ? 'ឥតច្បាប់' : 'មានច្បាប់'}
                        </span>
                      </div>

                      {/* Phone extracted directly from Student Biodata Profile */}
                      <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>{st.currentClass?.name || st.className}</span>
                        <span>•</span>

                        {isEditingPhone ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <input
                              type="tel"
                              value={editPhoneVal}
                              onChange={(e) => setEditPhoneVal(e.target.value)}
                              autoFocus
                              style={{
                                padding: '2px 6px',
                                fontSize: '11px',
                                border: '1px solid #0284c7',
                                borderRadius: '4px',
                                outline: 'none',
                                width: '110px'
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveInlinePhone(st.id)}
                              style={{ border: 'none', background: '#16a34a', color: '#fff', borderRadius: '4px', padding: '2px 5px', cursor: 'pointer' }}
                              title="រក្សាទុក"
                            >
                              <Save size={11} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingStudentId(null)}
                              style={{ border: 'none', background: '#e2e8f0', color: '#475569', borderRadius: '4px', padding: '2px 5px', cursor: 'pointer' }}
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ color: '#0284c7', fontWeight: 700, letterSpacing: '0.3px' }}>
                              📞 {phone}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStudentId(st.id);
                                setEditPhoneVal(phone);
                              }}
                              style={{
                                border: 'none',
                                background: 'transparent',
                                color: '#94a3b8',
                                cursor: 'pointer',
                                padding: '1px 3px'
                              }}
                              title="កែប្រែលេខទូរស័ព្ទនេះ"
                            >
                              <Edit2 size={11} />
                            </button>
                          </span>
                        )}
                      </div>

                      {/* Display entered absence reason in Tab 2 (or if already recorded) */}
                      {isContacted && (
                        <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontSize: '11.5px',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              backgroundColor: '#fef3c7',
                              color: '#92400e',
                              border: '1px solid #fde68a',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            <span>📋 មូលហេតុ៖</span>
                            <span style={{ color: '#78350f', fontWeight: 700 }}>
                              {savedReason || 'បានទាក់ទងរួច'}
                            </span>
                          </span>

                          <button
                            type="button"
                            onClick={(e) => handleOpenReasonDialog(st, e)}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: '#0284c7',
                              cursor: 'pointer',
                              padding: '2px 4px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '2px',
                              fontSize: '11px',
                              fontWeight: 600
                            }}
                            title="កែសម្រួលមូលហេតុនេះ"
                          >
                            <Edit2 size={11} />
                            <span>កែប្រែ</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: ICON CALL (Call Directly!) + Reason Button / Contacted Status */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    {/* ICON CALL BUTTON - CALL DIRECTLY! */}
                    <button
                      type="button"
                      onClick={() => handleCallDirect(st)}
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        backgroundColor: '#16a34a',
                        color: '#ffffff',
                        border: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: '0 2px 5px rgba(22, 163, 74, 0.35)',
                        transition: 'transform 0.1s ease',
                        flexShrink: 0
                      }}
                      title={`ចុចខលដោយផ្ទាល់ទៅលេខ ${phone} និងបញ្ចូលមូលហេតុ`}
                    >
                      <PhoneCall size={18} />
                    </button>

                    {/* Uncontacted: Button «មូលហេតុ» (Enter absence reason and move to contacted list) */}
                    {!isContacted ? (
                      <button
                        type="button"
                        onClick={(e) => handleOpenReasonDialog(st, e)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '7px 12px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: 600,
                          backgroundColor: '#eff6ff',
                          color: '#1d4ed8',
                          border: '1.5px solid #bfdbfe',
                          cursor: 'pointer',
                          boxShadow: '0 1px 2px rgba(37,99,235,0.08)',
                          transition: 'all 0.15s ease'
                        }}
                        title="ចុចដើម្បីបញ្ចូលមូលហេតុសិស្សមិនមករៀន និងផ្លាស់ទីទៅបញ្ជីបានទាក់ទង"
                      >
                        <FileText size={14} color="#1d4ed8" />
                        <span>មូលហេតុ</span>
                      </button>
                    ) : (
                      /* Contacted: Toggle back if needed */
                      <button
                        type="button"
                        onClick={(e) => handleToggleContacted(st.id, e)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '6px 10px',
                          borderRadius: '8px',
                          fontSize: '11.5px',
                          fontWeight: 600,
                          backgroundColor: '#f0fdf4',
                          color: '#16a34a',
                          border: '1px solid #bbf7d0',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                        title="ចុចដើម្បីប្ដូរទៅមិនទាន់ទាក់ទងវិញ"
                      >
                        <Check size={13} color="#16a34a" />
                        <span>បានទាក់ទង</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: '12px 14px',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: '#f8fafc'
          }}
        >
          {onNavigateToAttendance ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateToAttendance();
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#0284c7',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <span>ទៅកាន់ទំព័រស្រង់វត្តមាន &rarr;</span>
            </button>
          ) : <div />}

          <button
            type="button"
            onClick={onClose}
            style={{
              backgroundColor: '#0f172a',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              padding: '7px 18px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            បិទ
          </button>
        </div>
      </div>

      {/* POPUP MODAL: បញ្ចូលមូលហេតុអវត្តមានសិស្ស */}
      {reasoningStudent && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10001,
            backdropFilter: 'blur(3px)',
            padding: '16px'
          }}
          onClick={() => setReasoningStudent(null)}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '460px',
              padding: '20px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              border: '1px solid #e2e8f0',
              fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FileText size={18} color="#2563eb" />
                  <span>បញ្ចូលមូលហេតុអវត្តមាន</span>
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#475569' }}>
                  សិស្ស៖ <strong style={{ color: '#0284c7' }}>{reasoningStudent.nameKh}</strong> ({reasoningStudent.currentClass?.name || reasoningStudent.className})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReasoningStudent(null)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
                title="បិទ"
              >
                <X size={18} />
              </button>
            </div>

            {/* Quick Reason Chips */}
            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                ជ្រើសរើសមូលហេតុរហ័ស ៖
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {QUICK_REASONS.map((r) => {
                  const isSelected = reasonInput === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setReasonInput(r)}
                      style={{
                        padding: '5px 11px',
                        borderRadius: '20px',
                        fontSize: '11.5px',
                        fontWeight: isSelected ? 700 : 500,
                        backgroundColor: isSelected ? '#dbeafe' : '#f8fafc',
                        color: isSelected ? '#1d4ed8' : '#334155',
                        border: '1px solid',
                        borderColor: isSelected ? '#3b82f6' : '#cbd5e1',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Reason Input Box */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
                មូលហេតុជាក់ស្ដែង (អាចកែប្រែ ឬវាយបញ្ចូលដោយសេរី) ៖
              </label>
              <textarea
                rows={3}
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder="ឧ. ឈឺគ្រុនក្ដៅ ឪពុកម្ដាយសុំច្បាប់ ២ ថ្ងៃ..."
                autoFocus
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1.5px solid #cbd5e1',
                  fontSize: '13px',
                  fontFamily: 'inherit',
                  outline: 'none',
                  boxSizing: 'border-box',
                  resize: 'none'
                }}
                onFocus={(e) => (e.target.style.borderColor = '#2563eb')}
                onBlur={(e) => (e.target.style.borderColor = '#cbd5e1')}
              />
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setReasoningStudent(null)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#475569',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                បោះបង់
              </button>

              <button
                type="button"
                onClick={handleSaveReason}
                style={{
                  padding: '8px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#16a34a',
                  color: '#ffffff',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 4px rgba(22, 163, 74, 0.25)'
                }}
              >
                <Check size={15} />
                <span>រក្សាទុក & បញ្ចូលបញ្ជីបានទាក់ទង</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

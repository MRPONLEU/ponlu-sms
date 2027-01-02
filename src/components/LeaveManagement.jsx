import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useSchool } from '../context/SchoolContext';
import {
  FileText,
  Plus,
  Search,
  Printer,
  Download,
  Check,
  X,
  Edit2,
  Trash2,
  Calendar,
  UserCheck,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ZoomIn,
  ZoomOut,
  Smartphone
} from 'lucide-react';
import html2pdf from 'html2pdf.js';
import { KingdomFlourish } from './KingdomHeader';
import { toKhmerDigits, KHMER_SOLAR_MONTHS } from '../utils/khmerCalendar';
import { getStaffCardTheme } from '../data/cardThemes';
import { findTeacherSignature } from '../utils/teacherSignature';

const parseDateParts = (isoDate) => {
  if (!isoDate) return { day: '.....', month: '............', year: '....', shortYear: '..' };
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return { day: '.....', month: '............', year: '....', shortYear: '..' };
  const [y, m, d] = parts;
  const monthIdx = parseInt(m, 10) - 1;
  return {
    day: toKhmerDigits(String(parseInt(d, 10)).padStart(2, '0')),
    month: KHMER_SOLAR_MONTHS[monthIdx] || m,
    year: toKhmerDigits(y),
    shortYear: toKhmerDigits(y.slice(-2))
  };
};

const calcInclusiveDays = (start, end) => {
  if (!start || !end) return 1;
  const s = new Date(start);
  const e = new Date(end);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 1;
  const diff = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
  return diff >= 1 ? diff : 1;
};

const STATUS_META = {
  pending: { label: 'រង់ចាំពិនិត្យ', bg: '#fffbeb', color: '#b45309', border: '#fde68a' },
  approved: { label: 'អនុញ្ញាត', bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
  rejected: { label: 'មិនអនុញ្ញាត', bg: '#fef2f2', color: '#dc2626', border: '#fecaca' }
};

export const LeaveManagement = () => {
  const {
    staffList,
    schoolInfo,
    leaveRequests,
    addLeaveRequest,
    updateLeaveRequest,
    deleteLeaveRequest,
    addAnnouncement,
    currentUser,
    showToast
  } = useSchool();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [ownerScope, setOwnerScope] = useState('all'); // 'all' | 'mine'
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 768 : false));

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    const onToolbarAction = (e) => {
      if (e.detail === 'filter') {
        setShowMobileFilter((prev) => !prev);
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('leave-toolbar-action', onToolbarAction);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('leave-toolbar-action', onToolbarAction);
    };
  }, []);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRequest, setEditingRequest] = useState(null);
  const [previewRequest, setPreviewRequest] = useState(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const printSheetRef = useRef(null);
  const scrollContainerRef = useRef(null);

  const handleZoomIn = () => setZoomLevel((prev) => Math.min(2.0, +(prev + 0.1).toFixed(2)));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(0.25, +(prev - 0.1).toFixed(2)));
  const handleResetZoom = () => {
    setZoomLevel(1);
    showToast('បានកំណត់ទៅទំហំដើម (១០០%)', 'info');
  };

  const handleFitToScreen = (isManual = false) => {
    const container = scrollContainerRef.current;
    const mobile = window.innerWidth <= 768;
    const availWidth = container
      ? container.clientWidth - (mobile ? 16 : 40)
      : window.innerWidth - (mobile ? 24 : 300);
    const targetWidth = 794; // A4 Portrait width in px at 96dpi
    if (availWidth > 0) {
      const ratio = +(availWidth / targetWidth).toFixed(2);
      const safeRatio = Math.max(0.25, Math.min(1.0, ratio));
      setZoomLevel(safeRatio);
      if (isManual) {
        showToast(`បានកំណត់ទំហំសមអេក្រង់ (${Math.round(safeRatio * 100)}%)`, 'info');
      }
    }
  };

  useEffect(() => {
    if (previewRequest) {
      const timer = setTimeout(() => handleFitToScreen(false), 30);
      return () => clearTimeout(timer);
    }
  }, [previewRequest?.id]);

  const isDirectorOrAdmin =
    currentUser?.id === 'ADMIN-001' ||
    currentUser?.role === 'អ្នកគ្រប់គ្រង' ||
    currentUser?.role === 'នាយករងសាលា' ||
    currentUser?.role === 'នាយកសាលា' ||
    currentUser?.role === 'នាយិកាសាលា';

  const handleApprove = (req) => {
    const today = new Date().toISOString().split('T')[0];
    const approverName = currentUser?.name || schoolInfo?.principal || 'នាយក/នាយិកាសាលា';
    const updates = {
      status: 'approved',
      approvedDate: req.approvedDate || today,
      approvedBy: approverName
    };
    updateLeaveRequest(req.id, updates);
    if (previewRequest?.id === req.id) {
      setPreviewRequest((prev) => (prev ? { ...prev, ...updates } : prev));
    }
    if (addAnnouncement) {
      addAnnouncement({
        title: `អនុញ្ញាតច្បាប់៖ ${req.staffNameKh}`,
        category: 'ពាក្យសុំច្បាប់',
        author: approverName,
        content: `សំណើសុំច្បាប់របស់ ${req.staffNameKh} ចំនួន ${req.days} ថ្ងៃ (ពី ${req.startDate} ដល់ ${req.endDate}) ត្រូវបាន «អនុញ្ញាត» នៅថ្ងៃទី ${updates.approvedDate}។`,
        telegramTargetMode: req.staffId ? 'selected' : 'group',
        selectedStaffIds: req.staffId ? [req.staffId] : []
      });
    }
  };

  const handleReject = (req) => {
    const approverName = currentUser?.name || schoolInfo?.principal || 'នាយក/នាយិកាសាលា';
    const updates = { status: 'rejected' };
    updateLeaveRequest(req.id, updates);
    if (previewRequest?.id === req.id) {
      setPreviewRequest((prev) => (prev ? { ...prev, ...updates } : prev));
    }
    if (addAnnouncement) {
      addAnnouncement({
        title: `មិនអនុញ្ញាតច្បាប់៖ ${req.staffNameKh}`,
        category: 'ពាក្យសុំច្បាប់',
        author: approverName,
        content: `សំណើសុំច្បាប់របស់ ${req.staffNameKh} ចំនួន ${req.days} ថ្ងៃ (ពី ${req.startDate} ដល់ ${req.endDate}) ត្រូវបាន «មិនអនុញ្ញាត»។`,
        telegramTargetMode: req.staffId ? 'selected' : 'group',
        selectedStaffIds: req.staffId ? [req.staffId] : []
      });
    }
  };

  const matchedCurrentStaff = useMemo(() => {
    if (!currentUser) return staffList[0] || null;
    return (
      staffList.find(
        (s) =>
          s.id === currentUser.id ||
          (currentUser.username && s.username === currentUser.username) ||
          (currentUser.name && s.nameKh === currentUser.name)
      ) ||
      staffList[0] ||
      null
    );
  }, [currentUser, staffList]);

  const computeCumulativeDays = (staffId, yearStr, excludeId = null) => {
    if (!staffId) return 0;
    const targetYear = yearStr || String(new Date().getFullYear());
    return (leaveRequests || []).reduce((sum, req) => {
      if (req.id === excludeId) return sum;
      if (req.staffId !== staffId) return sum;
      if (req.status === 'rejected') return sum;
      const reqYear = String(req.startDate || req.requestDate || '').slice(0, 4);
      if (reqYear && reqYear !== targetYear) return sum;
      return sum + (Number(req.days) || 0);
    }, 0);
  };

  const buildInitialForm = (staff = matchedCurrentStaff) => {
    const today = new Date().toISOString().split('T')[0];
    const yearStr = today.slice(0, 4);
    const rawCommune = String(schoolInfo?.commune || 'ខ្នារពោធិ');
    const cleanCommune = rawCommune.replace(/^ឃុំ\/?សង្កាត់\s*/, '').replace(/^(ឃុំ|សង្កាត់)\s*/, '').trim();
    const rawDistrict = String(schoolInfo?.district || 'សូទ្រនិគម');
    const cleanDistrict = rawDistrict
      .replace(/ខេត្ត.*$/, '')
      .replace(/^ក្រុង\/?ស្រុក\s*/, '')
      .replace(/^(ក្រុង|ស្រុក)\s*/, '')
      .trim() || 'សូទ្រនិគម';
    const rawProvince = String(schoolInfo?.province || 'សៀមរាប');
    const provinceMatch = rawProvince.match(/ខេត្ត\s*(.+)$/);
    const cleanProvince = (provinceMatch ? provinceMatch[1] : rawProvince).replace(/^ខេត្ត\s*/, '').trim() || 'សៀមរាប';

    return {
      staffId: staff?.id || '',
      staffNameKh: staff?.nameKh || '',
      staffNameEn: staff?.nameEn || '',
      gender: staff?.gender || 'ប្រុស',
      dob: staff?.dob || '',
      frameworkLevel: staff?.frameworkLevel || staff?.education || '',
      position: staff?.position || 'គ្រូបង្រៀន',
      schoolName: schoolInfo?.nameKh || 'សាលាបឋមសិក្សាបុស្សធំ',
      village: schoolInfo?.village || 'បុស្សធំ',
      commune: cleanCommune,
      district: cleanDistrict,
      province: cleanProvince,
      recipientTitle: `ប្រធានការិយាល័យ អប់រំយុវជន និងកីឡាស្រុក${cleanDistrict}`,
      viaTitle: `-លោកស្រីនាយិកា ${schoolInfo?.nameKh || 'សាលាបឋមសិក្សាបុស្សធំ'}`,
      leaveType: 'short', // 'short' | 'annual'
      startDate: today,
      endDate: today,
      days: 1,
      cumulativeDays: computeCumulativeDays(staff?.id, yearStr),
      reason: '',
      requestDate: today,
      letterNumber: '',
      status: 'pending'
    };
  };

  const [formData, setFormData] = useState(() => buildInitialForm());

  const handleOpenAdd = () => {
    setEditingRequest(null);
    setFormData(buildInitialForm(matchedCurrentStaff));
    setIsModalOpen(true);
  };

  const isRequestOwner = (req) => {
    if (!req || !currentUser) return false;
    if (matchedCurrentStaff && req.staffId && req.staffId === matchedCurrentStaff.id) return true;
    if (currentUser.id && (req.staffId === currentUser.id || req.createdByUserId === currentUser.id)) return true;
    if (currentUser.name && (req.staffNameKh === currentUser.name || req.createdByName === currentUser.name)) return true;
    return false;
  };

  const canModifyRequest = (req) => req?.status !== 'approved' && isRequestOwner(req);
  const canDeleteRequest = (req) => isDirectorOrAdmin || canModifyRequest(req);

  const handleOpenEdit = (req) => {
    if (req?.status === 'approved') {
      showToast('ពាក្យសុំច្បាប់នេះត្រូវបាននាយកអនុញ្ញាតរួចហើយ មិនអាចកែប្រែបានទេ!', 'warning');
      return;
    }
    if (!isRequestOwner(req)) {
      showToast('មានតែសាមីខ្លួនដែលបានសុំច្បាប់ប៉ុណ្ណោះ ទើបអាចកែប្រែពាក្យសុំច្បាប់នេះបាន!', 'warning');
      return;
    }
    setEditingRequest(req);
    setFormData({
      ...buildInitialForm(staffList.find((s) => s.id === req.staffId) || null),
      ...req
    });
    setIsModalOpen(true);
  };

  const handleSelectStaff = (staffId) => {
    const st = staffList.find((s) => s.id === staffId);
    if (!st) {
      setFormData((prev) => ({ ...prev, staffId }));
      return;
    }
    const yearStr = (formData.startDate || new Date().toISOString().split('T')[0]).slice(0, 4);
    const prevDays = computeCumulativeDays(st.id, yearStr, editingRequest?.id);
    setFormData((prev) => ({
      ...prev,
      staffId: st.id,
      staffNameKh: st.nameKh || '',
      staffNameEn: st.nameEn || '',
      gender: st.gender || 'ប្រុស',
      dob: st.dob || prev.dob || '',
      frameworkLevel: st.frameworkLevel || st.education || '',
      position: st.position || 'គ្រូបង្រៀន',
      cumulativeDays: prevDays + (Number(prev.days) || 0)
    }));
  };

  const handleDateChange = (field, value) => {
    setFormData((prev) => {
      const nextStart = field === 'startDate' ? value : prev.startDate;
      const nextEnd = field === 'endDate' ? value : prev.endDate;
      const nextDays = calcInclusiveDays(nextStart, nextEnd);
      const yearStr = (nextStart || new Date().toISOString().split('T')[0]).slice(0, 4);
      const priorDays = computeCumulativeDays(prev.staffId, yearStr, editingRequest?.id);
      return {
        ...prev,
        [field]: value,
        days: nextDays,
        cumulativeDays: priorDays + nextDays
      };
    });
  };

  const handleDaysChange = (val) => {
    const num = Math.max(0.5, Number(val) || 1);
    const yearStr = (formData.startDate || new Date().toISOString().split('T')[0]).slice(0, 4);
    const priorDays = computeCumulativeDays(formData.staffId, yearStr, editingRequest?.id);
    setFormData((prev) => ({
      ...prev,
      days: num,
      cumulativeDays: priorDays + num
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.staffNameKh.trim()) {
      showToast('សូមជ្រើសរើសបុគ្គលិកជាមុនសិន!', 'warning');
      return;
    }
    if (!formData.reason.trim()) {
      showToast('សូមបញ្ចូលមូលហេតុនៃការសុំច្បាប់!', 'warning');
      return;
    }

    if (editingRequest) {
      updateLeaveRequest(editingRequest.id, formData);
    } else {
      const saved = addLeaveRequest({
        ...formData,
        createdByUserId: currentUser?.id || '',
        createdByName: currentUser?.name || ''
      });
      if (saved) {
        setPreviewRequest(saved);
        if (addAnnouncement) {
          const directorIds = staffList
            .filter((s) =>
              ['នាយកសាលា', 'នាយិកាសាលា', 'នាយករងសាលា', 'អ្នកគ្រប់គ្រង'].some((r) =>
                String(s.position || '').includes(r)
              )
            )
            .map((s) => s.id);
          addAnnouncement({
            title: `សំណើសុំច្បាប់ថ្មី៖ ${saved.staffNameKh}`,
            category: 'ពាក្យសុំច្បាប់',
            author: saved.staffNameKh,
            content: `${saved.staffNameKh} (${saved.position || 'គ្រូបង្រៀន'}) សុំច្បាប់${saved.leaveType === 'annual' ? 'សម្រាកប្រចាំឆ្នាំ' : 'សម្រាករយៈពេលខ្លី'} ចំនួន ${saved.days} ថ្ងៃ (ពី ${saved.startDate} ដល់ ${saved.endDate})។ មូលហេតុ៖ ${saved.reason}`,
            telegramTargetMode: directorIds.length > 0 ? 'selected' : 'group',
            selectedStaffIds: directorIds
          });
        }
      }
    }
    setIsModalOpen(false);
    setEditingRequest(null);
  };

  const filteredRequests = useMemo(() => {
    return (leaveRequests || []).filter((req) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (req.staffNameKh || '').toLowerCase().includes(q) ||
        (req.staffNameEn || '').toLowerCase().includes(q) ||
        (req.reason || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || req.status === statusFilter;
      const matchesType = typeFilter === 'all' || req.leaveType === typeFilter;
      const reqStart = req.startDate || req.requestDate || '';
      const reqEnd = req.endDate || reqStart;
      const matchesFrom = !dateFrom || (reqEnd && reqEnd >= dateFrom);
      const matchesTo = !dateTo || (reqStart && reqStart <= dateTo);
      const matchesOwner = ownerScope === 'all' || isRequestOwner(req);
      return matchesSearch && matchesStatus && matchesType && matchesFrom && matchesTo && matchesOwner;
    });
  }, [leaveRequests, searchTerm, statusFilter, typeFilter, dateFrom, dateTo, ownerScope]);

  const stats = useMemo(() => {
    const all = leaveRequests || [];
    return {
      total: all.length,
      pending: all.filter((r) => r.status === 'pending').length,
      approved: all.filter((r) => r.status === 'approved').length,
      rejected: all.filter((r) => r.status === 'rejected').length
    };
  }, [leaveRequests]);

  const handleExportPdf = async (req) => {
    if (!printSheetRef.current) return;
    setIsExportingPdf(true);
    try {
      const filename = `ពាក្យសុំច្បាប់_${req.staffNameKh || 'បុគ្គលិក'}_${req.startDate || ''}.pdf`;
      await html2pdf()
        .set({
          margin: 0,
          filename,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, logging: false },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        })
        .from(printSheetRef.current)
        .save();
      showToast('បានទាញយកឯកសារ PDF ដោយជោគជ័យ!', 'success');
    } catch (err) {
      console.error(err);
      showToast('មិនអាចទាញយក PDF បានទេ សូមប្រើប៊ូតុងបោះពុម្ព!', 'error');
    } finally {
      setIsExportingPdf(false);
    }
  };

  // =========================================================================
  // OFFICIAL LEAVE REQUEST PRINT / PDF VIEW (Exact Match to ពាក្យសុំច្បាប់.pdf)
  // =========================================================================
  if (previewRequest) {
    const activePreview =
      (leaveRequests || []).find((r) => r.id === previewRequest.id) || previewRequest;
    const isFemale = activePreview.gender === 'ស្រី';
    const pronoun = isFemale ? 'នាងខ្ញុំ' : 'ខ្ញុំបាទ';
    const dobParts = parseDateParts(activePreview.dob);
    const startParts = parseDateParts(activePreview.startDate);
    const endParts = parseDateParts(activePreview.endDate);
    const reqParts = parseDateParts(activePreview.requestDate);
    const approvedParts = parseDateParts(activePreview.approvedDate);
    const isApproved = activePreview.status === 'approved';
    const stampSize = Math.min(Math.max(Number(schoolInfo?.stampSize || 150), 110), 200);
    const isShort = activePreview.leaveType !== 'annual';
    const daysKh = toKhmerDigits(activePreview.days || 1);
    const cumDaysKh = toKhmerDigits(activePreview.cumulativeDays || activePreview.days || 1);
    const applicantStaff = staffList.find((s) => s.id === activePreview.staffId);
    const applicantSignature =
      applicantStaff?.signature ||
      findTeacherSignature(staffList, null, activePreview.staffNameKh) ||
      '';
    const principalSignature =
      schoolInfo?.principalSignature ||
      findTeacherSignature(staffList, null, schoolInfo?.principal || activePreview.approvedBy) ||
      '';

    return (
      <div className="page-content">
        {/* Top Action Bar (Hidden when printing) */}
        <div
          className="control-bar no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'nowrap',
            gap: '6px',
            marginBottom: '12px',
            overflowX: 'auto'
          }}
        >
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setPreviewRequest(null)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '7px 10px',
              fontSize: '12.5px',
              whiteSpace: 'nowrap',
              flexShrink: 0
            }}
          >
            <ArrowLeft size={15} />
            <span>ត្រឡប់</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'nowrap', flexShrink: 0 }}>
            {isDirectorOrAdmin && activePreview.status !== 'approved' && (
              <button
                type="button"
                className="btn-action-primary"
                style={{
                  backgroundColor: '#047857',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '7px 10px',
                  fontSize: '12.5px',
                  whiteSpace: 'nowrap'
                }}
                onClick={() => handleApprove(activePreview)}
              >
                <Check size={15} />
                <span>អនុញ្ញាត</span>
              </button>
            )}
            {isDirectorOrAdmin && activePreview.status !== 'rejected' && (
              <button
                type="button"
                className="btn-secondary"
                style={{
                  color: '#dc2626',
                  borderColor: '#fecaca',
                  backgroundColor: '#fef2f2',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '7px 10px',
                  fontSize: '12.5px',
                  whiteSpace: 'nowrap'
                }}
                onClick={() => handleReject(activePreview)}
              >
                <X size={15} />
                <span>មិនអនុញ្ញាត</span>
              </button>
            )}
            {canModifyRequest(activePreview) && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => handleOpenEdit(activePreview)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '7px 10px',
                  fontSize: '12.5px',
                  whiteSpace: 'nowrap'
                }}
              >
                <Edit2 size={14} />
                <span>កែសម្រួល</span>
              </button>
            )}
            {canDeleteRequest(activePreview) && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  if (window.confirm(`តើអ្នកពិតជាចង់លុបពាក្យសុំច្បាប់របស់ "${activePreview.staffNameKh}" មែនទេ?`)) {
                    deleteLeaveRequest(activePreview.id);
                    setPreviewRequest(null);
                  }
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '7px 10px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: '#dc2626',
                  borderColor: '#fecaca',
                  backgroundColor: '#fef2f2',
                  whiteSpace: 'nowrap'
                }}
              >
                <Trash2 size={14} />
                <span>លុប</span>
              </button>
            )}
            <button
              type="button"
              className="btn-action-primary"
              style={{
                backgroundColor: '#0f766e',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '7px 10px',
                fontSize: '12.5px',
                whiteSpace: 'nowrap'
              }}
              onClick={() => handleExportPdf(activePreview)}
              disabled={isExportingPdf}
            >
              <Download size={15} />
              <span>{isExportingPdf ? 'កំពុងបង្កើត...' : 'ទាញយក PDF'}</span>
            </button>
            <button
              type="button"
              className="btn-action-print"
              onClick={() => window.print()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '7px 10px',
                fontSize: '12.5px',
                whiteSpace: 'nowrap'
              }}
            >
              <Printer size={15} />
              <span>បោះពុម្ព</span>
            </button>
          </div>
        </div>

        {/* A4 Portrait Sheet Matching ពាក្យសុំច្បាប់.pdf (Zoomable & Fit-to-Screen) */}
        <div className="report-preview-scroll-container" ref={scrollContainerRef}>
          <div
            className="report-zoom-stage"
            style={{
              zoom: isExportingPdf ? 1 : zoomLevel,
              '--report-zoom': isExportingPdf ? 1 : zoomLevel
            }}
          >
            <div
              ref={printSheetRef}
              className="print-sheet"
              style={{
                width: '210mm',
                minHeight: '282mm',
                maxHeight: '282mm',
                backgroundColor: '#ffffff',
                padding: '10mm 16mm 10mm 16mm',
                boxSizing: 'border-box',
                boxShadow: 'none',
                border: 'none',
                borderRadius: 0,
                marginTop: 0,
                color: '#000000',
                fontFamily: "'Khmer OS Siemreap', 'Siemreap', 'Khmer OS', sans-serif",
                fontSize: '13px',
                lineHeight: 1.75,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                overflow: 'hidden',
                pageBreakInside: 'avoid',
                breakInside: 'avoid'
              }}
            >
            <div>
              {/* Kingdom Header */}
              <div style={{ textAlign: 'center', marginBottom: '10px' }}>
                <div
                  style={{
                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                    fontSize: '15px',
                    fontWeight: 'normal'
                  }}
                >
                  ព្រះរាជាណាចក្រ កម្ពុជា
                </div>
                <div
                  style={{
                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                    fontSize: '14.5px',
                    fontWeight: 'normal'
                  }}
                >
                  ជាតិ សាសនា ព្រះមហាក្សត្រ
                </div>
                <KingdomFlourish color="#000000" margin="4px auto 8px" />
                <div
                  style={{
                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                    fontSize: '16px',
                    fontWeight: 'normal',
                    marginTop: '4px'
                  }}
                >
                  ពាក្យសុំច្បាប់
                </div>
              </div>

              {/* Applicant Details */}
              <div>
                <div style={{ textAlign: 'justify', textAlignLast: 'justify', textIndent: '36px' }}>
                  {pronoun}ឈ្មោះ <strong>{activePreview.staffNameKh || '.............................'}</strong>{' '}
                  អក្សរឡាតាំង <strong>{(activePreview.staffNameEn || '.............................').toUpperCase()}</strong>{' '}
                  កើតថ្ងៃទី <strong>{dobParts.day}</strong> ខែ <strong>{dobParts.month}</strong> ឆ្នាំ <strong>{dobParts.year}</strong>
                </div>
                <div style={{ textAlign: 'justify', marginTop: '2px' }}>
                  ក្របខ័ណ្ឌគ្រូបង្រៀនកម្រិត <strong>{activePreview.frameworkLevel || '.............................'}</strong>{' '}
                  បម្រើការនៅ<strong>{activePreview.schoolName || schoolInfo?.nameKh || 'សាលាបឋមសិក្សាបុស្សធំ'}</strong>{' '}
                  ស្ថិតនៅក្នុងភូមិ{String(activePreview.village || 'បុស្សធំ').replace(/^ភូមិ\s*/, '')}{' '}
                  ឃុំ/សង្កាត់{String(activePreview.commune || 'ខ្នារពោធិ').replace(/^ឃុំ\/?សង្កាត់\s*/, '').replace(/^(ឃុំ|សង្កាត់)\s*/, '')}{' '}
                  ក្រុង/ស្រុក{String(activePreview.district || 'សូទ្រនិគម').replace(/ខេត្ត.*$/, '').replace(/^ក្រុង\/?ស្រុក\s*/, '').replace(/^(ក្រុង|ស្រុក)\s*/, '').trim()}{' '}
                  ខេត្ត{(String(activePreview.province || 'សៀមរាប').match(/ខេត្ត\s*(.+)$/)?.[1] || String(activePreview.province || 'សៀមរាប')).replace(/^ខេត្ត\s*/, '').trim()}។
                </div>
              </div>

              {/* Addressee */}
              <div style={{ textAlign: 'center', margin: '10px 0 8px' }}>
                <div
                  style={{
                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                    fontSize: '14px',
                    fontWeight: 'normal'
                  }}
                >
                  សូមជូន
                </div>
                <div
                  style={{
                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                    fontSize: '14px',
                    fontWeight: 'normal'
                  }}
                >
                  {activePreview.recipientTitle || `ប្រធានការិយាល័យ អប់រំយុវជន និងកីឡាស្រុក${activePreview.district || 'សូទ្រនិគម'}`}
                </div>
              </div>

              {/* តាមរយៈ / កម្មវត្ថុ / មូលហេតុ */}
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '6px' }}>
                <tbody>
                  <tr>
                    <td
                      style={{
                        width: '86px',
                        verticalAlign: 'top',
                        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                        fontSize: '13.5px',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      តាមរយៈ
                    </td>
                    <td
                      style={{
                        width: '14px',
                        verticalAlign: 'top',
                        textAlign: 'center',
                        fontWeight: 700
                      }}
                    >
                      :
                    </td>
                    <td style={{ verticalAlign: 'top' }}>
                      {activePreview.viaTitle || `-លោកស្រីនាយិកា ${activePreview.schoolName || 'សាលាបឋមសិក្សាបុស្សធំ'}`}
                    </td>
                  </tr>
                  <tr>
                    <td
                      style={{
                        width: '86px',
                        verticalAlign: 'top',
                        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                        fontSize: '13.5px',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      កម្មវត្ថុ
                    </td>
                    <td
                      style={{
                        width: '14px',
                        verticalAlign: 'top',
                        textAlign: 'center',
                        fontWeight: 700
                      }}
                    >
                      :
                    </td>
                    <td style={{ verticalAlign: 'top' }}>
                      <div>
                        -សំណើសុំច្បាប់ឈប់{' '}
                        <span style={{ fontWeight: isShort ? 700 : 400 }}>
                          សម្រាករយៈពេលខ្លី {isShort ? '☑' : '☐'}
                        </span>{' '}
                        /{' '}
                        <span style={{ fontWeight: !isShort ? 700 : 400 }}>
                          សម្រាកប្រចាំឆ្នាំ {!isShort ? '☑' : '☐'}
                        </span>{' '}
                        ចំនួន <strong>{daysKh}</strong> ថ្ងៃ។
                      </div>
                      <div>
                        -ចំនួនឈប់សម្រាក បូកយោងក្នុងឆ្នាំសរុបចំនួន <strong>{cumDaysKh}</strong> ថ្ងៃ។
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td
                      style={{
                        width: '86px',
                        verticalAlign: 'top',
                        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                        fontSize: '13.5px',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      មូលហេតុ
                    </td>
                    <td
                      style={{
                        width: '14px',
                        verticalAlign: 'top',
                        textAlign: 'center',
                        fontWeight: 700
                      }}
                    >
                      :
                    </td>
                    <td style={{ verticalAlign: 'top' }}>
                      {activePreview.reason || '..........................................................................................................................'}។
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Body Paragraph */}
              <div style={{ textAlign: 'justify', textIndent: '28px', marginTop: '6px' }}>
                អាស្រ័យដូចហេតុបានគោរពជម្រាបជូនក្នុងកម្មវត្ថុ និងមូលហេតុខាងលើ {pronoun}សំណូមពរ
                សូមលោកប្រធានការិយាល័យ អប់រំ យុវជន និងកីឡាក្រុង/ស្រុក មេត្តាអនុញ្ញាតិច្បាប់ឈប់សម្រាកចំនួន{' '}
                <strong>{daysKh}</strong> ថ្ងៃ គិតចាប់ពីថ្ងៃទី <strong>{startParts.day}</strong> ខែ{' '}
                <strong>{startParts.month}</strong> ឆ្នាំ <strong>{startParts.year}</strong> ដល់ថ្ងៃទី{' '}
                <strong>{endParts.day}</strong> ខែ <strong>{endParts.month}</strong> ឆ្នាំ{' '}
                <strong>{endParts.year}</strong> ឱ្យ{pronoun}ដោយក្តីអនុគ្រោះ។
              </div>
              <div style={{ textIndent: '28px', marginTop: '4px' }}>
                សូមលោកប្រធានការិយាល័យអប់រំយុវជន និងកីឡាក្រុង/ស្រុក មេត្តាទទួលនូវការគោរពដ៏ខ្ពង់ខ្ពស់ពីខ្ញុំ។
              </div>

              {/* Applicant Signature (Right) */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px' }}>
                <div style={{ textAlign: 'center', minWidth: '240px' }}>
                  <div>
                    ធ្វើនៅ{activePreview.village || 'បុស្សធំ'}, ថ្ងៃទី <strong>{reqParts.day}</strong> ខែ{' '}
                    <strong>{reqParts.month}</strong> ឆ្នាំ <strong>{reqParts.year}</strong>
                  </div>
                  <div
                    style={{
                      fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                      fontSize: '13.5px',
                      marginTop: '2px'
                    }}
                  >
                    ហត្ថលេខាសមីខ្លួន
                  </div>
                  <div
                    style={{
                      height: '52px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    {applicantSignature && (
                      <img
                        src={applicantSignature}
                        alt="ហត្ថលេខាសមីខ្លួន"
                        style={{
                          maxHeight: '48px',
                          maxWidth: '150px',
                          objectFit: 'contain',
                          display: 'block'
                        }}
                      />
                    )}
                  </div>
                  <div style={{ fontWeight: 700, paddingLeft: '3cm' }}>{activePreview.staffNameKh}</div>
                </div>
              </div>

              {/* Principal Endorsement (Left) */}
              <div style={{ marginTop: '-1.5cm', maxWidth: '340px', position: 'relative' }}>
                <div style={{ textAlign: 'center', position: 'relative' }}>
                  <div style={{ display: 'inline-block', textAlign: 'left' }}>
                    <div>លេខ {activePreview.letterNumber ? toKhmerDigits(activePreview.letterNumber) : '........................'}</div>
                    <div>បានឃើញ និងគោរពជូន</div>
                  </div>
                  <div>លោកប្រធានការិយាល័យអប់រំយុវជន និងកីឡាក្រុង/ស្រុក</div>
                  <div>*មេត្តាពិនិត្យ និងសម្រេចដោយក្តីអនុគ្រោះ</div>
                  <div>
                    ធ្វើនៅ{activePreview.village || 'បុស្សធំ'}, ថ្ងៃទី{' '}
                    <strong>{isApproved ? approvedParts.day : '.......'}</strong> ខែ{' '}
                    <strong>{isApproved ? approvedParts.month : '............'}</strong> ឆ្នាំ{' '}
                    <strong>{isApproved ? approvedParts.year : '២០....'}</strong>
                  </div>
                  <div style={{ position: 'relative', display: 'inline-block', minWidth: '200px', paddingBottom: '12px' }}>
                    {isApproved && (
                      <img
                        src={schoolInfo?.schoolStamp || '/school_stamp.svg'}
                        alt="ត្រាសាលា"
                        style={{
                          position: 'absolute',
                          top: '-18px',
                          left: '50%',
                          transform: 'translateX(-50%) rotate(-4deg)',
                          width: `${stampSize}px`,
                          height: `${stampSize}px`,
                          objectFit: 'contain',
                          opacity: 0.88,
                          zIndex: 1,
                          pointerEvents: 'none'
                        }}
                      />
                    )}
                    <div
                      style={{
                        position: 'relative',
                        zIndex: 2,
                        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                        fontSize: '13.5px',
                        marginTop: '2px'
                      }}
                    >
                      នាយក/នាយិកាសាលា
                    </div>
                    {isApproved && (
                      <div
                        style={{
                          position: 'relative',
                          zIndex: 2,
                          height: '44px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {principalSignature && (
                          <img
                            src={principalSignature}
                            alt="ហត្ថលេខានាយក"
                            style={{
                              maxHeight: '42px',
                              maxWidth: '140px',
                              objectFit: 'contain',
                              display: 'block'
                            }}
                          />
                        )}
                      </div>
                    )}
                    {isApproved && (
                      <div
                        style={{
                          position: 'relative',
                          zIndex: 2,
                          marginTop: '1.5cm',
                          paddingLeft: '4.5cm',
                          fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                          fontWeight: 'normal',
                          fontSize: '14px',
                          color: '#dc2626'
                        }}
                      >
                        {schoolInfo?.principal || activePreview.approvedBy || ''}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Note */}
            <div style={{ fontSize: '11.5px', lineHeight: 1.55, marginTop: '8px', borderTop: '1px dashed #cbd5e1', paddingTop: '6px' }}>
              <div style={{ fontWeight: 700, textDecoration: 'underline' }}>បញ្ជាក់ៈ</div>
              <div>ត្រូវដាក់ច្បាប់មុនចំនួន ៣ថ្ងៃ</div>
              <div>សុំច្បាប់ពី ៦ ទៅ១៥ថ្ងៃ។</div>
              <div>សម្រាប់នាយករង/នាយិការង/គ្រូបង្រៀនក្រោមឱវាទ អយក.ក្រុងស្រុក</div>
            </div>
            </div>
          </div>
        </div>

        {/* Floating Glassmorphism Zoom Bar */}
        <div className="report-floating-zoom-bar no-print">
          <button
            type="button"
            onClick={() => handleFitToScreen(true)}
            className="meeting-floating-zoom-btn fit-btn"
            title="បង្រួមសមស្របនឹងអេក្រង់ (Fit to Screen)"
          >
            <Smartphone size={13} />
            <span>សមអេក្រង់</span>
          </button>
          <div className="meeting-floating-zoom-divider" />
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoomLevel <= 0.25}
            className="meeting-floating-zoom-btn icon-btn"
            title="បង្រួមតូច (-)"
          >
            <ZoomOut size={14} />
          </button>
          <button
            type="button"
            onClick={handleResetZoom}
            className="meeting-floating-zoom-btn val-btn"
            title="ចុចដើម្បីត្រឡប់ទៅទំហំ ១០០%"
          >
            {Math.round(zoomLevel * 100)}%
          </button>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoomLevel >= 2.0}
            className="meeting-floating-zoom-btn icon-btn"
            title="ពង្រីកធំ (+)"
          >
            <ZoomIn size={14} />
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN LEAVE REQUESTS LIST & MANAGEMENT VIEW
  // =========================================================================
  return (
    <div className="page-content">
      {/* Vivid Summary Card */}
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
          background: 'linear-gradient(135deg, #0f766e 0%, #0d9488 55%, #0284c7 100%)',
          color: '#ffffff',
          boxShadow: '0 8px 20px rgba(13, 148, 136, 0.28)'
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'rgba(255, 255, 255, 0.92)' }}>
            ពាក្យសុំច្បាប់បុគ្គលិកសរុប
          </span>
          <span style={{ fontSize: '24px', fontWeight: 800, lineHeight: 1.15, color: '#ffffff' }}>
            {stats.total} <span style={{ fontSize: '15px', fontWeight: 600 }}>ច្បាប់</span>
          </span>
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255, 255, 255, 0.92)' }}>
            រង់ចាំ៖ {stats.pending} · អនុញ្ញាត៖ {stats.approved} · មិនអនុញ្ញាត៖ {stats.rejected}
          </span>
        </div>
        <button
          type="button"
          onClick={handleOpenAdd}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '10px 14px',
            borderRadius: '11px',
            border: '1px solid rgba(255, 255, 255, 0.35)',
            background: 'rgba(255, 255, 255, 0.2)',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: '13px',
            cursor: 'pointer',
            flexShrink: 0
          }}
        >
          <Plus size={18} />
          <span>សុំច្បាប់ថ្មី</span>
        </button>
      </div>

      {/* Control Bar (Hidden on mobile by default, toggled via Filter icon in Header) */}
      {(!isMobile || showMobileFilter) && (
        <div className="control-bar no-print">
          <div className="control-bar-left leave-control-left">
          <div className="search-box-wrapper leave-search-box">
            <Search className="search-icon" size={16} />
            <input
              type="text"
              className="search-input"
              placeholder="ស្វែងរកឈ្មោះបុគ្គលិក ឬមូលហេតុ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="leave-filter-pair">
            <select
              className="filter-select"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="all">គ្រប់ប្រភេទច្បាប់</option>
              <option value="short">សម្រាករយៈពេលខ្លី</option>
              <option value="annual">សម្រាកប្រចាំឆ្នាំ</option>
            </select>

            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">គ្រប់ស្ថានភាព</option>
              <option value="pending">រង់ចាំពិនិត្យ</option>
              <option value="approved">អនុញ្ញាត</option>
              <option value="rejected">មិនអនុញ្ញាត</option>
            </select>
          </div>

          <div className="leave-date-pair">
            <div className="leave-date-field">
              <span className="leave-date-label">ពី៖</span>
              <input
                type="date"
                className="filter-select"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                title="ចាប់ពីថ្ងៃ"
                aria-label="ចាប់ពីថ្ងៃ"
              />
            </div>
            <div className="leave-date-field">
              <span className="leave-date-label">ដល់៖</span>
              <input
                type="date"
                className="filter-select"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                title="ដល់ថ្ងៃ"
                aria-label="ដល់ថ្ងៃ"
              />
            </div>
            {(dateFrom || dateTo || searchTerm || statusFilter !== 'all' || typeFilter !== 'all') && (
              <button
                type="button"
                className="btn-secondary leave-clear-btn"
                onClick={() => {
                  setSearchTerm('');
                  setTypeFilter('all');
                  setStatusFilter('all');
                  setDateFrom('');
                  setDateTo('');
                }}
                title="សម្អាតតម្រង"
              >
                <X size={14} />
                <span>សម្អាត</span>
              </button>
            )}
          </div>
        </div>

        <div className="control-bar-right desktop-only">
          <button
            type="button"
            className="btn-action-primary"
            onClick={handleOpenAdd}
          >
            <Plus size={18} />
            <span>បង្កើតពាក្យសុំច្បាប់</span>
          </button>
        </div>
        </div>
      )}

      {/* Scope Tabs: ទាំងអស់ | របស់ខ្ញុំ */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          gap: '8px',
          marginBottom: '12px',
          background: '#f1f5f9',
          padding: '4px',
          borderRadius: '12px',
          border: '1px solid #e2e8f0'
        }}
      >
        {[
          { id: 'all', label: 'ទាំងអស់', count: (leaveRequests || []).length },
          { id: 'mine', label: 'របស់ខ្ញុំ', count: (leaveRequests || []).filter((r) => isRequestOwner(r)).length }
        ].map((tab) => {
          const active = ownerScope === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setOwnerScope(tab.id)}
              style={{
                flex: '1 1 0',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '8px 12px',
                borderRadius: '9px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '13px',
                background: active ? '#ffffff' : 'transparent',
                color: active ? '#0f766e' : '#64748b',
                boxShadow: active ? '0 1px 4px rgba(15, 23, 42, 0.1)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <span>{tab.label}</span>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '1px 7px',
                  borderRadius: '999px',
                  background: active ? '#ccfbf1' : '#e2e8f0',
                  color: active ? '#0f766e' : '#475569'
                }}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Desktop Table View */}
      <div className="desktop-table-container">
        <div className="table-card">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '44px', textAlign: 'center' }}>ល.រ</th>
                <th>បុគ្គលិក</th>
                <th>ប្រភេទច្បាប់</th>
                <th>រយៈពេល</th>
                <th style={{ textAlign: 'center' }}>ចំនួនថ្ងៃ</th>
                <th>មូលហេតុ</th>
                <th style={{ textAlign: 'center' }}>ស្ថានភាព</th>
                <th style={{ textAlign: 'center' }}>សកម្មភាព</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                    មិនទាន់មានទិន្នន័យពាក្យសុំច្បាប់នៅឡើយទេ — ចុច «បង្កើតពាក្យសុំច្បាប់» ដើម្បីចាប់ផ្តើម!
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req, idx) => {
                  const st = staffList.find((s) => s.id === req.staffId);
                  const theme = getStaffCardTheme(st || { nameKh: req.staffNameKh }, idx);
                  const meta = STATUS_META[req.status] || STATUS_META.pending;
                  return (
                    <tr key={req.id}>
                      <td style={{ textAlign: 'center', color: '#64748b', fontWeight: 600 }}>{idx + 1}</td>
                      <td onClick={() => setPreviewRequest(req)} style={{ cursor: 'pointer' }}>
                        <div className="cell-person-info">
                          <div
                            className="avatar-person"
                            style={{
                              background: `linear-gradient(135deg, ${theme.from}, ${theme.to})`,
                              color: '#ffffff',
                              overflow: 'hidden'
                            }}
                          >
                            {st?.photo ? (
                              <img src={st.photo} alt={req.staffNameKh} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }} />
                            ) : (
                              (req.staffNameKh || 'ប').charAt(0)
                            )}
                          </div>
                          <div className="person-names">
                            <span className="person-khmer-name" style={{ color: theme.accent }}>
                              {req.staffNameKh}
                            </span>
                            <span className="person-latin-name">
                              {req.position || 'គ្រូបង្រៀន'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155' }}>
                          {req.leaveType === 'annual' ? 'សម្រាកប្រចាំឆ្នាំ' : 'សម្រាករយៈពេលខ្លី'}
                        </span>
                      </td>
                      <td style={{ fontSize: '12.5px', color: '#475569', whiteSpace: 'nowrap' }}>
                        {req.startDate} → {req.endDate}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ fontWeight: 700, color: '#0f766e' }}>{req.days} ថ្ងៃ</span>
                        <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
                          បូកយោង {req.cumulativeDays || req.days} ថ្ងៃ
                        </span>
                      </td>
                      <td style={{ maxWidth: '220px', fontSize: '12.5px', color: '#334155' }}>
                        {req.reason}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 10px',
                            borderRadius: '999px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            backgroundColor: meta.bg,
                            color: meta.color,
                            border: `1px solid ${meta.border}`
                          }}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td>
                        <div className="cell-actions" style={{ justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="btn-icon-view"
                            title="មើល & បោះពុម្ព PDF"
                            onClick={() => setPreviewRequest(req)}
                          >
                            <Printer size={15} />
                          </button>
                          {isDirectorOrAdmin && req.status !== 'approved' && (
                            <button
                              type="button"
                              className="btn-icon-edit"
                              style={{ color: '#047857', background: '#ecfdf5' }}
                              title="អនុញ្ញាត"
                              onClick={() => handleApprove(req)}
                            >
                              <Check size={15} />
                            </button>
                          )}
                          {isDirectorOrAdmin && req.status !== 'rejected' && (
                            <button
                              type="button"
                              className="btn-icon-delete"
                              title="មិនអនុញ្ញាត"
                              onClick={() => handleReject(req)}
                            >
                              <X size={15} />
                            </button>
                          )}
                          {canModifyRequest(req) && (
                            <button
                              type="button"
                              className="btn-icon-edit"
                              title="កែប្រែ"
                              onClick={() => handleOpenEdit(req)}
                            >
                              <Edit2 size={15} />
                            </button>
                          )}
                          {canDeleteRequest(req) && (
                            <button
                              type="button"
                              className="btn-icon-delete"
                              title="លុបសំណើ"
                              onClick={() => {
                                if (window.confirm(`តើអ្នកពិតជាចង់លុបពាក្យសុំច្បាប់របស់ "${req.staffNameKh}" មែនទេ?`)) {
                                  deleteLeaveRequest(req.id);
                                }
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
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
        {filteredRequests.length === 0 ? (
          <div className="mobile-roster-empty">
            មិនទាន់មានទិន្នន័យពាក្យសុំច្បាប់ទេ — ចុច «សុំច្បាប់ថ្មី»
          </div>
        ) : (
          filteredRequests.map((req, idx) => {
            const st = staffList.find((s) => s.id === req.staffId);
            const theme = getStaffCardTheme(st || { nameKh: req.staffNameKh }, idx);
            const meta = STATUS_META[req.status] || STATUS_META.pending;
            return (
              <div
                key={req.id}
                className="mobile-roster-card"
                onClick={() => setPreviewRequest(req)}
              >
                <div
                  className="mobile-roster-avatar"
                  style={{ background: `linear-gradient(135deg, ${theme.from}, ${theme.to})` }}
                >
                  {st?.photo ? (
                    <img src={st.photo} alt={req.staffNameKh} className="avatar-img-circle" />
                  ) : (
                    <span>{(req.staffNameKh || 'ប').charAt(0)}</span>
                  )}
                </div>

                <div className="mobile-roster-info">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span className="mobile-roster-name-kh" style={{ color: theme.accent }}>
                      {req.staffNameKh}
                    </span>
                    <span
                      className="mobile-contact-pill"
                      style={{ background: meta.bg, color: meta.color, border: `1px solid ${meta.border}` }}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <div className="mobile-contact-badges">
                    <span className="mobile-contact-meta-text">
                      {req.leaveType === 'annual' ? 'ប្រចាំឆ្នាំ' : 'រយៈពេលខ្លី'} · {req.days} ថ្ងៃ · {req.startDate}
                    </span>
                  </div>
                </div>
                {canDeleteRequest(req) && (
                  <button
                    type="button"
                    className="btn-icon-delete"
                    title="លុបសំណើ"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`តើអ្នកពិតជាចង់លុបពាក្យសុំច្បាប់របស់ "${req.staffNameKh}" មែនទេ?`)) {
                        deleteLeaveRequest(req.id);
                      }
                    }}
                    style={{ flexShrink: 0 }}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Leave Request Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div
            className="modal-content modal-content-lg"
            onClick={(e) => e.stopPropagation()}
            style={{
              borderRadius: '20px',
              overflow: 'hidden',
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              border: 'none',
              boxShadow: '0 24px 48px -12px rgba(15, 23, 42, 0.35)'
            }}
          >
            {/* Modern Gradient Header */}
            <div
              style={{
                background: 'linear-gradient(135deg, #0f295a 0%, #0f766e 100%)',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexShrink: 0
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(255, 255, 255, 0.18)',
                    border: '1px solid rgba(255, 255, 255, 0.28)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <FileText size={20} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: '#ffffff', lineHeight: 1.3 }}>
                    {editingRequest ? 'កែប្រែពាក្យសុំច្បាប់' : 'បង្កើតពាក្យសុំច្បាប់ថ្មី'}
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'rgba(255, 255, 255, 0.82)', marginTop: '2px' }}>
                    បំពេញព័ត៌មានបុគ្គលិក និងកាលបរិច្ឆេទឈប់សម្រាក
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="បិទ"
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  backgroundColor: 'rgba(255, 255, 255, 0.14)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                minHeight: 0,
                overflow: 'hidden'
              }}
            >
              <div
                className="modal-body"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  padding: '16px 18px',
                  overflowY: 'auto',
                  flex: 1,
                  minHeight: 0,
                  backgroundColor: '#f8fafc'
                }}
              >
                {/* Section 1: Staff Info Card */}
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    padding: '14px',
                    display: 'grid',
                    gap: '12px',
                    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 800, color: '#0f295a' }}>
                    <UserCheck size={16} color="#2563eb" />
                    <span>១. ព័ត៌មានបុគ្គលិក</span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                        ជ្រើសរើសបុគ្គលិក (ទាញពីបញ្ជីបុគ្គលិក)
                      </label>
                      <select
                        className="form-control"
                        value={formData.staffId}
                        onChange={(e) => handleSelectStaff(e.target.value)}
                        required
                        style={{ borderRadius: '10px', padding: '9px 12px', border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff' }}
                      >
                        <option value="">-- ជ្រើសរើសបុគ្គលិក --</option>
                        {staffList.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.nameKh} ({st.position})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                        ថ្ងៃខែឆ្នាំកំណើត
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        value={formData.dob}
                        onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                        style={{ borderRadius: '10px', padding: '9px 12px', border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                        ឈ្មោះភាសាខ្មែរ
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={formData.staffNameKh}
                        onChange={(e) => setFormData({ ...formData, staffNameKh: e.target.value })}
                        required
                        style={{ borderRadius: '10px', padding: '9px 12px', border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff' }}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                        អក្សរឡាតាំង
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={formData.staffNameEn}
                        onChange={(e) => setFormData({ ...formData, staffNameEn: e.target.value })}
                        placeholder="ឧ. SOK DARA"
                        style={{ borderRadius: '10px', padding: '9px 12px', border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff' }}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                        ក្របខ័ណ្ឌគ្រូបង្រៀនកម្រិត
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={formData.frameworkLevel}
                        onChange={(e) => setFormData({ ...formData, frameworkLevel: e.target.value })}
                        placeholder="ឧ. កម្រិតឧត្តម / មធ្យម / បឋម"
                        style={{ borderRadius: '10px', padding: '9px 12px', border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Leave Type & Dates Card */}
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '14px',
                    border: '1px solid #ccfbf1',
                    padding: '14px',
                    display: 'grid',
                    gap: '12px',
                    boxShadow: '0 1px 3px rgba(15, 118, 110, 0.05)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 800, color: '#0f766e' }}>
                      <Calendar size={16} color="#0d9488" />
                      <span>២. ប្រភេទ & កាលបរិច្ឆេទឈប់សម្រាក</span>
                    </div>
                    <span
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 800,
                        padding: '3px 10px',
                        borderRadius: '999px',
                        backgroundColor: '#ccfbf1',
                        color: '#0f766e'
                      }}
                    >
                      រយៈពេលសរុប៖ {formData.days || 0} ថ្ងៃ
                    </span>
                  </div>

                  {/* Pill Toggle for Leave Type */}
                  <div>
                    <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '6px', display: 'block' }}>
                      ប្រភេទសុំច្បាប់ (កម្មវត្ថុ)
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      {[
                        { val: 'short', label: 'សម្រាករយៈពេលខ្លី' },
                        { val: 'annual', label: 'សម្រាកប្រចាំឆ្នាំ' }
                      ].map((opt) => {
                        const active = formData.leaveType === opt.val;
                        return (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => setFormData({ ...formData, leaveType: opt.val })}
                            style={{
                              padding: '9px 10px',
                              borderRadius: '10px',
                              border: active ? '1.5px solid #0f766e' : '1.5px solid #cbd5e1',
                              backgroundColor: active ? '#f0fdfa' : '#ffffff',
                              color: active ? '#0f766e' : '#475569',
                              fontSize: '12.5px',
                              fontWeight: active ? 800 : 600,
                              cursor: 'pointer',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            {active ? '✓ ' : ''}{opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                        គិតចាប់ពីថ្ងៃទី
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        value={formData.startDate}
                        onChange={(e) => handleDateChange('startDate', e.target.value)}
                        required
                        style={{ borderRadius: '10px', padding: '9px 12px', border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff' }}
                      />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                        ដល់ថ្ងៃទី
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        value={formData.endDate}
                        onChange={(e) => handleDateChange('endDate', e.target.value)}
                        required
                        style={{ borderRadius: '10px', padding: '9px 12px', border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                        ចំនួនថ្ងៃសុំឈប់
                      </label>
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        className="form-control"
                        value={formData.days}
                        onChange={(e) => handleDaysChange(e.target.value)}
                        required
                        style={{ borderRadius: '10px', padding: '9px 12px', border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff', fontWeight: 700 }}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                        បូកយោងក្នុងឆ្នាំសរុប (ថ្ងៃ)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        className="form-control"
                        value={formData.cumulativeDays}
                        onChange={(e) => setFormData({ ...formData, cumulativeDays: Number(e.target.value) || 0 })}
                        style={{ borderRadius: '10px', padding: '9px 12px', border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff' }}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                        ថ្ងៃដាក់ពាក្យ
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        value={formData.requestDate}
                        onChange={(e) => setFormData({ ...formData, requestDate: e.target.value })}
                        style={{ borderRadius: '10px', padding: '9px 12px', border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff' }}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                        លេខលិខិត (នាយក)
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={formData.letterNumber}
                        onChange={(e) => setFormData({ ...formData, letterNumber: e.target.value })}
                        placeholder="ឧ. ០០១/២៦"
                        style={{ borderRadius: '10px', padding: '9px 12px', border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Section 3: Reason & Recipients Card */}
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    padding: '14px',
                    display: 'grid',
                    gap: '10px',
                    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 800, color: '#b45309' }}>
                    <Clock size={16} color="#d97706" />
                    <span>៣. មូលហេតុ & ការគោរពជូន</span>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                      មូលហេតុ
                    </label>
                    <textarea
                      className="form-control"
                      rows={2}
                      value={formData.reason}
                      onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                      placeholder="ឧ. មានធុរៈផ្ទាល់ខ្លួន / ពិនិត្យសុខភាព..."
                      required
                      style={{ borderRadius: '10px', padding: '9px 12px', border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                        សូមជូន
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={formData.recipientTitle}
                        onChange={(e) => setFormData({ ...formData, recipientTitle: e.target.value })}
                        style={{ borderRadius: '10px', padding: '9px 12px', border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff' }}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                        តាមរយៈ
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={formData.viaTitle}
                        onChange={(e) => setFormData({ ...formData, viaTitle: e.target.value })}
                        style={{ borderRadius: '10px', padding: '9px 12px', border: '1.5px solid #cbd5e1', backgroundColor: '#ffffff' }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Clean Sticky Modal Footer */}
              <div
                className="modal-footer"
                style={{
                  padding: '12px 18px',
                  backgroundColor: '#ffffff',
                  borderTop: '1px solid #e2e8f0',
                  display: 'flex',
                  gap: '10px',
                  flexWrap: 'wrap',
                  justifyContent: 'flex-end',
                  flexShrink: 0
                }}
              >
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsModalOpen(false)}
                  style={{ borderRadius: '12px', padding: '10px 18px', fontWeight: 700 }}
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{
                    borderRadius: '12px',
                    padding: '10px 20px',
                    fontWeight: 800,
                    background: 'linear-gradient(135deg, #1e3a8a 0%, #0f766e 100%)',
                    border: 'none',
                    boxShadow: '0 6px 14px -4px rgba(15, 118, 110, 0.45)'
                  }}
                >
                  រក្សាទុក & មើលពាក្យសុំច្បាប់
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

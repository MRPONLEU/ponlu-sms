import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { useSchool } from '../context/SchoolContext';
import { KingdomHeader, KingdomFlourish } from './KingdomHeader';
import { getKhmerLunarDate, getKhmerSolarDate, toISODateString } from '../utils/khmerCalendar';
import {
  fetchDriveFrames,
  DEFAULT_DRIVE_FRAMES_FOLDER_ID,
  DEFAULT_DRIVE_FRAMES_FOLDER_URL
} from '../utils/googleDriveFrames';
import html2pdf from 'html2pdf.js';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  User,
  Plus,
  Search,
  Filter,
  FileText,
  CheckCircle,
  AlertCircle,
  XCircle,
  Trash2,
  Edit3,
  Eye,
  Printer,
  Download,
  Sparkles,
  Mail,
  Send,
  Check,
  X,
  Layers,
  ArrowLeft,
  RotateCcw,
  Award,
  ChevronDown,
  UserCheck,
  UserX,
  FileSpreadsheet,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Smartphone,
  Image as ImageIcon
} from 'lucide-react';
import { FrameOverlay } from '../data/templatePresets';

export const MeetingsManagement = () => {
  const {
    schoolInfo,
    staffList,
    studentList,
    classList,
    meetings,
    addMeeting,
    updateMeeting,
    deleteMeeting,
    schoolCommittee,
    addSchoolCommitteeMember,
    updateSchoolCommitteeMember,
    deleteSchoolCommitteeMember,
    setActiveTab,
    showToast
  } = useSchool();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  // Modals state
  const [activeModal, setActiveModal] = useState(null); // 'create' | 'edit' | 'invitation' | 'attendance' | 'committee'
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [selectedInvRecipientMode, setSelectedInvRecipientMode] = useState('auto'); // 'auto' | 'all_committee' | 'all_attendees' | 'single' | 'person:<label>'
  const [committeeForm, setCommitteeForm] = useState({ id: null, name: '', role: '' });
  const [attendeeSourceTab, setAttendeeSourceTab] = useState('committee'); // 'committee' | 'teachers' | 'parents'
  const [selectedParentClassFilter, setSelectedParentClassFilter] = useState('all');
  const [attendeePickerSearch, setAttendeePickerSearch] = useState('');
  const [attendanceSheetMode, setAttendanceSheetMode] = useState('filled'); // 'filled' | 'blank'
  const [blankRowCount, setBlankRowCount] = useState(20);

  // Zoom / Scale state for invitation & attendance preview on mobile & desktop
  const [invitationZoom, setInvitationZoom] = useState(1);
  const [attendanceZoom, setAttendanceZoom] = useState(1);
  const [isMobileScreen, setIsMobileScreen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 768 : false));

  // Print & PDF container refs
  const invitationPrintRef = useRef(null);
  const attendancePrintRef = useRef(null);
  const previewScrollContainerRef = useRef(null);
  const attendanceScrollContainerRef = useRef(null);

  // Invitation Frame state (Google Drive Frames matching Honor Roll តារាងកិត្តិយស)
  const [invFrameStyle, setInvFrameStyle] = useState(() => {
    try {
      const saved = localStorage.getItem('sms_invitation_frame_style');
      if (saved) return saved;
    } catch {}
    return 'none';
  });
  const [showGuardianAck, setShowGuardianAck] = useState(() => {
    try {
      const saved = localStorage.getItem('sms_inv_show_guardian_ack');
      if (saved !== null) return saved === 'true';
    } catch {}
    return true;
  });
  const [selectedInvDriveFrame, setSelectedInvDriveFrame] = useState(() => {
    try {
      const saved = localStorage.getItem('sms_invitation_drive_frame');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [showInvFramePicker, setShowInvFramePicker] = useState(false);
  const [invDriveFrames, setInvDriveFrames] = useState([]);
  const [isLoadingInvDriveFrames, setIsLoadingInvDriveFrames] = useState(false);
  const [invDriveFramesError, setInvDriveFramesError] = useState('');

  const loadInvDriveFrames = useCallback(async (showFeedback = false) => {
    setIsLoadingInvDriveFrames(true);
    setInvDriveFramesError('');
    try {
      const { files } = await fetchDriveFrames(DEFAULT_DRIVE_FRAMES_FOLDER_ID);
      setInvDriveFrames(files);
      if (files.length > 0) {
        setSelectedInvDriveFrame((prev) => {
          const matched = prev?.id ? files.find((f) => f.id === prev.id) : null;
          return matched || files[0];
        });
      }
      if (showFeedback) {
        showToast(`បានទាញស៊ុមចំនួន ${files.length} ជោគជ័យ!`, 'success');
      }
    } catch (err) {
      setInvDriveFramesError(err?.message || 'មិនអាចភ្ជាប់ទៅ Google Drive បានទេ');
      if (showFeedback) {
        showToast('មិនអាចទាញស៊ុមពី Google Drive បានទេ', 'error');
      }
    } finally {
      setIsLoadingInvDriveFrames(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadInvDriveFrames(false);
  }, [loadInvDriveFrames]);

  useEffect(() => {
    try {
      localStorage.setItem('sms_invitation_frame_style', invFrameStyle);
      if (selectedInvDriveFrame) {
        localStorage.setItem('sms_invitation_drive_frame', JSON.stringify(selectedInvDriveFrame));
      } else {
        localStorage.removeItem('sms_invitation_drive_frame');
      }
    } catch {}
  }, [invFrameStyle, selectedInvDriveFrame]);

  // Responsive Zoom Auto-Fit on Mobile (A5 Portrait width ~560px)
  useEffect(() => {
    const handleResize = () => {
      const isMobile = window.innerWidth <= 768;
      setIsMobileScreen(isMobile);

      if (isMobile) {
        if (activeModal === 'invitation') {
          const availWidth = window.innerWidth - 18;
          if (availWidth > 0) {
            const fit = Math.min(1, Math.max(0.35, Number((availWidth / 560).toFixed(2))));
            setInvitationZoom(fit);
          }
        } else if (activeModal === 'attendance') {
          const availWidth = window.innerWidth - 18;
          if (availWidth > 0) {
            const fit = Math.min(1, Math.max(0.35, Number((availWidth / 800).toFixed(2))));
            setAttendanceZoom(fit);
          }
        }
      } else {
        setInvitationZoom(1);
        setAttendanceZoom(1);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activeModal]);

  const handleAutoFitInvitation = () => {
    const availWidth = (previewScrollContainerRef.current?.clientWidth || window.innerWidth) - (isMobileScreen ? 14 : 48);
    const fit = Math.min(1, Math.max(0.35, Number((availWidth / 560).toFixed(2))));
    setInvitationZoom(fit);
  };

  const handleZoomInInvitation = () => {
    setInvitationZoom((prev) => Math.min(1.6, Number((prev + 0.1).toFixed(2))));
  };

  const handleZoomOutInvitation = () => {
    setInvitationZoom((prev) => Math.max(0.35, Number((prev - 0.1).toFixed(2))));
  };

  const handleResetInvitationZoom = () => {
    setInvitationZoom(1);
  };

  const handleAutoFitAttendance = () => {
    const availWidth = (attendanceScrollContainerRef.current?.clientWidth || window.innerWidth) - (isMobileScreen ? 14 : 48);
    const fit = Math.min(1, Math.max(0.35, Number((availWidth / 800).toFixed(2))));
    setAttendanceZoom(fit);
  };

  const handleZoomInAttendance = () => {
    setAttendanceZoom((prev) => Math.min(1.6, Number((prev + 0.1).toFixed(2))));
  };

  const handleZoomOutAttendance = () => {
    setAttendanceZoom((prev) => Math.max(0.35, Number((prev - 0.1).toFixed(2))));
  };

  const handleResetAttendanceZoom = () => {
    setAttendanceZoom(1);
  };

  // Category presets
  const categories = [
    'ប្រជុំបុគ្គលិក-គ្រូបង្រៀន',
    'ប្រជុំគណៈកម្មការ & មាតាបិតា',
    'ប្រជុំបច្ចេកទេសគរុកោសល្យ',
    'ប្រជុំក្រុមប្រឹក្សាវិន័យសាលា',
    'ប្រជុំវាយតម្លៃលទ្ធផលសិក្សា',
    'កិច្ចប្រជុំវិសាមញ្ញ'
  ];

  // =========================================================================
  // CREATE / EDIT FORM STATE
  // =========================================================================
  const [formData, setFormData] = useState({
    id: '',
    meetingNo: '...................... ប.ប.ធ',
    title: '',
    category: 'ប្រជុំអន្តរស្ថាប័ន & រដ្ឋបាល',
    issuerDept: 'ក្រសួងមុខងារសាធារណៈ\nមន្ទីរមុខងារសាធារណៈខេត្តសៀមរាប',
    issuerSub: 'មន្ទីរមុខងារសាធារណៈខេត្តសៀមរាប',
    respectTo: 'លោក អភិបាល នៃគណៈអភិបាលក្រុង-ស្រុក',
    delegateTo: '',
    purpose: '',
    lunarDate: 'ថ្ងៃពុធ ១០កើត ខែអស្សុជ ឆ្នាំមមែ អដ្ឋស័ក ព.ស.២៥៧០',
    solarDate: 'ត្រូវនឹងថ្ងៃទី២១ ខែតុលា ឆ្នាំ២០២៦',
    date: new Date().toISOString().split('T')[0],
    time: 'វេលាម៉ោង: ៨:៣០នាទីព្រឹក។',
    location: 'នៅសាលប្រជុំអង្គរជុំ នៃមន្ទីរមុខងារសាធារណៈខេត្តសៀមរាប។',
    letterDate: 'ថ្ងៃសុក្រ ៥កើត ខែអស្សុជ ឆ្នាំមមែ អដ្ឋស័ក ព.ស.២៥៧០\nសៀមរាប ថ្ងៃទី ១៦ ខែ តុលា ឆ្នាំ២០២៦',
    signatoryRole: 'ប្រធានមន្ទីរ',
    signatoryName: 'ឌួន សុខុម',
    chairperson: 'លោក ឌួន សុខុម (ប្រធានមន្ទីរ)',
    recipient: 'លោក អភិបាល នៃគណៈអភិបាលក្រុង-ស្រុក',
    status: 'upcoming',
    agenda: [
      '១. មតិស្វាគមន៍ និងបើកកិច្ចប្រជុំដោយលោកប្រធានមន្ទីរ',
      '២. របាយការណ៍បច្ចុប្បន្នភាពគ្រូបង្រៀនជាប់កិច្ចសន្យា ឆ្នាំសិក្សា២០២៦-២០២៧',
      '៣. ការពិនិត្យ និងវាយតម្លៃលើរបបម៉ោងបង្រៀនបន្ថែម',
      '៤. ការពិភាក្សា និងសំណូមពរតាមក្រុង-ស្រុកនីមួយៗ',
      '៥. មតិបូកសរុប និងទិសដៅអនុវត្តបន្ត'
    ],
    attendees: []
  });

  const [newCustomAttendee, setNewCustomAttendee] = useState({ name: '', gender: 'ប្រុស', role: '' });

  // Filter meetings
  const filteredMeetings = useMemo(() => {
    return (meetings || []).filter((m) => {
      const matchSearch =
        !searchQuery ||
        m.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.meetingNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.location?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.chairperson?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.recipient?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchCat = selectedCategory === 'all' || m.category === selectedCategory;
      const matchStatus = selectedStatus === 'all' || m.status === selectedStatus;

      return matchSearch && matchCat && matchStatus;
    });
  }, [meetings, searchQuery, selectedCategory, selectedStatus]);

  // High-level Stats
  const stats = useMemo(() => {
    const total = meetings?.length || 0;
    const upcoming = (meetings || []).filter((m) => m.status === 'upcoming').length;
    const completed = (meetings || []).filter((m) => m.status === 'completed').length;

    let totalAttendees = 0;
    let totalPresent = 0;
    (meetings || []).forEach((m) => {
      if (m.attendees && m.attendees.length > 0) {
        totalAttendees += m.attendees.length;
        totalPresent += m.attendees.filter((a) => a.status === 'present').length;
      }
    });

    const avgRate = totalAttendees > 0 ? Math.round((totalPresent / totalAttendees) * 100) : 100;

    return { total, upcoming, completed, avgRate };
  }, [meetings]);

  // Helper: Build auto-converted Khmer Lunar + Solar dates for 1) Meeting Date & 2) Letter Issue Date
  const getCleanSchoolVillage = () =>
    (schoolInfo?.village || 'បុស្សធំ').replace(/^(ភូមិ|ឃុំ)\s*/, '').trim() || 'បុស្សធំ';

  const buildMeetingOnlyDateFields = (isoDate) => {
    const targetIso = isoDate || toISODateString(new Date());
    const village = getCleanSchoolVillage();
    const lunar = getKhmerLunarDate(targetIso).formatted;
    const solarWithLoc = getKhmerSolarDate(targetIso, village);
    const solarClean = solarWithLoc.includes(',') ? solarWithLoc.split(',').slice(1).join(',').trim() : solarWithLoc;
    return {
      date: targetIso,
      lunarDate: lunar,
      solarDate: `ត្រូវនឹង${solarClean}`
    };
  };

  const buildLetterIssueDateFields = (isoDate) => {
    const targetIso = isoDate || toISODateString(new Date());
    const village = getCleanSchoolVillage();
    const lunar = getKhmerLunarDate(targetIso).formatted;
    const solar = getKhmerSolarDate(targetIso, village);
    return {
      letterDateIso: targetIso,
      letterDate: `${lunar}\n${solar}`
    };
  };

  // Helper: Open Create Modal
  const handleOpenCreateModal = () => {
    const nextNo = '...................... ប.ប.ធ';
    const todayIso = toISODateString(new Date());
    const meetingDateFields = buildMeetingOnlyDateFields(todayIso);
    const letterDateFields = buildLetterIssueDateFields(todayIso);
    const schoolTitle = `${(schoolInfo?.principalTitle || 'នាយិកាសាលា').replace(/សាលា\s*$/, '')}សាលាបឋមសិក្សា${(schoolInfo?.nameKh || 'បុស្សធំ').replace(/^សាលាបឋមសិក្សា\s*/, '')}`;
    const principalName = (schoolInfo?.principal || 'វ៉ាន់ សាម៉ុន').replace(/^(លោក|លោកស្រី|អ្នកគ្រូ|លោកគ្រូ)\s*/, '');

    setFormData({
      id: `MTG-${Date.now()}`,
      meetingNo: nextNo,
      title: '',
      category: 'ប្រជុំបុគ្គលិក-គ្រូបង្រៀន',
      issuerDept: schoolInfo?.nameKh || 'សាលាបឋមសិក្សាបុស្សធំ',
      issuerSub: schoolTitle,
      respectTo: 'លោកគ្រូ អ្នកគ្រូ និងបុគ្គលិកអប់រំទាំងអស់',
      delegateTo: '',
      purpose: '',
      ...meetingDateFields,
      ...letterDateFields,
      time: 'វេលាម៉ោង: ៨:០០នាទីព្រឹក។',
      location: `នៅ${schoolInfo?.nameKh || 'សាលាបឋមសិក្សាបុស្សធំ'}។`,
      signatoryRole: schoolInfo?.principalTitle || 'នាយិកាសាលា',
      signatoryName: principalName,
      chairperson: `${schoolInfo?.principalTitle || 'នាយិកាសាលា'} ${principalName}`,
      recipient: 'លោកគ្រូ អ្នកគ្រូ និងបុគ្គលិកអប់រំទាំងអស់',
      status: 'upcoming',
      agenda: [],
      attendees: []
    });
    setNewCustomAttendee({ name: '', gender: 'ប្រុស', role: '' });
    setAttendeeSourceTab('committee');
    setSelectedParentClassFilter('all');
    setAttendeePickerSearch('');
    setActiveModal('create');
  };

  // Helper: Open Edit Modal
  const handleOpenEditModal = (meeting) => {
    setSelectedMeeting(meeting);
    const baseMeetingDate = meeting.date || toISODateString(new Date());
    const autoMeetingDates = (!meeting.lunarDate || !meeting.solarDate)
      ? buildMeetingOnlyDateFields(baseMeetingDate)
      : {};
    const fallbackLetterIso = meeting.letterDateIso || toISODateString(new Date());
    const autoLetterDates = !meeting.letterDate
      ? buildLetterIssueDateFields(fallbackLetterIso)
      : { letterDateIso: fallbackLetterIso };
    setFormData({
      ...meeting,
      ...autoMeetingDates,
      ...autoLetterDates,
      agenda: meeting.agenda ? [...meeting.agenda] : [],
      attendees: meeting.attendees ? [...meeting.attendees] : []
    });
    setNewCustomAttendee({ name: '', gender: 'ប្រុស', role: '' });
    setAttendeeSourceTab('committee');
    setSelectedParentClassFilter('all');
    setAttendeePickerSearch('');
    setActiveModal('edit');
  };

  // Helper: Save Create / Edit
  const handleSaveMeeting = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      showToast('សូមបញ្ចូលឈ្មោះកម្មវិធីប្រជុំ!', 'warning');
      return;
    }

    const payload = {
      ...formData,
      title: formData.title.trim(),
      purpose: (formData.purpose || '').trim() || formData.title.trim()
    };

    if (activeModal === 'create') {
      addMeeting(payload);
    } else {
      updateMeeting(payload.id, payload);
    }
    setActiveModal(null);
  };

  // Helper: Add custom attendee to formData
  const handleAddCustomAttendee = () => {
    if (!newCustomAttendee.name.trim()) {
      showToast('សូមបញ្ចូលឈ្មោះអ្នកចូលរួម!', 'warning');
      return;
    }
    const newEntry = {
      id: `CUST-${Date.now()}`,
      name: newCustomAttendee.name.trim(),
      gender: newCustomAttendee.gender,
      role: newCustomAttendee.role.trim() || 'សមាជិក',
      status: 'present',
      note: ''
    };
    setFormData((prev) => ({
      ...prev,
      attendees: [...prev.attendees, newEntry]
    }));
    setNewCustomAttendee({ name: '', gender: 'ប្រុស', role: '' });
  };

  const handleRemoveAttendee = (attendeeId) => {
    setFormData((prev) => ({
      ...prev,
      attendees: prev.attendees.filter((a) => a.id !== attendeeId)
    }));
  };

  // All existing school classes sorted Kindergarten (មត្តេយ្យ) -> Grade 6
  const allSchoolClasses = useMemo(() => {
    const khDigitMap = { '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4', '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9' };
    const getGradeRank = (cls) => {
      const label = String(cls?.name || '');
      if (label.includes('មត្តេយ្យ') || cls?.grade === 0) return 0;
      if (typeof cls?.grade === 'number') return cls.grade;
      const ascii = label.replace(/[០-៩]/g, (c) => khDigitMap[c] || c);
      const m = ascii.match(/\d+/);
      return m ? parseInt(m[0], 10) : 99;
    };

    const classMap = new Map();
    (classList || []).forEach((cls) => {
      if (cls?.id || cls?.name) {
        classMap.set(cls.id || cls.name, { id: cls.id || cls.name, name: cls.name || cls.id, grade: cls.grade });
      }
    });
    (studentList || []).forEach((st) => {
      const cid = st.classId || st.className;
      const cname = st.className || st.classId;
      if (cid && !classMap.has(cid)) {
        const matchedByName = Array.from(classMap.values()).find((c) => c.name === cname);
        if (!matchedByName) {
          classMap.set(cid, { id: cid, name: cname });
        }
      }
    });

    return Array.from(classMap.values()).sort((a, b) => {
      const gDiff = getGradeRank(a) - getGradeRank(b);
      if (gDiff !== 0) return gDiff;
      return String(a.name).localeCompare(String(b.name));
    });
  }, [classList, studentList]);

  // Parent/Guardian roster extracted from all students (filterable by class Kindergarten -> Grade 6)
  const parentGuardianOptions = useMemo(() => {
    const selectedClsObj = selectedParentClassFilter === 'all'
      ? null
      : allSchoolClasses.find((c) => c.id === selectedParentClassFilter || c.name === selectedParentClassFilter);

    const items = [];
    (studentList || []).forEach((st) => {
      const clsMatch =
        selectedParentClassFilter === 'all' ||
        st.classId === selectedParentClassFilter ||
        st.className === selectedParentClassFilter ||
        (selectedClsObj && (st.classId === selectedClsObj.id || st.className === selectedClsObj.name));
      if (!clsMatch) return;

      const rawClassLabel = String(
        st.className ||
        allSchoolClasses.find((c) => c.id === st.classId)?.name ||
        st.classId ||
        ''
      ).trim();
      const enrolledLabel = rawClassLabel
        ? (rawClassLabel.startsWith('ថ្នាក់') || rawClassLabel.startsWith('មត្តេយ្យ') ? rawClassLabel : `ថ្នាក់${rawClassLabel}`)
        : '';
      const guardianTitle = enrolledLabel
        ? `អាណាព្យាបាល សិស្ស ${st.nameKh} រៀននៅ${enrolledLabel}`
        : `អាណាព្យាបាល សិស្ស ${st.nameKh}`;

      items.push({
        id: `PAR-${st.id}`,
        name: guardianTitle,
        gender: st.gender || 'ប្រុស',
        role: enrolledLabel ? `អាណាព្យាបាលសិស្ស (${enrolledLabel})` : 'អាណាព្យាបាលសិស្ស',
        subLabel: enrolledLabel || 'អាណាព្យាបាលសិស្ស'
      });
    });
    return items;
  }, [studentList, allSchoolClasses, selectedParentClassFilter]);

  const activePickerSourceItems = useMemo(() => {
    let base = [];
    if (attendeeSourceTab === 'committee') {
      base = (schoolCommittee || []).map((cm) => ({
        id: cm.id,
        name: cm.name,
        gender: cm.gender || 'ប្រុស',
        role: cm.role || 'គណៈកម្មការគ្រប់គ្រងសាលា',
        subLabel: cm.role || 'គណៈកម្មការគ្រប់គ្រងសាលា'
      }));
    } else if (attendeeSourceTab === 'teachers') {
      base = (staffList || []).map((s) => ({
        id: s.id,
        name: s.nameKh,
        gender: s.gender || 'ប្រុស',
        role: s.positionKh || 'គ្រូបង្រៀន',
        subLabel: s.positionKh || 'គ្រូបង្រៀន'
      }));
    } else {
      base = parentGuardianOptions;
    }

    const q = attendeePickerSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.role.toLowerCase().includes(q) ||
        item.subLabel.toLowerCase().includes(q)
    );
  }, [attendeeSourceTab, schoolCommittee, staffList, parentGuardianOptions, attendeePickerSearch]);

  const toggleAttendeeEntry = (entry) => {
    setFormData((prev) => {
      const current = prev.attendees || [];
      const exists = current.some((a) => a.id === entry.id);
      if (exists) {
        return { ...prev, attendees: current.filter((a) => a.id !== entry.id) };
      }
      return {
        ...prev,
        attendees: [
          ...current,
          { id: entry.id, name: entry.name, gender: entry.gender || 'ប្រុស', role: entry.role, status: 'present', note: '' }
        ]
      };
    });
  };

  const selectAllPickerItems = (items) => {
    if (!items || items.length === 0) {
      showToast('មិនមានឈ្មោះក្នុងបញ្ជីនេះទេ!', 'info');
      return;
    }
    const existingIds = new Set((formData.attendees || []).map((a) => a.id));
    const toAdd = items
      .filter((item) => !existingIds.has(item.id))
      .map((item) => ({
        id: item.id,
        name: item.name,
        gender: item.gender || 'ប្រុស',
        role: item.role,
        status: 'present',
        note: ''
      }));
    if (toAdd.length === 0) {
      showToast('ឈ្មោះទាំងអស់ត្រូវបានជ្រើសរើសរួចហើយ!', 'info');
      return;
    }
    setFormData((prev) => ({ ...prev, attendees: [...(prev.attendees || []), ...toAdd] }));
  };

  const deselectPickerItems = (items) => {
    if (!items || items.length === 0) return;
    const targetIds = new Set(items.map((item) => item.id));
    setFormData((prev) => ({
      ...prev,
      attendees: (prev.attendees || []).filter((a) => !targetIds.has(a.id))
    }));
  };

  // Helper: Format Khmer Date
  const formatKhmerDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const year = parts[0];
        const month = parts[1];
        const day = parts[2];
        const khmerNums = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
        const toKhmer = (num) => String(num).split('').map((d) => khmerNums[parseInt(d)] || d).join('');
        return `ថ្ងៃទី${toKhmer(day)} ខែ${toKhmer(month)} ឆ្នាំ២០២៦`;
      }
    } catch (e) {
      // fallback
    }
    return dateStr;
  };

  // =========================================================================
  // OFFICIAL INVITATION LETTER TEXT PLACEHOLDERS
  // =========================================================================
  // Replace placeholders in invitation text elements
  const resolveInvitationText = (text, meeting) => {
    if (!text || !meeting) return text;
    const lunarPart = meeting.lunarDate ? `${meeting.lunarDate} ` : '';
    const solarPart = meeting.solarDate || formatKhmerDate(meeting.date);
    const fullDate = `${lunarPart}${solarPart}`.trim();
    const letterDate = meeting.letterDate || buildLetterIssueDateFields(meeting.letterDateIso || meeting.date).letterDate;
    const respectText = meeting.respectTo || meeting.recipient || 'លោក អភិបាល នៃគណៈអភិបាលក្រុង-ស្រុក';
    const delegateText = '';
    const purposeText = meeting.purpose || meeting.title || '';
    const issuerSubText = meeting.issuerSub || meeting.issuerDept?.split('\n')[1] || schoolInfo?.nameKh || 'មន្ទីរមុខងារសាធារណៈខេត្តសៀមរាប';
    const signRole = meeting.signatoryRole || 'ប្រធានមន្ទីរ';
    const signName = meeting.signatoryName || 'ឌួន សុខុម';

    return text
      .replace(/\[លេខលិខិត\]/g, meeting.meetingNo || '...................... ប.ប.ធ')
      .replace(/\[ស្ថាប័នចេញលិខិត\]/g, issuerSubText)
      .replace(/\[គោរពជូន\]/g, respectText)
      .replace(/\[ចាត់អញ្ជើញ\]/g, delegateText)
      .replace(/\[ដើម្បីចូលរួម\]/g, purposeText)
      .replace(/\[កាលបរិច្ឆេទ\]/g, fullDate)
      .replace(/\[កាលបរិច្ឆេទលិខិត\]/g, letterDate)
      .replace(/\[ម៉ោងប្រជុំ\]/g, meeting.time || '')
      .replace(/\[ទីកន្លែង\]/g, meeting.location || '')
      .replace(/\[តួនាទីអ្នកចុះហត្ថលេខា\]/g, signRole)
      .replace(/\[ឈ្មោះអ្នកចុះហត្ថលេខា\]/g, signName)
      .replace(/\[អ្នកចូលរួម \/ លោកគ្រូ-អ្នកគ្រូ \/ មាតាបិតាសិស្ស\]/g, respectText)
      .replace(/\[អ្នកចូលរួម\]/g, respectText)
      .replace(/\[ប្រធានបទប្រជុំជាក់ស្តែង\]/g, meeting.title || '')
      .replace(/\[ប្រធានបទប្រជុំ\]/g, meeting.title || '')
      .replace(/\[កាលបរិច្ឆេទប្រជុំ\]/g, fullDate)
      .replace(/\[ទីកន្លែងប្រជុំ\]/g, meeting.location || '')
      .replace(/\[កម្មវត្ថុប្រជុំ\]/g, purposeText);
  };

  // Build A5 Invitation Sheets: 1 sheet per entered member/attendee (or single fallback)
  const formatRecipientDisplay = (person) => {
    if (!person) return '';
    const rawName = String(person.name || '').trim();
    if (rawName.startsWith('អាណាព្យាបាល')) {
      return rawName;
    }

    const rawRole = String(person.role || '').trim();
    if (!rawRole) return rawName;

    // Normalize legacy parent role format: "អាណាព្យាបាល (ថ្នាក់... • សិស្ស ...)"
    const legacyParentMatch = rawRole.match(/^អាណាព្យាបាល\s*\((.+?)\s*•\s*សិស្ស\s+(.+)\)$/);
    if (legacyParentMatch) {
      const clsRaw = legacyParentMatch[1].trim();
      const clsEnrolled = clsRaw.startsWith('ថ្នាក់') || clsRaw.startsWith('មត្តេយ្យ') ? clsRaw : `ថ្នាក់${clsRaw}`;
      return `អាណាព្យាបាល សិស្ស ${legacyParentMatch[2].trim()} រៀននៅ${clsEnrolled}`;
    }

    if (rawRole.startsWith('អាណាព្យាបាល សិស្ស')) {
      return rawRole;
    }
    return `${rawName} (${rawRole})`;
  };

  const invitationSheets = useMemo(() => {
    if (!selectedMeeting) return [];
    const defaultLabel = selectedMeeting.respectTo || selectedMeeting.recipient || 'លោក អភិបាល នៃគណៈអភិបាលក្រុង-ស្រុក';
    const committeeList = (schoolCommittee || []).filter((c) => c?.name);
    const attendeesList = (selectedMeeting.attendees || []).filter((a) => a?.name);

    const buildFromList = (list, sourceKey) =>
      list.map((p, idx) => ({
        key: `${sourceKey}-${p.id || idx}`,
        recipientText: formatRecipientDisplay(p)
      }));

    if (selectedInvRecipientMode.startsWith('person:')) {
      const label = selectedInvRecipientMode.slice('person:'.length);
      return [{ key: `single-person`, recipientText: label || defaultLabel }];
    }
    if (selectedInvRecipientMode === 'single') {
      return [{ key: 'single-default', recipientText: '........................................................................' }];
    }
    if (selectedInvRecipientMode === 'all_committee') {
      return committeeList.length > 0
        ? buildFromList(committeeList, 'smc')
        : [{ key: 'single-default', recipientText: defaultLabel }];
    }
    if (selectedInvRecipientMode === 'all_attendees') {
      return attendeesList.length > 0
        ? buildFromList(attendeesList, 'att')
        : [{ key: 'single-default', recipientText: defaultLabel }];
    }

    // 'auto': prefer saved schoolCommittee if populated, else entered meeting attendees, else default
    if (committeeList.length > 0) return buildFromList(committeeList, 'smc');
    if (attendeesList.length > 0) return buildFromList(attendeesList, 'att');
    return [{ key: 'single-default', recipientText: defaultLabel }];
  }, [selectedMeeting, schoolCommittee, selectedInvRecipientMode]);

  // Download Invitation PDF using html2pdf
  const handleDownloadInvitationPdf = () => {
    if (!invitationPrintRef.current || !selectedMeeting) return;
    setIsGeneratingPdf(true);
    const countLabel = invitationSheets.length > 1 ? ` (${invitationSheets.length} សន្លឹក)` : '';
    showToast(`កំពុងដំណើរការទាញយកលិខិតអញ្ជើញ${countLabel} ជា PDF... សូមរង់ចាំបន្តិច!`, 'info');

    // Timeout ensures zoom state resets to 100% for high-res rendering before html2pdf captures canvas
    setTimeout(() => {
      const opt = {
        margin: [0, 0, 0, 0],
        filename: invitationSheets.length > 1
          ? `លិខិតអញ្ជើញ_${selectedMeeting.meetingNo?.replace(/[\/\\]/g, '-')}_សរុប${invitationSheets.length}សន្លឹក.pdf`
          : `លិខិតអញ្ជើញ_${selectedMeeting.meetingNo?.replace(/[\/\\]/g, '-')}_${selectedMeeting.title?.substring(0, 20)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          letterRendering: true,
          logging: false
        },
        jsPDF: {
          unit: 'mm',
          format: 'a5',
          orientation: 'portrait'
        }
      };

      html2pdf()
        .set(opt)
        .from(invitationPrintRef.current)
        .save()
        .then(() => {
          setIsGeneratingPdf(false);
          showToast('បានទាញយកលិខិតអញ្ជើញជា PDF ដោយជោគជ័យ!', 'success');
        })
        .catch((err) => {
          console.error(err);
          setIsGeneratingPdf(false);
          showToast('មានបញ្ហាក្នុងការបង្កើត PDF សូមចុចបោះពុម្ពជំនួសវិញ!', 'error');
        });
    }, 120);
  };

  // Print Invitation
  const handlePrintInvitation = () => {
    window.print();
  };

  // =========================================================================
  // ATTENDANCE & ABSENCE SHEET ACTIONS
  // =========================================================================
  // Mark attendance status for a participant in the selected meeting
  const handleUpdateAttendeeStatus = (attendeeId, newStatus) => {
    if (!selectedMeeting) return;
    const updatedAttendees = (selectedMeeting.attendees || []).map((a) =>
      a.id === attendeeId ? { ...a, status: newStatus } : a
    );
    const updatedMtg = { ...selectedMeeting, attendees: updatedAttendees };
    setSelectedMeeting(updatedMtg);
    updateMeeting(selectedMeeting.id, { attendees: updatedAttendees });
  };

  // Update note for an attendee (e.g. reason for absence)
  const handleUpdateAttendeeNote = (attendeeId, newNote) => {
    if (!selectedMeeting) return;
    const updatedAttendees = (selectedMeeting.attendees || []).map((a) =>
      a.id === attendeeId ? { ...a, note: newNote } : a
    );
    const updatedMtg = { ...selectedMeeting, attendees: updatedAttendees };
    setSelectedMeeting(updatedMtg);
    updateMeeting(selectedMeeting.id, { attendees: updatedAttendees });
  };

  // Mark all present
  const handleMarkAllPresent = () => {
    if (!selectedMeeting) return;
    const updatedAttendees = (selectedMeeting.attendees || []).map((a) => ({
      ...a,
      status: 'present',
      note: ''
    }));
    const updatedMtg = { ...selectedMeeting, attendees: updatedAttendees };
    setSelectedMeeting(updatedMtg);
    updateMeeting(selectedMeeting.id, { attendees: updatedAttendees });
    showToast('បានកត់ត្រាវត្តមានពេញលេញគ្រប់ៗគ្នា!', 'success');
  };

  // Add custom attendee directly into active attendance sheet
  const handleAddDirectAttendee = () => {
    if (!newCustomAttendee.name.trim()) {
      showToast('សូមបញ្ចូលឈ្មោះអ្នកចូលរួម!', 'warning');
      return;
    }
    const newEntry = {
      id: `CUST-${Date.now()}`,
      name: newCustomAttendee.name.trim(),
      gender: newCustomAttendee.gender,
      role: newCustomAttendee.role.trim() || 'សមាជិក',
      status: 'present',
      note: ''
    };
    const updatedAttendees = [...(selectedMeeting.attendees || []), newEntry];
    const updatedMtg = { ...selectedMeeting, attendees: updatedAttendees };
    setSelectedMeeting(updatedMtg);
    updateMeeting(selectedMeeting.id, { attendees: updatedAttendees });
    setNewCustomAttendee({ name: '', gender: 'ប្រុស', role: '' });
    showToast(`បានបញ្ចូល «${newEntry.name}» ទៅក្នុងបញ្ជីវត្តមាន!`, 'success');
  };

  // Delete attendee from active attendance sheet
  const handleDeleteDirectAttendee = (attendeeId) => {
    if (!selectedMeeting) return;
    const updatedAttendees = (selectedMeeting.attendees || []).filter((a) => a.id !== attendeeId);
    const updatedMtg = { ...selectedMeeting, attendees: updatedAttendees };
    setSelectedMeeting(updatedMtg);
    updateMeeting(selectedMeeting.id, { attendees: updatedAttendees });
    showToast('បានដកចេញពីបញ្ជីវត្តមាន!', 'info');
  };

  // Download Attendance PDF using html2pdf
  const handleDownloadAttendancePdf = () => {
    if (!attendancePrintRef.current || !selectedMeeting) return;
    setIsGeneratingPdf(true);
    showToast('កំពុងដំណើរការទាញយកបញ្ជីវត្តមានជា PDF... សូមរង់ចាំបន្តិច!', 'info');

    setTimeout(() => {
      const opt = {
        margin: [8, 8, 8, 8],
        filename: `${attendanceSheetMode === 'blank' ? 'តារាងទទេ_ចុះឈ្មោះប្រជុំ' : 'បញ្ជីវត្តមានប្រជុំ'}_${selectedMeeting.meetingNo?.replace(/[\/\\]/g, '-')}_${selectedMeeting.title?.substring(0, 20)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          letterRendering: true,
          logging: false
        },
        jsPDF: {
          unit: 'mm',
          format: 'a4',
          orientation: 'portrait'
        }
      };

      html2pdf()
        .set(opt)
        .from(attendancePrintRef.current)
        .save()
        .then(() => {
          setIsGeneratingPdf(false);
          showToast('បានទាញយកបញ្ជីវត្តមាន និងអវត្តមានជា PDF ដោយជោគជ័យ!', 'success');
        })
        .catch((err) => {
          console.error(err);
          setIsGeneratingPdf(false);
          showToast('មានបញ្ហាក្នុងការបង្កើត PDF សូមចុចបោះពុម្ពជំនួសវិញ!', 'error');
        });
    }, 120);
  };

  // Print Attendance Sheet
  const handlePrintAttendance = () => {
    window.print();
  };

  // Calculated attendance stats for the selected meeting
  const selectedMeetingAttendance = useMemo(() => {
    if (!selectedMeeting || !selectedMeeting.attendees) {
      return { total: 0, present: 0, excused: 0, absent: 0, rate: 0 };
    }
    const attendees = selectedMeeting.attendees;
    const total = attendees.length;
    const present = attendees.filter((a) => a.status === 'present').length;
    const excused = attendees.filter((a) => a.status === 'excused').length;
    const absent = attendees.filter((a) => a.status === 'absent').length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 100;
    return { total, present, excused, absent, rate };
  }, [selectedMeeting]);

  return (
    <div className="meetings-management-root" style={{ padding: isMobileScreen ? '12px 10px' : '24px', maxWidth: '1440px', margin: '0 auto', fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif" }}>
      {/* Hide dashboard header, KPI cards & meeting cards when printing Invitation or Attendance modal */}
      <div className={(activeModal === 'invitation' || activeModal === 'attendance') ? 'no-print' : ''}>
      {/* =====================================================================
          TOP HEADER & STATS SUMMARY CARDS
          ===================================================================== */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '28px' }}>🤝</span>
              <h1 style={{ fontSize: isMobileScreen ? '20px' : '24px', fontWeight: 900, color: '#1e3a8a', margin: 0, fontFamily: "'Moul', serif" }}>
                គ្រប់គ្រងការប្រជុំ & លិខិតអញ្ជើញផ្លូវការ
              </h1>
            </div>
            <p style={{ margin: '6px 0 0', color: '#4b5563', fontSize: '13px' }}>
              រៀបចំកាលវិភាគប្រជុំ បង្កើតលិខិតអញ្ជើញផ្លូវការ និងគ្រប់គ្រងបញ្ជីវត្តមាន-អវត្តមានប្រជុំ
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', width: isMobileScreen ? '100%' : 'auto' }}>
            {/* School Management Committee Button */}
            <button
              type="button"
              onClick={() => {
                setCommitteeForm({ id: null, name: '', role: '' });
                setActiveModal('committee');
              }}
              style={{
                flex: isMobileScreen ? '1' : 'none',
                justifyContent: 'center',
                backgroundColor: '#ffffff',
                border: '1.5px solid #0f766e',
                color: '#0f766e',
                padding: '9px 15px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                boxShadow: '0 2px 5px rgba(15, 118, 110, 0.12)',
                whiteSpace: 'nowrap'
              }}
              title="បង្កើត និងគ្រប់គ្រងបញ្ជីឈ្មោះ គណៈកម្មការគ្រប់គ្រងសាលា"
            >
              <Users size={17} />
              <span>គណៈកម្មការគ្រប់គ្រងសាលា ({schoolCommittee?.length || 0})</span>
            </button>

            {/* Create Meeting Button */}
            <button
              onClick={handleOpenCreateModal}
              style={{
                flex: isMobileScreen ? '1' : 'none',
                justifyContent: 'center',
                backgroundColor: '#1e40af',
                border: 'none',
                color: '#ffffff',
                padding: '10px 16px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 2px 6px rgba(30, 64, 175, 0.3)',
                transition: 'all 0.2s'
              }}
            >
              <Plus size={18} />
              <span>បង្កើតកិច្ចប្រជុំថ្មី</span>
            </button>
          </div>
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="meeting-kpi-grid" style={{ display: 'grid', gridTemplateColumns: isMobileScreen ? 'repeat(2, 1fr)' : 'repeat(auto-fit, minmax(220px, 1fr))', gap: isMobileScreen ? '10px' : '16px' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: isMobileScreen ? '12px 14px' : '16px 20px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: isMobileScreen ? '38px' : '46px', height: isMobileScreen ? '38px' : '46px', borderRadius: '10px', backgroundColor: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1e40af', flexShrink: 0 }}>
              <Layers size={isMobileScreen ? 20 : 24} />
            </div>
            <div>
              <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>កិច្ចប្រជុំសរុប</div>
              <div style={{ fontSize: isMobileScreen ? '20px' : '24px', fontWeight: 900, color: '#0f172a' }}>{stats.total}</div>
            </div>
          </div>

          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: isMobileScreen ? '12px 14px' : '16px 20px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: isMobileScreen ? '38px' : '46px', height: isMobileScreen ? '38px' : '46px', borderRadius: '10px', backgroundColor: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#b45309', flexShrink: 0 }}>
              <Clock size={isMobileScreen ? 20 : 24} />
            </div>
            <div>
              <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>កិច្ចប្រជុំជិតមកដល់</div>
              <div style={{ fontSize: isMobileScreen ? '20px' : '24px', fontWeight: 900, color: '#b45309' }}>{stats.upcoming}</div>
            </div>
          </div>

          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: isMobileScreen ? '12px 14px' : '16px 20px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: isMobileScreen ? '38px' : '46px', height: isMobileScreen ? '38px' : '46px', borderRadius: '10px', backgroundColor: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#047857', flexShrink: 0 }}>
              <CheckCircle size={isMobileScreen ? 20 : 24} />
            </div>
            <div>
              <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>កិច្ចប្រជុំបានបញ្ចប់</div>
              <div style={{ fontSize: isMobileScreen ? '20px' : '24px', fontWeight: 900, color: '#047857' }}>{stats.completed}</div>
            </div>
          </div>

          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: isMobileScreen ? '12px 14px' : '16px 20px', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: isMobileScreen ? '38px' : '46px', height: isMobileScreen ? '38px' : '46px', borderRadius: '10px', backgroundColor: '#f3e8ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b21a8', flexShrink: 0 }}>
              <UserCheck size={isMobileScreen ? 20 : 24} />
            </div>
            <div>
              <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>អត្រាវត្តមានមធ្យម</div>
              <div style={{ fontSize: isMobileScreen ? '20px' : '24px', fontWeight: 900, color: '#6b21a8' }}>{stats.avgRate}%</div>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          SEARCH & FILTER BAR
          ===================================================================== */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: isMobileScreen ? '12px' : '16px', border: '1px solid #e2e8f0', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 240px', position: 'relative' }}>
          <Search size={18} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="ស្វែងរកតាមប្រធានបទ, លេខលិខិត, ទីកន្លែង, ប្រធានអង្គប្រជុំ..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '9px 12px 9px 38px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '13px',
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />
        </div>

        {/* Category Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: isMobileScreen ? '1 1 100%' : 'none' }}>
          <Filter size={15} color="#64748b" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{
              width: isMobileScreen ? '100%' : 'auto',
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '13px',
              color: '#334155',
              backgroundColor: '#f8fafc',
              cursor: 'pointer'
            }}
          >
            <option value="all">គ្រប់ប្រភេទកិច្ចប្រជុំទាំងអស់</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          style={{
            width: isMobileScreen ? '100%' : 'auto',
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            fontSize: '13px',
            color: '#334155',
            backgroundColor: '#f8fafc',
            cursor: 'pointer'
          }}
        >
          <option value="all">ស្ថានភាពទាំងអស់</option>
          <option value="upcoming">🟢 ជិតមកដល់</option>
          <option value="completed">🔵 បានបញ្ចប់</option>
          <option value="cancelled">⚪ បានលុបចោល</option>
        </select>
      </div>

      {/* =====================================================================
          MEETINGS CARD GRID
          ===================================================================== */}
      {filteredMeetings.length === 0 ? (
        <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '50px 20px', textAlign: 'center', border: '1px dashed #cbd5e1' }}>
          <div style={{ fontSize: '48px', marginBottom: '12px' }}>📭</div>
          <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#334155', margin: '0 0 6px' }}>ពុំមានទិន្នន័យកិច្ចប្រជុំឡើយ</h3>
          <p style={{ color: '#64748b', fontSize: '13px', margin: '0 0 16px' }}>
            លោកនាយកអាចចុច «បង្កើតកិច្ចប្រជុំថ្មី» ដើម្បីបន្ថែមរបៀបវារៈ និងលិខិតអញ្ជើញផ្លូវការ
          </p>
          <button
            onClick={handleOpenCreateModal}
            style={{
              backgroundColor: '#1e40af',
              color: '#ffffff',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            + បង្កើតកិច្ចប្រជុំថ្មី
          </button>
        </div>
      ) : (
        <div className="meeting-cards-grid" style={{ display: 'grid', gridTemplateColumns: isMobileScreen ? '1fr' : 'repeat(auto-fill, minmax(380px, 1fr))', gap: isMobileScreen ? '14px' : '20px' }}>
          {filteredMeetings.map((meeting) => {
            const attendees = meeting.attendees || [];
            const presentCount = attendees.filter((a) => a.status === 'present').length;
            const excusedCount = attendees.filter((a) => a.status === 'excused').length;
            const absentCount = attendees.filter((a) => a.status === 'absent').length;
            const totalCount = attendees.length;
            const attRate = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

            const isUpcoming = meeting.status === 'upcoming';
            const isCompleted = meeting.status === 'completed';

            return (
              <div
                key={meeting.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '14px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
              >
                {/* Card Top Ribbon */}
                <div style={{ padding: '14px 18px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#1e40af', backgroundColor: '#dbeafe', padding: '3px 8px', borderRadius: '4px' }}>
                      {meeting.meetingNo || 'ល.អ.ប'}
                    </span>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', backgroundColor: '#f1f5f9', padding: '3px 8px', borderRadius: '4px' }}>
                      {meeting.category}
                    </span>
                  </div>

                  <div>
                    {isUpcoming && (
                      <span style={{ fontSize: '11px', fontWeight: 800, color: '#92400e', backgroundColor: '#fef3c7', padding: '3px 9px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        ● ជិតមកដល់
                      </span>
                    )}
                    {isCompleted && (
                      <span style={{ fontSize: '11px', fontWeight: 800, color: '#047857', backgroundColor: '#d1fae5', padding: '3px 9px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        ✓ បានបញ្ចប់
                      </span>
                    )}
                    {!isUpcoming && !isCompleted && (
                      <span style={{ fontSize: '11px', fontWeight: 800, color: '#64748b', backgroundColor: '#f1f5f9', padding: '3px 9px', borderRadius: '20px' }}>
                        លុបចោល
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div style={{ padding: '18px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 900, color: '#0f172a', margin: '0 0 12px', lineHeight: 1.5 }}>
                    {meeting.title}
                  </h3>

                  {/* Metadata List */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', fontSize: '12.5px', color: '#475569', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Calendar size={15} color="#2563eb" />
                      <span>{formatKhmerDate(meeting.date)} ({meeting.date})</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Clock size={15} color="#2563eb" />
                      <span>{meeting.time}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <MapPin size={15} color="#dc2626" />
                      <span>{meeting.location}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <User size={15} color="#4b5563" />
                      <span>ប្រធានអង្គប្រជុំ៖ <strong>{meeting.chairperson}</strong></span>
                    </div>
                  </div>

                  {/* Purpose preview if exists */}
                  {meeting.purpose && (
                    <div style={{ fontSize: '12px', color: '#64748b', backgroundColor: '#f8fafc', padding: '8px 10px', borderRadius: '6px', marginBottom: '14px', borderLeft: '3px solid #cbd5e1' }}>
                      {meeting.purpose}
                    </div>
                  )}

                  {/* Attendance Summary Bar */}
                  <div style={{ marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid #f1f5f9' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', marginBottom: '5px' }}>
                      <span style={{ fontWeight: 700, color: '#334155' }}>
                        វត្តមាន ៖ {presentCount}/{totalCount} នាក់ ({attRate}%)
                      </span>
                      <span style={{ fontSize: '11px', color: '#64748b' }}>
                        (ច្បាប់: {excusedCount} | អវត្តមាន: {absentCount})
                      </span>
                    </div>
                    <div style={{ width: '100%', height: '6px', backgroundColor: '#e2e8f0', borderRadius: '3px', overflow: 'hidden', display: 'flex' }}>
                      <div style={{ width: `${totalCount > 0 ? (presentCount / totalCount) * 100 : 0}%`, backgroundColor: '#10b981' }} />
                      <div style={{ width: `${totalCount > 0 ? (excusedCount / totalCount) * 100 : 0}%`, backgroundColor: '#f59e0b' }} />
                      <div style={{ width: `${totalCount > 0 ? (absentCount / totalCount) * 100 : 0}%`, backgroundColor: '#ef4444' }} />
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div style={{ padding: '12px 16px', backgroundColor: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {/* View & Print Invitation Letter */}
                    <button
                      onClick={() => {
                        setSelectedMeeting(meeting);
                        setSelectedInvRecipientMode('auto');
                        setActiveModal('invitation');
                      }}
                      style={{
                        backgroundColor: '#eff6ff',
                        border: '1px solid #bfdbfe',
                        color: '#1d4ed8',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                      title="ទាញយក និងបោះពុម្ពលិខិតអញ្ជើញផ្លូវការ"
                    >
                      <Mail size={14} />
                      <span>លិខិតអញ្ជើញ</span>
                    </button>

                    {/* View Attendance Checklist */}
                    <button
                      onClick={() => {
                        setSelectedMeeting(meeting);
                        setActiveModal('attendance');
                      }}
                      style={{
                        backgroundColor: '#ecfdf5',
                        border: '1px solid #a7f3d0',
                        color: '#047857',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                      title="ស្រង់បញ្ជីវត្តមាន និងអវត្តមានកិច្ចប្រជុំ"
                    >
                      <UserCheck size={14} />
                      <span>បញ្ជីវត្តមាន</span>
                    </button>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <button
                      onClick={() => handleOpenEditModal(meeting)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#64748b',
                        padding: '6px',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                      title="កែប្រែកិច្ចប្រជុំ"
                    >
                      <Edit3 size={16} />
                    </button>

                    <button
                      onClick={() => {
                        if (window.confirm(`តើលោកនាយកពិតជាចង់លុបកិច្ចប្រជុំ «${meeting.title}» មែនទេ?`)) {
                          deleteMeeting(meeting.id);
                        }
                      }}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#ef4444',
                        padding: '6px',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                      title="លុបកិច្ចប្រជុំ"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>

      {/* =====================================================================
          MODAL 1: OFFICIAL INVITATION LETTER (INHERITS MASTER TEMPLATE FROM DESIGN STUDIO)
          ===================================================================== */}
      {activeModal === 'invitation' && selectedMeeting && (
        <div
          className="meeting-modal-overlay"
          onClick={() => setActiveModal(null)}
        >
          <style>{`
            @media print {
              @page {
                size: A5 portrait !important;
                margin: 0mm !important;
              }
              #invitation-printable-content {
                display: block !important;
                width: 148mm !important;
                margin: 0 auto !important;
                gap: 0 !important;
              }
              .invitation-a5-sheet {
                width: 148mm !important;
                height: 210mm !important;
                min-height: 210mm !important;
                max-height: 210mm !important;
                box-shadow: none !important;
                margin: 0 auto !important;
                overflow: hidden !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
            }
          `}</style>
          <div
            className="meeting-modal-window"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="meeting-modal-header no-print" style={{ padding: isMobileScreen ? '10px 12px' : '14px 20px', backgroundColor: '#1e3a8a', color: '#ffffff', display: 'flex', flexDirection: isMobileScreen ? 'column' : 'row', alignItems: isMobileScreen ? 'stretch' : 'center', justifyContent: 'space-between', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Mail size={18} color="#ffca28" />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <h3 style={{ margin: 0, fontSize: isMobileScreen ? '14px' : '15px', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      លិខិតអញ្ជើញ ៖ {selectedMeeting.meetingNo}
                    </h3>
                    <span style={{ fontSize: '11px', color: '#93c5fd', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {selectedMeeting.title}
                    </span>
                  </div>
                </div>

                {/* Close Button on Top Right */}
                <button
                  onClick={() => setActiveModal(null)}
                  style={{
                    background: 'rgba(255,255,255,0.12)',
                    border: 'none',
                    color: '#ffffff',
                    cursor: 'pointer',
                    padding: '6px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginLeft: '8px'
                  }}
                  title="បិទផ្ទាំង"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Action Buttons Bar */}
              <div className="meeting-header-actions-bar" style={{ display: 'flex', alignItems: 'center', justifyContent: isMobileScreen ? 'flex-start' : 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
                {/* Frame Picker Toggle Button */}
                <button
                  type="button"
                  onClick={() => setShowInvFramePicker((prev) => !prev)}
                  style={{
                    backgroundColor: showInvFramePicker ? '#f59e0b' : 'rgba(255,255,255,0.16)',
                    color: '#ffffff',
                    border: '1px solid rgba(255,255,255,0.35)',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    fontSize: '11.5px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    whiteSpace: 'nowrap'
                  }}
                  title="ជ្រើសរើសស៊ុមលិខិតអញ្ជើញដូចតារាងកិត្តិយស"
                >
                  <ImageIcon size={14} />
                  <span>ជ្រើសរើសស៊ុម</span>
                </button>

                {/* Print button */}
                <button
                  onClick={handlePrintInvitation}
                  style={{
                    backgroundColor: '#ffffff',
                    color: '#1e3a8a',
                    border: 'none',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    fontSize: '11.5px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Printer size={14} />
                  <span>បោះពុម្ព</span>
                </button>

                {/* Download PDF button */}
                <button
                  onClick={handleDownloadInvitationPdf}
                  disabled={isGeneratingPdf}
                  style={{
                    backgroundColor: '#10b981',
                    color: '#ffffff',
                    border: 'none',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    fontSize: '11.5px',
                    fontWeight: 800,
                    cursor: isGeneratingPdf ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Download size={14} />
                  <span>{isGeneratingPdf ? 'កំពុងបង្កើត...' : (isMobileScreen ? 'ទាញយក PDF' : 'ទាញយកជា PDF')}</span>
                </button>
              </div>
            </div>

            {/* Invitation Template Notice Banner + Multi-Sheet Recipient Selector */}
            <div className="no-print" style={{ backgroundColor: '#eff6ff', borderBottom: '1px solid #bfdbfe', padding: isMobileScreen ? '6px 12px' : '8px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: isMobileScreen ? '11px' : '11.5px', color: '#1e40af', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <Sparkles size={13} color="#2563eb" />
                <span><strong>សម្គាល់ ៖</strong> កំពុងបង្ហាញ <strong>{invitationSheets.length} សន្លឹក</strong> (A5)</span>
                <select
                  value={selectedInvRecipientMode}
                  onChange={(e) => setSelectedInvRecipientMode(e.target.value)}
                  style={{
                    marginLeft: '6px',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    border: '1px solid #93c5fd',
                    backgroundColor: '#ffffff',
                    color: '#1e3a8a',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    maxWidth: '280px'
                  }}
                  title="ជ្រើសរើសការបង្ហាញសន្លឹកលិខិតអញ្ជើញតាមឈ្មោះដែលបានបញ្ចូល"
                >
                  <option value="auto">
                    ស្វ័យប្រវត្តិ ៖ គ្រប់សន្លឹក ({invitationSheets.length} សន្លឹក)
                  </option>
                  {(schoolCommittee?.length > 0) && (
                    <option value="all_committee">
                      គ្រប់សន្លឹក ៖ គណៈកម្មការគ្រប់គ្រងសាលា ({schoolCommittee.length} នាក់)
                    </option>
                  )}
                  {((selectedMeeting.attendees || []).length > 0) && (
                    <option value="all_attendees">
                      គ្រប់សន្លឹក ៖ បញ្ជីអ្នកចូលរួម ({(selectedMeeting.attendees || []).length} នាក់)
                    </option>
                  )}
                  <option value="single">១ សន្លឹក ៖ គំរូដើមតាមកិច្ចប្រជុំ</option>
                  {(schoolCommittee || []).map((cm) => {
                    const label = formatRecipientDisplay(cm);
                    return (
                      <option key={`opt-smc-${cm.id}`} value={`person:${label}`}>
                        ទោល ៖ {label}
                      </option>
                    );
                  })}
                  {(selectedMeeting.attendees || []).map((att) => {
                    const label = formatRecipientDisplay(att);
                    return (
                      <option key={`opt-att-${att.id}`} value={`person:${label}`}>
                        ទោល ៖ {label}
                      </option>
                    );
                  })}
                </select>
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    cursor: 'pointer',
                    backgroundColor: showGuardianAck ? '#dbeafe' : '#ffffff',
                    color: '#1e3a8a',
                    padding: '3px 9px',
                    borderRadius: '6px',
                    border: '1px solid #93c5fd',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    userSelect: 'none'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={showGuardianAck}
                    onChange={(e) => {
                      const nextVal = e.target.checked;
                      setShowGuardianAck(nextVal);
                      try {
                        localStorage.setItem('sms_inv_show_guardian_ack', String(nextVal));
                      } catch {}
                    }}
                    style={{ accentColor: '#1d4ed8', cursor: 'pointer' }}
                  />
                  <span>ហត្ថលេខាទទួលស្គាល់ពីអាណាព្យាបាលសិស្ស</span>
                </label>
                <span style={{ color: '#64748b', fontSize: '10.5px' }}>
                  ទំហំក្រដាស ៖ A5 (បញ្ឈរ 148 × 210 mm) • ស៊ុម ៖ {invFrameStyle === 'drive' && selectedInvDriveFrame ? selectedInvDriveFrame.name : 'គ្មានស៊ុម'}
                </span>
              </div>
            </div>

            {/* Popup Frame Selector Modal (Matching តារាងកិត្តិយស Drive Frame Picker) */}
            {showInvFramePicker && (
              <div
                className="no-print"
                onClick={() => setShowInvFramePicker(false)}
                style={{
                  position: 'fixed',
                  inset: 0,
                  backgroundColor: 'rgba(15, 23, 42, 0.65)',
                  backdropFilter: 'blur(4px)',
                  zIndex: 10050,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: isMobileScreen ? '12px' : '24px'
                }}
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    width: '100%',
                    maxWidth: '680px',
                    maxHeight: '85vh',
                    backgroundColor: '#ffffff',
                    borderRadius: '18px',
                    boxShadow: '0 24px 48px -12px rgba(15, 23, 42, 0.4)',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden'
                  }}
                >
                  {/* Popup Header */}
                  <div
                    style={{
                      background: 'linear-gradient(135deg, #0f295a 0%, #1e40af 100%)',
                      padding: '14px 18px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      flexWrap: 'wrap',
                      flexShrink: 0
                    }}
                  >
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#ffffff' }}>
                      🖼️ ជម្រើសស៊ុមលិខិតអញ្ជើញ ({invDriveFrames.length})
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <a
                        href={DEFAULT_DRIVE_FRAMES_FOLDER_URL}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          padding: '5px 10px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          borderRadius: '8px',
                          border: '1px solid rgba(255,255,255,0.28)',
                          backgroundColor: 'rgba(255,255,255,0.14)',
                          color: '#ffffff',
                          textDecoration: 'none'
                        }}
                      >
                        🔗 បើក Folder ស៊ុម
                      </a>
                      <button
                        type="button"
                        onClick={() => loadInvDriveFrames(true)}
                        disabled={isLoadingInvDriveFrames}
                        style={{
                          padding: '5px 10px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          borderRadius: '8px',
                          border: '1px solid #93c5fd',
                          backgroundColor: '#eff6ff',
                          color: '#1d4ed8',
                          cursor: isLoadingInvDriveFrames ? 'wait' : 'pointer'
                        }}
                      >
                        {isLoadingInvDriveFrames ? '⏳ កំពុងទាញ...' : '🔄 ទាញស៊ុមថ្មី'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowInvFramePicker(false)}
                        aria-label="បិទ"
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '50%',
                          border: '1px solid rgba(255,255,255,0.28)',
                          backgroundColor: 'rgba(255,255,255,0.16)',
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer'
                        }}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Popup Body */}
                  <div style={{ padding: isMobileScreen ? '14px' : '18px', overflowY: 'auto', flex: 1, backgroundColor: '#f8fafc' }}>
                    {invDriveFramesError && (
                      <div style={{ fontSize: '12px', color: '#dc2626', backgroundColor: '#fef2f2', padding: '8px 12px', borderRadius: '8px', marginBottom: '10px', border: '1px solid #fecaca' }}>
                        {invDriveFramesError}
                      </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '12px' }}>
                      {/* Option: No Frame */}
                      <button
                        type="button"
                        onClick={() => {
                          setInvFrameStyle('none');
                          setShowInvFramePicker(false);
                        }}
                        style={{
                          padding: '8px',
                          borderRadius: '10px',
                          border: invFrameStyle === 'none' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                          backgroundColor: invFrameStyle === 'none' ? '#eff6ff' : '#ffffff',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '6px',
                          boxShadow: invFrameStyle === 'none' ? '0 0 0 3px rgba(37,99,235,0.16)' : '0 1px 2px rgba(0,0,0,0.04)'
                        }}
                      >
                        <div style={{ width: '100%', aspectRatio: '148 / 210', borderRadius: '6px', backgroundColor: '#ffffff', border: '1.5px dashed #94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', fontSize: '12px', fontWeight: 700 }}>
                          ទទេ
                        </div>
                        <div style={{ fontSize: '11.5px', fontWeight: invFrameStyle === 'none' ? 700 : 600, color: invFrameStyle === 'none' ? '#1d4ed8' : '#334155', width: '100%', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {invFrameStyle === 'none' ? '✓ ' : ''}គ្មានស៊ុម
                        </div>
                      </button>

                      {invDriveFrames.map((file) => {
                        const isSelected = invFrameStyle === 'drive' && (selectedInvDriveFrame?.id || invDriveFrames[0]?.id) === file.id;
                        return (
                          <button
                            key={file.id}
                            type="button"
                            onClick={() => {
                              setSelectedInvDriveFrame(file);
                              setInvFrameStyle('drive');
                              setShowInvFramePicker(false);
                            }}
                            style={{
                              padding: '8px',
                              borderRadius: '10px',
                              border: isSelected ? '2px solid #2563eb' : '1px solid #cbd5e1',
                              backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '6px',
                              boxShadow: isSelected ? '0 0 0 3px rgba(37,99,235,0.16)' : '0 1px 2px rgba(0,0,0,0.04)'
                            }}
                            title={`ជ្រើសរើសស៊ុម ${file.name}`}
                          >
                            <div style={{ width: '100%', aspectRatio: '148 / 210', borderRadius: '6px', overflow: 'hidden', backgroundColor: '#f1f5f9', border: '1px solid #e2e8f0' }}>
                              <img
                                src={file.thumbUrl}
                                alt={file.name}
                                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                              />
                            </div>
                            <div style={{ fontSize: '11.5px', fontWeight: isSelected ? 700 : 600, color: isSelected ? '#1d4ed8' : '#334155', width: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'center' }}>
                              {isSelected ? '✓ ' : ''}{file.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Canvas Preview Area (Scrollable with Responsive Zoom & Floating Zoom Bar) */}
            <div className="meeting-modal-body" style={{ position: 'relative', flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div
                ref={previewScrollContainerRef}
                className="meeting-canvas-container"
                style={{ flex: 1, overflow: 'auto', paddingBottom: '70px' }}
              >
              <div
                className="meeting-canvas-stage"
                style={{
                  zoom: isGeneratingPdf ? 1 : invitationZoom,
                  '--report-zoom': isGeneratingPdf ? 1 : invitationZoom,
                  transform: (typeof CSS !== 'undefined' && CSS.supports && CSS.supports('zoom', '1')) ? 'none' : (isGeneratingPdf ? 'none' : `scale(${invitationZoom})`),
                  transformOrigin: 'top center'
                }}
              >
                <div
                  ref={invitationPrintRef}
                  id="invitation-printable-content"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: isGeneratingPdf ? '0px' : (invitationSheets.length > 1 ? '24px' : '0px')
                  }}
                >
                  {invitationSheets.map((sheet, sheetIdx) => {
                    const isLastSheet = sheetIdx === invitationSheets.length - 1;
                    const recipientText = sheet.recipientText;

                    return (
                      <div
                        key={sheet.key}
                        className="invitation-a5-sheet"
                        style={{
                          width: '148mm',
                          height: invitationSheets.length > 1 ? '210mm' : undefined,
                          minHeight: '210mm',
                          backgroundColor: '#ffffff',
                          boxShadow: isGeneratingPdf ? 'none' : '0 8px 30px rgba(0,0,0,0.3)',
                          position: 'relative',
                          overflow: 'hidden',
                          fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                          boxSizing: 'border-box',
                          padding: invFrameStyle === 'drive' ? '15mm 13mm 17mm' : '11mm 11mm 12mm',
                          display: 'flex',
                          flexDirection: 'column',
                          pageBreakAfter: isLastSheet ? 'auto' : 'always',
                          breakAfter: isLastSheet ? 'auto' : 'page',
                          pageBreakInside: 'avoid',
                          breakInside: 'avoid'
                        }}
                      >
                {/* Dynamic Frame Overlay (Google Drive Frame matching Honor Roll តារាងកិត្តិយស) */}
                {invFrameStyle === 'drive' && (selectedInvDriveFrame || invDriveFrames[0])?.imageUrl && (
                  <FrameOverlay
                    frameStyle="custom"
                    frameColor="#d4af37"
                    frameThickness={4}
                    customFrameImage={(selectedInvDriveFrame || invDriveFrames[0]).imageUrl}
                    inset="0mm"
                  />
                )}

                {/* Official Content Wrapper Inside A5 Canvas */}
                <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', flex: 1 }}>
                  {/* Official Header Matching តារាងពិន្ទុ */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    {/* Top Left: School Administration Hierarchy */}
                    <div
                      style={{
                        textAlign: 'left',
                        minWidth: '170px',
                        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                        fontWeight: 'normal',
                        lineHeight: 1.7,
                        paddingTop: '14px',
                        color: '#111827'
                      }}
                    >
                      <div style={{ fontSize: '10px', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
                        ការិយាល័យអប់រំ យុវជន និងកីឡា
                      </div>
                      <div style={{ fontSize: '10px', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
                        ស្រុក{(schoolInfo?.district || 'សូទ្រនិគម').replace(/^ស្រុក\s*/, '')}
                      </div>
                      <div style={{ fontSize: '10px', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
                        សាលាបឋមសិក្សា{(schoolInfo?.nameKh || 'បុស្សធំ').replace(/^សាលាបឋមសិក្សា\s*/, '')}
                      </div>
                      <div style={{ fontSize: '9.5px', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
                        លេខ ៖ ...................... ប.ប.ធ
                      </div>
                    </div>

                    {/* Top Right: Kingdom / Motto / Decorative flourish */}
                    <div style={{ minWidth: '165px', display: 'flex', justifyContent: 'center' }}>
                      <KingdomHeader
                        titleSize={10}
                        mottoSize={10}
                        color="#111827"
                        fontFamily="'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif"
                        lineHeight={1.7}
                        flourishWidth={95}
                      />
                    </div>
                  </div>

                  {/* Center: លិខិតអញ្ជើញ / Principal & School Title */}
                  <div style={{ textAlign: 'center', marginTop: '8px' }}>
                    <div
                      style={{
                        fontFamily: 'var(--font-formal)',
                        fontSize: '20px',
                        fontWeight: 'normal',
                        color: '#0288d1',
                        margin: '0 0 1px 0',
                        letterSpacing: '0.4px'
                      }}
                    >
                      លិខិតអញ្ជើញ
                    </div>
                    <div
                      style={{
                        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                        fontSize: '18px',
                        fontWeight: 'normal',
                        color: '#111827',
                        marginTop: '2px'
                      }}
                    >
                      {`${(schoolInfo?.principalTitle || 'នាយិកាសាលា').replace(/សាលា\s*$/, '')}សាលាបឋមសិក្សា${(schoolInfo?.nameKh || 'បុស្សធំ').replace(/^សាលាបឋមសិក្សា\s*/, '')}`}
                    </div>
                  </div>

                  {/* Fields Block (គោរពជូន, ដើម្បីចូលរួម, កាលបរិច្ឆេទ, ទីកន្លែង) */}
                  <div
                    style={{
                      marginTop: '14px',
                      fontSize: '11.5px',
                      fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                      color: '#111827',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      lineHeight: 1.6
                    }}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: '108px 14px 1fr', alignItems: 'baseline' }}>
                      <span style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontWeight: 'normal', whiteSpace: 'nowrap' }}>គោរពជូន</span>
                      <span style={{ fontWeight: 800 }}>:</span>
                      <span style={{ fontWeight: 800, color: '#111827' }}>
                        {recipientText}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '108px 14px 1fr', alignItems: 'baseline' }}>
                      <span style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontWeight: 'normal', whiteSpace: 'nowrap' }}>ដើម្បីចូលរួម</span>
                      <span style={{ fontWeight: 800 }}>:</span>
                      <span style={{ lineHeight: 1.6 }}>
                        {selectedMeeting.purpose || selectedMeeting.title}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '108px 14px 1fr', alignItems: 'baseline' }}>
                      <span style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontWeight: 'normal', whiteSpace: 'nowrap' }}>កាលបរិច្ឆេទ</span>
                      <span style={{ fontWeight: 800 }}>:</span>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        {selectedMeeting.lunarDate ? (
                          <>
                            <span>{selectedMeeting.lunarDate}</span>
                            {selectedMeeting.solarDate && (
                              <span>{selectedMeeting.solarDate}</span>
                            )}
                          </>
                        ) : (
                          <span>{formatKhmerDate(selectedMeeting.date)}</span>
                        )}
                        <span style={{ color: '#1f2937' }}>
                          {selectedMeeting.time?.startsWith('វេលាម៉ោង') ? selectedMeeting.time : `វេលាម៉ោង: ${selectedMeeting.time}`}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '108px 14px 1fr', alignItems: 'baseline' }}>
                      <span style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontWeight: 'normal', whiteSpace: 'nowrap' }}>ទីកន្លែង</span>
                      <span style={{ fontWeight: 800 }}>:</span>
                      <span>{selectedMeeting.location}</span>
                    </div>
                  </div>

                  {/* Concluding Text */}
                  <div
                    style={{
                      marginTop: '14px',
                      fontSize: '11.5px',
                      fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                      color: '#111827',
                      lineHeight: 1.7
                    }}
                  >
                    <p style={{ margin: 0, textIndent: '28px' }}>
                      អាស្រ័យហេតុនេះ សូមលោក/លោកស្រីមេត្តាចូលរួមតាមការគួរ និងទទួលនូវការគោរពដ៏ជ្រាលជ្រៅអំពីខ្ញុំ។
                    </p>
                  </div>

                  {/* Bottom Date + Actual School Principal Title, Stamp & Name */}
                  {(() => {
                    const signatoryTitle = schoolInfo?.principalTitle || 'នាយិកាសាលា';
                    const rawPrincipal = (schoolInfo?.principal === 'លោក សុខ ផល្លា' || schoolInfo?.principal === 'សុខ ផល្លា' || !schoolInfo?.principal)
                      ? 'វ៉ាន់ សាម៉ុន'
                      : schoolInfo.principal;
                    const signatoryName = String(rawPrincipal || 'វ៉ាន់ សាម៉ុន')
                      .replace(/^(លោកស្រី|លោក|អ្នកគ្រូ|លោកគ្រូ|កញ្ញា)\s*/g, '')
                      .trim() || 'វ៉ាន់ សាម៉ុន';
                    const actualStampSrc = schoolInfo?.schoolStamp || '/school_stamp.svg';
                    const a5StampPx = Math.round((schoolInfo?.stampSize || 185) * 0.65);
                    const letterDateText = resolveInvitationText('[កាលបរិច្ឆេទលិខិត]', selectedMeeting);

                    return (
                      <div
                        style={{
                          marginTop: '14px',
                          paddingTop: '0px',
                          width: '100%',
                          display: 'flex',
                          justifyContent: showGuardianAck ? 'space-between' : 'flex-end',
                          alignItems: 'flex-start',
                          gap: '12px'
                        }}
                      >
                        {showGuardianAck && (
                          <div
                            style={{
                              width: '215px',
                              textAlign: 'center',
                              fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                              color: '#111827',
                              paddingTop: '44px'
                            }}
                          >
                            <div
                              style={{
                                fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                                fontSize: '11.5px',
                                fontWeight: 'normal',
                                color: '#0f172a',
                                lineHeight: 1.5
                              }}
                            >
                              អាណាព្យាបាល
                            </div>
                            <div style={{ fontSize: '10px', color: '#475569', marginTop: '2px' }}>
                              (ហត្ថលេខា ឬស្នាមមេដៃ)
                            </div>
                            <div style={{ height: 'calc(40px + 0.3cm)' }} />
                            <div style={{ fontSize: '10.5px', color: '#0f172a', whiteSpace: 'nowrap' }}>
                              ........................................
                            </div>
                          </div>
                        )}

                        <div
                          style={{
                            width: '235px',
                            textAlign: 'center',
                            position: 'relative',
                            marginLeft: showGuardianAck ? 0 : 'auto'
                          }}
                        >
                          {letterDateText && (
                            <div
                              style={{
                                fontSize: '10.5px',
                                fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                                color: '#111827',
                                lineHeight: 1.55,
                                whiteSpace: 'pre-line',
                                marginBottom: '4px',
                                position: 'relative',
                                zIndex: 2
                              }}
                            >
                              {letterDateText}
                            </div>
                          )}
                          <div style={{ position: 'relative', paddingTop: '2px' }}>
                            {actualStampSrc ? (
                              <img
                                src={actualStampSrc}
                                alt="ត្រាសាលា"
                                style={{
                                  position: 'absolute',
                                  top: `-${Math.round((a5StampPx - 68) * 0.22 + 4)}px`,
                                  left: '50%',
                                  transform: 'translateX(-50%) rotate(-4deg)',
                                  width: `${a5StampPx}px`,
                                  height: `${a5StampPx}px`,
                                  objectFit: 'contain',
                                  opacity: 0.88,
                                  zIndex: 1,
                                  pointerEvents: 'none'
                                }}
                              />
                            ) : null}
                            <div
                              style={{
                                position: 'relative',
                                zIndex: 2,
                                fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                                fontSize: '11.5px',
                                fontWeight: 'normal',
                                color: '#0f172a',
                                lineHeight: 1.5
                              }}
                            >
                              {signatoryTitle}
                            </div>
                            <div style={{ height: 'calc(42px + 0.3cm)' }} />
                            <div
                              style={{
                                position: 'relative',
                                zIndex: 2,
                                left: '1.8cm',
                                fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                                fontSize: '11.5px',
                                fontWeight: 'normal',
                                color: '#dc2626',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              {signatoryName}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Floating Canvas Zoom Bar */}
            <div className="meeting-floating-zoom-bar no-print">
              <button
                type="button"
                onClick={handleAutoFitInvitation}
                className="meeting-floating-zoom-btn fit-btn"
                title="បង្រួមសមស្របនឹងអេក្រង់ (Fit to Screen)"
              >
                <Smartphone size={13} />
                <span>សមអេក្រង់</span>
              </button>
              <div className="meeting-floating-zoom-divider" />
              <button
                type="button"
                onClick={handleZoomOutInvitation}
                className="meeting-floating-zoom-btn icon-btn"
                title="បង្រួមតូច (-)"
              >
                <ZoomOut size={14} />
              </button>
              <button
                type="button"
                onClick={handleResetInvitationZoom}
                className="meeting-floating-zoom-btn val-btn"
                title="ចុចដើម្បីត្រឡប់ទៅទំហំ ១០០%"
              >
                {Math.round(invitationZoom * 100)}%
              </button>
              <button
                type="button"
                onClick={handleZoomInInvitation}
                className="meeting-floating-zoom-btn icon-btn"
                title="ពង្រីកធំ (+)"
              >
                <ZoomIn size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    )}

      {/* =====================================================================
          MODAL 2: MEETING ATTENDANCE & ABSENCE SHEET (ស្រង់ និងទាញយកបញ្ជីវត្តមាន-អវត្តមាន)
          ===================================================================== */}
      {activeModal === 'attendance' && selectedMeeting && (
        <div
          className="meeting-modal-overlay"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="meeting-modal-window attendance-window"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="meeting-modal-header no-print" style={{ padding: isMobileScreen ? '10px 12px' : '14px 20px', backgroundColor: '#047857', color: '#ffffff', display: 'flex', flexDirection: isMobileScreen ? 'column' : 'row', alignItems: isMobileScreen ? 'stretch' : 'center', justifyContent: 'space-between', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <FileSpreadsheet size={18} color="#a7f3d0" />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <h3 style={{ margin: 0, fontSize: isMobileScreen ? '14px' : '16px', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      បញ្ជីវត្តមាន ៖ {selectedMeeting.meetingNo}
                    </h3>
                    <span style={{ fontSize: '11px', color: '#d1fae5', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {selectedMeeting.title}
                    </span>
                  </div>
                </div>

                {/* Close Button on Top Right */}
                <button
                  onClick={() => setActiveModal(null)}
                  style={{
                    background: 'rgba(255,255,255,0.12)',
                    border: 'none',
                    color: '#ffffff',
                    cursor: 'pointer',
                    padding: '6px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginLeft: '8px'
                  }}
                  title="បិទផ្ទាំង"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Action Buttons Bar */}
              <div className="meeting-header-actions-bar" style={{ display: 'flex', alignItems: 'center', justifyContent: isMobileScreen ? 'flex-start' : 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
                {/* Mode Switcher: Filled Attendance vs Blank Sign-in Sheet */}
                <div style={{ display: 'inline-flex', backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: '6px', padding: '2px', border: '1px solid rgba(255,255,255,0.25)' }}>
                  <button
                    type="button"
                    onClick={() => setAttendanceSheetMode('filled')}
                    style={{
                      backgroundColor: attendanceSheetMode === 'filled' ? '#ffffff' : 'transparent',
                      color: attendanceSheetMode === 'filled' ? '#047857' : '#ecfdf5',
                      border: 'none',
                      padding: '5px 10px',
                      borderRadius: '5px',
                      fontSize: '11.5px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap'
                    }}
                    title="បង្ហាញបញ្ជីវត្តមានដែលមានឈ្មោះស្រាប់"
                  >
                    បញ្ជីវត្តមាន
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttendanceSheetMode('blank')}
                    style={{
                      backgroundColor: attendanceSheetMode === 'blank' ? '#ffffff' : 'transparent',
                      color: attendanceSheetMode === 'blank' ? '#047857' : '#ecfdf5',
                      border: 'none',
                      padding: '5px 10px',
                      borderRadius: '5px',
                      fontSize: '11.5px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap'
                    }}
                    title="បង្កើតតារាងទទេសម្រាប់ចុះឈ្មោះនៅពេលប្រជុំ"
                  >
                    តារាងទទេ (ចុះឈ្មោះ)
                  </button>
                </div>

                {attendanceSheetMode === 'filled' && (
                  <button
                    onClick={handleMarkAllPresent}
                    style={{
                      backgroundColor: '#ffffff',
                      color: '#047857',
                      border: 'none',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      fontSize: '11.5px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      whiteSpace: 'nowrap'
                    }}
                    title="កត់ត្រាវត្តមានពេញលេញគ្រប់ៗគ្នា"
                  >
                    <Check size={14} />
                    <span>វត្តមានទាំងអស់</span>
                  </button>
                )}

                <button
                  onClick={handlePrintAttendance}
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    border: '1px solid rgba(255,255,255,0.4)',
                    color: '#ffffff',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    fontSize: '11.5px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Printer size={14} />
                  <span>បោះពុម្ព</span>
                </button>

                <button
                  onClick={handleDownloadAttendancePdf}
                  disabled={isGeneratingPdf}
                  style={{
                    backgroundColor: '#10b981',
                    color: '#ffffff',
                    border: 'none',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    fontSize: '11.5px',
                    fontWeight: 800,
                    cursor: isGeneratingPdf ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Download size={14} />
                  <span>{isGeneratingPdf ? 'កំពុងបង្កើត...' : (isMobileScreen ? 'ទាញយក PDF' : 'ទាញយកជា PDF')}</span>
                </button>
              </div>
            </div>

            {/* Attendance KPI Summary Subheader (or Blank Table Row Config) */}
            {attendanceSheetMode === 'blank' ? (
              <div className="no-print" style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', padding: isMobileScreen ? '8px 12px' : '10px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ fontSize: isMobileScreen ? '12px' : '13px', fontWeight: 700, color: '#047857' }}>
                  ទម្រង់តារាងទទេសម្រាប់ចុះឈ្មោះអ្នកចូលរួមនៅពេលប្រជុំ (អាចបោះពុម្ព ឬទាញយកជា PDF)
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#334155' }}>ចំនួនជួរទទេ ៖</span>
                  {[15, 20, 25, 30].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBlankRowCount(preset)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: blankRowCount === preset ? '1.5px solid #047857' : '1px solid #cbd5e1',
                        backgroundColor: blankRowCount === preset ? '#ecfdf5' : '#ffffff',
                        color: blankRowCount === preset ? '#047857' : '#475569',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {preset} ជួរ
                    </button>
                  ))}
                  <input
                    type="number"
                    min={5}
                    max={60}
                    value={blankRowCount}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!Number.isNaN(val)) {
                        setBlankRowCount(Math.max(1, Math.min(60, val)));
                      }
                    }}
                    style={{ width: '62px', padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: 700, textAlign: 'center' }}
                  />
                </div>
              </div>
            ) : (
            <div className="no-print" style={{ backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0', padding: isMobileScreen ? '8px 12px' : '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: isMobileScreen ? '6px' : '10px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: isMobileScreen ? '11.5px' : '13px', fontWeight: 800, color: '#334155' }}>
                  ស្ថិតិ ៖
                </span>
                <span style={{ backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '2px 8px', borderRadius: '16px', fontSize: '11px', fontWeight: 800 }}>
                  ● វត្តមាន ៖ {selectedMeetingAttendance.present}
                </span>
                <span style={{ backgroundColor: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', padding: '2px 8px', borderRadius: '16px', fontSize: '11px', fontWeight: 800 }}>
                  ● ច្បាប់ ៖ {selectedMeetingAttendance.excused}
                </span>
                <span style={{ backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', padding: '2px 8px', borderRadius: '16px', fontSize: '11px', fontWeight: 800 }}>
                  ● អវត្តមាន ៖ {selectedMeetingAttendance.absent}
                </span>
                <span style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '2px 8px', borderRadius: '16px', fontSize: '11px', fontWeight: 800 }}>
                  📊 {selectedMeetingAttendance.rate}%
                </span>
              </div>

              {/* Add custom attendee quick bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', width: isMobileScreen ? '100%' : 'auto', flexWrap: isMobileScreen ? 'wrap' : 'nowrap' }}>
                <input
                  type="text"
                  placeholder="ឈ្មោះអ្នកចូលរួមថ្មី..."
                  value={newCustomAttendee.name}
                  onChange={(e) => setNewCustomAttendee({ ...newCustomAttendee, name: e.target.value })}
                  style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', flex: isMobileScreen ? '1' : 'none', width: isMobileScreen ? 'auto' : '140px' }}
                />
                <select
                  value={newCustomAttendee.gender}
                  onChange={(e) => setNewCustomAttendee({ ...newCustomAttendee, gender: e.target.value })}
                  style={{ padding: '5px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                >
                  <option value="ប្រុស">ប្រុស</option>
                  <option value="ស្រី">ស្រី</option>
                </select>
                <input
                  type="text"
                  placeholder="តួនាទី..."
                  value={newCustomAttendee.role}
                  onChange={(e) => setNewCustomAttendee({ ...newCustomAttendee, role: e.target.value })}
                  style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', width: isMobileScreen ? '80px' : '100px' }}
                />
                <button
                  onClick={handleAddDirectAttendee}
                  style={{
                    backgroundColor: '#047857',
                    color: '#ffffff',
                    border: 'none',
                    padding: '5px 10px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  + បន្ថែម
                </button>
              </div>
            </div>
            )}

            {/* Printable Attendance Sheet View (Scrollable with Responsive Zoom & Floating Zoom Bar) */}
            <div className="meeting-modal-body" style={{ position: 'relative', flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div
                ref={attendanceScrollContainerRef}
                className="meeting-canvas-container"
                style={{ flex: 1, overflow: 'auto', paddingBottom: '70px' }}
              >
              <div
                className="meeting-canvas-stage"
                style={{
                  zoom: isGeneratingPdf ? 1 : attendanceZoom,
                  '--report-zoom': isGeneratingPdf ? 1 : attendanceZoom,
                  transform: (typeof CSS !== 'undefined' && CSS.supports && CSS.supports('zoom', '1')) ? 'none' : (isGeneratingPdf ? 'none' : `scale(${attendanceZoom})`),
                  transformOrigin: 'top center'
                }}
              >
                <div
                  ref={attendancePrintRef}
                  id="attendance-printable-content"
                  style={{
                    width: '800px',
                    minHeight: '1050px',
                    backgroundColor: '#ffffff',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
                    padding: '36px 40px',
                    boxSizing: 'border-box',
                    fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                    color: '#111827'
                  }}
                >
                {/* Official Header (Matching Score Table / តារាងពិន្ទុ) */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  {/* Top Left: School Administration Hierarchy */}
                  <div
                    style={{
                      textAlign: 'left',
                      minWidth: '210px',
                      fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                      fontWeight: 'normal',
                      lineHeight: 1.7,
                      paddingTop: '24px',
                      color: '#111827'
                    }}
                  >
                    <div style={{ fontSize: '12px', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
                      ការិយាល័យអប់រំ យុវជន និងកីឡា
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
                      ស្រុក{(schoolInfo?.district || 'សូទ្រនិគម').replace(/^ស្រុក\s*/, '')}
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
                      សាលាបឋមសិក្សា{(schoolInfo?.nameKh || 'បុស្សធំ').replace(/^សាលាបឋមសិក្សា\s*/, '')}
                    </div>
                  </div>

                  {/* Top Right: Kingdom / Motto / Decorative flourish */}
                  <KingdomHeader
                    titleSize={12}
                    mottoSize={12}
                    color="#111827"
                    fontFamily="'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif"
                    lineHeight={1.7}
                    style={{ minWidth: '210px' }}
                  />
                </div>

                {/* Document Title */}
                <div style={{ textAlign: 'center', margin: '6px 0 16px' }}>
                  <div
                    style={{
                      fontFamily: 'var(--font-formal)',
                      fontSize: '22px',
                      fontWeight: 'normal',
                      color: '#0288d1',
                      margin: '0 0 2px 0',
                      letterSpacing: '0.5px'
                    }}
                  >
                    {attendanceSheetMode === 'blank'
                      ? 'បញ្ជីចុះឈ្មោះវត្តមានកិច្ចប្រជុំ'
                      : 'បញ្ជីវត្តមាន និងអវត្តមានកិច្ចប្រជុំ'}
                  </div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0288d1', marginTop: '1px' }}>
                    «{selectedMeeting.title}»
                  </div>
                  <KingdomFlourish color="#0288d1" width={140} margin="4px auto 0" />
                </div>

                {/* Attendance Checklist Table (or Blank Sign-in Table) */}
                {attendanceSheetMode === 'blank' ? (
                  <>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginBottom: '20px' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '2px solid #cbd5e1' }}>
                          <th style={{ border: '1px solid #cbd5e1', padding: '8px 6px', textAlign: 'center', width: '38px' }}>ល.រ</th>
                          <th style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left', width: '25%' }}>គោត្តនាម និងនាម</th>
                          <th style={{ border: '1px solid #cbd5e1', padding: '8px 6px', textAlign: 'center', width: '48px' }}>ភេទ</th>
                          <th style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left', width: '22%' }}>តួនាទី / អង្គភាព</th>
                          <th style={{ border: '1px solid #cbd5e1', padding: '8px 8px', textAlign: 'center', width: '110px' }}>លេខទូរស័ព្ទ</th>
                          <th style={{ border: '1px solid #cbd5e1', padding: '8px 6px', textAlign: 'center', width: '95px' }}>ហត្ថលេខា</th>
                          <th style={{ border: '1px solid #cbd5e1', padding: '8px 8px', textAlign: 'left' }}>ផ្សេងៗ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from({ length: blankRowCount }, (_, index) => (
                          <tr key={`blank-row-${index}`} style={{ backgroundColor: index % 2 === 0 ? '#ffffff' : '#fcfcfc', height: '30px' }}>
                            <td style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'center' }}>{index + 1}</td>
                            <td style={{ border: '1px solid #cbd5e1', padding: '6px 10px' }}></td>
                            <td style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'center' }}></td>
                            <td style={{ border: '1px solid #cbd5e1', padding: '6px 10px' }}></td>
                            <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}></td>
                            <td style={{ border: '1px solid #cbd5e1', padding: '6px' }}></td>
                            <td style={{ border: '1px solid #cbd5e1', padding: '6px 8px' }}></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* Blank Summary Line */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#374151', padding: '8px 12px', backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '6px', marginBottom: '24px' }}>
                      <span>សរុបអ្នកចូលរួម ៖ ................... នាក់ (ស្រី ................... នាក់)</span>
                      <span>សុំច្បាប់ ៖ ................... នាក់</span>
                      <span>អវត្តមាន ៖ ................... នាក់</span>
                    </div>
                  </>
                ) : (
                  <>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginBottom: '24px' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '2px solid #cbd5e1' }}>
                      <th style={{ border: '1px solid #cbd5e1', padding: '8px 6px', textAlign: 'center', width: '38px' }}>ល.រ</th>
                      <th style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left' }}>គោត្តនាម និងនាម</th>
                      <th style={{ border: '1px solid #cbd5e1', padding: '8px 6px', textAlign: 'center', width: '45px' }}>ភេទ</th>
                      <th style={{ border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left' }}>មុខតំណែង/តួនាទី</th>
                      <th style={{ border: '1px solid #cbd5e1', padding: '8px 6px', textAlign: 'center', width: '170px' }}>ស្ថានភាពវត្តមាន</th>
                      <th style={{ border: '1px solid #cbd5e1', padding: '8px 8px', textAlign: 'left' }}>មូលហេតុ / កំណត់សម្គាល់</th>
                      <th style={{ border: '1px solid #cbd5e1', padding: '8px 6px', textAlign: 'center', width: '85px' }}>ហត្ថលេខា</th>
                      <th className="no-print" style={{ border: '1px solid #cbd5e1', padding: '8px 4px', textAlign: 'center', width: '30px' }}>លុប</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedMeeting.attendees || []).map((attendee, index) => {
                      const isPresent = attendee.status === 'present';
                      const isExcused = attendee.status === 'excused';
                      const isAbsent = attendee.status === 'absent';

                      return (
                        <tr key={attendee.id} style={{ backgroundColor: index % 2 === 0 ? '#ffffff' : '#fcfcfc' }}>
                          <td style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'center' }}>
                            {index + 1}
                          </td>
                          <td style={{ border: '1px solid #cbd5e1', padding: '6px 10px', fontWeight: 700 }}>
                            {attendee.name}
                          </td>
                          <td style={{ border: '1px solid #cbd5e1', padding: '6px', textAlign: 'center' }}>
                            {attendee.gender}
                          </td>
                          <td style={{ border: '1px solid #cbd5e1', padding: '6px 10px', color: '#4b5563' }}>
                            {attendee.role}
                          </td>

                          {/* Attendance Status Radios / Toggles */}
                          <td style={{ border: '1px solid #cbd5e1', padding: '4px', textAlign: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                              <button
                                onClick={() => handleUpdateAttendeeStatus(attendee.id, 'present')}
                                style={{
                                  border: isPresent ? '1.5px solid #059669' : '1px solid #e2e8f0',
                                  backgroundColor: isPresent ? '#ecfdf5' : '#ffffff',
                                  color: isPresent ? '#047857' : '#64748b',
                                  padding: '2px 5px',
                                  borderRadius: '4px',
                                  fontSize: '10.5px',
                                  fontWeight: isPresent ? 800 : 500,
                                  cursor: 'pointer'
                                }}
                              >
                                វត្តមាន
                              </button>
                              <button
                                onClick={() => handleUpdateAttendeeStatus(attendee.id, 'excused')}
                                style={{
                                  border: isExcused ? '1.5px solid #d97706' : '1px solid #e2e8f0',
                                  backgroundColor: isExcused ? '#fffbeb' : '#ffffff',
                                  color: isExcused ? '#b45309' : '#64748b',
                                  padding: '2px 5px',
                                  borderRadius: '4px',
                                  fontSize: '10.5px',
                                  fontWeight: isExcused ? 800 : 500,
                                  cursor: 'pointer'
                                }}
                              >
                                ច្បាប់
                              </button>
                              <button
                                onClick={() => handleUpdateAttendeeStatus(attendee.id, 'absent')}
                                style={{
                                  border: isAbsent ? '1.5px solid #dc2626' : '1px solid #e2e8f0',
                                  backgroundColor: isAbsent ? '#fef2f2' : '#ffffff',
                                  color: isAbsent ? '#b91c1c' : '#64748b',
                                  padding: '2px 5px',
                                  borderRadius: '4px',
                                  fontSize: '10.5px',
                                  fontWeight: isAbsent ? 800 : 500,
                                  cursor: 'pointer'
                                }}
                              >
                                អវត្តមាន
                              </button>
                            </div>
                          </td>

                          {/* Editable Note */}
                          <td style={{ border: '1px solid #cbd5e1', padding: '4px 6px' }}>
                            <input
                              type="text"
                              value={attendee.note || ''}
                              placeholder={isExcused ? 'សុំច្បាប់...' : isAbsent ? 'អវត្តមានឥតច្បាប់...' : ''}
                              onChange={(e) => handleUpdateAttendeeNote(attendee.id, e.target.value)}
                              style={{
                                width: '100%',
                                border: 'none',
                                background: 'transparent',
                                fontSize: '11.5px',
                                outline: 'none',
                                color: isAbsent ? '#dc2626' : isExcused ? '#d97706' : '#374151'
                              }}
                            />
                          </td>

                          {/* Signature cell */}
                          <td style={{ border: '1px solid #cbd5e1', padding: '4px', textAlign: 'center' }}>
                            {isPresent && (
                              <span style={{ fontSize: '11px', color: '#15803d', fontWeight: 700 }}>✓ ចុះហត្ថលេខា</span>
                            )}
                          </td>

                          {/* Delete row button (hidden on print) */}
                          <td className="no-print" style={{ border: '1px solid #cbd5e1', padding: '2px', textAlign: 'center' }}>
                            <button
                              onClick={() => handleDeleteDirectAttendee(attendee.id)}
                              style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', padding: '2px' }}
                              title="ដកចេញ"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Attendance Summary Stat line */}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#374151', padding: '8px 12px', backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '6px', marginBottom: '32px' }}>
                  <span>ចំនួនសរុប ៖ <strong>{selectedMeetingAttendance.total} នាក់</strong></span>
                  <span>វត្តមាន ៖ <strong style={{ color: '#047857' }}>{selectedMeetingAttendance.present} នាក់</strong></span>
                  <span>សុំច្បាប់ ៖ <strong style={{ color: '#b45309' }}>{selectedMeetingAttendance.excused} នាក់</strong></span>
                  <span>អវត្តមាន ៖ <strong style={{ color: '#dc2626' }}>{selectedMeetingAttendance.absent} នាក់</strong></span>
                  <span>អត្រាវត្តមាន ៖ <strong style={{ color: '#1d4ed8' }}>{selectedMeetingAttendance.rate}%</strong></span>
                </div>
                  </>
                )}

                {/* Dual Signature Footer (Matching តារាងពិន្ទុ) */}
                {(() => {
                  const meetingIsoDate = selectedMeeting.date || toISODateString(new Date());
                  const meetingLunar = selectedMeeting.lunarDate || getKhmerLunarDate(meetingIsoDate).formatted;
                  const meetingSolar = getKhmerSolarDate(meetingIsoDate, getCleanSchoolVillage());
                  const rawPrincipal = (schoolInfo?.principal === 'លោក សុខ ផល្លា' || schoolInfo?.principal === 'សុខ ផល្លា' || !schoolInfo?.principal)
                    ? 'វ៉ាន់ សាម៉ុន'
                    : schoolInfo.principal;
                  const cleanPrincipal = rawPrincipal.replace(/^(លោក|លោកស្រី|អ្នកគ្រូ|លោកគ្រូ)\s*/, '').trim();
                  const principalRoleLabel = schoolInfo?.principalTitle || (rawPrincipal.includes('ស្រី') || rawPrincipal.includes('នាយិកា') ? 'នាយិកាសាលា' : 'នាយកសាលា');
                  const stampSize = Math.round((schoolInfo?.stampSize || 185) * 0.8);

                  return (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        marginTop: '24px',
                        padding: '0 24px',
                        fontSize: '11.5px'
                      }}
                    >
                      {/* Left: Principal Signature & Official Stamp */}
                      <div style={{ textAlign: 'center', minWidth: '180px', position: 'relative' }}>
                        <img
                          src={schoolInfo?.schoolStamp || '/school_stamp.svg'}
                          alt="ត្រាសាលា"
                          style={{
                            position: 'absolute',
                            top: `-${Math.round((stampSize - 92) * 0.35 + 10)}px`,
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
                        <div style={{ position: 'relative', zIndex: 2 }}>
                          <div
                            style={{
                              fontFamily: 'var(--font-formal)',
                              fontSize: '12.5px',
                              fontWeight: 'normal',
                              color: '#111827'
                            }}
                          >
                            {schoolInfo?.principalApprovalText || schoolInfo?.approvalText || 'បានឃើញ និងឯកភាព'}
                          </div>
                          <div
                            style={{
                              fontFamily: 'var(--font-formal)',
                              fontSize: '13px',
                              fontWeight: 'normal',
                              color: '#111827',
                              marginTop: '2px'
                            }}
                          >
                            {principalRoleLabel}
                          </div>
                        </div>
                        <div style={{ height: '36px' }} />
                        <div
                          style={{
                            fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                            fontSize: '12px',
                            fontWeight: 'normal',
                            color: '#d32f2f',
                            position: 'relative',
                            left: '2.2cm',
                            whiteSpace: 'nowrap',
                            letterSpacing: '0.2px',
                            zIndex: 2
                          }}
                        >
                          {cleanPrincipal}
                        </div>
                      </div>

                      {/* Right: Meeting Date (Lunar + Solar) & អ្នកធ្វើតារាង */}
                      <div style={{ textAlign: 'center', minWidth: '280px' }}>
                        <div
                          style={{
                            fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                            fontSize: '11px',
                            color: '#111827',
                            fontWeight: 'normal',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {meetingLunar}
                        </div>
                        <div
                          style={{
                            fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                            fontSize: '11px',
                            color: '#111827',
                            marginTop: '1px',
                            fontWeight: 'normal',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {meetingSolar}
                        </div>
                        <div
                          style={{
                            fontFamily: 'var(--font-formal)',
                            fontSize: '12.5px',
                            fontWeight: 'normal',
                            color: '#111827',
                            marginTop: '3px'
                          }}
                        >
                          អ្នកធ្វើតារាង
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
            </div>

            {/* Floating Canvas Zoom Bar */}
            <div className="meeting-floating-zoom-bar no-print">
              <button
                type="button"
                onClick={handleAutoFitAttendance}
                className="meeting-floating-zoom-btn fit-btn"
                title="បង្រួមសមស្របនឹងអេក្រង់ (Fit to Screen)"
              >
                <Smartphone size={13} />
                <span>សមអេក្រង់</span>
              </button>
              <div className="meeting-floating-zoom-divider" />
              <button
                type="button"
                onClick={handleZoomOutAttendance}
                className="meeting-floating-zoom-btn icon-btn"
                title="បង្រួមតូច (-)"
              >
                <ZoomOut size={14} />
              </button>
              <button
                type="button"
                onClick={handleResetAttendanceZoom}
                className="meeting-floating-zoom-btn val-btn"
                title="ចុចដើម្បីត្រឡប់ទៅទំហំ ១០០%"
              >
                {Math.round(attendanceZoom * 100)}%
              </button>
              <button
                type="button"
                onClick={handleZoomInAttendance}
                className="meeting-floating-zoom-btn icon-btn"
                title="ពង្រីកធំ (+)"
              >
                <ZoomIn size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    )}

      {/* =====================================================================
          MODAL 3: CREATE / EDIT MEETING MODAL
          ===================================================================== */}
      {(activeModal === 'create' || activeModal === 'edit') && (
        <div
          className="meeting-modal-overlay"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="meeting-modal-window form-window"
            style={{
              maxWidth: '780px',
              width: '96%',
              maxHeight: '92vh',
              overflowY: 'auto',
              padding: isMobileScreen ? '14px 16px' : '24px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar size={22} color="#1e40af" />
                <h3 style={{ margin: 0, fontSize: isMobileScreen ? '16px' : '18px', fontWeight: 900, color: '#1e3a8a' }}>
                  {activeModal === 'create' ? 'បង្កើតកិច្ចប្រជុំថ្មី' : 'កែប្រែព័ត៌មានកិច្ចប្រជុំ'}
                </h3>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveMeeting}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '22px' }}>
                {/* 1. ឈ្មោះកម្មវិធីប្រជុំ */}
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    ឈ្មោះកម្មវិធីប្រជុំ <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="ឧ. កិច្ចប្រជុំបូកសរុបការងារបង្រៀនប្រចាំខែ..."
                    value={formData.title || ''}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>

                {/* 2. ប្រធានបទ */}
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    ប្រធានបទ <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="បញ្ចូលប្រធានបទ ឬខ្លឹមសារកិច្ចប្រជុំ..."
                    value={formData.purpose || ''}
                    onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>

                {/* 3. កាលបរិច្ឆេទ (១. កាលបរិច្ឆេទប្រជុំ និង ២. កាលបរិច្ឆេទចេញលិខិត — Auto ចន្ទគតិ និងសុរិយគតិ) */}
                <div style={{ display: 'grid', gridTemplateColumns: isMobileScreen ? '1fr' : '1fr 1fr', gap: '12px' }}>
                  {/* ទី១: កាលបរិច្ឆេទប្រជុំ */}
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      ១. កាលបរិច្ឆេទប្រជុំ <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.date || ''}
                      onChange={(e) => {
                        const nextMeetingDates = buildMeetingOnlyDateFields(e.target.value);
                        setFormData((prev) => ({ ...prev, ...nextMeetingDates }));
                      }}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                    />
                    {formData.lunarDate && (
                      <div style={{ marginTop: '6px', fontSize: '11.5px', color: '#475569', backgroundColor: '#f8fafc', padding: '6px 10px', borderRadius: '6px', border: '1px solid #e2e8f0', lineHeight: 1.55 }}>
                        <div>{formData.lunarDate}</div>
                        {formData.solarDate && <div>{formData.solarDate}</div>}
                      </div>
                    )}
                  </div>

                  {/* ទី២: កាលបរិច្ឆេទចេញលិខិត */}
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      ២. កាលបរិច្ឆេទចេញលិខិត <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.letterDateIso || ''}
                      onChange={(e) => {
                        const nextLetterDates = buildLetterIssueDateFields(e.target.value);
                        setFormData((prev) => ({ ...prev, ...nextLetterDates }));
                      }}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                    />
                    {formData.letterDate && (
                      <div style={{ marginTop: '6px', fontSize: '11.5px', color: '#475569', backgroundColor: '#f8fafc', padding: '6px 10px', borderRadius: '6px', border: '1px solid #e2e8f0', lineHeight: 1.55, whiteSpace: 'pre-line' }}>
                        {formData.letterDate}
                      </div>
                    )}
                  </div>
                </div>

                {/* 4. អ្នកចូលរួម (ជ្រើសរើសតាម គណៈកម្មការ / គ្រូបង្រៀន / អាណាព្យាបាលសិស្ស + តារាងអ្នកចូលរួម) */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                    <label style={{ fontSize: '13px', fontWeight: 700, color: '#334155' }}>
                      អ្នកចូលរួម ({formData.attendees?.length || 0} នាក់)
                    </label>
                    {(formData.attendees || []).length > 0 && (
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, attendees: [] }))}
                        style={{
                          border: '1px solid #fecaca',
                          backgroundColor: '#fef2f2',
                          color: '#dc2626',
                          borderRadius: '6px',
                          padding: '3px 10px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        លុបបញ្ជីទាំងអស់
                      </button>
                    )}
                  </div>

                  {/* Category Selector Box: គណៈកម្មការ | គ្រូបង្រៀន | អាណាព្យាបាលសិស្ស */}
                  <div style={{ border: '1px solid #cbd5e1', borderRadius: '10px', backgroundColor: '#f8fafc', padding: '10px', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
                      {[
                        { id: 'committee', label: `គណៈកម្មការ (${schoolCommittee?.length || 0})`, color: '#0f766e', bg: '#f0fdfa', border: '#5eead4' },
                        { id: 'teachers', label: `គ្រូបង្រៀន (${staffList?.length || 0})`, color: '#1d4ed8', bg: '#eff6ff', border: '#93c5fd' },
                        { id: 'parents', label: `អាណាព្យាបាលសិស្ស (${parentGuardianOptions.length})`, color: '#b45309', bg: '#fffbeb', border: '#fcd34d' }
                      ].map((tab) => {
                        const isActive = attendeeSourceTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setAttendeeSourceTab(tab.id);
                              setAttendeePickerSearch('');
                            }}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '7px',
                              fontSize: '12px',
                              fontWeight: isActive ? 800 : 600,
                              cursor: 'pointer',
                              border: `1.5px solid ${isActive ? tab.color : '#cbd5e1'}`,
                              backgroundColor: isActive ? tab.bg : '#ffffff',
                              color: isActive ? tab.color : '#475569'
                            }}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Filter Row: Class Filter (for Parents) + Search + Select/Deselect All */}
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '8px' }}>
                      {attendeeSourceTab === 'parents' && (
                        <select
                          value={selectedParentClassFilter}
                          onChange={(e) => setSelectedParentClassFilter(e.target.value)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '7px',
                            border: '1px solid #cbd5e1',
                            backgroundColor: '#ffffff',
                            color: '#0f172a',
                            fontSize: '12px',
                            fontWeight: 700,
                            minWidth: '170px'
                          }}
                          title="ជ្រើសរើសថ្នាក់ពី មត្តេយ្យ ដល់ ទី៦"
                        >
                          <option value="all">គ្រប់ថ្នាក់ (មត្តេយ្យ - ទី៦)</option>
                          {allSchoolClasses.map((cls) => (
                            <option key={cls.id} value={cls.id}>
                              {cls.name}
                            </option>
                          ))}
                        </select>
                      )}

                      <input
                        type="text"
                        placeholder={
                          attendeeSourceTab === 'parents'
                            ? 'ស្វែងរកឈ្មោះអាណាព្យាបាល ឬសិស្ស...'
                            : 'ស្វែងរកឈ្មោះ ឬតួនាទី...'
                        }
                        value={attendeePickerSearch}
                        onChange={(e) => setAttendeePickerSearch(e.target.value)}
                        style={{
                          flex: 1,
                          minWidth: '150px',
                          padding: '6px 10px',
                          borderRadius: '7px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#ffffff',
                          fontSize: '12px'
                        }}
                      />

                      <button
                        type="button"
                        onClick={() => selectAllPickerItems(activePickerSourceItems)}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '7px',
                          border: '1px solid #86efac',
                          backgroundColor: '#ecfdf5',
                          color: '#047857',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        + ជ្រើសទាំងអស់ ({activePickerSourceItems.length})
                      </button>

                      <button
                        type="button"
                        onClick={() => deselectPickerItems(activePickerSourceItems)}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '7px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#ffffff',
                          color: '#64748b',
                          fontSize: '11.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        ដកក្រុមនេះ
                      </button>
                    </div>

                    {/* Picker Table */}
                    <div style={{ maxHeight: '165px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px', backgroundColor: '#ffffff' }}>
                      {activePickerSourceItems.length === 0 ? (
                        <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: '#94a3b8' }}>
                          {attendeeSourceTab === 'committee' && (schoolCommittee || []).length === 0
                            ? 'មិនទាន់មានឈ្មោះគណៈកម្មការគ្រប់គ្រងសាលាទេ — សូមចុចប៊ូតុង «គណៈកម្មការគ្រប់គ្រងសាលា» នៅខាងលើដើម្បីបង្កើតជាមុន។'
                            : 'មិនមានទិន្នន័យត្រូវនឹងការស្វែងរកទេ'}
                        </div>
                      ) : (
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                          <thead>
                            <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 1 }}>
                              <th style={{ padding: '6px 8px', width: '36px', textAlign: 'center' }}>ជ្រើស</th>
                              <th style={{ padding: '6px 8px', textAlign: 'left' }}>ឈ្មោះ</th>
                              <th style={{ padding: '6px 8px', textAlign: 'left' }}>
                                {attendeeSourceTab === 'parents' ? 'អាណាព្យាបាល / ថ្នាក់' : 'តួនាទី'}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {activePickerSourceItems.map((item) => {
                              const checked = (formData.attendees || []).some((a) => a.id === item.id);
                              return (
                                <tr
                                  key={item.id}
                                  onClick={() => toggleAttendeeEntry(item)}
                                  style={{
                                    borderBottom: '1px solid #f1f5f9',
                                    backgroundColor: checked ? '#eff6ff' : '#ffffff',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => {}}
                                      style={{ cursor: 'pointer' }}
                                    />
                                  </td>
                                  <td style={{ padding: '6px 8px', fontWeight: checked ? 700 : 600, color: '#0f172a' }}>
                                    {item.name}
                                  </td>
                                  <td style={{ padding: '6px 8px', color: '#475569' }}>
                                    {item.subLabel}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>

                  {/* Quick Manual Add Input */}
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: isMobileScreen ? 'wrap' : 'nowrap' }}>
                    <input
                      type="text"
                      placeholder="បន្ថែមឈ្មោះផ្ទាល់..."
                      value={newCustomAttendee.name}
                      onChange={(e) => setNewCustomAttendee({ ...newCustomAttendee, name: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomAttendee();
                        }
                      }}
                      style={{ flex: 2, minWidth: '140px', padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                    <input
                      type="text"
                      placeholder="តួនាទី (ឧ. មេភូមិ)"
                      value={newCustomAttendee.role}
                      onChange={(e) => setNewCustomAttendee({ ...newCustomAttendee, role: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomAttendee();
                        }
                      }}
                      style={{ flex: 1, minWidth: '110px', padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12.5px' }}
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomAttendee}
                      style={{
                        backgroundColor: '#1e40af',
                        color: '#ffffff',
                        border: 'none',
                        padding: '7px 14px',
                        borderRadius: '8px',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      + បន្ថែម
                    </button>
                  </div>

                  {/* Selected Attendees Table (តារាងបញ្ជីអ្នកចូលរួមដែលបានជ្រើស) */}
                  <div style={{ border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden', backgroundColor: '#ffffff' }}>
                    <div style={{ maxHeight: '190px', overflowY: 'auto' }}>
                      {(formData.attendees || []).length === 0 ? (
                        <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: '#94a3b8', backgroundColor: '#f8fafc' }}>
                          មិនទាន់មានអ្នកចូលរួមនៅឡើយទេ — សូមជ្រើសរើសពីតារាងខាងលើ ឬបន្ថែមផ្ទាល់។
                        </div>
                      ) : (
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                          <thead>
                            <tr style={{ backgroundColor: '#eff6ff', borderBottom: '1px solid #cbd5e1', color: '#1e3a8a', position: 'sticky', top: 0, zIndex: 1 }}>
                              <th style={{ padding: '7px 8px', textAlign: 'center', width: '44px', borderRight: '1px solid #e2e8f0' }}>ល.រ</th>
                              <th style={{ padding: '7px 10px', textAlign: 'left', borderRight: '1px solid #e2e8f0' }}>ឈ្មោះអ្នកចូលរួម</th>
                              <th style={{ padding: '7px 10px', textAlign: 'left', borderRight: '1px solid #e2e8f0' }}>តួនាទី / ប្រភេទ</th>
                              <th style={{ padding: '7px 8px', textAlign: 'center', width: '60px' }}>លុប</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(formData.attendees || []).map((a, idx) => (
                              <tr key={a.id} style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                                <td style={{ padding: '6px 8px', textAlign: 'center', color: '#64748b', fontWeight: 700, borderRight: '1px solid #f1f5f9' }}>
                                  {idx + 1}
                                </td>
                                <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a', borderRight: '1px solid #f1f5f9' }}>
                                  {a.name}
                                </td>
                                <td style={{ padding: '6px 10px', color: '#475569', borderRight: '1px solid #f1f5f9' }}>
                                  {a.role || 'សមាជិក'}
                                </td>
                                <td style={{ padding: '4px 8px', textAlign: 'center' }}>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveAttendee(a.id)}
                                    style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', padding: '2px 6px' }}
                                    title="ដកចេញ"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexDirection: isMobileScreen ? 'column-reverse' : 'row' }}>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  style={{ width: isMobileScreen ? '100%' : 'auto', padding: '9px 16px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  style={{ width: isMobileScreen ? '100%' : 'auto', padding: '9px 20px', borderRadius: '6px', border: 'none', background: '#1e40af', color: '#ffffff', fontSize: '13px', fontWeight: 800, cursor: 'pointer' }}
                >
                  {activeModal === 'create' ? 'បង្កើតកិច្ចប្រជុំ' : 'រក្សាទុកការកែប្រែ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 4: គណៈកម្មការគ្រប់គ្រងសាលា (SCHOOL MANAGEMENT COMMITTEE ROSTER)
          ===================================================================== */}
      {activeModal === 'committee' && (
        <div
          className="meeting-modal-overlay"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="meeting-modal-window form-window"
            style={{
              maxWidth: '640px',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: isMobileScreen ? '14px 16px' : '24px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Users size={22} color="#0f766e" />
                <h3 style={{ margin: 0, fontSize: isMobileScreen ? '16px' : '18px', fontWeight: 900, color: '#0f766e' }}>
                  គណៈកម្មការគ្រប់គ្រងសាលា ({schoolCommittee?.length || 0} នាក់)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Add / Edit Committee Member Form (ឈ្មោះ និង តួនាទី) */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleanName = committeeForm.name.trim();
                const cleanRole = committeeForm.role.trim();
                if (!cleanName) {
                  showToast('សូមបញ្ចូលឈ្មោះសមាជិកគណៈកម្មការ!', 'warning');
                  return;
                }
                if (!cleanRole) {
                  showToast('សូមបញ្ចូលតួនាទី!', 'warning');
                  return;
                }
                if (committeeForm.id) {
                  updateSchoolCommitteeMember(committeeForm.id, { name: cleanName, role: cleanRole });
                } else {
                  addSchoolCommitteeMember({
                    id: `SMC-${Date.now()}`,
                    name: cleanName,
                    role: cleanRole
                  });
                }
                setCommitteeForm({ id: null, name: '', role: '' });
              }}
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '14px',
                marginBottom: '18px'
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: isMobileScreen ? '1fr' : '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '5px' }}>
                    ឈ្មោះ <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="ឧ. លោក គង់ សំណាង"
                    value={committeeForm.name}
                    onChange={(e) => setCommitteeForm((prev) => ({ ...prev, name: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box', backgroundColor: '#ffffff' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '5px' }}>
                    តួនាទី <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    list="smc-role-suggestions"
                    placeholder="ឧ. ប្រធានគណៈកម្មការ"
                    value={committeeForm.role}
                    onChange={(e) => setCommitteeForm((prev) => ({ ...prev, role: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '7px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box', backgroundColor: '#ffffff' }}
                  />
                  <datalist id="smc-role-suggestions">
                    <option value="ប្រធានគណៈកម្មការ" />
                    <option value="អនុប្រធានគណៈកម្មការ" />
                    <option value="លេខាធិការ" />
                    <option value="ហិរញ្ញិក" />
                    <option value="សមាជិក" />
                    <option value="តំណាងមាតាបិតាសិស្ស" />
                    <option value="តំណាងអាជ្ញាធរមូលដ្ឋាន" />
                  </datalist>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                {committeeForm.id && (
                  <button
                    type="button"
                    onClick={() => setCommitteeForm({ id: null, name: '', role: '' })}
                    style={{ padding: '7px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    បោះបង់
                  </button>
                )}
                <button
                  type="submit"
                  style={{
                    backgroundColor: '#0f766e',
                    color: '#ffffff',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: '7px',
                    fontSize: '12.5px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  {committeeForm.id ? <Check size={15} /> : <Plus size={15} />}
                  <span>{committeeForm.id ? 'រក្សាទុកការកែប្រែ' : 'បន្ថែមឈ្មោះ'}</span>
                </button>
              </div>
            </form>

            {/* Saved Committee Members List */}
            {(schoolCommittee || []).length === 0 ? (
              <div style={{ textAlign: 'center', padding: '28px 16px', color: '#64748b', fontSize: '13px', border: '1px dashed #cbd5e1', borderRadius: '10px', backgroundColor: '#ffffff' }}>
                មិនទាន់មានឈ្មោះគណៈកម្មការគ្រប់គ្រងសាលាទេ — សូមបញ្ចូលឈ្មោះ និងតួនាទីខាងលើ។
              </div>
            ) : (
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '1px solid #e2e8f0', color: '#334155' }}>
                      <th style={{ padding: '9px 10px', textAlign: 'center', width: '48px' }}>ល.រ</th>
                      <th style={{ padding: '9px 12px', textAlign: 'left' }}>ឈ្មោះ</th>
                      <th style={{ padding: '9px 12px', textAlign: 'left' }}>តួនាទី</th>
                      <th style={{ padding: '9px 10px', textAlign: 'center', width: '90px' }}>សកម្មភាព</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schoolCommittee.map((member, idx) => (
                      <tr key={member.id} style={{ borderBottom: idx === schoolCommittee.length - 1 ? 'none' : '1px solid #f1f5f9', backgroundColor: '#ffffff' }}>
                        <td style={{ padding: '9px 10px', textAlign: 'center', color: '#64748b', fontWeight: 700 }}>{idx + 1}</td>
                        <td style={{ padding: '9px 12px', fontWeight: 700, color: '#0f172a' }}>{member.name}</td>
                        <td style={{ padding: '9px 12px', color: '#0f766e', fontWeight: 600 }}>{member.role}</td>
                        <td style={{ padding: '6px 10px', textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <button
                              type="button"
                              onClick={() => setCommitteeForm({ id: member.id, name: member.name, role: member.role })}
                              style={{ border: 'none', background: 'transparent', color: '#2563eb', cursor: 'pointer', padding: '4px' }}
                              title="កែប្រែ"
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                deleteSchoolCommitteeMember(member.id);
                                if (committeeForm.id === member.id) {
                                  setCommitteeForm({ id: null, name: '', role: '' });
                                }
                              }}
                              style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                              title="លុប"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

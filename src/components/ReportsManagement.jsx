import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useSchool } from '../context/SchoolContext';
import { initialTemplates } from '../data/mockData';
import { initialSubjectTemplates, getRubricByAverage } from '../data/subjectData';
import { getCanvasDimensions, FrameOverlay, computeTextShadow, CurvedText, getSvgDropShadow, GOVERNMENT_EMBLEM_SVG } from '../data/templatePresets';
import { AwardRibbonBadge } from './AwardRibbonBadge';
import { StudentNameRibbon } from './StudentNameRibbon';
import { KingdomFlourish, KingdomHeader } from './KingdomHeader';
import { AttendanceImportModal } from './AttendanceImportModal';
import { getKhmerLunarDate, getKhmerSolarDate, toISODateString } from '../utils/khmerCalendar';
import { findTeacherSignature } from '../utils/teacherSignature';
import {
  fetchDriveFrames,
  DEFAULT_DRIVE_FRAMES_FOLDER_ID,
  DEFAULT_DRIVE_FRAMES_FOLDER_URL,
  CERT_DRIVE_FRAMES_FOLDER_ID,
  CERT_DRIVE_FRAMES_FOLDER_URL,
  CLASS_MGMT_DRIVE_FRAMES_FOLDER_ID,
  CLASS_MGMT_DRIVE_FRAMES_FOLDER_URL
} from '../utils/googleDriveFrames';
import html2pdf from 'html2pdf.js';
import {
  FileText,
  Download,
  Printer,
  Award,
  Calendar,
  CalendarCheck,
  Users,
  CheckCircle,
  FileSpreadsheet,
  Image as ImageIcon,
  Edit2,
  RefreshCw,
  Sparkles,
  CreditCard,
  Layers,
  ArrowRight,
  Compass,
  Smartphone,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  ChevronLeft,
  Stamp,
  ChevronRight,
  Filter,
  SlidersHorizontal,
  Check,
  X,
  Settings
} from 'lucide-react';

// Helper to normalize any legacy elements from localStorage
const normalizeElement = (el, schoolInfo, currentClass, selectedMonth, isAllClasses) => {
  let type = el.type;
  if (!type) {
    if (el.id?.startsWith('img-') || el.id?.startsWith('preset-') || el.src) type = 'image';
    else if (el.id?.startsWith('student-')) type = 'student-slot';
    else if (el.id?.includes('principal')) type = 'signature-principal';
    else if (el.id?.includes('teacher')) type = 'signature-teacher';
    else if (el.id?.includes('photo')) type = 'photo-slot';
    else type = 'text';
  }

  let text = el.text;
  if (!text) {
    if (el.id === 'school-header') {
      text = `ការិយាល័យអប់រំ យុវជន និងកីឡា\nស្រុក${(schoolInfo.district || 'ត្រាំកក់').replace(/^ស្រុក\s*/, '')}\nសាលាបឋមសិក្សា${(schoolInfo.nameKh || 'បុស្សធំ').replace(/^សាលាបឋមសិក្សា\s*/, '')}`;
    } else if (el.id === 'kingdom-header') {
      text = 'ព្រះរាជាណាចក្រកម្ពុជា\nជាតិ សាសនា ព្រះមហាក្សត្រ';
    } else if (el.id === 'cert-school') {
      const formattedSchool = schoolInfo.nameKh ? schoolInfo.nameKh.replace(/^សាលាបឋមសិក្សា(?!\s)/, 'សាលាបឋមសិក្សា ') : 'សាលាបឋមសិក្សា បុស្សធំ';
      text = `ការិយាល័យអប់រំយុវជន និងកីឡា\n${schoolInfo.district || 'ស្រុកសូទ្រនិគម'}\n${formattedSchool}`;
    } else if (el.id === 'cert-kingdom') {
      text = 'ព្រះរាជាណាចក្រកម្ពុជា\nជាតិ សាសនា ព្រះមហាក្សត្រ';
    } else if (el.id === 'cert-main-title') {
      text = 'ប័ណ្ណសរសើរ';
    } else if (el.id === 'cert-reference') {
      const cleanRefText = (el.text || '').replace(/អយក\.ថបទ\./g, 'អយក.បបទ.');
      text = cleanRefText || 'យោង៖ សេចក្តីណែនាំរបស់ក្រសួងអប់រំ និងកីឡា លេខ ២៤៩១ អយក.បបទ. ថ្ងៃទី១៣ ខែកញ្ញា ឆ្នាំ១៩៩៧\nស្តីពីការវាយតម្លៃការសិក្សារបស់សិស្សនៅសាលាបឋមសិក្សា។';
    } else if (el.id === 'cert-authority') {
      text = schoolInfo.principalTitle && schoolInfo.principalTitle.includes('នាយក') && !schoolInfo.principalTitle.includes('នាយិកា') ? 'នាយកសាលាបឋមសិក្សាបុស្សធំ' : 'នាយិកាសាលាបឋមសិក្សាបុស្សធំ';
    } else if (el.id === 'cert-praise-text') {
      text = `សូមសរសើរសិស្សឈ្មោះ [ ឈ្មោះសិស្ស ] ភេទ [ ភេទ ] រៀននៅថ្នាក់ទី [ ថ្នាក់រៀន ] នៃ ${schoolInfo.nameKh || 'សាលាបឋមសិក្សា បុស្សធំ'}\nដែលខិតខំប្រឹងសិក្សារហូតទទួលបានលទ្ធផល [ និទ្ទេស ] ក្នុងការសិក្សា នឹងទទួលបានចំណាត់ថ្នាក់លេខ [ លេខ... ] ក្នុងឆ្នាំសិក្សា ${schoolInfo.academicYear || '២០២៥ - ២០២៦'} ។`;
    } else if (el.id === 'main-title') {
      text = 'តារាងកិត្តិយស';
    } else if (el.id === 'subtitle-month') {
      text = `ចំណាត់ថ្នាក់ប្រចាំខែ ${selectedMonth}`;
    } else if (el.id === 'class-title') {
      text = isAllClasses
        ? 'ថ្នាក់រៀន ៖ គ្រប់កម្រិតថ្នាក់ (ទូទាំងសាលា)'
        : `ថ្នាក់រៀន ៖ ${currentClass?.name || 'ថ្នាក់ទី៦ក'} (${currentClass?.shift || 'ព្រឹក'})`;
    }
  }

  let x = el.x ?? 50;
  if (el.id === 'school-header' && x < 80) {
    x = 98;
  }

  let y = el.y ?? 50;
  if (el.id === 'cert-authority' && (!el.y || el.y < 365 || el.y > 380)) {
    y = 372;
  }

  return {
    ...el,
    type,
    text: text || '',
    x,
    y,
    fontSize: el.fontSize ?? 14,
    color: el.color ?? '#111827'
  };
};

// Soft pastel card background tints matching StudentNameRibbon / AwardRibbonBadge ranks 1-5
const HONOR_AVATAR_BG_TINTS = ['#f9ffe8', '#eff8ff', '#f6f0ff', '#fff1f7', '#fff8ee'];

// Returns default silhouette avatar based on student's actual gender (and optional ribbon rankIndex 0..4)
const getDefaultStudentAvatar = (gender, rankIndex = null) => {
  const g = String(gender || '').trim().toLowerCase();
  const isFemale = g === 'ស្រី' || g === 'ស' || g === 'f' || g === 'female' || g.includes('ស្រី');
  const genderKey = isFemale ? 'girl' : 'boy';
  if (rankIndex !== null && rankIndex >= 0) {
    const rankNum = (rankIndex % 5) + 1;
    return `/avatars/${genderKey}_${rankNum}.png`;
  }
  return `/avatar_${genderKey}.png`;
};

const renderStudentAvatarImg = (realPhoto, gender, nameKh, rankIndex = null) => {
  if (realPhoto) {
    return (
      <img
        src={realPhoto}
        alt={nameKh}
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    );
  }
  return (
    <img
      src={getDefaultStudentAvatar(gender, rankIndex)}
      alt={nameKh}
      style={{
        width: '90%',
        height: '90%',
        objectFit: 'contain',
        opacity: 0.7,
        display: 'block'
      }}
    />
  );
};

// Helper to strip honorific prefixes (លោក, អ្នកគ្រូ, លោកគ្រូ, លោកស្រី...) and display only the clean person name
const cleanPersonName = (rawName) => {
  if (!rawName) return '';
  let name = String(rawName).trim();
  const prefixRegex = /^(លោកគ្រូ|អ្នកគ្រូ|លោកស្រី|លោកជំទាវ|ឯកឧត្តម|អ្នកនាង|កញ្ញា|លោកពូ|អ្នកមីង|លោកនាយកសាលា|លោកនាយក|នាយកសាលា|នាយក|លោក|អ្នក)\s+/;
  while (prefixRegex.test(name)) {
    name = name.replace(prefixRegex, '').trim();
  }
  return name;
};

// Official 19 Primary Subjects / Competencies for MoEYS Tracking Book (សៀវភៅតាមដានការសិក្សា)
const TRACKING_BOOK_SUBJECTS = [
  { id: 'sub-listen', name: 'សមត្ថភាពស្តាប់', group: 'ភាសាខ្មែរ', maxScore: 10 },
  { id: 'sub-write', name: 'សមត្ថភាពសរសេរ', group: 'ភាសាខ្មែរ', maxScore: 10 },
  { id: 'sub-read', name: 'សមត្ថភាពអាន', group: 'ភាសាខ្មែរ', maxScore: 10 },
  { id: 'sub-speak', name: 'សមត្ថភាពនិយាយ', group: 'ភាសាខ្មែរ', maxScore: 10 },
  { id: 'sub-number', name: 'ចំនួន', group: 'គណិតវិទ្យា', maxScore: 10 },
  { id: 'sub-measure', name: 'រង្វាស់រង្វាល់', group: 'គណិតវិទ្យា', maxScore: 10 },
  { id: 'sub-geometry', name: 'ធរណីមាត្រ', group: 'គណិតវិទ្យា', maxScore: 10 },
  { id: 'sub-algebra', name: 'ពីជគណិត', group: 'គណិតវិទ្យា', maxScore: 10 },
  { id: 'sub-stats', name: 'ស្ថិតិ', group: 'គណិតវិទ្យា', maxScore: 10 },
  { id: 'sub-matter', name: 'វត្ថុ', group: 'វិទ្យាសាស្ត្រ', maxScore: 10 },
  { id: 'sub-science', name: 'វិទ្យាសាស្ត្រ', group: 'វិទ្យាសាស្ត្រ', maxScore: 10 },
  { id: 'sub-ethics', name: 'សីលធម៌-ពលរដ្ឋវិជ្ជា', group: 'សិក្សាសង្គម', maxScore: 10 },
  { id: 'sub-geo', name: 'ភូមិវិទ្យា', group: 'សិក្សាសង្គម', maxScore: 10 },
  { id: 'sub-history', name: 'ប្រវត្តិវិទ្យា', group: 'សិក្សាសង្គម', maxScore: 10 },
  { id: 'sub-art-home', name: 'គេហវិទ្យា-អប់រំសិល្បៈ', group: 'គេហវិទ្យា និងអប់រំសិល្បៈ', maxScore: 10 },
  { id: 'sub-pe', name: 'អប់រំកាយ-កីឡា', group: 'អប់រំកាយ និងកីឡា', maxScore: 10 },
  { id: 'sub-health', name: 'សុខភាព-អនាម័យ', group: 'សុខភាព និងអនាម័យ', maxScore: 10 },
  { id: 'sub-foreign', name: 'ភាសាបរទេស', group: 'ភាសាបរទេស', maxScore: 10 },
  { id: 'sub-life-skills', name: 'អប់រំបំណិនជីវិត', group: 'អប់រំបំណិនជីវិត', maxScore: 10 }
];

// Helper to format DOB with Khmer month name (e.g. 05/មិថុនា/2014)
const formatDOBKhmerName = (dob) => {
  if (!dob) return '';
  const parts = String(dob).split('-');
  if (parts.length === 3) {
    const kMonths = ['', 'មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];
    const mIdx = parseInt(parts[1], 10);
    const mName = kMonths[mIdx] || parts[1];
    return `${parts[2]}/${mName}/${parts[0]}`;
  }
  return dob;
};

// Khmer Numeral Helper (module-scoped so all hooks/memos can call it safely without TDZ)
const toKhmerNum = (n) => {
  if (n === null || n === undefined) return '';
  const digits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
  return String(n)
    .split('')
    .map((d) => (digits[d] !== undefined ? digits[d] : d))
    .join('');
};

// Age calculation helper
const calculateAge = (dob) => {
  if (!dob) return '';
  const parts = dob.split('-');
  const birthYear = parseInt(parts[0]);
  if (isNaN(birthYear)) return '';
  return toKhmerNum(2026 - birthYear);
};

// DOB Formatter (DD/MM/YYYY)
const formatDOB = (dob) => {
  if (!dob) return '';
  const parts = dob.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dob;
};

// Class Section Formatter (e.g. ថ្នាក់ទី៦ក -> ៦"ក" or ថ្នាក់ទី៣ក -> ៣"ក")
const formatClassSection = (className) => {
  if (!className) return '៦"ក"';
  const clean = className.replace('ថ្នាក់ទី', '').trim();
  const grade = clean.match(/\d+/)?.[0] || '';
  const section = clean.replace(grade, '').trim() || 'ក';
  return `${toKhmerNum(grade)}"${section}"`;
};

// Honor Roll Header Class Formatter (e.g. "ថ្នាក់ទី១ក" -> "ថ្នាក់ទី ១(ក)")
const formatHonorsClassHeader = (className) => {
  if (!className) return 'ថ្នាក់ទី ១(ក)';
  const raw = String(className).replace(/^ថ្នាក់ទី\s*/, '').trim();
  const gradeMatch = raw.match(/^[0-9០-៩]+/);
  if (!gradeMatch) return className;
  const gradeKh = toKhmerNum(gradeMatch[0]);
  const section = raw
    .slice(gradeMatch[0].length)
    .replace(/[\s()"'«»]+/g, '')
    .trim();
  return section ? `ថ្នាក់ទី ${gradeKh}(${section})` : `ថ្នាក់ទី ${gradeKh}`;
};

const REPORT_SUBMENUS = [
  {
    id: 'monthly',
    label: '១. របាយការណ៍ប្រចាំខែ',
    items: [
      { value: 'honors', label: '🏆 តារាងកិត្តិយសសិស្សឆ្នើម' },
      { value: 'grades', label: '📊 តារាងស្រង់ពិន្ទុប្រចាំខែទូទាំងថ្នាក់' },
      { value: 'grades_2col', label: '📑 តារាងពិន្ទុ ២ជួរ' },
      { value: 'student_transcript', label: '📄 ព្រឹត្តិបត្រពិន្ទុសិស្សប្រចាំខែ' },
      { value: 'attendance', label: '🗓️ សម្រង់អវត្តមានប្រចាំខែ (ប្រតិទិន ៣១ថ្ងៃ)' },
      { value: 'tracking_book', label: '📘 សៀវភៅតាមដានការសិក្សា' },
      { value: 'grade_mention_report', label: '🏅 របាយការណ៍ចំនួនសិស្សតាមនិទ្ទេស' }
    ]
  },
  {
    id: 'annual',
    label: '២. របាយការណ៍ប្រចាំឆ្នាំ',
    items: [
      { value: 'certificate', label: '📜 ប័ណ្ណសរសើរសិស្ស' },
      { value: 'stats', label: '📈 របាយការណ៍ស្ថិតិសាលារៀនប្រចាំឆ្នាំ' },
      { value: 'age_report', label: '👶 របាយការណ៍ចំនួនសិស្សតាមអាយុ' }
    ]
  },
  {
    id: 'class_admin',
    label: '៣. រដ្ឋបាលថ្នាក់',
    items: [
      { value: 'idcard', label: '🪪 ប័ណ្ណសម្គាល់ខ្លួនសិស្ស' },
      { value: 'biodata', label: '📋 ជីវប្រវត្តិសង្ខេបរបស់សិស្ស' },
      { value: 'book_borrowing', label: '📚 បញ្ជីសិស្សខ្ចីសៀវភៅ' },
      { value: 'inventory', label: '📦 បញ្ជីសារពើភ័ណ្ឌ' },
      { value: 'committee', label: '🏛️ រចនាសម្ព័ន្ធគណៈកម្មាធិការសាខា' },
      { value: 'class_mgmt_committee', label: '🏫 គណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន' }
    ]
  }
];

export const ReportsManagement = () => {
  const {
    schoolInfo,
    setSchoolInfo,
    studentList,
    classList,
    staffList,
    attendanceRecords,
    markAttendance,
    templates,
    setActiveTab,
    activeReportType,
    setActiveReportType,
    showToast,
    subjectConfig,
    sharedClassId,
    setSharedClassId,
    sharedMonth,
    setSharedMonth,
    isTeacherScoped
  } = useSchool();

  // Report Type: 'honors' | 'certificate' | 'idcard' | 'grades' | 'attendance' | 'stats'
  const [reportType, setReportType] = useState(() => activeReportType || 'honors');

  useEffect(() => {
    if (activeReportType) {
      setReportType(activeReportType);
    }
  }, [activeReportType]);

  const selectedClassId =
    sharedClassId &&
    ((!isTeacherScoped && sharedClassId === 'all') || classList.some((c) => c.id === sharedClassId))
      ? sharedClassId
      : (classList[0]?.id || 'CLS-G1A');
  const setSelectedClassId = setSharedClassId;
  const selectedMonth = sharedMonth || 'មករា';
  const setSelectedMonth = setSharedMonth;

  // Per-class persisted report settings helper
  const REPORT_SETTINGS_BY_CLASS_KEY = 'sms_report_settings_by_class_v1';
  const activeSettingsClassRef = useRef(selectedClassId);

  const readAllClassSettings = () => {
    try {
      const raw = localStorage.getItem(REPORT_SETTINGS_BY_CLASS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return {};
  };

  const readClassSetting = (classId, key, fallback, parseFn) => {
    const cid = classId || 'default';
    const all = readAllClassSettings();
    const clsMap = all[cid];
    if (clsMap && Object.prototype.hasOwnProperty.call(clsMap, key)) {
      const val = clsMap[key];
      return parseFn ? parseFn(val) : val;
    }
    try {
      const legacy = localStorage.getItem(key);
      if (legacy !== null) {
        return parseFn ? parseFn(legacy) : legacy;
      }
    } catch {}
    return fallback;
  };

  const writeClassSettings = (classId, partialMap) => {
    try {
      const cid = classId || 'default';
      const all = readAllClassSettings();
      all[cid] = { ...(all[cid] || {}), ...partialMap };
      localStorage.setItem(REPORT_SETTINGS_BY_CLASS_KEY, JSON.stringify(all));
    } catch {}
  };

  const parseJsonSafe = (v, fb) => {
    if (v && typeof v === 'object') return v;
    try {
      return typeof v === 'string' ? JSON.parse(v) : fb;
    } catch {
      return fb;
    }
  };

  const parseBoolSafe = (v, fb) => {
    if (typeof v === 'boolean') return v;
    if (v === 'true') return true;
    if (v === 'false') return false;
    return fb;
  };

  const parseIntClamped = (v, min, max, fb) => {
    const n = typeof v === 'number' ? v : parseInt(v, 10);
    return !Number.isNaN(n) && n >= min && n <= max ? n : fb;
  };

  // When "All Classes" is selected, resolve each class's own saved setting instead of one shared setting
  const getEffectiveSetting = (classId, key, fallbackState, parseFn) => {
    if (selectedClassId !== 'all' || !classId || classId === 'all') return fallbackState;
    return readClassSetting(classId, key, fallbackState, parseFn);
  };
  const [isAttendanceImportOpen, setIsAttendanceImportOpen] = useState(false);
  const [periodFilterType, setPeriodFilterType] = useState('monthly'); // 'monthly' | 'semester' | 'annual'
  const [selectedSemester, setSelectedSemester] = useState('1'); // '1' | '2'
  const [selectedAcademicYear, setSelectedAcademicYear] = useState(() => {
    const raw = String(schoolInfo?.academicYear || '២០២៥-២០២៦').replace(/^ឆ្នាំសិក្សា\s*៖?\s*/, '').trim();
    return raw || '២០២៥-២០២៦';
  });
  const defaultSchoolAcademicYear = String(schoolInfo?.academicYear || '២០២៥-២០២៦').replace(/^ឆ្នាំសិក្សា\s*៖?\s*/, '').trim() || '២០២៥-២០២៦';
  const effectiveAcademicYear = selectedAcademicYear || defaultSchoolAcademicYear;
  const academicYearOptions = useMemo(() => {
    const base = ['២០២៣-២០២៤', '២០២៤-២០២៥', '២០២៥-២០២៦', '២០២៦-២០២៧', '២០២៧-២០២៨'];
    if (defaultSchoolAcademicYear && !base.includes(defaultSchoolAcademicYear)) {
      return [defaultSchoolAcademicYear, ...base];
    }
    return base;
  }, [defaultSchoolAcademicYear]);
  const isPeriodFilterSupported = reportType === 'grade_mention_report' || reportType === 'honors' || reportType === 'certificate' || reportType === 'grades' || reportType === 'grades_2col' || reportType === 'tracking_book' || reportType === 'student_transcript';
  const periodTitlePrefix = periodFilterType === 'semester'
    ? `ប្រចាំ ឆមាសទី ${toKhmerNum(selectedSemester)}`
    : periodFilterType === 'annual'
    ? 'ប្រចាំឆ្នាំ'
    : `ប្រចាំ ខែ${selectedMonth}`;
  const periodShortTag = periodFilterType === 'semester'
    ? `ឆមាសទី${toKhmerNum(selectedSemester)}`
    : periodFilterType === 'annual'
    ? `ប្រចាំឆ្នាំ_${effectiveAcademicYear}`
    : `ខែ${selectedMonth}`;
  const activePeriodKey = isPeriodFilterSupported ? periodShortTag : `ខែ${selectedMonth}`;
  const activeDatePeriodKey = (reportType === 'attendance' || reportType === 'monthly_attendance_matrix')
    ? (selectedMonth || 'ទូទៅ')
    : periodFilterType === 'monthly'
    ? (selectedMonth || 'ទូទៅ')
    : periodShortTag;
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [certMode, setCertMode] = useState('single'); // 'single' | 'top5' | 'all'
  const [certFrameStyle, setCertFrameStyle] = useState(() =>
    readClassSetting(selectedClassId, 'sms_cert_frame_style', 'official', (v) =>
      v === 'official' || v === 'drive' ? v : 'official'
    )
  );

  const [selectedCertDriveFrame, setSelectedCertDriveFrame] = useState(() =>
    readClassSetting(selectedClassId, 'sms_cert_drive_frame', null, (v) => parseJsonSafe(v, null))
  );

  // Honor Roll (តារាងកិត្តិយស) dedicated frame state + Google Drive frames
  const [honorsFrameStyle, setHonorsFrameStyle] = useState(() =>
    readClassSetting(selectedClassId, 'sms_honors_frame_style', 'none', (v) =>
      typeof v === 'string' && v ? v : 'none'
    )
  );

  const [selectedHonorsDriveFrame, setSelectedHonorsDriveFrame] = useState(() =>
    readClassSetting(selectedClassId, 'sms_honors_drive_frame', null, (v) => parseJsonSafe(v, null))
  );

  const [driveFrames, setDriveFrames] = useState([]);
  const [isLoadingDriveFrames, setIsLoadingDriveFrames] = useState(false);
  const [driveFramesError, setDriveFramesError] = useState('');

  const [certDriveFrames, setCertDriveFrames] = useState([]);
  const [isLoadingCertDriveFrames, setIsLoadingCertDriveFrames] = useState(false);
  const [certDriveFramesError, setCertDriveFramesError] = useState('');

  const [classMgmtFrameStyle, setClassMgmtFrameStyle] = useState(() =>
    readClassSetting(selectedClassId, 'sms_class_mgmt_frame_style', 'none', (v) =>
      typeof v === 'string' && v ? v : 'none'
    )
  );
  const [selectedClassMgmtDriveFrame, setSelectedClassMgmtDriveFrame] = useState(() =>
    readClassSetting(selectedClassId, 'sms_class_mgmt_drive_frame', null, (v) => parseJsonSafe(v, null))
  );
  const [classMgmtDriveFrames, setClassMgmtDriveFrames] = useState([]);
  const [isLoadingClassMgmtDriveFrames, setIsLoadingClassMgmtDriveFrames] = useState(false);
  const [classMgmtDriveFramesError, setClassMgmtDriveFramesError] = useState('');

  const loadFolderFrames = useCallback(async (folderId, { setLoading, setError, setFiles, onLoaded }, showFeedback = false) => {
    setLoading(true);
    setError('');
    try {
      const { files } = await fetchDriveFrames(folderId);
      setFiles(files);
      onLoaded?.(files);
      if (showFeedback) {
        showToast(`បានទាញស៊ុមចំនួន ${files.length} ជោគជ័យ!`, 'success');
      }
    } catch (err) {
      setError(err?.message || 'មិនអាចភ្ជាប់ទៅ Google Drive បានទេ');
      if (showFeedback) {
        showToast('មិនអាចទាញស៊ុមពី Google Drive បានទេ', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const loadDriveFrames = useCallback((showFeedback = false) => {
    return loadFolderFrames(
      DEFAULT_DRIVE_FRAMES_FOLDER_ID,
      {
        setLoading: setIsLoadingDriveFrames,
        setError: setDriveFramesError,
        setFiles: setDriveFrames,
        onLoaded: (files) => {
          if (files.length > 0) {
            setSelectedHonorsDriveFrame((prev) => {
              const matched = prev?.id ? files.find((f) => f.id === prev.id) : null;
              return matched || files[0];
            });
            setHonorsFrameStyle('drive');
          }
        }
      },
      showFeedback
    );
  }, [loadFolderFrames]);

  const loadCertDriveFrames = useCallback((showFeedback = false) => {
    return loadFolderFrames(
      CERT_DRIVE_FRAMES_FOLDER_ID,
      {
        setLoading: setIsLoadingCertDriveFrames,
        setError: setCertDriveFramesError,
        setFiles: setCertDriveFrames,
        onLoaded: (files) => {
          if (files.length > 0) {
            setSelectedCertDriveFrame((prev) => {
              if (!prev?.id) return prev;
              return files.find((f) => f.id === prev.id) || prev;
            });
          }
        }
      },
      showFeedback
    );
  }, [loadFolderFrames]);

  const loadClassMgmtDriveFrames = useCallback((showFeedback = false) => {
    return loadFolderFrames(
      CLASS_MGMT_DRIVE_FRAMES_FOLDER_ID,
      {
        setLoading: setIsLoadingClassMgmtDriveFrames,
        setError: setClassMgmtDriveFramesError,
        setFiles: setClassMgmtDriveFrames,
        onLoaded: (files) => {
          if (files.length > 0) {
            setSelectedClassMgmtDriveFrame((prev) => {
              const matched = prev?.id ? files.find((f) => f.id === prev.id) : null;
              return matched || files[0];
            });
          }
        }
      },
      showFeedback
    );
  }, [loadFolderFrames]);

  useEffect(() => {
    loadDriveFrames(false);
    loadCertDriveFrames(false);
    loadClassMgmtDriveFrames(false);
  }, [loadDriveFrames, loadCertDriveFrames, loadClassMgmtDriveFrames]);

  useEffect(() => {
    if (activeSettingsClassRef.current !== selectedClassId) return;
    writeClassSettings(selectedClassId, {
      sms_honors_frame_style: honorsFrameStyle,
      sms_honors_drive_frame: selectedHonorsDriveFrame || null,
      sms_cert_frame_style: certFrameStyle,
      sms_cert_drive_frame: selectedCertDriveFrame || null,
      sms_class_mgmt_frame_style: classMgmtFrameStyle,
      sms_class_mgmt_drive_frame: selectedClassMgmtDriveFrame || null
    });
  }, [selectedClassId, honorsFrameStyle, selectedHonorsDriveFrame, certFrameStyle, selectedCertDriveFrame, classMgmtFrameStyle, selectedClassMgmtDriveFrame]);

  useEffect(() => {
    if (templates?.certificate?.frameStyle && certFrameStyle !== 'drive') {
      setCertFrameStyle(templates.certificate.frameStyle);
    }
  }, [templates?.certificate?.frameStyle]);
  const [idCardMode, setIdCardMode] = useState('single'); // 'single' | 'all'
  const [trackingBookMode, setTrackingBookMode] = useState('single'); // 'single' | 'all'
  const [transcriptMode, setTranscriptMode] = useState('single'); // 'single' | 'all'
  const [trackingPaperSize, setTrackingPaperSize] = useState(() =>
    readClassSetting(selectedClassId, 'sms_tracking_paper_size', 'a4', (v) =>
      v === 'a4' || v === 'a5' ? v : 'a4'
    )
  );
  const [trackingPrintSide, setTrackingPrintSide] = useState(() =>
    readClassSetting(selectedClassId, 'sms_tracking_print_side', 'both', (v) =>
      v === 'both' || v === 'front' || v === 'back' ? v : 'both'
    )
  );

  useEffect(() => {
    if (activeSettingsClassRef.current !== selectedClassId) return;
    writeClassSettings(selectedClassId, {
      sms_tracking_paper_size: trackingPaperSize,
      sms_tracking_print_side: trackingPrintSide
    });
  }, [selectedClassId, trackingPaperSize, trackingPrintSide]);
  const [showMobileFilters, setShowMobileFilters] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        return window.innerWidth > 900;
      }
    } catch {}
    return true;
  });
  const [isGenerating, setIsGenerating] = useState(false);

  // Custom photos for students if uploaded
  const [customPhotos, setCustomPhotos] = useState({});

  // Dynamic row & header heights for monthly grade report table (user adjustable)
  const [tableRowHeight, setTableRowHeight] = useState(() =>
    readClassSetting(selectedClassId, 'sms_grade_row_height', 22, (v) => parseIntClamped(v, 16, 40, 22))
  );

  // Dynamic row height for Tracking Book table (default 22px as requested by user)
  const [trackingTableRowHeight, setTrackingTableRowHeight] = useState(() =>
    readClassSetting(selectedClassId, 'sms_tracking_row_height', 22, (v) => parseIntClamped(v, 16, 40, 22))
  );

  useEffect(() => {
    if (activeSettingsClassRef.current !== selectedClassId) return;
    writeClassSettings(selectedClassId, { sms_tracking_row_height: trackingTableRowHeight });
  }, [selectedClassId, trackingTableRowHeight]);

  // Dynamic row height for Monthly Attendance Matrix table (user adjustable, default 20px)
  const [matrixTableRowHeight, setMatrixTableRowHeight] = useState(() =>
    readClassSetting(selectedClassId, 'sms_matrix_row_height', 20, (v) => parseIntClamped(v, 16, 40, 20))
  );

  useEffect(() => {
    if (activeSettingsClassRef.current !== selectedClassId) return;
    writeClassSettings(selectedClassId, { sms_matrix_row_height: matrixTableRowHeight });
  }, [selectedClassId, matrixTableRowHeight]);

  // Tracking Book table layout: 'score_grade' (default: ល.រ, មុខវិជ្ជា, ពិន្ទុ, និទ្ទេស, ផ្សេងៗ) or 'evaluation' (ល្អ, ល្អបង្គួរ, មធ្យម, ខ្សោយ, ផ្សេងៗ)
  const [trackingTableLayout, setTrackingTableLayout] = useState(() =>
    readClassSetting(selectedClassId, 'sms_tracking_table_layout', 'score_grade', (v) =>
      v === 'evaluation' || v === 'score_grade' ? v : 'score_grade'
    )
  );

  useEffect(() => {
    if (activeSettingsClassRef.current !== selectedClassId) return;
    writeClassSettings(selectedClassId, { sms_tracking_table_layout: trackingTableLayout });
  }, [selectedClassId, trackingTableLayout]);

  // Book Borrowing List (បញ្ជីសិស្សខ្ចីសៀវភៅ) state
  const DEFAULT_BOOK_BORROWING_COLUMNS = [
    'ជំនួយភាសាខ្មែរ',
    'ជំនួយគណិតវិទ្យា',
    'សិក្សាសង្គម',
    'វិទ្យាសាស្ត្រ',
    'ភាសាអង់គ្លេស'
  ];

  const [bookBorrowingColumns, setBookBorrowingColumns] = useState(() =>
    readClassSetting(selectedClassId, 'sms_book_borrowing_columns', DEFAULT_BOOK_BORROWING_COLUMNS, (v) => {
      const parsed = parseJsonSafe(v, null);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_BOOK_BORROWING_COLUMNS;
    })
  );

  const BOOK_CONDITION_TYPES = [
    { id: 'new', label: 'ថ្មី', color: '#15803d' },
    { id: 'medium', label: 'មធ្យម', color: '#1d4ed8' },
    { id: 'old', label: 'ចាស់', color: '#b45309' }
  ];

  const [bookBorrowingRowHeight, setBookBorrowingRowHeight] = useState(() =>
    readClassSetting(selectedClassId, 'sms_book_borrowing_row_height_v2', 40, (v) => parseIntClamped(v, 20, 60, 40))
  );

  const [bookBorrowingMarks, setBookBorrowingMarks] = useState(() => {
    try {
      const saved = localStorage.getItem('sms_book_borrowing_marks');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [bookBorrowingNotes, setBookBorrowingNotes] = useState(() => {
    try {
      const saved = localStorage.getItem('sms_book_borrowing_notes');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [newBookColName, setNewBookColName] = useState('');

  useEffect(() => {
    if (activeSettingsClassRef.current === selectedClassId) {
      writeClassSettings(selectedClassId, {
        sms_book_borrowing_columns: bookBorrowingColumns,
        sms_book_borrowing_row_height_v2: bookBorrowingRowHeight
      });
    }
    try {
      localStorage.setItem('sms_book_borrowing_marks', JSON.stringify(bookBorrowingMarks));
      localStorage.setItem('sms_book_borrowing_notes', JSON.stringify(bookBorrowingNotes));
    } catch {}
  }, [selectedClassId, bookBorrowingColumns, bookBorrowingRowHeight, bookBorrowingMarks, bookBorrowingNotes]);

  const setBookBorrowingCondition = (studentId, colIndex, conditionId) => {
    if (!studentId) return;
    const key = `${studentId}::${colIndex}`;
    setBookBorrowingMarks((prev) => {
      const next = { ...prev };
      if (!conditionId) delete next[key];
      else next[key] = conditionId;
      return next;
    });
  };

  // Classroom Inventory List (បញ្ជីសារពើភ័ណ្ឌ) state
  const DEFAULT_INVENTORY_SAMPLES = [
    { name: 'តុសិស្ស', qty: '១៥', note: '' },
    { name: 'កៅអីសិស្ស', qty: '៣០', note: '' },
    { name: 'តុគ្រូ', qty: '០១', note: '' },
    { name: 'កៅអីគ្រូ', qty: '០១', note: '' },
    { name: 'ក្ដារខៀន', qty: '០១', note: '' },
    { name: 'ទូដាក់ឯកសារ', qty: '០១', note: '' },
    { name: 'កង្ហារព្យួរជញ្ជាំង', qty: '០២', note: '' },
    { name: 'អំពូលភ្លើង', qty: '០៤', note: '' },
    { name: 'ធុងសំរាម', qty: '០១', note: '' }
  ];

  const [inventoryRowHeight, setInventoryRowHeight] = useState(() =>
    readClassSetting(selectedClassId, 'sms_inventory_row_height', 32, (v) => parseIntClamped(v, 22, 50, 32))
  );

  const [inventoryByClass, setInventoryByClass] = useState(() => {
    try {
      const saved = localStorage.getItem('sms_classroom_inventory_v2');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {};
  });

  useEffect(() => {
    if (activeSettingsClassRef.current === selectedClassId) {
      writeClassSettings(selectedClassId, { sms_inventory_row_height: inventoryRowHeight });
    }
    try {
      localStorage.setItem('sms_classroom_inventory_v2', JSON.stringify(inventoryByClass));
    } catch {}
  }, [selectedClassId, inventoryRowHeight, inventoryByClass]);

  const getInventoryRows = useCallback(
    (classId) => {
      const cid = classId || 'default';
      const rows = inventoryByClass[cid];
      return Array.isArray(rows) && rows.length > 0 ? rows : [{ name: '', qty: '', note: '' }];
    },
    [inventoryByClass]
  );

  const updateInventoryCell = (classId, rowIndex, field, value) => {
    const cid = classId || 'default';
    setInventoryByClass((prev) => {
      const curr = Array.isArray(prev[cid]) && prev[cid].length > 0 ? [...prev[cid]] : [{ name: '', qty: '', note: '' }];
      curr[rowIndex] = { ...(curr[rowIndex] || { name: '', qty: '', note: '' }), [field]: value };
      return { ...prev, [cid]: curr };
    });
  };

  const addInventoryRow = (classId) => {
    const cid = classId || 'default';
    setInventoryByClass((prev) => {
      const curr = Array.isArray(prev[cid]) && prev[cid].length > 0 ? [...prev[cid]] : [{ name: '', qty: '', note: '' }];
      return { ...prev, [cid]: [...curr, { name: '', qty: '', note: '' }] };
    });
  };

  const removeInventoryRow = (classId, rowIndex) => {
    const cid = classId || 'default';
    setInventoryByClass((prev) => {
      const curr = Array.isArray(prev[cid]) && prev[cid].length > 0 ? [...prev[cid]] : [{ name: '', qty: '', note: '' }];
      if (curr.length <= 1) return prev;
      curr.splice(rowIndex, 1);
      return { ...prev, [cid]: curr };
    });
  };

  // Branch Committee Structure (រចនាសម្ព័ន្ធគណៈកម្មាធិការសាខា) state
  const [committeeByClass, setCommitteeByClass] = useState(() => {
    try {
      const saved = localStorage.getItem('sms_committee_data_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('sms_committee_data_v1', JSON.stringify(committeeByClass));
    } catch {}
  }, [committeeByClass]);

  const updateCommitteeField = (classId, key, value) => {
    const cid = classId || 'default';
    setCommitteeByClass((prev) => ({
      ...prev,
      [cid]: { ...(prev[cid] || {}), [key]: value }
    }));
  };

  const addCommitteeBranchMember = (classId, branchIdx, currentCount) => {
    const cid = classId || 'default';
    setCommitteeByClass((prev) => ({
      ...prev,
      [cid]: {
        ...(prev[cid] || {}),
        [`b_${branchIdx}_${currentCount}`]: '',
        [`b_${branchIdx}_count`]: currentCount + 1
      }
    }));
  };

  const removeCommitteeBranchMember = (classId, branchIdx, memberIdx, currentMembers) => {
    const cid = classId || 'default';
    setCommitteeByClass((prev) => {
      const curr = { ...(prev[cid] || {}) };
      const nextMembers = [...currentMembers];
      nextMembers.splice(memberIdx, 1);
      for (let i = 0; i < currentMembers.length; i++) {
        delete curr[`b_${branchIdx}_${i}`];
      }
      nextMembers.forEach((val, i) => {
        curr[`b_${branchIdx}_${i}`] = val;
      });
      curr[`b_${branchIdx}_count`] = nextMembers.length;
      return { ...prev, [cid]: curr };
    });
  };

  const resetCommitteeForClass = (targets) => {
    setCommitteeByClass((prev) => {
      const next = { ...prev };
      targets.forEach((c) => {
        if (c?.id) delete next[c.id];
      });
      return next;
    });
  };

  // Classroom Management Committee (គណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន) state
  const [classMgmtCommitteeByClass, setClassMgmtCommitteeByClass] = useState(() => {
    try {
      const saved = localStorage.getItem('sms_class_mgmt_committee_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem('sms_class_mgmt_committee_v1', JSON.stringify(classMgmtCommitteeByClass));
    } catch {}
  }, [classMgmtCommitteeByClass]);

  const updateClassMgmtField = (classId, key, value) => {
    const cid = classId || 'default';
    setClassMgmtCommitteeByClass((prev) => ({
      ...prev,
      [cid]: { ...(prev[cid] || {}), [key]: value }
    }));
  };

  const resetClassMgmtForClass = (targets) => {
    setClassMgmtCommitteeByClass((prev) => {
      const next = { ...prev };
      (targets || []).forEach((c) => {
        if (c?.id) delete next[c.id];
      });
      return next;
    });
  };

  // Custom user-defined or overridden Cambodian holidays (persisted in localStorage)
  const [customHolidays, setCustomHolidays] = useState(() => {
    try {
      const saved = localStorage.getItem('SMS_CUSTOM_HOLIDAYS');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('SMS_CUSTOM_HOLIDAYS', JSON.stringify(customHolidays));
    } catch {
      // ignore
    }
  }, [customHolidays]);

  const [showHolidayModal, setShowHolidayModal] = useState(false);
  const [newHolidayDay, setNewHolidayDay] = useState(1);
  const [newHolidayName, setNewHolidayName] = useState('');

  const [tableHeaderHeight, setTableHeaderHeight] = useState(() =>
    readClassSetting(selectedClassId, 'sms_grade_header_height', 115, (v) => parseIntClamped(v, 60, 250, 115))
  );

  useEffect(() => {
    if (activeSettingsClassRef.current !== selectedClassId) return;
    writeClassSettings(selectedClassId, { sms_grade_row_height: tableRowHeight });
  }, [selectedClassId, tableRowHeight]);

  useEffect(() => {
    if (activeSettingsClassRef.current !== selectedClassId) return;
    writeClassSettings(selectedClassId, { sms_grade_header_height: tableHeaderHeight });
  }, [selectedClassId, tableHeaderHeight]);

  const headerFontSize = tableHeaderHeight >= 140 ? '12px' : (tableHeaderHeight <= 85 ? '10px' : '11px');

  // Show subject groups on monthly grade report table header (ភាសាខ្មែរ, គណិតវិទ្យា, វិទ្យាសាស្ត្រ, សិក្សាសង្គម, ...)
  const [showSubjectGroups, setShowSubjectGroups] = useState(() =>
    readClassSetting(selectedClassId, 'sms_grade_show_subject_groups', true, (v) => parseBoolSafe(v, true))
  );

  // Sort order for 2-column grade report: 'rank' (by rank), 'name' (by student name), or 'roll' (by roll number)
  const [twoColSortBy, setTwoColSortBy] = useState(() =>
    readClassSetting(selectedClassId, 'sms_two_col_sort', 'rank', (v) =>
      v === 'name' || v === 'roll' || v === 'rank' ? v : 'rank'
    )
  );

  useEffect(() => {
    if (activeSettingsClassRef.current !== selectedClassId) return;
    writeClassSettings(selectedClassId, { sms_two_col_sort: twoColSortBy });
  }, [selectedClassId, twoColSortBy]);

  // Per-report & per-month auto calendar date settings (persisted in localStorage)
  const REPORT_DATE_LABELS = {
    honors: 'តារាងកិត្តិយស',
    certificate: 'ប័ណ្ណសរសើរ',
    grades: 'តារាងស្រង់ពិន្ទុប្រចាំខែ',
    grades_2col: 'តារាងពិន្ទុ ២ជួរ',
    student_transcript: 'ព្រឹត្តិបត្រពិន្ទុសិស្សប្រចាំខែ',
    attendance: 'សម្រង់អវត្តមានប្រចាំខែ',
    tracking_book: 'សៀវភៅតាមដានការសិក្សា',
    stats: 'របាយការណ៍ស្ថិតិប្រចាំឆ្នាំ',
    biodata: 'ជីវប្រវត្តិសង្ខេបសិស្ស',
    book_borrowing: 'បញ្ជីសិស្សខ្ចីសៀវភៅ',
    inventory: 'បញ្ជីសារពើភ័ណ្ឌ',
    committee: 'រចនាសម្ព័ន្ធគណៈកម្មាធិការសាខា',
    class_mgmt_committee: 'គណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន',
    age_report: 'របាយការណ៍ចំនួនសិស្សតាមអាយុ',
    grade_mention_report: 'របាយការណ៍ចំនួនសិស្សតាមនិទ្ទេស'
  };

  const normalizeDateReportKey = (type) => (type === 'monthly_attendance_matrix' ? 'attendance' : type);
  const getReportDateKey = (type = reportType, month = activeDatePeriodKey) =>
    `${normalizeDateReportKey(type)}::${month || 'ទូទៅ'}`;

  const todayISO = toISODateString(new Date());
  const defaultCertLunarDate = getKhmerLunarDate(todayISO).formatted;
  const defaultCertSolarDate = getKhmerSolarDate(todayISO, schoolInfo.village || 'បុស្សធំ');

  const loadReportDatesForClass = (cid) => {
    const parsed = readClassSetting(cid, 'sms_report_dates_by_key', null, (v) => parseJsonSafe(v, null));
    if (parsed && typeof parsed === 'object') return parsed;
    try {
      const legacyIso = localStorage.getItem('sms_cert_date_iso');
      const legacyLunar = localStorage.getItem('sms_cert_lunar_date_v2');
      const legacySolar = localStorage.getItem('sms_cert_solar_date_v2');
      if (legacyIso || legacyLunar || legacySolar) {
        return {
          [`${normalizeDateReportKey(activeReportType || 'honors')}::${selectedMonth || 'មិថុនា'}`]: {
            iso: legacyIso || todayISO,
            lunar: legacyLunar ?? defaultCertLunarDate,
            solar: legacySolar ?? defaultCertSolarDate
          }
        };
      }
    } catch {}
    return {};
  };

  const [reportDatesByKey, setReportDatesByKey] = useState(() => loadReportDatesForClass(selectedClassId));

  const getReportDates = (type = reportType, month = activeDatePeriodKey, classId = null) => {
    const key = getReportDateKey(type, month);
    const sourceMap =
      selectedClassId === 'all' && classId && classId !== 'all'
        ? loadReportDatesForClass(classId)
        : reportDatesByKey;
    const entry = sourceMap?.[key];
    if (entry) {
      return {
        iso: entry.iso || todayISO,
        lunar: entry.lunar ?? defaultCertLunarDate,
        solar: entry.solar ?? defaultCertSolarDate
      };
    }
    return {
      iso: todayISO,
      lunar: defaultCertLunarDate,
      solar: defaultCertSolarDate
    };
  };

  const updateReportDates = (patch, type = reportType, month = activeDatePeriodKey) => {
    const key = getReportDateKey(type, month);
    setReportDatesByKey((prev) => {
      const current = prev[key] || {
        iso: todayISO,
        lunar: defaultCertLunarDate,
        solar: defaultCertSolarDate
      };
      return {
        ...prev,
        [key]: { ...current, ...patch }
      };
    });
  };

  const handleCertDateChange = (isoDate, type = reportType, month = selectedMonth) => {
    if (!isoDate) return;
    updateReportDates(
      {
        iso: isoDate,
        lunar: getKhmerLunarDate(isoDate).formatted,
        solar: getKhmerSolarDate(isoDate, schoolInfo.village || 'បុស្សធំ')
      },
      type,
      month
    );
  };

  const [certShowStampAndName, setCertShowStampAndName] = useState(() =>
    readClassSetting(selectedClassId, 'sms_cert_show_stamp_name', true, (v) => parseBoolSafe(v, true))
  );

  const [certShowPhoto, setCertShowPhoto] = useState(() =>
    readClassSetting(selectedClassId, 'sms_cert_show_photo', true, (v) => parseBoolSafe(v, true))
  );

  // Branch Committee footer visibility & page-break checkboxes
  const [committeeShowStamp, setCommitteeShowStamp] = useState(() =>
    readClassSetting(selectedClassId, 'sms_committee_show_stamp', true, (v) => parseBoolSafe(v, true))
  );

  const [committeeShowNames, setCommitteeShowNames] = useState(() =>
    readClassSetting(selectedClassId, 'sms_committee_show_names', true, (v) => parseBoolSafe(v, true))
  );

  const [committeeBreakFooterPage, setCommitteeBreakFooterPage] = useState(() =>
    readClassSetting(selectedClassId, 'sms_committee_break_footer', false, (v) => parseBoolSafe(v, false))
  );

  // Student Biodata table row height (22..60px) & paper size ('a4' | 'a3')
  const [biodataRowHeight, setBiodataRowHeight] = useState(() =>
    readClassSetting(selectedClassId, 'sms_biodata_row_height', 30, (v) => parseIntClamped(v, 22, 60, 30))
  );

  const [biodataPaperSize, setBiodataPaperSize] = useState(() =>
    readClassSetting(selectedClassId, 'sms_biodata_paper_size', 'a4', (v) =>
      v === 'a3' || v === 'a4' ? v : 'a4'
    )
  );

  // Age Breakdown report settings (reference year & table row height)
  const [ageReferenceYear, setAgeReferenceYear] = useState(() =>
    readClassSetting(selectedClassId, 'sms_age_reference_year', 2026, (v) => parseIntClamped(v, 2020, 2035, 2026))
  );

  const [ageTableRowHeight, setAgeTableRowHeight] = useState(() =>
    readClassSetting(selectedClassId, 'sms_age_row_height', 36, (v) => parseIntClamped(v, 24, 56, 36))
  );

  const [gradeMentionRowHeight, setGradeMentionRowHeight] = useState(() =>
    readClassSetting(selectedClassId, 'sms_grade_mention_row_height', 36, (v) => parseIntClamped(v, 24, 56, 36))
  );

  useEffect(() => {
    if (activeSettingsClassRef.current !== selectedClassId) return;
    writeClassSettings(selectedClassId, {
      sms_report_dates_by_key: reportDatesByKey,
      sms_cert_show_stamp_name: certShowStampAndName,
      sms_cert_show_photo: certShowPhoto,
      sms_committee_show_stamp: committeeShowStamp,
      sms_committee_show_names: committeeShowNames,
      sms_committee_break_footer: committeeBreakFooterPage,
      sms_biodata_row_height: biodataRowHeight,
      sms_biodata_paper_size: biodataPaperSize,
      sms_age_reference_year: ageReferenceYear,
      sms_age_row_height: ageTableRowHeight,
      sms_grade_mention_row_height: gradeMentionRowHeight
    });
  }, [selectedClassId, reportDatesByKey, certShowStampAndName, certShowPhoto, committeeShowStamp, committeeShowNames, committeeBreakFooterPage, biodataRowHeight, biodataPaperSize, ageReferenceYear, ageTableRowHeight, gradeMentionRowHeight]);

  // Reload all per-class report settings whenever selectedClassId changes
  useEffect(() => {
    setCertFrameStyle(
      readClassSetting(selectedClassId, 'sms_cert_frame_style', 'official', (v) =>
        v === 'official' || v === 'drive' ? v : 'official'
      )
    );
    setSelectedCertDriveFrame(
      readClassSetting(selectedClassId, 'sms_cert_drive_frame', null, (v) => parseJsonSafe(v, null))
    );
    setHonorsFrameStyle(
      readClassSetting(selectedClassId, 'sms_honors_frame_style', 'none', (v) =>
        typeof v === 'string' && v ? v : 'none'
      )
    );
    setSelectedHonorsDriveFrame(
      readClassSetting(selectedClassId, 'sms_honors_drive_frame', null, (v) => parseJsonSafe(v, null))
    );
    setClassMgmtFrameStyle(
      readClassSetting(selectedClassId, 'sms_class_mgmt_frame_style', 'none', (v) =>
        typeof v === 'string' && v ? v : 'none'
      )
    );
    setSelectedClassMgmtDriveFrame(
      readClassSetting(selectedClassId, 'sms_class_mgmt_drive_frame', null, (v) => parseJsonSafe(v, null))
    );
    setTrackingPaperSize(
      readClassSetting(selectedClassId, 'sms_tracking_paper_size', 'a4', (v) =>
        v === 'a4' || v === 'a5' ? v : 'a4'
      )
    );
    setTrackingPrintSide(
      readClassSetting(selectedClassId, 'sms_tracking_print_side', 'both', (v) =>
        v === 'both' || v === 'front' || v === 'back' ? v : 'both'
      )
    );
    setTableRowHeight(
      readClassSetting(selectedClassId, 'sms_grade_row_height', 22, (v) => parseIntClamped(v, 16, 40, 22))
    );
    setTrackingTableRowHeight(
      readClassSetting(selectedClassId, 'sms_tracking_row_height', 22, (v) => parseIntClamped(v, 16, 40, 22))
    );
    setMatrixTableRowHeight(
      readClassSetting(selectedClassId, 'sms_matrix_row_height', 20, (v) => parseIntClamped(v, 16, 40, 20))
    );
    setTrackingTableLayout(
      readClassSetting(selectedClassId, 'sms_tracking_table_layout', 'score_grade', (v) =>
        v === 'evaluation' || v === 'score_grade' ? v : 'score_grade'
      )
    );
    setBookBorrowingColumns(
      readClassSetting(selectedClassId, 'sms_book_borrowing_columns', DEFAULT_BOOK_BORROWING_COLUMNS, (v) => {
        const parsed = parseJsonSafe(v, null);
        return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_BOOK_BORROWING_COLUMNS;
      })
    );
    setBookBorrowingRowHeight(
      readClassSetting(selectedClassId, 'sms_book_borrowing_row_height_v2', 40, (v) => parseIntClamped(v, 20, 60, 40))
    );
    setInventoryRowHeight(
      readClassSetting(selectedClassId, 'sms_inventory_row_height', 32, (v) => parseIntClamped(v, 22, 50, 32))
    );
    setTableHeaderHeight(
      readClassSetting(selectedClassId, 'sms_grade_header_height', 115, (v) => parseIntClamped(v, 60, 250, 115))
    );
    setShowSubjectGroups(
      readClassSetting(selectedClassId, 'sms_grade_show_subject_groups', true, (v) => parseBoolSafe(v, true))
    );
    setTwoColSortBy(
      readClassSetting(selectedClassId, 'sms_two_col_sort', 'rank', (v) =>
        v === 'name' || v === 'roll' || v === 'rank' ? v : 'rank'
      )
    );
    setReportDatesByKey(loadReportDatesForClass(selectedClassId));
    setCertShowStampAndName(
      readClassSetting(selectedClassId, 'sms_cert_show_stamp_name', true, (v) => parseBoolSafe(v, true))
    );
    setCertShowPhoto(
      readClassSetting(selectedClassId, 'sms_cert_show_photo', true, (v) => parseBoolSafe(v, true))
    );
    setCommitteeShowStamp(
      readClassSetting(selectedClassId, 'sms_committee_show_stamp', true, (v) => parseBoolSafe(v, true))
    );
    setCommitteeShowNames(
      readClassSetting(selectedClassId, 'sms_committee_show_names', true, (v) => parseBoolSafe(v, true))
    );
    setCommitteeBreakFooterPage(
      readClassSetting(selectedClassId, 'sms_committee_break_footer', false, (v) => parseBoolSafe(v, false))
    );
    setBiodataRowHeight(
      readClassSetting(selectedClassId, 'sms_biodata_row_height', 30, (v) => parseIntClamped(v, 22, 60, 30))
    );
    setBiodataPaperSize(
      readClassSetting(selectedClassId, 'sms_biodata_paper_size', 'a4', (v) =>
        v === 'a3' || v === 'a4' ? v : 'a4'
      )
    );
    setAgeReferenceYear(
      readClassSetting(selectedClassId, 'sms_age_reference_year', 2026, (v) => parseIntClamped(v, 2020, 2035, 2026))
    );
    setAgeTableRowHeight(
      readClassSetting(selectedClassId, 'sms_age_row_height', 36, (v) => parseIntClamped(v, 24, 56, 36))
    );
    setGradeMentionRowHeight(
      readClassSetting(selectedClassId, 'sms_grade_mention_row_height', 36, (v) => parseIntClamped(v, 24, 56, 36))
    );
    activeSettingsClassRef.current = selectedClassId;
  }, [selectedClassId]);

  // Unified Settings Modal (Directly adapts to active Report Type)
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsModalTab, setSettingsModalTab] = useState('grades');

  const getActiveSettingsTab = (type = reportType) => {
    if (type === 'monthly_attendance_matrix' || type === 'attendance') {
      return 'attendance';
    } else if (type === 'grades_2col') {
      return 'grades_2col';
    } else if (type === 'student_transcript') {
      return 'student_transcript';
    } else if (type === 'tracking_book') {
      return 'tracking_book';
    } else if (type === 'book_borrowing') {
      return 'book_borrowing';
    } else if (type === 'inventory') {
      return 'inventory';
    } else if (type === 'committee' || type === 'class_mgmt_committee') {
      return 'committee';
    } else if (type === 'biodata') {
      return 'biodata';
    } else if (type === 'age_report') {
      return 'age_report';
    } else if (type === 'grade_mention_report') {
      return 'grade_mention_report';
    } else if (type === 'honors') {
      return 'honors';
    } else if (type === 'certificate') {
      return 'certificate';
    } else {
      return 'grades';
    }
  };

  const activeSettingsTab = settingsModalTab || getActiveSettingsTab();

  const handleOpenSettingsModal = (targetTab) => {
    const tab = targetTab || getActiveSettingsTab();
    setSettingsModalTab(tab);
    setShowSettingsModal(true);
    if (tab === 'honors') {
      loadDriveFrames(false);
    } else if (tab === 'certificate') {
      loadCertDriveFrames(false);
    }
  };

  const handleUpdateTableRowHeight = (newHeight) => {
    const clamped = Math.max(16, Math.min(38, newHeight));
    setTableRowHeight(clamped);
  };

  const handleConfirmSettings = () => {
    writeClassSettings(selectedClassId, {
      sms_grade_row_height: tableRowHeight,
      sms_matrix_row_height: matrixTableRowHeight,
      sms_tracking_row_height: trackingTableRowHeight,
      sms_grade_header_height: tableHeaderHeight,
      sms_tracking_table_layout: trackingTableLayout,
      sms_grade_show_subject_groups: showSubjectGroups,
      sms_two_col_sort: twoColSortBy,
      sms_report_dates_by_key: reportDatesByKey,
      sms_cert_show_stamp_name: certShowStampAndName,
      sms_cert_show_photo: certShowPhoto,
      sms_biodata_row_height: biodataRowHeight,
      sms_biodata_paper_size: biodataPaperSize,
      sms_grade_mention_row_height: gradeMentionRowHeight
    });

    const tabNames = {
      honors: 'តារាងកិត្តិយស',
      grades: 'តារាងស្រង់ពិន្ទុ',
      grades_2col: 'តារាងពិន្ទុ ២ជួរ',
      student_transcript: 'ព្រឹត្តិបត្រពិន្ទុសិស្សប្រចាំខែ',
      attendance: 'តារាងស្រង់អវត្តមាន',
      tracking_book: 'សៀវភៅតាមដានការសិក្សា',
      book_borrowing: 'បញ្ជីសិស្សខ្ចីសៀវភៅ',
      inventory: 'បញ្ជីសារពើភ័ណ្ឌ',
      committee: 'រចនាសម្ព័ន្ធគណៈកម្មាធិការសាខា',
      class_mgmt_committee: 'គណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន',
      biodata: 'ជីវប្រវត្តិសង្ខេបរបស់សិស្ស',
      age_report: 'របាយការណ៍ចំនួនសិស្សតាមអាយុ',
      grade_mention_report: 'របាយការណ៍ចំនួនសិស្សតាមនិទ្ទេស',
      certificate: 'ប័ណ្ណសរសើរ'
    };
    const activeTab = settingsModalTab || getActiveSettingsTab();
    const currentName = tabNames[activeTab] || 'របាយការណ៍';
    showToast(`បានកំណត់ និងបញ្ជាក់ទម្រង់${currentName}ជោគជ័យ!`, 'success');
    setShowSettingsModal(false);
  };

  const resetReportDatesToToday = (type = reportType, month = selectedMonth) => {
    const key = getReportDateKey(type, month);
    setReportDatesByKey((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleResetSettingsDefaults = () => {
    const activeTab = settingsModalTab || getActiveSettingsTab();
    if (activeTab === 'grades') {
      setTableRowHeight(22);
      setTableHeaderHeight(115);
      setShowSubjectGroups(true);
      resetReportDatesToToday();
      showToast('បានកំណត់តារាងពិន្ទុត្រឡប់ទៅទម្រង់ដើម!', 'info');
    } else if (activeTab === 'grades_2col') {
      setTableRowHeight(22);
      setTwoColSortBy('rank');
      resetReportDatesToToday();
      showToast('បានកំណត់តារាងពិន្ទុ ២ជួរត្រឡប់ទៅទម្រង់ដើម!', 'info');
    } else if (activeTab === 'attendance') {
      setMatrixTableRowHeight(20);
      resetReportDatesToToday();
      showToast('បានកំណត់តារាងវត្តមានត្រឡប់ទៅទម្រង់ដើម!', 'info');
    } else if (activeTab === 'tracking_book') {
      setTrackingTableRowHeight(22);
      setTrackingTableLayout('score_grade');
      setTrackingPaperSize('a4');
      setTrackingPrintSide('both');
      resetReportDatesToToday();
      showToast('បានកំណត់សៀវភៅតាមដានត្រឡប់ទៅទម្រង់ដើម!', 'info');
    } else if (activeTab === 'book_borrowing') {
      setBookBorrowingRowHeight(40);
      setBookBorrowingColumns(DEFAULT_BOOK_BORROWING_COLUMNS);
      resetReportDatesToToday();
      showToast('បានកំណត់បញ្ជីខ្ចីសៀវភៅត្រឡប់ទៅទម្រង់ដើម!', 'info');
    } else if (activeTab === 'inventory') {
      const targets = isAllClasses ? targetClasses : [currentClass];
      setInventoryByClass((prev) => {
        const next = { ...prev };
        targets.forEach((c) => {
          if (c?.id) next[c.id] = [{ name: '', qty: '', note: '' }];
        });
        return next;
      });
      setInventoryRowHeight(32);
      resetReportDatesToToday();
      showToast('បានកំណត់បញ្ជីសារពើភ័ណ្ឌត្រឡប់ទៅទម្រង់ដើម (១ ជួរ)!', 'info');
    } else if (activeTab === 'committee') {
      resetCommitteeForClass(isAllClasses ? targetClasses : [currentClass]);
      resetClassMgmtForClass(isAllClasses ? targetClasses : [currentClass]);
      setCommitteeShowStamp(true);
      setCommitteeShowNames(true);
      setCommitteeBreakFooterPage(false);
      resetReportDatesToToday();
      showToast('បានកំណត់រចនាសម្ព័ន្ធគណៈកម្មាធិការសាខាត្រឡប់ទៅទម្រង់ដើម!', 'info');
    } else if (activeTab === 'biodata') {
      setBiodataRowHeight(30);
      setBiodataPaperSize('a4');
      resetReportDatesToToday();
      showToast('បានកំណត់ជីវប្រវត្តិសង្ខេបរបស់សិស្សត្រឡប់ទៅទម្រង់ដើម!', 'info');
    } else if (activeTab === 'age_report') {
      setAgeReferenceYear(2026);
      setAgeTableRowHeight(36);
      resetReportDatesToToday();
      showToast('បានកំណត់របាយការណ៍ចំនួនសិស្សតាមអាយុត្រឡប់ទៅទម្រង់ដើម!', 'info');
    } else if (activeTab === 'grade_mention_report') {
      setGradeMentionRowHeight(36);
      resetReportDatesToToday();
      showToast('បានកំណត់របាយការណ៍ចំនួនសិស្សតាមនិទ្ទេសត្រឡប់ទៅទម្រង់ដើម!', 'info');
    } else if (activeTab === 'honors') {
      setSelectedHonorsDriveFrame(driveFrames[0] || null);
      setHonorsFrameStyle(driveFrames.length > 0 ? 'drive' : 'none');
      resetReportDatesToToday();
      showToast('បានកំណត់តារាងកិត្តិយសត្រឡប់ទៅទម្រង់ដើម!', 'info');
    } else if (activeTab === 'certificate') {
      setCertFrameStyle('official');
      setSelectedCertDriveFrame(null);
      resetReportDatesToToday();
      setCertShowStampAndName(true);
      setCertShowPhoto(true);
      showToast('បានកំណត់ប័ណ្ណសរសើរត្រឡប់ទៅថ្ងៃបច្ចុប្បន្ន និងទម្រង់ដើម!', 'info');
    } else {
      setTableRowHeight(22);
      setMatrixTableRowHeight(20);
      setTrackingTableRowHeight(22);
      setTableHeaderHeight(115);
      resetReportDatesToToday();
      showToast('បានកំណត់ត្រឡប់ទៅទម្រង់ដើមជោគជ័យ!', 'info');
    }
  };

  const renderReportDatesCard = () => {
    const normalizedType = normalizeDateReportKey(reportType);
    const activeDates = getReportDates(normalizedType, activeDatePeriodKey);
    const reportLabel = REPORT_DATE_LABELS[normalizedType] || 'របាយការណ៍';
    const periodSummaryDisplay = (reportType === 'attendance' || reportType === 'monthly_attendance_matrix' || periodFilterType === 'monthly')
      ? `ខែ${selectedMonth}`
      : periodFilterType === 'semester'
      ? `ឆមាសទី ${toKhmerNum(selectedSemester)}`
      : `ឆ្នាំសិក្សា ${effectiveAcademicYear}`;

    return (
      <div
        style={{
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          padding: '14px 16px',
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
            📅 កំណត់កាលបរិច្ឆេទ (Auto តាមប្រតិទិន)
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <input
              type="date"
              value={activeDates.iso}
              onChange={(e) => handleCertDateChange(e.target.value, normalizedType, activeDatePeriodKey)}
              style={{
                padding: '5px 8px',
                fontSize: '11.5px',
                borderRadius: '7px',
                border: '1px solid #93c5fd',
                backgroundColor: '#eff6ff',
                color: '#1e3a8a',
                fontWeight: 600
              }}
              title="ជ្រើសរើសថ្ងៃដើម្បីបំប្លែងចន្ទគតិ និងសុរិយគតិស្វ័យប្រវត្តិ"
            />
            <button
              type="button"
              onClick={() => handleCertDateChange(toISODateString(new Date()), normalizedType, activeDatePeriodKey)}
              style={{
                padding: '5px 10px',
                fontSize: '11.5px',
                fontWeight: 600,
                borderRadius: '7px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                color: '#334155',
                cursor: 'pointer'
              }}
              title="ប្រើកាលបរិច្ឆេទថ្ងៃនេះស្វ័យប្រវត្តិ"
            >
              🔄 ថ្ងៃនេះ
            </button>
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
            កាលបរិច្ឆេទចន្ទគតិ
          </label>
          <input
            type="text"
            value={activeDates.lunar}
            onChange={(e) => updateReportDates({ lunar: e.target.value }, normalizedType, activeDatePeriodKey)}
            placeholder={defaultCertLunarDate}
            style={{
              width: '100%',
              padding: '8px 10px',
              fontSize: '12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              color: '#0f172a',
              boxSizing: 'border-box'
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
            ទីកន្លែង និងកាលបរិច្ឆេទសុរិយគតិ
          </label>
          <input
            type="text"
            value={activeDates.solar}
            onChange={(e) => updateReportDates({ solar: e.target.value }, normalizedType, activeDatePeriodKey)}
            placeholder={defaultCertSolarDate}
            style={{
              width: '100%',
              padding: '8px 10px',
              fontSize: '12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              color: '#0f172a',
              boxSizing: 'border-box'
            }}
          />
        </div>

        <div style={{ fontSize: '10.5px', color: '#0369a1', backgroundColor: '#f0f9ff', padding: '5px 9px', borderRadius: '6px' }}>
          💡 កាលបរិច្ឆេទត្រូវបានរក្សាទុកដាច់ដោយឡែកសម្រាប់「{reportLabel} • {periodSummaryDisplay}」
        </div>
      </div>
    );
  };

  // Shared Google Drive Frame Thumbnail Picker (Used by Honor Roll & Certificate tabs)
  const renderDriveFramesPicker = ({
    frames = [],
    isLoading = false,
    error = '',
    folderUrl = DEFAULT_DRIVE_FRAMES_FOLDER_URL,
    onRefresh,
    selectedId,
    isDriveActive = true,
    onSelectFrame,
    aspectRatio = '210 / 297',
    title = '🖼️ ជម្រើសស៊ុម'
  }) => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
          {title} ({frames.length})
        </div>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <a
            href={folderUrl}
            target="_blank"
            rel="noreferrer"
            style={{
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: 600,
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              color: '#334155',
              textDecoration: 'none'
            }}
            title="បើក Folder ដើម្បី Upload ស៊ុមបន្ថែម"
          >
            🔗 បើក Folder ស៊ុម
          </a>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            style={{
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: 600,
              borderRadius: '6px',
              border: '1px solid #93c5fd',
              backgroundColor: '#eff6ff',
              color: '#1d4ed8',
              cursor: isLoading ? 'wait' : 'pointer'
            }}
          >
            {isLoading ? '⏳ កំពុងទាញ...' : '🔄 ទាញស៊ុមថ្មី'}
          </button>
        </div>
      </div>

      {error ? (
        <div style={{ fontSize: '11.5px', color: '#dc2626', backgroundColor: '#fef2f2', padding: '8px 10px', borderRadius: '6px' }}>
          {error}
        </div>
      ) : frames.length === 0 ? (
        <div style={{ fontSize: '11.5px', color: '#64748b', backgroundColor: '#f8fafc', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
          {isLoading ? 'កំពុងទាញបញ្ជីស៊ុម...' : 'មិនទាន់មានរូបភាពស៊ុមក្នុង Folder នេះទេ'}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(125px, 1fr))', gap: '8px' }}>
          {frames.map((file) => {
            const isSelected = isDriveActive && selectedId === file.id;
            return (
              <button
                key={file.id}
                type="button"
                onClick={() => onSelectFrame(file)}
                style={{
                  padding: '6px',
                  borderRadius: '8px',
                  border: isSelected ? '2px solid #2563eb' : '1px solid #cbd5e1',
                  backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '5px',
                  boxShadow: isSelected ? '0 0 0 2px rgba(37,99,235,0.18)' : 'none'
                }}
                title={`ជ្រើសរើសស៊ុម ${file.name}`}
              >
                <div style={{ width: '100%', aspectRatio, borderRadius: '4px', overflow: 'hidden', backgroundColor: '#f1f5f9', border: '1px solid #e2e8f0' }}>
                  <img
                    src={file.thumbUrl}
                    alt={file.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
                <div style={{ fontSize: '10.5px', fontWeight: isSelected ? 700 : 600, color: isSelected ? '#1d4ed8' : '#334155', width: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'center' }}>
                  {isSelected ? '✓ ' : ''}{file.name}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  // Shared A4 Portrait header for register forms (Book Borrowing & Classroom Inventory)
  const renderPortraitFormHeader = ({ cls, titleText }) => (
    <div style={{ marginBottom: '10px' }}>
      <div style={{ textAlign: 'center', lineHeight: 1.55 }}>
        <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12px', fontWeight: 'normal', color: '#111827' }}>
          ព្រះរាជាណាចក្រកម្ពុជា
        </div>
        <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12px', fontWeight: 'normal', color: '#111827', marginTop: '2px' }}>
          ជាតិ សាសនា ព្រះមហាក្សត្រ
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2px' }}>
          <KingdomFlourish color="#111827" width={130} />
        </div>
      </div>

      <div style={{ position: 'relative', marginTop: '-12px' }}>
        <div
          style={{
            textAlign: 'left',
            fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
            fontSize: '12px',
            fontWeight: 'normal',
            lineHeight: 1.6,
            color: '#111827'
          }}
        >
          <div style={{ whiteSpace: 'nowrap' }}>ការិយាល័យអប់រំ យុវជន និងកីឡា</div>
          <div style={{ whiteSpace: 'nowrap' }}>ស្រុក{(schoolInfo.district || 'សូទ្រនិគម').replace(/^ស្រុក\s*/, '')}</div>
          <div style={{ whiteSpace: 'nowrap' }}>សាលាបឋមសិក្សា{(schoolInfo.nameKh || 'បុស្សធំ').replace(/^សាលាបឋមសិក្សា\s*/, '')}</div>
          <div style={{ whiteSpace: 'nowrap' }}>{formatHonorsClassHeader(cls?.name)}</div>
        </div>

        <div style={{ textAlign: 'center', marginTop: '-22px' }}>
          <div
            style={{
              fontFamily: 'var(--font-formal)',
              fontSize: '20px',
              fontWeight: 'normal',
              color: '#0288d1',
              letterSpacing: '0.4px'
            }}
          >
            {titleText}
          </div>
          <div style={{ fontSize: '13.5px', fontWeight: 'normal', color: '#0288d1', marginTop: '1px' }}>
            {schoolInfo.academicYear?.startsWith('ឆ្នាំសិក្សា')
              ? schoolInfo.academicYear
              : `ឆ្នាំសិក្សា ${schoolInfo.academicYear || '២០២៥-២០២៦'}`}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2px' }}>
            <KingdomFlourish color="#0288d1" width={140} />
          </div>
        </div>
      </div>
    </div>
  );

  // Shared 3-column Landscape official header (Branch Committee, Student Biodata, Age & Grade Breakdown)
  const renderLandscapeOfficialHeader = ({ classLabel, titleText, subtitleText, marginBottom = '8px' }) => (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom
      }}
    >
      {/* Top Left: School Administration Hierarchy */}
      <div
        style={{
          textAlign: 'left',
          minWidth: '220px',
          fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
          fontWeight: 'normal',
          lineHeight: 1.55,
          paddingTop: '18px',
          color: '#111827'
        }}
      >
        <div style={{ fontSize: '12px', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
          ការិយាល័យអប់រំ យុវជន និងកីឡា
        </div>
        <div style={{ fontSize: '12px', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
          ស្រុក{(schoolInfo.district || 'សូទ្រនិគម').replace(/^ស្រុក\s*/, '')}
        </div>
        <div style={{ fontSize: '12px', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
          សាលាបឋមសិក្សា{(schoolInfo.nameKh || 'បុស្សធំ').replace(/^សាលាបឋមសិក្សា\s*/, '')}
        </div>
        <div style={{ fontSize: '12px', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
          {classLabel}
        </div>
      </div>

      {/* Center: Title / Period / Year / Flourish */}
      <div style={{ textAlign: 'center', flex: 1, padding: '0 15px', paddingTop: '44px' }}>
        <div
          style={{
            fontFamily: 'var(--font-formal)',
            fontSize: '21px',
            fontWeight: 'normal',
            color: '#0288d1',
            margin: '0 0 1px 0',
            letterSpacing: '0.4px'
          }}
        >
          {titleText}
        </div>
        <div style={{ fontSize: '13.5px', fontWeight: 'normal', color: '#0288d1', marginTop: '1px' }}>
          {subtitleText || `ឆ្នាំសិក្សា ៖ ${effectiveAcademicYear}`}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2px' }}>
          <KingdomFlourish color="#0288d1" width={140} />
        </div>
      </div>

      {/* Top Right: Kingdom / Motto / Flourish */}
      <div style={{ minWidth: '220px', display: 'flex', justifyContent: 'center' }}>
        <KingdomHeader
          titleSize={12}
          mottoSize={12}
          color="#111827"
          fontFamily="'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif"
          lineHeight={1.55}
          flourishWidth={120}
        />
      </div>
    </div>
  );

  const renderTeacherSignatureSlot = (cls, height = 38, teacherName = '', showSignature = true, offsetLeft = '0px') => {
    const sig = showSignature ? findTeacherSignature(staffList, cls, teacherName) : '';
    const slotHeight = sig ? Math.max(height + 10, 50) : height;
    return (
      <div
        style={{
          height: `${slotHeight}px`,
          marginTop: '1px',
          marginBottom: sig ? '-12px' : '0px',
          padding: '0',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          left: offsetLeft,
          overflow: 'hidden',
          pointerEvents: 'none'
        }}
      >
        {sig ? (
          <img
            src={sig}
            alt="ហត្ថលេខាគ្រូបន្ទុកថ្នាក់"
            style={{
              width: '175px',
              height: '100%',
              objectFit: 'contain',
              mixBlendMode: 'multiply'
            }}
          />
        ) : null}
      </div>
    );
  };

  // Shared official stamp & signature footer (Book Borrowing, Classroom Inventory, Branch Committee & Biodata)
  const renderOfficialSignatureFooter = ({ cls, summaryNode, dateKey, showStamp = true, showNames = true, rightTitle = 'គ្រូបន្ទុកថ្នាក់', marginTop = '10px' }) => (
    <div style={{ marginTop, padding: '0 6px', fontSize: '12px', color: '#111827' }}>
      {summaryNode && (
        <div style={{ fontSize: '12px', marginBottom: '18px', textAlign: 'left', whiteSpace: 'nowrap' }}>
          {summaryNode}
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ width: '210px', textAlign: 'center', position: 'relative', paddingTop: '8px' }}>
          {showStamp && (schoolInfo.schoolStamp || '/school_stamp.svg') ? (
            <img
              src={schoolInfo.schoolStamp || '/school_stamp.svg'}
              alt="ត្រាសាលា"
              style={{
                position: 'absolute',
                top: `-${Math.round(((schoolInfo.stampSize || 185) - 92) * 0.2 + 2)}px`,
                left: '50%',
                transform: 'translateX(-50%) rotate(-4deg)',
                width: `${Math.round((schoolInfo.stampSize || 185) * 0.9)}px`,
                height: `${Math.round((schoolInfo.stampSize || 185) * 0.9)}px`,
                objectFit: 'contain',
                opacity: 0.88,
                zIndex: 1,
                pointerEvents: 'none'
              }}
            />
          ) : null}
          <div style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12.5px', fontWeight: 'normal', color: '#0f172a', lineHeight: 1.5, whiteSpace: 'nowrap' }}>
              {schoolInfo.principalApprovalText || 'បានឃើញ និងឯកភាព'}
            </div>
            <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12.5px', fontWeight: 'normal', color: '#0f172a', marginTop: '4px', lineHeight: 1.5, whiteSpace: 'nowrap' }}>
              {schoolInfo.principalTitle || 'នាយិកាសាលា'}
            </div>
          </div>
          <div style={{ height: '50px' }} />
          {showNames && (
            <div style={{ position: 'relative', left: '2cm', fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12.5px', fontWeight: 'normal', color: '#dc2626', whiteSpace: 'nowrap', zIndex: 2 }}>
              {cleanPersonName((schoolInfo.principal === 'លោក សុខ ផល្លា' || schoolInfo.principal === 'សុខ ផល្លា' || !schoolInfo.principal) ? 'វ៉ាន់ សាម៉ុន' : schoolInfo.principal)}
            </div>
          )}
        </div>

        <div style={{ width: '260px', textAlign: 'center' }}>
          <div style={{ fontSize: '12px', lineHeight: 1.5, whiteSpace: 'nowrap' }}>
            {getReportDates(dateKey, activeDatePeriodKey, cls?.id).lunar}
          </div>
          <div style={{ fontSize: '12px', marginTop: '4px', lineHeight: 1.5, whiteSpace: 'nowrap' }}>
            {getReportDates(dateKey, activeDatePeriodKey, cls?.id).solar}
          </div>
          <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12.5px', fontWeight: 'normal', marginTop: '4px', lineHeight: 1.5, whiteSpace: 'nowrap' }}>
            {rightTitle}
          </div>
          {renderTeacherSignatureSlot(cls, 38, cls?.homeroomTeacher, showNames && rightTitle === 'គ្រូបន្ទុកថ្នាក់')}
          {showNames && (
            <div style={{ position: 'relative', left: '2cm', fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12.5px', fontWeight: 'normal', color: '#dc2626', whiteSpace: 'nowrap' }}>
              {cleanPersonName(cls?.homeroomTeacher || 'ផាត សីម៉ា')}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  // Shared 2-level summary matrix table (used by Age Breakdown & Grade Mention Breakdown)
  const renderSummaryMatrixTable = ({ columns, rows, colTotals, grandTotal, grandFemale, rowHeight, isCompact = false }) => (
    <table
      style={{
        width: '100%',
        borderCollapse: 'collapse',
        tableLayout: 'fixed',
        border: '1.5px solid #1e293b',
        fontSize: isCompact ? '10.5px' : '11.5px',
        color: '#111827'
      }}
    >
      <thead>
        <tr>
          <th
            rowSpan={2}
            style={{
              width: isCompact ? '74px' : '88px',
              backgroundColor: '#c5e0b4',
              border: '1px solid #1e293b',
              padding: '4px'
            }}
          />
          {columns.map((col) => (
            <th
              key={`mat-hdr-${col.key}`}
              colSpan={2}
              style={{
                border: '1px solid #1e293b',
                padding: '5px 1px',
                textAlign: 'center',
                fontWeight: 700,
                fontSize: isCompact ? '10.5px' : '12px',
                backgroundColor: col.isHighlight ? '#f0f9ff' : '#ffffff',
                whiteSpace: 'nowrap'
              }}
            >
              {col.label}
            </th>
          ))}
          <th
            colSpan={2}
            style={{
              border: '1px solid #1e293b',
              padding: '5px 1px',
              textAlign: 'center',
              fontWeight: 700,
              fontSize: isCompact ? '10.5px' : '12px',
              backgroundColor: '#ffffff'
            }}
          >
            សរុប
          </th>
        </tr>
        <tr style={{ backgroundColor: '#ebf1de' }}>
          {[...columns.map((c) => c.key), 'total'].map((key) => (
            <React.Fragment key={`mat-sub-${key}`}>
              <th style={{ border: '1px solid #1e293b', padding: '4px 1px', textAlign: 'center', fontWeight: 700, fontSize: isCompact ? '9.5px' : '11px' }}>
                សរុប
              </th>
              <th style={{ border: '1px solid #1e293b', padding: '4px 1px', textAlign: 'center', fontWeight: 700, fontSize: isCompact ? '9.5px' : '11px' }}>
                ស្រី
              </th>
            </React.Fragment>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`mat-row-${row.key}`} style={{ height: `${rowHeight}px`, backgroundColor: '#ffffff' }}>
            <td style={{ border: '1px solid #1e293b', padding: '0 4px', textAlign: 'center', fontWeight: 600, fontSize: isCompact ? '11px' : '12px', whiteSpace: 'nowrap' }}>
              {row.label}
            </td>
            {columns.map((col) => {
              const cell = row.buckets[col.key] || { total: 0, female: 0 };
              return (
                <React.Fragment key={`mat-cell-${row.key}-${col.key}`}>
                  <td style={{ border: '1px solid #1e293b', textAlign: 'center', fontWeight: 600 }}>
                    {cell.total > 0 ? cell.total : ''}
                  </td>
                  <td style={{ border: '1px solid #1e293b', textAlign: 'center', color: '#334155' }}>
                    {cell.total > 0 ? cell.female : ''}
                  </td>
                </React.Fragment>
              );
            })}
            <td style={{ border: '1px solid #1e293b', textAlign: 'center', fontWeight: 700, color: '#0f172a' }}>
              {row.rowTotal > 0 ? row.rowTotal : ''}
            </td>
            <td style={{ border: '1px solid #1e293b', textAlign: 'center', fontWeight: 700, color: '#b91c1c' }}>
              {row.rowTotal > 0 ? row.rowFemale : ''}
            </td>
          </tr>
        ))}
        <tr style={{ height: `${rowHeight}px`, backgroundColor: '#ebf1de', fontWeight: 700 }}>
          <td style={{ border: '1px solid #1e293b', textAlign: 'center', fontSize: isCompact ? '11px' : '12px', fontWeight: 700 }}>
            សរុប
          </td>
          {columns.map((col) => {
            const colSum = colTotals[col.key] || { total: 0, female: 0 };
            return (
              <React.Fragment key={`mat-sum-${col.key}`}>
                <td style={{ border: '1px solid #1e293b', textAlign: 'center' }}>
                  {colSum.total > 0 ? colSum.total : ''}
                </td>
                <td style={{ border: '1px solid #1e293b', textAlign: 'center' }}>
                  {colSum.total > 0 ? colSum.female : ''}
                </td>
              </React.Fragment>
            );
          })}
          <td style={{ border: '1px solid #1e293b', textAlign: 'center', color: '#0f172a' }}>
            {grandTotal > 0 ? grandTotal : ''}
          </td>
          <td style={{ border: '1px solid #1e293b', textAlign: 'center', color: '#b91c1c' }}>
            {grandTotal > 0 ? grandFemale : ''}
          </td>
        </tr>
      </tbody>
    </table>
  );

  useEffect(() => {
    if (activeSettingsClassRef.current !== selectedClassId) return;
    writeClassSettings(selectedClassId, { sms_grade_show_subject_groups: showSubjectGroups });
  }, [selectedClassId, showSubjectGroups]);

  const reportRef = useRef(null);
  const scrollContainerRef = useRef(null);

  // Zoom & Horizontal Scroll state (80% default on mobile)
  const [zoomLevel, setZoomLevel] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth <= 768 ? 0.8 : 1
  );

  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(2.0, +(prev + 0.1).toFixed(2)));
  };

  const handleZoomOut = () => {
    setZoomLevel((prev) => Math.max(0.25, +(prev - 0.1).toFixed(2)));
  };

  const handleResetZoom = () => {
    setZoomLevel(1);
    showToast('បានកំណត់ទៅទំហំដើម (១០០%)', 'info');
  };

  const handleFitToScreen = (isManual = false) => {
    const container = scrollContainerRef.current;
    const isMobile = window.innerWidth <= 768;
    const availWidth = container
      ? container.clientWidth - (isMobile ? 24 : 48)
      : window.innerWidth - (isMobile ? 24 : 300);
    let targetWidth = 1122;
    if (reportType === 'biodata') {
      targetWidth = 1587;
    } else if (reportType === 'grades') {
      targetWidth = 1122;
    } else if (reportType === 'grades_2col') {
      targetWidth = 794;
    } else if (reportType === 'stats') {
      targetWidth = 794;
    } else if (reportType === 'attendance' || reportType === 'monthly_attendance_matrix') {
      targetWidth = 1122;
    } else if (reportType === 'idcard') {
      targetWidth = idCardMode === 'single' ? 340 : 794;
    } else if (reportType === 'honors') {
      targetWidth = activePaperSize === 'a5' ? 560 : (activeOrientation === 'portrait' ? 794 : 1122);
    } else if (reportType === 'certificate') {
      targetWidth = 1122;
    } else if (reportType === 'tracking_book') {
      targetWidth = 1122;
    } else if (reportType === 'book_borrowing' || reportType === 'inventory') {
      targetWidth = 794;
    }

    if (availWidth > 0 && targetWidth > 0) {
      const ratio = +(availWidth / targetWidth).toFixed(2);
      const safeRatio = Math.max(0.25, Math.min(1.0, ratio));
      setZoomLevel(safeRatio);
      if (isManual) {
        showToast(`បានកំណត់ទំហំសមអេក្រង់ (${Math.round(safeRatio * 100)}%)`, 'info');
      }
      return safeRatio;
    }
  };

  const handleScrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -300, behavior: 'smooth' });
    }
  };

  const handleScrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 300, behavior: 'smooth' });
    }
  };

  const isAllClasses = selectedClassId === 'all';
  const currentClass = isAllClasses
    ? {
        id: 'all',
        name: 'គ្រប់កម្រិតថ្នាក់',
        room: 'គ្រប់បន្ទប់',
        homeroomTeacher: schoolInfo.principal || 'គណៈគ្រប់គ្រងសាលា',
        shift: 'ព្រឹក និង រសៀល'
      }
    : (classList.find((c) => c.id === selectedClassId) || classList[0]);

  const classStudents = isAllClasses
    ? studentList
    : studentList.filter(
        (st) => st.classId === selectedClassId || st.className === currentClass?.name
      );

  // Target classes to generate separate report sheets for:
  // If a specific class is selected: [currentClass]
  // If 'all' is selected: each class individually (e.g. Grade 1 separate, Grade 2 separate)
  const targetClasses = useMemo(() => {
    if (!isAllClasses) {
      return currentClass ? [currentClass] : [];
    }
    // Gather all classes from classList that have students in studentList
    const withStudents = classList.filter((c) =>
      studentList.some((st) => st.classId === c.id || st.className === c.name)
    );
    // Include any custom classes from students not registered in classList
    const knownIds = new Set(classList.map((c) => c.id));
    const knownNames = new Set(classList.map((c) => c.name));
    const extraStudents = studentList.filter(
      (s) => !knownIds.has(s.classId) && !knownNames.has(s.className)
    );
    if (extraStudents.length > 0) {
      const extraMap = {};
      extraStudents.forEach((st) => {
        const key = st.className || st.classId || 'ថ្នាក់ផ្សេងៗ';
        if (!extraMap[key]) {
          extraMap[key] = {
            id: st.classId || key,
            name: key,
            room: 'បន្ទប់ទូទៅ',
            homeroomTeacher: schoolInfo?.principal || 'លោកគ្រូ-អ្នកគ្រូ',
            shift: 'ព្រឹក-រសៀល'
          };
        }
      });
      withStudents.push(...Object.values(extraMap));
    }

    const sortClasses = (list) => {
      return [...list].sort((a, b) => {
        const gA = a.grade || parseInt(String(a.name || '').match(/\d+/)?.[0] || '99');
        const gB = b.grade || parseInt(String(b.name || '').match(/\d+/)?.[0] || '99');
        if (gA !== gB) return gA - gB;
        return (a.name || '').localeCompare(b.name || '');
      });
    };

    // If multiple classes have students, render each of them sorted (Grade 1, Grade 2, etc.)!
    if (withStudents.length > 1) {
      return sortClasses(withStudents);
    }

    // If classList has multiple classes, render each of them:
    if (classList.length > 1) {
      return sortClasses(classList);
    }

    // If only 1 class has students (or 0):
    // The user explicitly requested "ថ្នាក់ទីមួយ តារាងផ្សេង ទី២ផ្សេង"!
    // Include Grade 1 and Grade 2 so separate tables are immediately visible
    if (withStudents.length === 1) {
      const otherClass = {
        id: 'CLS-G2A',
        name: 'ថ្នាក់ទី២ក',
        room: 'បន្ទប់ ០២',
        homeroomTeacher: 'អ្នកគ្រូ សេង ស្រីពៅ',
        shift: 'វេនព្រឹក'
      };
      return [withStudents[0], otherClass];
    }

    return classList.length > 0 ? classList.slice(0, 2) : (currentClass ? [currentClass] : []);
  }, [isAllClasses, currentClass, classList, studentList, schoolInfo?.principal]);

  // Standard 20 primary school subjects matching user's exact specification
  const defaultReportSubjects = useMemo(() => [
    { id: 'subj-kh-01', name: 'សមត្ថភាពស្តាប់', maxScore: 10, group: 'ភាសាខ្មែរ', groupId: 'khmer' },
    { id: 'subj-kh-02', name: 'សមត្ថភាពសរសេរ', maxScore: 10, group: 'ភាសាខ្មែរ', groupId: 'khmer' },
    { id: 'subj-kh-03', name: 'សមត្ថភាពអាន', maxScore: 10, group: 'ភាសាខ្មែរ', groupId: 'khmer' },
    { id: 'subj-kh-04', name: 'សមត្ថភាពនិយាយ', maxScore: 10, group: 'ភាសាខ្មែរ', groupId: 'khmer' },
    { id: 'subj-kh-05', name: 'មេសូត្រ', maxScore: 10, group: 'ភាសាខ្មែរ', groupId: 'khmer' },
    { id: 'subj-kh-06', name: 'អក្សរផ្ចង់', maxScore: 10, group: 'ភាសាខ្មែរ', groupId: 'khmer' },
    { id: 'subj-math-01', name: 'ចំនួន', maxScore: 10, group: 'គណិតវិទ្យា', groupId: 'math' },
    { id: 'subj-math-02', name: 'រង្វាស់រង្វាល់', maxScore: 10, group: 'គណិតវិទ្យា', groupId: 'math' },
    { id: 'subj-math-03', name: 'ធរណីមាត្រ', maxScore: 10, group: 'គណិតវិទ្យា', groupId: 'math' },
    { id: 'subj-math-04', name: 'ពិជគណិត', maxScore: 10, group: 'គណិតវិទ្យា', groupId: 'math' },
    { id: 'subj-math-05', name: 'ស្តិតិ', maxScore: 10, group: 'គណិតវិទ្យា', groupId: 'math' },
    { id: 'subj-math-06', name: 'នព្វន្ធ', maxScore: 10, group: 'គណិតវិទ្យា', groupId: 'math' },
    { id: 'subj-sci-01', name: 'វិទ្យាសាស្រ្ត', maxScore: 10, group: 'វិទ្យាសាស្ត្រ', groupId: 'science' },
    { id: 'subj-soc-01', name: 'សីលធម៌-ពលរដ្ឋវិជ្ជា', maxScore: 10, group: 'សិក្សាសង្គម', groupId: 'social' },
    { id: 'subj-soc-02', name: 'ភូមិវិទ្យា', maxScore: 10, group: 'សិក្សាសង្គម', groupId: 'social' },
    { id: 'subj-soc-03', name: 'ប្រវត្តិវិទ្យា', maxScore: 10, group: 'សិក្សាសង្គម', groupId: 'social' },
    { id: 'subj-art-01', name: 'គេហវិទ្យា-អប់រំសិល្ប', maxScore: 10, group: 'អប់រំសិល្បៈ', groupId: 'art' },
    { id: 'subj-pe-01', name: 'អប់រំកាយ-កីឡា', maxScore: 10, group: 'អប់រំកាយ និងកីឡា', groupId: 'pe' },
    { id: 'subj-health-01', name: 'សុខភាព-អនាម័យ', maxScore: 10, group: 'សុខភាព និងអនាម័យ', groupId: 'health' },
    { id: 'subj-foreign-01', name: 'ភាសាបរទេស', maxScore: 10, group: 'ភាសាបរទេស', groupId: 'foreign-lang' },
    { id: 'subj-life-01', name: 'អប់រំបំណិនជីវិត', maxScore: 10, group: 'បំណិនជីវិត', groupId: 'life-skills' }
  ], []);

  // Helper to determine active subjects for any class
  const getActiveSubjectsForClass = useCallback((cls) => {
    const savedCustom = subjectConfig?.classCustomizations?.[cls?.id];
    let templates =
      savedCustom?.templates || cls?.subjects || subjectConfig?.templates || [];
    if (!templates.some((s) => s.name === 'ពិជគណិត')) {
      templates = initialSubjectTemplates;
    }
    const additional =
      savedCustom?.additionalSubjects ||
      cls?.additionalSubjects ||
      subjectConfig?.additionalSubjects ||
      [];
    const activeTemplates = (templates || []).filter((s) => s.isSelected);
    const activeAdditional = (additional || []).filter((s) => s.isSelected);
    const combined = [...activeTemplates, ...activeAdditional];
    return combined.length > 0 ? combined : defaultReportSubjects;
  }, [subjectConfig, defaultReportSubjects]);

  // Determine active subjects for current class
  const classConfig = useMemo(() => {
    if (isAllClasses) {
      return {
        templates: subjectConfig?.templates || [],
        additionalSubjects: subjectConfig?.additionalSubjects || []
      };
    }
    const savedCustom = subjectConfig?.classCustomizations?.[currentClass?.id];
    let templates =
      savedCustom?.templates || currentClass?.subjects || subjectConfig?.templates || [];
    if (!templates.some((s) => s.name === 'ពិជគណិត')) {
      templates = initialSubjectTemplates;
    }
    const additional =
      savedCustom?.additionalSubjects ||
      currentClass?.additionalSubjects ||
      subjectConfig?.additionalSubjects ||
      [];
    return { templates, additionalSubjects: additional };
  }, [isAllClasses, currentClass, subjectConfig]);

  const activeSubjects = useMemo(() => {
    const activeTemplates = (classConfig.templates || []).filter((s) => s.isSelected);
    const activeAdditional = (classConfig.additionalSubjects || []).filter((s) => s.isSelected);
    const combined = [...activeTemplates, ...activeAdditional];
    return combined.length > 0 ? combined : defaultReportSubjects;
  }, [classConfig, defaultReportSubjects]);

  // Group consecutive subjects by their major category (ភាសាខ្មែរ, គណិតវិទ្យា, វិទ្យាសាស្ត្រ, សិក្សាសង្គម)
  // ករណីពិសេស: ប្រសិនបើក្រុមណាមួយជ្រើសរើសតែ១មុខ (count === 1) មិនចាំបាច់បង្ហាញក្រុមនៅខាងលើទេ
  // គឺបង្ហាញត្រង់ឡើងទៅលើតែមួយ (rowSpan=2) ដូចកន្លែងពិន្ទុសរុប
  const headerStructure = useMemo(() => {
    const rawItems = [];
    let currentGroup = null;

    activeSubjects.forEach((sub) => {
      const gName = sub.group || '';
      const sName = sub.name || '';

      // Determine major subject category
      let groupCategory = '';
      if (
        gName === 'ភាសាខ្មែរ' ||
        sub.groupId === 'khmer' ||
        sName.includes('ស្តាប់') ||
        sName.includes('ស្ដាប់') ||
        sName.includes('សរសេរ') ||
        sName.includes('អាន') ||
        sName.includes('និយាយ') ||
        sName.includes('មេស្សូត្រ') ||
        sName.includes('មេសូត្រ') ||
        sName.includes('អក្សរផ្ចង់') ||
        sName.includes('តែង')
      ) {
        groupCategory = 'ភាសាខ្មែរ';
      } else if (
        gName === 'គណិតវិទ្យា' ||
        sub.groupId === 'math' ||
        sName.includes('គណិត') ||
        sName.includes('ចំនួន') ||
        sName.includes('រង្វាស់') ||
        sName.includes('ធរណី') ||
        sName.includes('ស្ថិតិ') ||
        sName.includes('ស្តិតិ') ||
        sName.includes('ពិជគណិត') ||
        sName.includes('នព្វន្ធ') ||
        sName.includes('ចំណោទ')
      ) {
        groupCategory = 'គណិតវិទ្យា';
      } else if (
        gName === 'វិទ្យាសាស្ត្រ' ||
        sub.groupId === 'science' ||
        sName.includes('វិទ្យាសាស្ត្រ') ||
        sName.includes('វិទ្យាសាស្រ្ត') ||
        sName.includes('បរិស្ថាន')
      ) {
        groupCategory = 'វិទ្យាសាស្ត្រ';
      } else if (
        !sName.includes('អនាម័យ') &&
        !sName.includes('សុខភាព') &&
        (gName === 'សិក្សាសង្គម' ||
         sub.groupId === 'social' ||
         sName.includes('សីលធម៌') ||
         sName.includes('ភូមិ') ||
         sName.includes('ប្រវត្តិ') ||
         sName.includes('សំលៀក') ||
         sName.includes('សង្គម'))
      ) {
        groupCategory = 'សិក្សាសង្គម';
      }

      if (groupCategory) {
        if (currentGroup && currentGroup.name === groupCategory) {
          currentGroup.count += 1;
          currentGroup.subjects.push(sub);
        } else {
          if (currentGroup) rawItems.push(currentGroup);
          currentGroup = { type: 'group', name: groupCategory, count: 1, subjects: [sub] };
        }
      } else {
        if (currentGroup) {
          rawItems.push(currentGroup);
          currentGroup = null;
        }
        // Standalone subject: single item, rowSpan=2
        rawItems.push({ type: 'single', subject: sub });
      }
    });

    if (currentGroup) {
      rawItems.push(currentGroup);
    }

    // ករណីពិសេស: ប្រសិនបើក្រុមណាមួយមានតែ ១ មុខវិជ្ជា (count === 1) បម្លែងទៅជា single (rowSpan=2 ត្រង់ទៅលើ) មិនបាច់បង្ហាញក្រុមទេ
    const finalItems = [];
    rawItems.forEach((item) => {
      if (item.type === 'group' && item.count === 1) {
        finalItems.push({ type: 'single', subject: item.subjects[0] });
      } else {
        finalItems.push(item);
      }
    });

    return finalItems;
  }, [activeSubjects]);

  const hasAnyGroupHeaders = useMemo(() => {
    return showSubjectGroups && headerStructure.some((item) => item.type === 'group');
  }, [showSubjectGroups, headerStructure]);

  const getStudentScoreOrNull = useCallback((student, subject) => {
    if (!student || !subject) return null;

    // Resolve period-specific score map if available on student record, else fall back to student.scores
    const semesterScoreBucket =
      student.semesterScores?.[selectedSemester] ||
      student.semesterScores?.[`semester${selectedSemester}`] ||
      student.semesterScores?.[`ឆមាសទី${selectedSemester}`] ||
      student.semesterScores?.[`ឆមាសទី ${toKhmerNum(selectedSemester)}`];
    const annualScoreBucket =
      student.annualScores?.[effectiveAcademicYear] ||
      student.yearlyScores?.[effectiveAcademicYear];
    const monthlyScoreBucket = student.monthlyScores?.[selectedMonth];

    const resolveScoreFromBucket = (scoreMap) => {
      if (!scoreMap) return null;
      if (Object.prototype.hasOwnProperty.call(scoreMap, subject.id)) {
        const v = scoreMap[subject.id];
        if (v !== null && v !== undefined && v !== '') {
          const n = Number(v);
          if (!Number.isNaN(n)) return n;
        }
        return null;
      }
      if (Object.prototype.hasOwnProperty.call(scoreMap, subject.name)) {
        const v = scoreMap[subject.name];
        if (v !== null && v !== undefined && v !== '') {
          const n = Number(v);
          if (!Number.isNaN(n)) return n;
        }
        return null;
      }
      const max = Number(subject.maxScore) || 10;
      const sName = (subject.name || '').toLowerCase();
      const sGroup = (subject.group || '').toLowerCase();
      if ((subject.groupId === 'khmer' || sGroup.includes('ខ្មែរ')) && scoreMap.khmer !== undefined && scoreMap.khmer !== null && scoreMap.khmer !== '') {
        const base = Number(scoreMap.khmer) || 0;
        return Math.min(max, Math.round((base / 50) * max));
      }
      if ((subject.groupId === 'math' || sGroup.includes('គណិត')) && scoreMap.math !== undefined && scoreMap.math !== null && scoreMap.math !== '') {
        const base = Number(scoreMap.math) || 0;
        return Math.min(max, Math.round((base / 50) * max));
      }
      if ((subject.groupId === 'science' || sGroup.includes('វិទ្យា')) && scoreMap.science !== undefined && scoreMap.science !== null && scoreMap.science !== '') {
        const base = Number(scoreMap.science) || 0;
        return Math.min(max, Math.round((base / 50) * max));
      }
      if ((subject.groupId === 'social' || sGroup.includes('សង្គម') || sName.includes('សីលធម៌') || sName.includes('ភូមិ') || sName.includes('ប្រវត្តិ')) && scoreMap.social !== undefined && scoreMap.social !== null && scoreMap.social !== '') {
        const base = Number(scoreMap.social) || 0;
        return Math.min(max, Math.round((base / 50) * max));
      }
      if (
        (subject.groupId === 'pe' ||
          subject.groupId === 'art' ||
          subject.groupId === 'health' ||
          subject.groupId === 'foreign-lang' ||
          subject.groupId === 'life-skills' ||
          sGroup.includes('សិល្ប') ||
          sName.includes('គេហវិទ្យា') ||
          sName.includes('កីឡា') ||
          sName.includes('សុខភាព') ||
          sName.includes('ភាសា') ||
          sName.includes('បំណិន')) &&
        scoreMap.peArts !== undefined &&
        scoreMap.peArts !== null &&
        scoreMap.peArts !== ''
      ) {
        const base = Number(scoreMap.peArts) || 0;
        return Math.min(max, Math.round((base / 50) * max));
      }
      return null;
    };

    const averageBuckets = (buckets) => {
      const vals = buckets.map(resolveScoreFromBucket).filter((v) => v !== null);
      if (vals.length === 0) return null;
      return Number((vals.reduce((sum, v) => sum + v, 0) / vals.length).toFixed(2));
    };

    const hasAnyMonthlyScores = Boolean(student.monthlyScores && Object.keys(student.monthlyScores).length > 0);

    if (periodFilterType === 'semester') {
      const explicit = resolveScoreFromBucket(semesterScoreBucket);
      if (explicit !== null) return explicit;
      const semMonths = selectedSemester === '2'
        ? ['មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា']
        : ['តុលា', 'វិច្ឆិកា', 'ធ្នូ', 'មករា', 'កុម្ភៈ', 'មីនា'];
      const semBuckets = semMonths.map((m) => student.monthlyScores?.[m]).filter(Boolean);
      const averaged = averageBuckets(semBuckets);
      if (averaged !== null) return averaged;
      if (hasAnyMonthlyScores) return null;
    } else if (periodFilterType === 'annual') {
      const explicit = resolveScoreFromBucket(annualScoreBucket);
      if (explicit !== null) return explicit;
      const allMonthlyBuckets = student.monthlyScores ? Object.values(student.monthlyScores).filter(Boolean) : [];
      const averaged = averageBuckets(allMonthlyBuckets);
      if (averaged !== null) return averaged;
      if (hasAnyMonthlyScores) return null;
    } else {
      if (monthlyScoreBucket) {
        const monthlyVal = resolveScoreFromBucket(monthlyScoreBucket);
        if (monthlyVal !== null) return monthlyVal;
      }
      if (hasAnyMonthlyScores) return null;
    }

    return resolveScoreFromBucket(student.scores);
  }, [periodFilterType, selectedMonth, selectedSemester, effectiveAcademicYear]);

  const getStudentScore = useCallback((student, subject) => {
    const val = getStudentScoreOrNull(student, subject);
    return val === null ? 0 : val;
  }, [getStudentScoreOrNull]);

  // Helper to compute ranked students for a specific class
  // Any subject tested by other students in this period counts as 0 for students who missed it.
  // Average formula: ពិន្ទុសរុប ÷ ចំនួនមុខវិជ្ជាដែលប្រលងក្នុងខែនេះ
  const computeRankedStudentsForClass = useCallback((cls) => {
    if (!cls) return [];
    const students = studentList.filter(
      (st) => st.classId === cls.id || st.className === cls.name
    );
    const subjects = getActiveSubjectsForClass(cls);
    const testedSubjects = subjects.filter((sub) =>
      students.some((st) => getStudentScoreOrNull(st, sub) !== null)
    );
    const testedSubjectIds = testedSubjects.map((sub) => sub.id);
    const divisorCount = testedSubjects.length;

    return students
      .map((st) => {
        const rawTotal = testedSubjects.reduce((acc, sub) => {
          const val = getStudentScoreOrNull(st, sub);
          return acc + (val === null ? 0 : val);
        }, 0);
        const total = Number(rawTotal.toFixed(2));
        const avg = divisorCount > 0 ? Number((total / divisorCount).toFixed(2)) : 0;
        const percent = Number((avg * 10).toFixed(2));

        const rubric = getRubricByAverage(avg, subjectConfig?.rubricTable);

        return {
          ...st,
          total,
          divisorCount,
          testedSubjectIds,
          avg,
          percent,
          evaluation: rubric.evaluation,
          gradeColor: rubric.color || '#111827',
          grade: rubric.grade
        };
      })
      .sort((a, b) => b.total - a.total)
      .reduce((acc, st, index) => {
        const prev = acc[index - 1];
        const rank =
          index > 0 && prev && Math.abs(st.total - prev.total) <= 0.0001
            ? prev.rank
            : index + 1;
        acc.push({ ...st, rank });
        return acc;
      }, []);
  }, [studentList, getActiveSubjectsForClass, subjectConfig, getStudentScoreOrNull]);

  // Compute ranks for current class
  const rankedStudents = useMemo(() => {
    return computeRankedStudentsForClass(currentClass);
  }, [computeRankedStudentsForClass, currentClass]);

  // Paginate monthly grade report into A4 Landscape pages (dynamically adapts to user's chosen tableRowHeight, tableHeaderHeight, and subject groups header)
  // When 'all' is selected: generates a separate, complete table for each class individually!
  const gradeReportPages = useMemo(() => {
    const groupOffset = hasAnyGroupHeaders ? 26 : 0;
    const effectiveHeaderHeight = tableHeaderHeight + groupOffset;

    // Available vertical space for student rows on a single page with stats & signatures
    const singlePageUsable = Math.max(120, 505 - effectiveHeaderHeight);
    const singlePageLimit = Math.max(6, Math.floor(singlePageUsable / tableRowHeight));

    // Space on Page 1 (multi-page: no stats/sigs)
    const firstPageUsable = Math.max(150, 659 - effectiveHeaderHeight);
    const firstPageLimit = Math.max(10, Math.floor(firstPageUsable / tableRowHeight));

    // Space on final page (with stats/signatures, NO header, NO table thead)
    const lastPageLimit = Math.max(8, Math.floor(583 / tableRowHeight));

    // Middle page limit
    const middlePageLimit = Math.max(15, Math.floor(739 / tableRowHeight));

    const allPages = [];

    targetClasses.forEach((cls, classIdx) => {
      const clsRanked = computeRankedStudentsForClass(cls);
      const total = clsRanked.length;
      const subjects = getActiveSubjectsForClass(cls);

      // If class has no students, create 1 empty page template
      if (total === 0) {
        allPages.push({
          classInfo: cls,
          activeSubjects: subjects,
          students: [],
          classRankedStudents: [],
          pageNumber: 1,
          totalPages: 1,
          isFirst: true,
          isLast: true,
          startIndex: 0,
          classIndex: classIdx
        });
        return;
      }

      // If class fits on 1 page:
      if (total <= singlePageLimit) {
        allPages.push({
          classInfo: cls,
          activeSubjects: subjects,
          students: clsRanked,
          classRankedStudents: clsRanked,
          pageNumber: 1,
          totalPages: 1,
          isFirst: true,
          isLast: true,
          startIndex: 0,
          classIndex: classIdx
        });
        return;
      }

      // Multi-page for this class:
      let numPages = 2;
      if (total > firstPageLimit + lastPageLimit) {
        numPages = 2 + Math.ceil((total - (firstPageLimit + lastPageLimit)) / middlePageLimit);
      }

      let start = 0;
      for (let p = 1; p <= numPages; p++) {
        const isFirst = p === 1;
        const isLast = p === numPages;
        let pageSize;

        if (isLast) {
          pageSize = total - start;
        } else if (isFirst) {
          pageSize = Math.min(firstPageLimit, total - (numPages > 1 ? 1 : 0));
        } else {
          const remainingStudents = total - start;
          const remainingPages = numPages - p + 1;
          pageSize = Math.min(middlePageLimit, Math.ceil((remainingStudents - Math.floor(lastPageLimit / 2)) / (remainingPages - 1)));
        }

        allPages.push({
          classInfo: cls,
          activeSubjects: subjects,
          students: clsRanked.slice(start, start + pageSize),
          classRankedStudents: clsRanked,
          pageNumber: p,
          totalPages: numPages,
          isFirst,
          isLast,
          startIndex: start,
          classIndex: classIdx
        });
        start += pageSize;
      }
    });

    return allPages;
  }, [targetClasses, computeRankedStudentsForClass, getActiveSubjectsForClass, tableRowHeight, tableHeaderHeight, hasAnyGroupHeaders]);

  // Students for 2-column grade report (can sort by original roll order or by rank)
  // Students for 2-column grade report (can sort by name or roll number)
  const grade2ColStudents = useMemo(() => {
    let list = classStudents.map((st) => {
      const scored = rankedStudents.find((r) => r.id === st.id);
      return scored
        ? { ...scored }
        : {
            ...st,
            total: 0,
            avg: 0,
            rank: '-',
            evaluation: 'ខ្សោយ',
            grade: 'F'
          };
    });

    if (twoColSortBy === 'name') {
      list.sort((a, b) => (a.nameKh || '').localeCompare(b.nameKh || '', 'km'));
    } else if (twoColSortBy === 'rank') {
      list.sort((a, b) => {
        const rA = typeof a.rank === 'number' ? a.rank : 9999;
        const rB = typeof b.rank === 'number' ? b.rank : 9999;
        return rA - rB;
      });
    }
    // 'roll': Keep original class list order

    return list.map((st, i) => ({ ...st, displayIndex: i + 1 }));
  }, [classStudents, rankedStudents, twoColSortBy]);

  // Paginate 2-column grade report into A4 Portrait pages
  // When 'all' is selected: generates a separate, complete 2-column table for each class individually!
  const grade2ColPages = useMemo(() => {
    const perPageLimit = 56;
    const allPages = [];

    targetClasses.forEach((cls, classIdx) => {
      const clsRanked = computeRankedStudentsForClass(cls);
      const clsRawStudents = studentList.filter((st) => st.classId === cls.id || st.className === cls.name);

      let clsStudents = clsRawStudents.map((st) => {
        const scored = clsRanked.find((r) => r.id === st.id);
        return scored
          ? { ...scored }
          : { ...st, total: 0, avg: 0, rank: '-', evaluation: 'ខ្សោយ', grade: 'F' };
      });

      if (twoColSortBy === 'name') {
        clsStudents.sort((a, b) => (a.nameKh || '').localeCompare(b.nameKh || '', 'km'));
      } else if (twoColSortBy === 'rank') {
        clsStudents = clsRanked.map((st) => ({ ...st }));
      }
      // 'roll': Keep original class order

      clsStudents = clsStudents.map((st, i) => ({ ...st, displayIndex: i + 1 }));

      const total = clsStudents.length;
      if (total <= perPageLimit) {
        allPages.push({
          classInfo: cls,
          students: clsStudents,
          classStudents: clsStudents,
          pageNumber: 1,
          totalPages: 1,
          isFirst: true,
          isLast: true,
          startIndex: 0,
          classIndex: classIdx
        });
      } else {
        const pages = [];
        let currStart = 0;
        while (currStart < total) {
          const slice = clsStudents.slice(currStart, currStart + perPageLimit);
          pages.push({
            classInfo: cls,
            students: slice,
            classStudents: clsStudents,
            pageNumber: pages.length + 1,
            startIndex: currStart,
            classIndex: classIdx
          });
          currStart += perPageLimit;
        }
        allPages.push(...pages.map((p, idx) => ({
          ...p,
          totalPages: pages.length,
          isFirst: idx === 0,
          isLast: idx === pages.length - 1
        })));
      }
    });

    return allPages;
  }, [targetClasses, studentList, computeRankedStudentsForClass, twoColSortBy]);

  // Paginate Book Borrowing List (បញ្ជីសិស្សខ្ចីសៀវភៅ) into A4 Portrait pages per class
  const bookBorrowingPages = useMemo(() => {
    const headerReserve = 165;
    const theadHeight = 112;
    const footerReserve = 175;
    const pageHeightPx = 1045; // 297mm minus 20mm vertical padding

    const allPages = [];
    targetClasses.forEach((cls, classIdx) => {
      const clsRowH = getEffectiveSetting(
        cls.id,
        'sms_book_borrowing_row_height_v2',
        bookBorrowingRowHeight,
        (v) => parseIntClamped(v, 20, 60, 40)
      );
      const singlePageLimit = Math.max(8, Math.floor((pageHeightPx - headerReserve - theadHeight - footerReserve) / clsRowH));
      const firstPageLimit = Math.max(10, Math.floor((pageHeightPx - headerReserve - theadHeight) / clsRowH));
      const middlePageLimit = Math.max(12, Math.floor((pageHeightPx - theadHeight - 16) / clsRowH));
      const lastPageLimit = Math.max(8, Math.floor((pageHeightPx - theadHeight - footerReserve - 16) / clsRowH));
      const clsStudents = studentList
        .filter((st) => st.classId === cls.id || st.className === cls.name)
        .sort((a, b) => (a.nameKh || '').localeCompare(b.nameKh || '', 'km'));
      const total = clsStudents.length;

      if (total <= singlePageLimit) {
        allPages.push({
          classInfo: cls,
          rows: clsStudents,
          classStudents: clsStudents,
          pageNumber: 1,
          totalPages: 1,
          isFirst: true,
          isLast: true,
          startIndex: 0,
          classIndex: classIdx
        });
        return;
      }

      let numPages = 2;
      if (total > firstPageLimit + lastPageLimit) {
        numPages = 2 + Math.ceil((total - (firstPageLimit + lastPageLimit)) / middlePageLimit);
      }
      let start = 0;
      for (let p = 1; p <= numPages; p++) {
        const isFirst = p === 1;
        const isLast = p === numPages;
        let pageSize;
        if (isLast) {
          pageSize = total - start;
        } else if (isFirst) {
          pageSize = Math.min(firstPageLimit, total - 1);
        } else {
          const remaining = total - start;
          const remainingPages = numPages - p + 1;
          pageSize = Math.min(middlePageLimit, Math.ceil((remaining - Math.floor(lastPageLimit / 2)) / (remainingPages - 1)));
        }
        const slice = clsStudents.slice(start, start + pageSize);
        allPages.push({
          classInfo: cls,
          rows: slice,
          classStudents: clsStudents,
          pageNumber: p,
          totalPages: numPages,
          isFirst,
          isLast,
          startIndex: start,
          classIndex: classIdx
        });
        start += pageSize;
      }
    });
    return allPages;
  }, [targetClasses, studentList, bookBorrowingRowHeight]);

  // Paginate Classroom Inventory List (បញ្ជីសារពើភ័ណ្ឌ) into A4 Portrait pages per class
  const inventoryPages = useMemo(() => {
    const headerReserve = 165;
    const theadHeight = 36;
    const footerReserve = 175;
    const pageHeightPx = 1045;

    const allPages = [];
    targetClasses.forEach((cls, classIdx) => {
      const clsInvH = getEffectiveSetting(
        cls?.id,
        'sms_inventory_row_height',
        inventoryRowHeight,
        (v) => parseIntClamped(v, 22, 50, 32)
      );
      const singlePageLimit = Math.max(8, Math.floor((pageHeightPx - headerReserve - theadHeight - footerReserve) / clsInvH));
      const firstPageLimit = Math.max(10, Math.floor((pageHeightPx - headerReserve - theadHeight) / clsInvH));
      const middlePageLimit = Math.max(12, Math.floor((pageHeightPx - theadHeight - 16) / clsInvH));
      const lastPageLimit = Math.max(8, Math.floor((pageHeightPx - theadHeight - footerReserve - 16) / clsInvH));
      const clsRows = getInventoryRows(cls?.id);
      const total = clsRows.length;
      const filledCount = clsRows.filter((r) => r.name?.trim() || r.qty?.trim() || r.note?.trim()).length;
      const rowIndices = Array.from({ length: total }, (_, i) => i);

      if (total <= singlePageLimit) {
        allPages.push({
          classInfo: cls,
          rows: clsRows,
          rowIndices,
          totalItems: filledCount > 0 ? filledCount : total,
          totalRows: total,
          pageNumber: 1,
          totalPages: 1,
          isFirst: true,
          isLast: true,
          classIndex: classIdx
        });
        return;
      }

      let numPages = 2;
      if (total > firstPageLimit + lastPageLimit) {
        numPages = 2 + Math.ceil((total - (firstPageLimit + lastPageLimit)) / middlePageLimit);
      }
      let start = 0;
      for (let p = 1; p <= numPages; p++) {
        const isFirst = p === 1;
        const isLast = p === numPages;
        let pageSize;
        if (isLast) pageSize = total - start;
        else if (isFirst) pageSize = Math.min(firstPageLimit, total - 1);
        else {
          const remaining = total - start;
          const remainingPages = numPages - p + 1;
          pageSize = Math.min(middlePageLimit, Math.ceil((remaining - Math.floor(lastPageLimit / 2)) / (remainingPages - 1)));
        }
        allPages.push({
          classInfo: cls,
          rows: clsRows,
          rowIndices: rowIndices.slice(start, start + pageSize),
          totalItems: filledCount > 0 ? filledCount : total,
          totalRows: total,
          pageNumber: p,
          totalPages: numPages,
          isFirst,
          isLast,
          classIndex: classIdx
        });
        start += pageSize;
      }
    });
    return allPages;
  }, [targetClasses, getInventoryRows, inventoryRowHeight]);

  // Committee Structure sheets per class (auto-populates roles from class roster, editable)
  const committeeSheets = useMemo(() => {
    return targetClasses.map((cls) => {
      const clsRanked = computeRankedStudentsForClass(cls);
      const clsRoster =
        clsRanked.length > 0
          ? clsRanked
          : studentList.filter((st) => st.classId === cls.id || st.className === cls.name);
      const saved = committeeByClass[cls?.id || 'default'] || {};

      const defaultAdvisor = cleanPersonName(cls?.homeroomTeacher || 'ផាត សីម៉ា');
      const defaultChair = clsRoster[0]?.nameKh || '';
      const defaultVice1 = clsRoster[1]?.nameKh || '';
      const defaultVice2 = clsRoster[2]?.nameKh || '';

      const pool = clsRoster.slice(3);
      const branches = Array.from({ length: 6 }, (_, branchIdx) => {
        const autoCount = pool.length > branchIdx
          ? Math.floor((pool.length - 1 - branchIdx) / 6) + 1
          : 0;
        const countKey = `b_${branchIdx}_count`;
        const branchLen = typeof saved[countKey] === 'number'
          ? Math.max(0, saved[countKey])
          : autoCount;

        const members = Array.from({ length: branchLen }, (_, memberIdx) => {
          const overrideKey = `b_${branchIdx}_${memberIdx}`;
          if (saved[overrideKey] !== undefined) return saved[overrideKey];
          const studentIdx = memberIdx * 6 + branchIdx;
          const baseName = pool[studentIdx]?.nameKh || '';
          if (!baseName) return '';
          if (memberIdx === 0) return `${baseName} (ប្រធាន)`;
          if (memberIdx === 1) return `${baseName} (អនុ.)`;
          return baseName;
        });
        return {
          title: `អនុសាខាទី ${toKhmerNum(branchIdx + 1)}`,
          members
        };
      });

      return {
        classInfo: cls,
        roster: clsRoster,
        advisor: saved.advisor !== undefined ? saved.advisor : defaultAdvisor,
        chair: saved.chair !== undefined ? saved.chair : defaultChair,
        vice1: saved.vice1 !== undefined ? saved.vice1 : defaultVice1,
        vice2: saved.vice2 !== undefined ? saved.vice2 : defaultVice2,
        branches
      };
    });
  }, [targetClasses, computeRankedStudentsForClass, studentList, committeeByClass]);

  // Classroom Management Committee sheets per class (គ.គ.ថ: ទីប្រឹក្សា <-> ប្រធាន គ.គ.ថ -> អនុប្រធានទី១,២ -> សមាជិក ៤ នាក់)
  const classMgmtSheets = useMemo(() => {
    return targetClasses.map((cls) => {
      const defaultRoles = [
        { key: 'advisor', role: 'ទីប្រឹក្សា', defaultName: cleanPersonName(cls?.homeroomTeacher || 'ផាត សីម៉ា'), defaultDuty: 'ប្រឹក្សាយោបល់ និងគាំទ្រដល់ដំណើរការគ្រប់គ្រងថ្នាក់រៀន' },
        { key: 'president', role: 'ប្រធាន គ.គ.ថ', defaultName: 'អ្នកស្រី សេង សុភី', defaultDuty: 'ទទួលខុសត្រូវរួមប្រតិបត្តិការក្នុងដំណើរការគ្រប់គ្រងថ្នាក់រៀន' },
        { key: 'vice1', role: 'អនុប្រធានទី១', defaultName: 'អ្នកស្រី ជា សំរិទ្ធ', defaultDuty: 'ទទួលខុសត្រូវការធ្វើផែនការ និងថវិការបស់ថ្នាក់រៀន' },
        { key: 'vice2', role: 'អនុប្រធានទី២', defaultName: 'អ្នកស្រី ស៊ី សុផល', defaultDuty: 'ទទួលខុសត្រូវហេដ្ឋារចនាសម្ព័ន្ធ និងបរិស្ថានសិក្សា ក្នុងថ្នាក់រៀន' },
        { key: 'member1', role: 'សមាជិក', defaultName: 'លោក សាំ សា', defaultDuty: 'ទទួលខុសត្រូវការធ្វើតេស្តសិស្សក្នុងថ្នាក់រៀន' },
        { key: 'member2', role: 'សមាជិក', defaultName: 'អ្នកស្រី ធី យុត', defaultDuty: 'ទទួលខុសត្រូវកិច្ចសហការ និងកៀរគរជំនួយ របស់មាតាបិតា សហគមន៍' },
        { key: 'member3', role: 'សមាជិក', defaultName: 'អ្នកស្រី ហម ហាង', defaultDuty: 'ទទួលខុសត្រូវសកម្មភាពរបស់ក្រុមប្រឹក្សាកុមារ ក្នុងថ្នាក់រៀន' },
        { key: 'member4', role: 'សមាជិក', defaultName: 'លោក ហឿន មឿន', defaultDuty: 'ទទួលខុសត្រូវគណនេយ្យភាព និងការផ្សព្វផ្សាយ ទិន្នន័យរបស់ថ្នាក់រៀន' }
      ];

      const normStaffName = (nm) =>
        String(nm || '')
          .replace(/^(លោកគ្រូ|អ្នកគ្រូ|លោកស្រី|លោក)\s*/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();

      const findStaffPhoto = (nameVal, allowAssignedClass = false) => {
        const targetNorm = normStaffName(nameVal);
        if (targetNorm) {
          const matchedByName = (staffList || []).find(
            (s) => s?.photo && normStaffName(s.nameKh) === targetNorm
          );
          if (matchedByName) return matchedByName.photo;
        }
        if (allowAssignedClass && cls) {
          const clsNameNorm = String(cls.name || '').replace(/\s+/g, '').trim().toLowerCase();
          const matchedByClass = (staffList || []).find(
            (s) =>
              s?.photo &&
              s.assignedClass &&
              (s.assignedClass === cls.id ||
                String(s.assignedClass).replace(/\s+/g, '').trim().toLowerCase() === clsNameNorm)
          );
          if (matchedByClass) return matchedByClass.photo;
        }
        return '';
      };

      const clsRoster = studentList.filter((st) => st.classId === cls.id || st.className === cls.name);
      const saved = classMgmtCommitteeByClass[cls?.id || 'default'] || {};
      const entries = {};
      defaultRoles.forEach((item) => {
        const resolvedName = saved[item.key] !== undefined ? saved[item.key] : item.defaultName;
        const staffPhoto = findStaffPhoto(resolvedName, item.key === 'advisor');
        entries[item.key] = {
          role: item.role,
          name: resolvedName,
          duty: saved[`${item.key}_duty`] !== undefined ? saved[`${item.key}_duty`] : item.defaultDuty,
          photo: saved[`${item.key}_photo`] || staffPhoto || ''
        };
      });

      const parentNames = Array.from(
        new Set(
          [
            ...staffList.map((s) => s.nameKh),
            ...clsRoster.flatMap((st) => [st.fatherName, st.motherName])
          ].filter(Boolean)
        )
      );

      return {
        classInfo: cls,
        parentNames,
        entries
      };
    });
  }, [targetClasses, studentList, staffList, classMgmtCommitteeByClass]);

  // Age Breakdown Report (របាយការណ៍ចំនួនសិស្សតាមអាយុ: បូកតាមកម្រិតថ្នាក់ជាក់ស្ដែង + បន្ថែមជួរឈរអាយុលើសពី ១២ឆ្នាំ ក្នុងតារាងតែមួយ)
  const BASE_AGE_COLUMNS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const ageReportData = useMemo(() => {
    const khmerDigitsMap = { '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4', '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9' };
    const toAsciiDigits = (s) => String(s || '').replace(/[០-៩]/g, (ch) => khmerDigitsMap[ch] || ch);

    const resolveGradeKey = (clsObj, rawName = '') => {
      const label = String(rawName || clsObj?.name || '');
      if (label.includes('មត្តេយ្យ') || clsObj?.grade === 0) return 0;
      if (typeof clsObj?.grade === 'number' && clsObj.grade >= 0) return clsObj.grade;
      const m = toAsciiDigits(label).match(/\d+/);
      return m ? parseInt(m[0], 10) : null;
    };

    const getGradeLabel = (gradeKey) => {
      if (gradeKey === 0) return 'មត្តេយ្យ';
      return `ថ្នាក់ទី ${toKhmerNum(gradeKey)}`;
    };

    const parseStudentDob = (st) => {
      const dobText = toAsciiDigits(st?.dob || '').trim();
      if (!dobText) return null;
      // YYYY-MM-DD or YYYY/MM/DD
      const ymd = dobText.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
      if (ymd) {
        return {
          year: parseInt(ymd[1], 10),
          month: parseInt(ymd[2], 10),
          day: parseInt(ymd[3], 10)
        };
      }
      // DD/MM/YYYY or DD-MM-YYYY
      const dmy = dobText.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
      if (dmy) {
        return {
          year: parseInt(dmy[3], 10),
          month: parseInt(dmy[2], 10),
          day: parseInt(dmy[1], 10)
        };
      }
      const yearMatch = dobText.match(/(?:19|20)\d{2}/);
      if (yearMatch) {
        return { year: parseInt(yearMatch[0], 10), month: 1, day: 1 };
      }
      return null;
    };

    // Exact age (years & months) as of November 1 of ageReferenceYear (ថ្ងៃទី១ ខែ១១ ឆ្នាំសិក្សាថ្មី)
    const extractStudentAgeDetails = (st) => {
      const dob = parseStudentDob(st);
      if (dob && !isNaN(dob.year)) {
        const refYear = ageReferenceYear;
        const refMonth = 11;
        const refDay = 1;

        let years = refYear - dob.year;
        if (refMonth < dob.month || (refMonth === dob.month && refDay < dob.day)) {
          years -= 1;
        }

        let months = (refYear - dob.year) * 12 + (refMonth - dob.month);
        if (refDay < dob.day) {
          months -= 1;
        }

        return { years, months };
      }
      if (st?.age !== undefined && st?.age !== null && st?.age !== '') {
        const parsedAge = parseInt(toAsciiDigits(st.age), 10);
        if (!isNaN(parsedAge)) return { years: parsedAge, months: parsedAge * 12 };
      }
      return null;
    };

    const sourceStudents = isAllClasses ? studentList : classStudents;

    // Collect actual grade levels present (1 row per grade level: e.g. ១ក + ១ខ -> ថ្នាក់ទី ១)
    const gradeKeySet = new Set();
    if (!isAllClasses) {
      const gKey = resolveGradeKey(currentClass, currentClass?.name);
      if (gKey !== null) gradeKeySet.add(gKey);
    } else {
      classList.forEach((c) => {
        const gKey = resolveGradeKey(c, c.name);
        if (gKey !== null) gradeKeySet.add(gKey);
      });
      sourceStudents.forEach((st) => {
        const clsObj = classList.find((c) => c.id === st.classId || c.name === st.className);
        const gKey = resolveGradeKey(clsObj, st.className);
        if (gKey !== null) gradeKeySet.add(gKey);
      });
    }

    const sortedGradeKeys = Array.from(gradeKeySet).sort((a, b) => a - b);
    const gradeMap = {};
    const month70Map = {};
    sortedGradeKeys.forEach((gKey) => {
      gradeMap[gKey] = {
        key: gKey,
        label: getGradeLabel(gKey),
        ages: {},
        rowTotal: 0,
        rowFemale: 0
      };
      month70Map[gKey] = {
        key: gKey,
        label: getGradeLabel(gKey),
        buckets: {
          under70: { total: 0, female: 0 },
          exact70: { total: 0, female: 0 },
          over70: { total: 0, female: 0 }
        },
        rowTotal: 0,
        rowFemale: 0
      };
    });

    const ageTotals = {};
    BASE_AGE_COLUMNS.forEach((age) => {
      ageTotals[age] = { total: 0, female: 0 };
    });
    const month70Totals = {
      under70: { total: 0, female: 0 },
      exact70: { total: 0, female: 0 },
      over70: { total: 0, female: 0 }
    };
    const underAgeSet = new Set();
    const overAgeSet = new Set();
    let grandTotal = 0;
    let grandFemale = 0;

    sourceStudents.forEach((st) => {
      const clsObj = classList.find((c) => c.id === st.classId || c.name === st.className);
      const gKey = resolveGradeKey(clsObj, st.className);
      if (gKey === null || !gradeMap[gKey]) return;

      const ageDetails = extractStudentAgeDetails(st);
      if (!ageDetails || ageDetails.years < 0) return;
      const age = ageDetails.years;
      const months = ageDetails.months;
      const isFemale = st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស';

      const bucket = gradeMap[gKey];
      if (!bucket.ages[age]) bucket.ages[age] = { total: 0, female: 0 };
      bucket.ages[age].total += 1;
      bucket.rowTotal += 1;
      if (!ageTotals[age]) ageTotals[age] = { total: 0, female: 0 };
      ageTotals[age].total += 1;
      grandTotal += 1;

      const mKey = months < 70 ? 'under70' : (months === 70 ? 'exact70' : 'over70');
      const mRow = month70Map[gKey];
      mRow.buckets[mKey].total += 1;
      mRow.rowTotal += 1;
      month70Totals[mKey].total += 1;

      if (isFemale) {
        bucket.ages[age].female += 1;
        bucket.rowFemale += 1;
        ageTotals[age].female += 1;
        grandFemale += 1;

        mRow.buckets[mKey].female += 1;
        mRow.rowFemale += 1;
        month70Totals[mKey].female += 1;
      }

      if (age < 3) underAgeSet.add(age);
      else if (age > 12) overAgeSet.add(age);
    });

    // Only include age years that actually have students (hide empty ages)
    const activeYears = Object.keys(ageTotals)
      .map((k) => Number(k))
      .filter((age) => !isNaN(age) && (ageTotals[age]?.total || 0) > 0)
      .sort((a, b) => a - b);

    const ageColumns = activeYears.length > 0 ? activeYears : BASE_AGE_COLUMNS;

    // Attach 70-month exact count ('70m') directly into each row's buckets and totals for single-table display
    ageTotals['70m'] = month70Totals.exact70;
    const rowsWith70m = sortedGradeKeys.map((gKey) => {
      const g = gradeMap[gKey];
      return {
        ...g,
        buckets: {
          ...g.ages,
          '70m': month70Map[gKey].buckets.exact70
        }
      };
    });

    return {
      rows: rowsWith70m,
      ageColumns,
      ageTotals,
      month70Rows: sortedGradeKeys.map((gKey) => month70Map[gKey]),
      month70Totals,
      grandTotal,
      grandFemale
    };
  }, [isAllClasses, currentClass, classList, studentList, classStudents, ageReferenceYear]);

  // Grade Mention Breakdown Report (របាយការណ៍ចំនួនសិស្សតាមនិទ្ទេស A..F តាមកម្រិតថ្នាក់ជាក់ស្ដែង)
  const GRADE_MENTION_COLUMNS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const gradeMentionReportData = useMemo(() => {
    const khmerDigitsMap = { '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4', '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9' };
    const toAsciiDigits = (s) => String(s || '').replace(/[០-៩]/g, (ch) => khmerDigitsMap[ch] || ch);

    const resolveGradeKey = (clsObj, rawName = '') => {
      const label = String(rawName || clsObj?.name || '');
      if (label.includes('មត្តេយ្យ') || clsObj?.grade === 0) return 0;
      if (typeof clsObj?.grade === 'number' && clsObj.grade >= 0) return clsObj.grade;
      const m = toAsciiDigits(label).match(/\d+/);
      return m ? parseInt(m[0], 10) : null;
    };

    const getGradeLabel = (gradeKey) => (gradeKey === 0 ? 'មត្តេយ្យ' : `ថ្នាក់ទី ${toKhmerNum(gradeKey)}`);

    const classesToProcess = isAllClasses ? targetClasses : (currentClass ? [currentClass] : []);
    const gradeKeySet = new Set();
    classesToProcess.forEach((c) => {
      const gk = resolveGradeKey(c, c?.name);
      if (gk !== null) gradeKeySet.add(gk);
    });
    const sortedGradeKeys = Array.from(gradeKeySet).sort((a, b) => a - b);

    const gradeMap = {};
    sortedGradeKeys.forEach((gk) => {
      const buckets = {};
      GRADE_MENTION_COLUMNS.forEach((m) => {
        buckets[m] = { total: 0, female: 0 };
      });
      gradeMap[gk] = { key: gk, label: getGradeLabel(gk), buckets, rowTotal: 0, rowFemale: 0 };
    });

    const colTotals = {};
    GRADE_MENTION_COLUMNS.forEach((m) => {
      colTotals[m] = { total: 0, female: 0 };
    });
    let grandTotal = 0;
    let grandFemale = 0;

    classesToProcess.forEach((cls) => {
      const gk = resolveGradeKey(cls, cls?.name);
      if (gk === null || !gradeMap[gk]) return;
      const bucket = gradeMap[gk];
      const ranked = computeRankedStudentsForClass(cls);
      ranked.forEach((st) => {
        let mention = String(st.grade || 'F').trim().toUpperCase();
        if (!GRADE_MENTION_COLUMNS.includes(mention)) mention = 'F';
        const isFemale = st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស';

        bucket.buckets[mention].total += 1;
        bucket.rowTotal += 1;
        colTotals[mention].total += 1;
        grandTotal += 1;

        if (isFemale) {
          bucket.buckets[mention].female += 1;
          bucket.rowFemale += 1;
          colTotals[mention].female += 1;
          grandFemale += 1;
        }
      });
    });

    return {
      rows: sortedGradeKeys.map((gk) => gradeMap[gk]),
      colTotals,
      grandTotal,
      grandFemale
    };
  }, [isAllClasses, targetClasses, currentClass, computeRankedStudentsForClass]);

  // Top 5 students for Honors Roll
  const defaultTop5 = [
    { id: 'BT-2026-001', nameKh: 'ណាត សុខនីត', nameEn: 'NATH SOKNITH', gender: 'ស្រី', rank: 1, avg: 48.5, dob: '2014-04-12', guardianPhone: '012 334 455' },
    { id: 'BT-2026-002', nameKh: 'ជូ ស៊ាងម៉ី', nameEn: 'CHOU SEANGMEY', gender: 'ស្រី', rank: 2, avg: 47.8, dob: '2014-08-20', guardianPhone: '015 667 788' },
    { id: 'BT-2026-003', nameKh: 'ស្រ៊ុន សុមាវត្តី', nameEn: 'SROUN SOMAVATEY', gender: 'ស្រី', rank: 3, avg: 46.4, dob: '2014-11-05', guardianPhone: '098 776 655' },
    { id: 'BT-2026-004', nameKh: 'សុខ ពេជ្របញ្ញា', nameEn: 'SOK PISHPANHA', gender: 'ប្រុស', rank: 4, avg: 45.2, dob: '2014-02-18', guardianPhone: '077 889 900' },
    { id: 'BT-2026-005', nameKh: 'អ៊ូ ចន្ទ្រា', nameEn: 'OUR CHANTHREA', gender: 'ប្រុស', rank: 5, avg: 44.6, dob: '2014-06-30', guardianPhone: '078 112 244' }
  ];

  const top5Students =
    rankedStudents.length >= 5
      ? rankedStudents.slice(0, 5)
      : [...rankedStudents, ...defaultTop5.slice(rankedStudents.length, 5)];

  // Target classes for Honor Roll: when 'all' is selected, 1 separate Top-5 sheet per class
  const honorsTargetClasses = useMemo(() => {
    if (!isAllClasses) {
      return currentClass ? [currentClass] : [];
    }
    const sortClasses = (list) =>
      [...list].sort((a, b) => {
        const gA = a.grade || parseInt(String(a.name || '').match(/\d+/)?.[0] || '99');
        const gB = b.grade || parseInt(String(b.name || '').match(/\d+/)?.[0] || '99');
        if (gA !== gB) return gA - gB;
        return (a.name || '').localeCompare(b.name || '');
      });

    const withStudents = classList.filter((c) =>
      studentList.some((st) => st.classId === c.id || st.className === c.name)
    );
    const knownIds = new Set(classList.map((c) => c.id));
    const knownNames = new Set(classList.map((c) => c.name));
    const extraMap = {};
    studentList.forEach((st) => {
      if (!knownIds.has(st.classId) && !knownNames.has(st.className)) {
        const key = st.className || st.classId || 'ថ្នាក់ផ្សេងៗ';
        if (!extraMap[key]) {
          extraMap[key] = {
            id: st.classId || key,
            name: key,
            room: 'បន្ទប់ទូទៅ',
            homeroomTeacher: schoolInfo?.principal || 'លោកគ្រូ-អ្នកគ្រូ',
            shift: 'ព្រឹក-រសៀល'
          };
        }
      }
    });
    const combined = [...withStudents, ...Object.values(extraMap)];
    if (combined.length > 0) return sortClasses(combined);
    return classList.length > 0 ? sortClasses(classList) : (currentClass ? [currentClass] : []);
  }, [isAllClasses, currentClass, classList, studentList, schoolInfo?.principal]);

  const honorsSheets = useMemo(() => {
    return honorsTargetClasses.map((cls) => {
      const clsRanked = computeRankedStudentsForClass(cls);
      const clsHasScores = clsRanked.some((st) => (st.total || 0) > 0);
      const clsTop5 = clsHasScores
        ? clsRanked.filter((st) => (st.total || 0) > 0).slice(0, 5)
        : [0, 1, 2, 3, 4].map((i) => ({ id: '', nameKh: '', rank: i + 1, total: 0, isEmpty: true }));
      return { classInfo: cls, top5Students: clsTop5 };
    });
  }, [honorsTargetClasses, computeRankedStudentsForClass]);

  // Currently selected student for Single Certificate or Single ID Card
  const currStudent =
    rankedStudents.find((s) => s.id === selectedStudentId) ||
    rankedStudents[0] ||
    defaultTop5[0];

  // Helper to chunk arrays (e.g. 8 ID cards per A4 page sheet)
  const chunkArray = (arr, size) => {
    const res = [];
    for (let i = 0; i < arr.length; i += size) {
      res.push(arr.slice(i, i + size));
    }
    return res;
  };

  const idCardPages = chunkArray(classStudents, 8);

  // Students to render in certificate (single, top 5, or all)
  const certStudents =
    certMode === 'single'
      ? [currStudent]
      : certMode === 'top5'
      ? (rankedStudents.slice(0, 5).length > 0 ? rankedStudents.slice(0, 5) : defaultTop5)
      : (rankedStudents.length > 0 ? rankedStudents : defaultTop5);

  // Students to render in tracking book (single or all)
  const trackingBookStudents = useMemo(() => {
    if (trackingBookMode === 'single') {
      return [currStudent];
    }
    return rankedStudents.length > 0 ? rankedStudents : classStudents;
  }, [trackingBookMode, currStudent, rankedStudents, classStudents]);

  const transcriptStudents = useMemo(() => {
    if (transcriptMode === 'single') {
      return [currStudent];
    }
    return rankedStudents.length > 0 ? rankedStudents : classStudents;
  }, [transcriptMode, currStudent, rankedStudents, classStudents]);

  // Evaluates subject score and grade for Tracking Book & Transcript tables
  // Any subject tested by other students in this period shows 0 (and grade F) when missed.
  const getSubjectScoreAndGrade = (student, subject) => {
    if (!student || !subject) return { scoreText: '-', grade: '-', gradeColor: '#64748b' };
    const raw = getStudentScoreOrNull(student, subject);
    const isClassTested =
      Array.isArray(student.testedSubjectIds) && student.testedSubjectIds.includes(subject.id);
    if (raw === null && !isClassTested) {
      return { scoreText: '-', grade: '-', gradeColor: '#64748b' };
    }
    const score = raw === null ? 0 : raw;
    const max = Number(subject.maxScore) || 10;
    const valOn10 = max > 0 ? (score / max) * 10 : score;
    const rubric = getRubricByAverage(valOn10, subjectConfig?.rubricTable);
    const grade = rubric.grade;
    const gradeColor = rubric.color;
    const formattedScore = score % 1 === 0 ? score : Number(score.toFixed(1));
    return { scoreText: formattedScore, grade, gradeColor };
  };

  // Evaluates which column (ល្អ, ល្អបង្គួរ, មធ្យម, ខ្សោយ) receives checkmark ✓ for Tracking Book
  const getGradeColumnForSubject = (student, subject) => {
    if (!student || !subject) return '';
    const raw = getStudentScoreOrNull(student, subject);
    const isClassTested =
      Array.isArray(student.testedSubjectIds) && student.testedSubjectIds.includes(subject.id);
    if (raw === null && !isClassTested) return '';
    const score = raw === null ? 0 : raw;
    const max = Number(subject.maxScore) || 10;
    const val = max > 10 ? (score / max) * 10 : score;
    if (val >= 8.0) return 'excellent';     // ល្អ (8-10)
    if (val >= 6.5) return 'very_good';     // ល្អបង្គួរ (6.5-7.99)
    if (val >= 5.0) return 'medium';        // មធ្យម (5-6.49)
    return 'weak';                          // ខ្សោយ (0-4.99)
  };

  const months = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];

  // Handle student photo upload
  const handlePhotoUpload = (studentKey, e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCustomPhotos((prev) => ({
          ...prev,
          [studentKey]: event.target.result
        }));
        showToast('បានបញ្ចូលរូបថតសិស្សដោយជោគជ័យ!');
      };
      reader.readAsDataURL(file);
    }
  };

  // =========================================================================
  // MONTHLY ATTENDANCE MATRIX (31-DAY A4 LANDSCAPE) HELPERS & LOGIC
  // =========================================================================
  const KHMER_DAY_ABBR = ['អា', 'ច', 'អ', 'ព', 'ព្រ', 'សុ', 'ស'];

  // Official Annual Fixed Cambodian Public Holidays (Solar Calendar)
  const ANNUAL_CAMBODIA_HOLIDAYS = {
    '0-1': 'ទិវាចូលឆ្នាំសកល',
    '0-7': 'ទិវាជ័យជម្នះលើរបបប្រល័យពូជសាសន៍',
    '2-8': 'ទិវាអន្តរជាតិនារី',
    '3-14': 'ពិធីបុណ្យចូលឆ្នាំថ្មីប្រពៃណីជាតិ',
    '3-15': 'ពិធីបុណ្យចូលឆ្នាំថ្មីប្រពៃណីជាតិ',
    '3-16': 'ពិធីបុណ្យចូលឆ្នាំថ្មីប្រពៃណីជាតិ',
    '4-1': 'ទិវាពលកម្មអន្តរជាតិ',
    '4-14': 'ព្រះរាជពិធីបុណ្យចម្រើនព្រះជន្ម ព្រះមហាក្សត្រ',
    '5-18': 'ព្រះរាជពិធីបុណ្យចម្រើនព្រះជន្ម សម្តេចម៉ែ',
    '8-24': 'ទិវាប្រកាសរដ្ឋធម្មនុញ្ញ',
    '9-15': 'ទិវាគោរពព្រះវិញ្ញាណក្ខន្ធ ព្រះបរមរតនកោដ្ឋ',
    '9-29': 'ព្រះរាជពិធីគ្រងព្រះបរមរាជសម្បត្តិ',
    '10-9': 'ពិធីបុណ្យឯករាជ្យជាតិ',
    '11-29': 'ទិវាសន្តិភាពនៅកម្ពុជា'
  };

  // Year-Specific Cambodian Public Holidays according to Royal Government Sub-Decrees
  // (covering Lunar holidays: Pchum Ben, Water Festival, Visak Bochea, Royal Ploughing Ceremony, Meak Bochea)
  const OFFICIAL_CAMBODIAN_HOLIDAYS_BY_YEAR = {
    2024: {
      '1-24': 'ពិធីបុណ្យមាឃបូជា',
      '3-13': 'ពិធីបុណ្យចូលឆ្នាំថ្មីប្រពៃណីជាតិ',
      '4-22': 'ពិធីបុណ្យវិសាខបូជា',
      '4-26': 'ព្រះរាជពិធីច្រត់ព្រះនង្គ័ល',
      '8-24': 'ទិវាប្រកាសរដ្ឋធម្មនុញ្ញ',
      '9-1': 'ពិធីបុណ្យភ្ជុំបិណ្ឌ',
      '9-2': 'ពិធីបុណ្យភ្ជុំបិណ្ឌ',
      '9-3': 'ពិធីបុណ្យភ្ជុំបិណ្ឌ',
      '10-14': 'ព្រះរាជពិធីបុណ្យអុំទូក',
      '10-15': 'ព្រះរាជពិធីបុណ្យអុំទូក',
      '10-16': 'ព្រះរាជពិធីបុណ្យអុំទូក'
    },
    2025: {
      '1-12': 'ពិធីបុណ្យមាឃបូជា',
      '4-11': 'ពិធីបុណ្យវិសាខបូជា',
      '4-15': 'ព្រះរាជពិធីច្រត់ព្រះនង្គ័ល',
      '8-21': 'ពិធីបុណ្យភ្ជុំបិណ្ឌ',
      '8-22': 'ពិធីបុណ្យភ្ជុំបិណ្ឌ',
      '8-23': 'ពិធីបុណ្យភ្ជុំបិណ្ឌ',
      '8-24': 'ទិវាប្រកាសរដ្ឋធម្មនុញ្ញ',
      '10-4': 'ព្រះរាជពិធីបុណ្យអុំទូក',
      '10-5': 'ព្រះរាជពិធីបុណ្យអុំទូក',
      '10-6': 'ព្រះរាជពិធីបុណ្យអុំទូក'
    },
    2026: {
      '4-1': 'ទិវាពលកម្មអន្តរជាតិ និងវិសាខបូជា',
      '4-5': 'ព្រះរាជពិធីច្រត់ព្រះនង្គ័ល',
      '8-24': 'ទិវាប្រកាសរដ្ឋធម្មនុញ្ញ',
      '9-10': 'ពិធីបុណ្យភ្ជុំបិណ្ឌ',
      '9-11': 'ពិធីបុណ្យភ្ជុំបិណ្ឌ',
      '9-12': 'ពិធីបុណ្យភ្ជុំបិណ្ឌ',
      '10-23': 'ព្រះរាជពិធីបុណ្យអុំទូក',
      '10-24': 'ព្រះរាជពិធីបុណ្យអុំទូក',
      '10-25': 'ព្រះរាជពិធីបុណ្យអុំទូក'
    },
    2027: {
      '4-14': 'ពិធីបុណ្យចូលឆ្នាំថ្មីប្រពៃណីជាតិ',
      '4-15': 'ពិធីបុណ្យចូលឆ្នាំថ្មីប្រពៃណីជាតិ',
      '4-16': 'ពិធីបុណ្យចូលឆ្នាំថ្មីប្រពៃណីជាតិ',
      '8-24': 'ទិវាប្រកាសរដ្ឋធម្មនុញ្ញ',
      '8-28': 'ពិធីបុណ្យភ្ជុំបិណ្ឌ',
      '8-29': 'ពិធីបុណ្យភ្ជុំបិណ្ឌ',
      '8-30': 'ពិធីបុណ្យភ្ជុំបិណ្ឌ',
      '10-12': 'ព្រះរាជពិធីបុណ្យអុំទូក',
      '10-13': 'ព្រះរាជពិធីបុណ្យអុំទូក',
      '10-14': 'ព្រះរាជពិធីបុណ្យអុំទូក'
    }
  };

  const matrixYear = useMemo(() => {
    const westernYear = (schoolInfo?.academicYear || '2025-2026')
      .replace(/[០-៩]/g, (d) => '0123456789'['០១២៣៤៥៦៧៨៩'.indexOf(d)]);
    const years = westernYear.match(/\d{4}/g) || ['2025', '2026'];
    const y1 = parseInt(years[0]) || 2025;
    const y2 = parseInt(years[1]) || (y1 + 1);
    const mIndex = Math.max(0, months.indexOf(selectedMonth));
    return (mIndex >= 9 && mIndex <= 11) ? y1 : y2;
  }, [schoolInfo?.academicYear, selectedMonth, months]);

  // Lookup holiday name for specific year, monthIndex (0-11), and day (1-31)
  const getHolidayForDay = useCallback((year, mIndex, d) => {
    const fullKey = `${year}-${mIndex}-${d}`;
    const monthDayKey = `${mIndex}-${d}`;
    // 1. Custom user overrides take highest precedence
    if (customHolidays && customHolidays[fullKey] !== undefined) {
      return customHolidays[fullKey] || null;
    }
    // 2. Year-specific lunar holidays from Royal Government decrees
    if (OFFICIAL_CAMBODIAN_HOLIDAYS_BY_YEAR[year] && OFFICIAL_CAMBODIAN_HOLIDAYS_BY_YEAR[year][monthDayKey]) {
      return OFFICIAL_CAMBODIAN_HOLIDAYS_BY_YEAR[year][monthDayKey];
    }
    // 3. Annual fixed solar holidays
    if (ANNUAL_CAMBODIA_HOLIDAYS[monthDayKey]) {
      return ANNUAL_CAMBODIA_HOLIDAYS[monthDayKey];
    }
    return null;
  }, [customHolidays]);

  const selectedMonthIndex = Math.max(0, months.indexOf(selectedMonth));
  const currentMonthDaysCount = new Date(matrixYear, selectedMonthIndex + 1, 0).getDate();

  const currentMonthHolidays = useMemo(() => {
    const list = [];
    for (let d = 1; d <= currentMonthDaysCount; d++) {
      const name = getHolidayForDay(matrixYear, selectedMonthIndex, d);
      if (name) {
        const fullKey = `${matrixYear}-${selectedMonthIndex}-${d}`;
        const isCustom = customHolidays && customHolidays[fullKey] !== undefined;
        list.push({ day: d, name, isCustom });
      }
    }
    return list;
  }, [matrixYear, selectedMonthIndex, currentMonthDaysCount, getHolidayForDay, customHolidays]);

  const currentMonthHolidaysCount = currentMonthHolidays.length;

  const handleToggleHolidayOff = (year, mIndex, day) => {
    const key = `${year}-${mIndex}-${day}`;
    setCustomHolidays((prev) => ({
      ...prev,
      [key]: false
    }));
  };

  const handleAddCustomHoliday = () => {
    if (!newHolidayName.trim()) return;
    const key = `${matrixYear}-${selectedMonthIndex}-${newHolidayDay}`;
    setCustomHolidays((prev) => ({
      ...prev,
      [key]: newHolidayName.trim()
    }));
    setNewHolidayName('');
  };

  const handleResetHolidaysToOfficial = () => {
    setCustomHolidays((prev) => {
      const next = { ...prev };
      for (let d = 1; d <= 31; d++) {
        delete next[`${matrixYear}-${selectedMonthIndex}-${d}`];
      }
      return next;
    });
  };

  const dayColumns = useMemo(() => {
    const mIndex = Math.max(0, months.indexOf(selectedMonth));
    const daysInMonth = new Date(matrixYear, mIndex + 1, 0).getDate();
    const cols = [];
    for (let d = 1; d <= 31; d++) {
      if (d <= daysInMonth) {
        const dt = new Date(matrixYear, mIndex, d);
        const dayOfWeek = dt.getDay(); // 0 is Sunday
        const isSunday = dayOfWeek === 0;
        const holidayName = getHolidayForDay(matrixYear, mIndex, d);
        const dateStr = `${matrixYear}-${String(mIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        cols.push({
          day: d,
          dayKh: toKhmerNum(String(d).padStart(2, '0')),
          dayAbbr: KHMER_DAY_ABBR[dayOfWeek],
          isSunday,
          isHoliday: Boolean(holidayName),
          holidayName: holidayName || null,
          dateStr,
          disabled: false
        });
      } else {
        cols.push({
          day: d,
          dayKh: toKhmerNum(String(d).padStart(2, '0')),
          dayAbbr: '-',
          isSunday: false,
          isHoliday: false,
          holidayName: null,
          dateStr: null,
          disabled: true
        });
      }
    }
    return cols;
  }, [matrixYear, selectedMonth, months, getHolidayForDay]);

  const schoolDaysCount = useMemo(() => {
    return dayColumns.filter((c) => !c.disabled && !c.isSunday && !c.isHoliday).length;
  }, [dayColumns]);

  const [matrixAttendance, setMatrixAttendance] = useState(() => {
    try {
      const saved = localStorage.getItem('SMS_MATRIX_ATTENDANCE');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('SMS_MATRIX_ATTENDANCE', JSON.stringify(matrixAttendance));
    } catch (e) {}
  }, [matrixAttendance]);

  const getStudentClassId = useCallback((stId) => {
    const st = studentList.find((s) => s.id === stId);
    return st?.classId || currentClass?.id || 'CLS-G1A';
  }, [studentList, currentClass]);

  const getCellAttendance = useCallback((studentId, dateStr) => {
    if (!dateStr) return '';
    const stClassId = getStudentClassId(studentId);

    // 1. Primary Source of Truth: Real daily attendance records from SchoolContext (AttendanceManagement)
    const dailyStatus = attendanceRecords?.[`${dateStr}_${stClassId}`]?.[studentId];
    if (dailyStatus !== undefined) {
      if (dailyStatus === 'excused') return 'ច្ប';
      if (dailyStatus === 'absent') return 'អច្ប';
      return ''; // 'present' is blank in Cambodian monthly attendance sheets
    }

    // 2. Fallback: local matrix state if marked prior to save
    const localVal = matrixAttendance[`${dateStr}_${studentId}`];
    if (localVal !== undefined) return localVal;

    return '';
  }, [getStudentClassId, attendanceRecords, matrixAttendance]);

  const handleCellAttendanceToggle = (studentId, dateStr, currentVal) => {
    if (!dateStr) return;
    let nextVal = '';
    let nextStatus = 'present';
    if (!currentVal || currentVal === '') {
      nextVal = 'ច្ប';
      nextStatus = 'excused';
    } else if (currentVal === 'ច្ប') {
      nextVal = 'អច្ប';
      nextStatus = 'absent';
    } else {
      nextVal = '';
      nextStatus = 'present';
    }

    const stClassId = getStudentClassId(studentId);

    // 1. Synchronize immediately with SchoolContext attendanceRecords
    if (markAttendance) {
      markAttendance(dateStr, stClassId, studentId, nextStatus);
    }

    // 2. Keep local matrixAttendance updated
    setMatrixAttendance((prev) => {
      const next = { ...prev };
      if (nextVal) {
        next[`${dateStr}_${studentId}`] = nextVal;
      } else {
        delete next[`${dateStr}_${studentId}`];
      }
      return next;
    });
  };

  const handleFillDemoAttendance = () => {
    if (classStudents.length === 0) return;
    const mIndex = Math.max(0, months.indexOf(selectedMonth));
    const demoDate = `${matrixYear}-${String(mIndex + 1).padStart(2, '0')}-01`;

    if (classStudents[0]) {
      const stClassId = getStudentClassId(classStudents[0].id);
      if (markAttendance) {
        markAttendance(demoDate, stClassId, classStudents[0].id, 'absent');
      }
      setMatrixAttendance((prev) => ({
        ...prev,
        [`${demoDate}_${classStudents[0].id}`]: 'អច្ប'
      }));
    }
    const lastIdx = classStudents.length >= 11 ? 10 : classStudents.length - 1;
    if (classStudents[lastIdx] && lastIdx > 0) {
      const stClassId = getStudentClassId(classStudents[lastIdx].id);
      if (markAttendance) {
        markAttendance(demoDate, stClassId, classStudents[lastIdx].id, 'excused');
      }
      setMatrixAttendance((prev) => ({
        ...prev,
        [`${demoDate}_${classStudents[lastIdx].id}`]: 'ច្ប'
      }));
    }
    showToast('បានបំពេញទិន្នន័យគំរូវត្តមានទៅក្នុងប្រព័ន្ធវត្តមានប្រចាំថ្ងៃជោគជ័យ!', 'success');
  };

  const handleClearMatrixAttendance = () => {
    const mIndex = Math.max(0, months.indexOf(selectedMonth));
    const prefix = `${matrixYear}-${String(mIndex + 1).padStart(2, '0')}-`;

    // Mark present for all school days in this month in attendanceRecords
    if (markAttendance) {
      dayColumns.forEach((col) => {
        if (col.dateStr && !col.disabled && !col.isSunday && !col.isHoliday) {
          classStudents.forEach((st) => {
            const stClassId = getStudentClassId(st.id);
            markAttendance(col.dateStr, stClassId, st.id, 'present');
          });
        }
      });
    }

    setMatrixAttendance((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.startsWith(prefix)) delete next[k];
      });
      return next;
    });
    showToast('បានសម្អាត និងកំណត់វត្តមាន "មក" គ្រប់គ្នាជោគជ័យ!', 'info');
  };

  const handleSyncDailyAttendance = () => {
    try {
      localStorage.removeItem('SMS_MATRIX_ATTENDANCE');
      setMatrixAttendance({});
    } catch (e) {}
    showToast('បានទាញ និងតភ្ជាប់ទិន្នន័យស្រង់វត្តមានប្រចាំថ្ងៃរួចរាល់!', 'success');
  };

  const attendanceMatrixStats = useMemo(() => {
    let totalAbsenceSessions = 0;
    const studentAbsenceMap = {};
    classStudents.forEach((st) => {
      let excused = 0;
      let unexcused = 0;
      dayColumns.forEach((col) => {
        if (col.dateStr && !col.disabled && !col.isSunday && !col.isHoliday) {
          const val = getCellAttendance(st.id, col.dateStr);
          if (val === 'ច្ប') excused++;
          else if (val === 'អច្ប') unexcused++;
        }
      });
      studentAbsenceMap[st.id] = { excused, unexcused, total: excused + unexcused };
      totalAbsenceSessions += (excused + unexcused);
    });

    const totalStudentsInList = classStudents.length;
    const femaleStudentsInList = classStudents.filter(
      (s) => s.gender === 'ស្រី' || s.gender === 'F' || s.gender === 'ស'
    ).length;
    const schoolSessionsInMonth = schoolDaysCount;
    const totalRequiredSessions = totalStudentsInList * schoolSessionsInMonth;
    const totalActualAttendedSessions = Math.max(0, totalRequiredSessions - totalAbsenceSessions);
    const absencePercentage = totalRequiredSessions > 0
      ? ((totalAbsenceSessions / totalRequiredSessions) * 100).toFixed(2)
      : '0.00';

    return {
      totalStudentsInList,
      femaleStudentsInList,
      schoolSessionsInMonth,
      totalRequiredSessions,
      totalAbsenceSessions,
      totalActualAttendedSessions,
      absencePercentage,
      studentAbsenceMap
    };
  }, [classStudents, dayColumns, matrixAttendance, attendanceRecords, schoolDaysCount, getCellAttendance]);

  // Paginate monthly attendance matrix into A4 Landscape pages (dynamically adapts to matrixTableRowHeight)
  // When 'all' is selected: generates a separate, complete table for each class individually!
  const attendanceMatrixPages = useMemo(() => {
    const singlePageUsable = 525;
    const singlePageLimit = Math.max(8, Math.floor(singlePageUsable / matrixTableRowHeight));
    const firstPageUsable = 630;
    const firstPageLimit = Math.max(12, Math.floor(firstPageUsable / matrixTableRowHeight));
    const lastPageLimit = Math.max(8, Math.floor(599 / matrixTableRowHeight));
    const middlePageLimit = Math.max(15, Math.floor(736 / matrixTableRowHeight));

    const allPages = [];

    targetClasses.forEach((cls, classIdx) => {
      const clsStudents = studentList.filter((st) => st.classId === cls.id || st.className === cls.name);
      const total = clsStudents.length;

      // Compute attendance stats specifically for this class:
      let classAbsenceSessions = 0;
      const studentAbsenceMap = {};
      clsStudents.forEach((st) => {
        let excused = 0;
        let unexcused = 0;
        dayColumns.forEach((col) => {
          if (col.dateStr && !col.disabled && !col.isSunday && !col.isHoliday) {
            const val = getCellAttendance(st.id, col.dateStr);
            if (val === 'ច្ប') excused++;
            else if (val === 'អច្ប') unexcused++;
          }
        });
        studentAbsenceMap[st.id] = { excused, unexcused, total: excused + unexcused };
        classAbsenceSessions += (excused + unexcused);
      });

      const totalStudentsInList = clsStudents.length;
      const femaleStudentsInList = clsStudents.filter(
        (s) => s.gender === 'ស្រី' || s.gender === 'F' || s.gender === 'ស'
      ).length;
      const schoolSessionsInMonth = schoolDaysCount;
      const totalRequiredSessions = totalStudentsInList * schoolSessionsInMonth;
      const totalActualAttendedSessions = Math.max(0, totalRequiredSessions - classAbsenceSessions);
      const absencePercentage = totalRequiredSessions > 0
        ? ((classAbsenceSessions / totalRequiredSessions) * 100).toFixed(2)
        : '0.00';

      const classStats = {
        totalStudentsInList,
        femaleStudentsInList,
        schoolSessionsInMonth,
        totalRequiredSessions,
        totalAbsenceSessions: classAbsenceSessions,
        totalActualAttendedSessions,
        absencePercentage,
        studentAbsenceMap
      };

      if (total === 0) {
        allPages.push({
          classInfo: cls,
          pageNumber: 1,
          totalPages: 1,
          students: [],
          classStudents: [],
          classStats,
          startIndex: 0,
          isFirst: true,
          isLastPage: true,
          classIndex: classIdx
        });
        return;
      }

      if (total <= singlePageLimit) {
        allPages.push({
          classInfo: cls,
          pageNumber: 1,
          totalPages: 1,
          students: clsStudents,
          classStudents: clsStudents,
          classStats,
          startIndex: 0,
          isFirst: true,
          isLastPage: true,
          classIndex: classIdx
        });
        return;
      }

      let numPages = 2;
      if (total > firstPageLimit + lastPageLimit) {
        numPages = 2 + Math.ceil((total - (firstPageLimit + lastPageLimit)) / middlePageLimit);
      }

      let start = 0;
      for (let p = 1; p <= numPages; p++) {
        const isFirst = p === 1;
        const isLastPage = p === numPages;
        let pageSize;

        if (isLastPage) {
          pageSize = total - start;
        } else if (isFirst) {
          pageSize = Math.min(firstPageLimit, total - (numPages > 1 ? 1 : 0));
        } else {
          const remainingStudents = total - start;
          const remainingPages = numPages - p + 1;
          pageSize = Math.min(middlePageLimit, Math.ceil((remainingStudents - Math.floor(lastPageLimit / 2)) / (remainingPages - 1)));
        }

        allPages.push({
          classInfo: cls,
          pageNumber: p,
          totalPages: numPages,
          students: clsStudents.slice(start, start + pageSize),
          classStudents: clsStudents,
          classStats,
          startIndex: start,
          isFirst,
          isLastPage,
          classIndex: classIdx
        });
        start += pageSize;
      }
    });

    return allPages;
  }, [targetClasses, studentList, matrixTableRowHeight, dayColumns, getCellAttendance, schoolDaysCount]);

  // Export Biodata as Excel/CSV
  const handleExportBiodataExcel = () => {
    const classLabel = isAllClasses ? 'គ្រប់ថ្នាក់' : currentClass?.name;
    const headers = [
      'ល.រ',
      'អត្តលេខ',
      'គោត្តនាម និងនាម',
      'ភេទ',
      'ថ្ងៃខែឆ្នាំកំណើត',
      'អាយុ',
      'ទីកន្លែងកំណើត',
      'ឈ្មោះឪពុក និងមុខរបរ',
      'ឈ្មោះម្តាយ និងមុខរបរ',
      'អាសយដ្ឋានសព្វថ្ងៃ',
      'ក្រីក្រ',
      'កំព្រា',
      'ពិការ',
      'លេខទូរស័ព្ទ',
      'សេចក្តីផ្សេងៗ'
    ];

    const currentYear = 2026;
    const rows = classStudents.map((st, i) => {
      const birthYear = st.dob ? parseInt(st.dob.split('-')[0]) : null;
      const age = birthYear && !isNaN(birthYear) ? (currentYear - birthYear) : '';
      const father = st.fatherName ? `${st.fatherName}${st.fatherJob ? ` (${st.fatherJob})` : ''}` : '';
      const mother = st.motherName ? `${st.motherName}${st.motherJob ? ` (${st.motherJob})` : ''}` : '';
      const pob = st.pob || st.birthPlace || st.address || st.village || 'ភូមិបុស្សធំ';
      const address = st.address || (st.village ? `${st.village}${schoolInfo.commune ? `, ${schoolInfo.commune}` : ''}` : 'ភូមិបុស្សធំ');
      const isPoor = st.idPoorType ? st.idPoorType : (st.isPoor ? '✓' : '');
      const isOrphan = st.isOrphan ? '✓' : '';
      const isDisability = st.isDisability ? '✓' : '';

      return [
        i + 1,
        st.id,
        `"${st.nameKh || ''}"`,
        st.gender || '',
        st.dob || '',
        age,
        `"${pob}"`,
        `"${father}"`,
        `"${mother}"`,
        `"${address}"`,
        isPoor,
        isOrphan,
        isDisability,
        `"${st.guardianPhone || ''}"`,
        `"${st.note || ''}"`
      ];
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ជីវប្រវត្តិសង្ខេបរបស់សិស្ស_${classLabel}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('បានទាញយកតារាងជីវប្រវត្តិសង្ខេបជា Excel/CSV ដោយជោគជ័យ!');
  };

  // Download PDF using html2pdf.js (Multi-page batch or single)
  const handleDownloadPDF = () => {
    if (!reportRef.current) return;
    setIsGenerating(true);

    const isHonorsBatch = reportType === 'honors' && honorsSheets.length > 1;
    const isCertificateBatch = reportType === 'certificate' && certMode !== 'single';
    const isIdCardBatch = reportType === 'idcard' && idCardMode === 'all';
    const isGradesMultiPage = (reportType === 'grades' && gradeReportPages.length > 1) || (reportType === 'grades_2col' && grade2ColPages.length > 1);
    const isTrackingBookBatch = reportType === 'tracking_book' && trackingBookMode === 'all';
    const isTranscriptBatch = reportType === 'student_transcript' && transcriptMode === 'all';
    const isMatrixMultiPage = (reportType === 'monthly_attendance_matrix' || reportType === 'attendance') && attendanceMatrixPages.length > 1;
    const isBookBorrowingBatch = reportType === 'book_borrowing' && bookBorrowingPages.length > 1;
    const isInventoryBatch = reportType === 'inventory' && inventoryPages.length > 1;
    const isCommitteeBatch = (reportType === 'committee' && (committeeSheets.length > 1 || committeeBreakFooterPage)) || (reportType === 'class_mgmt_committee' && (classMgmtSheets.length > 1 || committeeBreakFooterPage));
    const isBatchMode = isHonorsBatch || isCertificateBatch || isIdCardBatch || isGradesMultiPage || isTrackingBookBatch || isTranscriptBatch || isMatrixMultiPage || isBookBorrowingBatch || isInventoryBatch || isCommitteeBatch;

    const classLabel = isAllClasses ? 'គ្រប់ថ្នាក់' : currentClass?.name;
    let filename = `របាយការណ៍_${reportType}_${classLabel}.pdf`;

    if (reportType === 'honors') {
      filename = `តារាងកិត្តិយស_${classLabel}_${periodShortTag}.pdf`;
    } else if (reportType === 'certificate') {
      if (certMode === 'single') {
        filename = `ប័ណ្ណសរសើរ_${currStudent?.nameKh}_${currStudent?.className || classLabel}.pdf`;
      } else if (certMode === 'top5') {
        filename = `ប័ណ្ណសរសើរ_Top5_${classLabel}.pdf`;
      } else {
        filename = `ប័ណ្ណសរសើរ_ទាំងអស់_${classLabel}_សរុប${certStudents.length}នាក់.pdf`;
      }
    } else if (reportType === 'idcard') {
      filename = idCardMode === 'single'
        ? `កាតសិស្ស_${currStudent?.nameKh}_${currStudent?.id}.pdf`
        : `កាតសិស្ស_ទាំងអស់_${classLabel}_សរុប${classStudents.length}នាក់.pdf`;
    } else if (reportType === 'grades') {
      filename = `តារាងពិន្ទុ_${classLabel}_${periodShortTag}.pdf`;
    } else if (reportType === 'grades_2col') {
      filename = `តារាងពិន្ទុ_២ជួរ_${classLabel}_${periodShortTag}.pdf`;
    } else if (reportType === 'monthly_attendance_matrix' || reportType === 'attendance') {
      filename = `សម្រង់អវត្តមាន_${classLabel}_ខែ${selectedMonth}.pdf`;
    } else if (reportType === 'biodata') {
      filename = `ជីវប្រវត្តិសង្ខេបរបស់សិស្ស_${classLabel}.pdf`;
    } else if (reportType === 'book_borrowing') {
      filename = `បញ្ជីសិស្សខ្ចីសៀវភៅ_${classLabel}.pdf`;
    } else if (reportType === 'inventory') {
      filename = `បញ្ជីសារពើភ័ណ្ឌ_${classLabel}.pdf`;
    } else if (reportType === 'committee') {
      filename = `រចនាសម្ព័ន្ធគណៈកម្មាធិការសាខា_${classLabel}.pdf`;
    } else if (reportType === 'class_mgmt_committee') {
      filename = `គណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន_${classLabel}.pdf`;
    } else if (reportType === 'age_report') {
      filename = `របាយការណ៍ចំនួនសិស្សតាមអាយុ_${classLabel}_${effectiveAcademicYear}.pdf`;
    } else if (reportType === 'grade_mention_report') {
      filename = `របាយការណ៍ចំនួនសិស្សតាមនិទ្ទេស_${classLabel}_${periodShortTag}.pdf`;
    } else if (reportType === 'tracking_book') {
      filename = trackingBookMode === 'single'
        ? `សៀវភៅតាមដាន_${currStudent?.nameKh}_${currStudent?.className || classLabel}_${periodShortTag}.pdf`
        : `សៀវភៅតាមដាន_ទាំងអស់_${classLabel}_${periodShortTag}_សរុប${trackingBookStudents.length}នាក់.pdf`;
    } else if (reportType === 'student_transcript') {
      filename = transcriptMode === 'single'
        ? `ព្រឹត្តិបត្រពិន្ទុ_${currStudent?.nameKh}_${currStudent?.className || classLabel}_${periodShortTag}.pdf`
        : `ព្រឹត្តិបត្រពិន្ទុ_ទាំងអស់_${classLabel}_${periodShortTag}_សរុប${transcriptStudents.length}នាក់.pdf`;
    }

    const totalPages = reportType === 'honors'
      ? honorsSheets.length
      : isCertificateBatch
      ? certStudents.length
      : isIdCardBatch
      ? idCardPages.length
      : reportType === 'grades'
      ? gradeReportPages.length
      : reportType === 'grades_2col'
      ? grade2ColPages.length
      : (reportType === 'monthly_attendance_matrix' || reportType === 'attendance')
      ? attendanceMatrixPages.length
      : reportType === 'book_borrowing'
      ? bookBorrowingPages.length
      : reportType === 'inventory'
      ? inventoryPages.length
      : reportType === 'committee'
      ? committeeSheets.length * (committeeBreakFooterPage ? 2 : 1)
      : reportType === 'class_mgmt_committee'
      ? classMgmtSheets.length * (committeeBreakFooterPage ? 2 : 1)
      : reportType === 'tracking_book'
      ? trackingBookStudents.length * (trackingPaperSize === 'a5' && trackingPrintSide === 'both' ? 2 : 1)
      : reportType === 'student_transcript'
      ? transcriptStudents.length
      : 1;
    showToast(`កំពុងបង្កើតឯកសារ PDF (${totalPages} ទំព័រ)... សូមរង់ចាំបន្តិច!`, 'info');

    const isCert = reportType === 'certificate';
    const isBiodata = reportType === 'biodata';
    const pdfFormat = isIdCardBatch
      ? 'a4'
      : (reportType === 'tracking_book'
        ? trackingPaperSize
        : (isBiodata ? biodataPaperSize : (activePaperSize === 'idcard' ? [85.6, 53.98] : 'a4')));

    const pdfOrientation = isIdCardBatch
      ? 'portrait'
      : (reportType === 'tracking_book'
        ? (trackingPaperSize === 'a5' ? 'portrait' : 'landscape')
        : (isBiodata ? 'landscape' : (isCert ? 'landscape' : (reportType === 'grades' || reportType === 'monthly_attendance_matrix' || reportType === 'attendance' || reportType === 'committee' || reportType === 'class_mgmt_committee' || reportType === 'age_report' || reportType === 'grade_mention_report' ? 'landscape' : (reportType === 'grades_2col' || reportType === 'student_transcript' || reportType === 'book_borrowing' || reportType === 'inventory' ? 'portrait' : activeOrientation)))));

    const opt = {
      margin: (isBatchMode || isCert || reportType === 'grades' || reportType === 'grades_2col' || reportType === 'student_transcript' || reportType === 'tracking_book' || reportType === 'monthly_attendance_matrix' || reportType === 'attendance' || reportType === 'book_borrowing' || reportType === 'inventory' || reportType === 'committee' || reportType === 'class_mgmt_committee' || reportType === 'age_report' || reportType === 'grade_mention_report') ? [0, 0, 0, 0] : (isBiodata ? [6, 6, 6, 6] : (activePaperSize === 'idcard' ? [0, 0, 0, 0] : [4, 4, 4, 4])),
      filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: (isBatchMode || reportType === 'grades') ? 1.5 : (isBiodata ? 2 : 2),
        useCORS: true,
        letterRendering: true,
        logging: false
      },
      jsPDF: {
        unit: 'mm',
        format: pdfFormat,
        orientation: pdfOrientation
      },
      pagebreak: { mode: ['css', 'legacy'] }
    };

    html2pdf()
      .set(opt)
      .from(reportRef.current)
      .save()
      .then(() => {
        setIsGenerating(false);
        showToast(`បានទាញយកឯកសារ PDF (${totalPages} ទំព័រ) ដោយជោគជ័យ!`);
      })
      .catch((err) => {
        console.error(err);
        setIsGenerating(false);
        showToast('មានបញ្ហាក្នុងការបង្កើត PDF សូមសាកល្បងបោះពុម្ពជំនួសវិញ!', 'error');
      });
  };

  // Download individual PDF files one by one for each student
  const handleDownloadIndividualPDFs = async () => {
    if (!reportRef.current) return;
    setIsGenerating(true);
    showToast(`កំពុងទាញយកប័ណ្ណសរសើរម្នាក់មួយៗ (សរុប ${certStudents.length} នាក់)...`, 'info');

    const items = reportRef.current.querySelectorAll('.certificate-page-canvas');
    let successCount = 0;

    for (let i = 0; i < certStudents.length; i++) {
      const st = certStudents[i];
      const targetElem = items[i];
      if (!targetElem) continue;

      const filename = `ប័ណ្ណសរសើរ_${st.nameKh}_${st.className || currentClass.name}.pdf`;
      const opt = {
        margin: [0, 0, 0, 0],
        filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, letterRendering: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
      };

      try {
        await html2pdf().set(opt).from(targetElem).save();
        successCount++;
        await new Promise((res) => setTimeout(res, 350));
      } catch (err) {
        console.error('Download error for student:', st.nameKh, err);
      }
    }

    setIsGenerating(false);
    showToast(`បានទាញយកប័ណ្ណសរសើរទាំង ${successCount} សន្លឹកជោគជ័យ!`);
  };

  const handlePrint = () => {
    window.print();
  };

  const toolbarActionsRef = useRef({});
  toolbarActionsRef.current = {
    filter: () => setShowMobileFilters((prev) => !prev),
    setting: () => handleOpenSettingsModal(),
    print: handlePrint
  };

  useEffect(() => {
    const onToolbarAction = (e) => {
      const action = e?.detail;
      if (action && toolbarActionsRef.current[action]) {
        toolbarActionsRef.current[action]();
      }
    };
    window.addEventListener('reports-toolbar-action', onToolbarAction);
    return () => window.removeEventListener('reports-toolbar-action', onToolbarAction);
  }, []);

  // Read saved layout & frame config from template
  const templateConfig = templates?.[reportType] || {};

  const activePaperSize =
    reportType === 'idcard'
      ? 'idcard'
      : templateConfig.paperSize || 'a4';

  const activeOrientation =
    reportType === 'certificate'
      ? 'landscape'
      : (templateConfig.orientation || 'portrait');

  const activeFrameStyle =
    reportType === 'certificate'
      ? certFrameStyle
      : (templateConfig.frameStyle || (reportType === 'honors' ? 'royal-gold' : 'modern'));

  const activeFrameColor =
    templateConfig.frameColor ||
    (reportType === 'honors' ? '#d4af37' : reportType === 'certificate' ? '#b78103' : '#82101e');

  const activeFrameThickness = templateConfig.frameThickness || (reportType === 'idcard' ? 2 : 4);

  const dimensions = getCanvasDimensions(activePaperSize, activeOrientation);

  // Auto-fit on desktop, default 80% on mobile on load, report switch, orientation change, or window resize
  useEffect(() => {
    const applyDefaultZoom = () => {
      if (window.innerWidth <= 768) {
        setZoomLevel(0.8);
      } else {
        handleFitToScreen(false);
      }
    };

    const timer = setTimeout(applyDefaultZoom, 60);

    window.addEventListener('resize', applyDefaultZoom);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', applyDefaultZoom);
    };
  }, [reportType, idCardMode, activePaperSize, activeOrientation]);

  const rawHonors =
    templates?.honors?.elements && templates.honors.elements.length > 0
      ? templates.honors.elements
      : initialTemplates.honors.elements;

  const OFFICIAL_CERT_IDS = [
    'cert-school',
    'cert-kingdom',
    'cert-main-title',
    'cert-reference',
    'cert-authority',
    'cert-praise-text',
    'cert-principal-block',
    'cert-student-slot',
    'cert-teacher-block'
  ];

  const rawCert = (templates?.certificate?.elements || initialTemplates.certificate.elements).filter((el) => {
    if (!el || !el.id) return false;
    if (!OFFICIAL_CERT_IDS.includes(el.id)) return false;
    const t = el.text || '';
    if (t.includes('CERTIFICATE OF COMMENDATION')) return false;
    if (t.includes('Bos Thom Primary School')) return false;
    if (t.includes('Kingdom of Cambodia')) return false;
    if (t.includes('ថ្នាក់រៀនជាក់ស្តែង')) return false;
    if (t.includes('ដែលទទួលបានចំណាត់ថ្នាក់ លេខ {ចំណាត់ថ្នាក់}')) return false;
    return true;
  });

  const rawIdCard =
    templates?.idCard?.elements && templates.idCard.elements.length > 0
      ? templates.idCard.elements
      : initialTemplates.idCard.elements;

  const honorsElements = rawHonors.map((el) => normalizeElement(el, schoolInfo, currentClass, selectedMonth, isAllClasses));
  const baseCertList = rawCert.length >= 8 ? rawCert : initialTemplates.certificate.elements;
  const certElements = baseCertList.map((el) => normalizeElement(el, schoolInfo, currentClass, selectedMonth, isAllClasses));
  const idCardElements = rawIdCard.map((el) => normalizeElement(el, schoolInfo, currentClass, selectedMonth, isAllClasses));

  // Dynamic Praise Citation Parser (Preserves custom user edits from Design Studio while highlighting student variables)
  const renderDynamicPraiseContent = (templateText, student, gradeResult, studentTeacher, praiseAlign = 'center') => {
    const formattedClass = formatClassSection(student?.className || currentClass?.name);
    const studentRankKh = toKhmerNum(student?.rank || 1);
    const academicYearStr = schoolInfo.academicYear || '២០២៥ - ២០២៦';
    const schoolNameStr = schoolInfo.nameKh || 'សាលាបឋមសិក្សា បុស្សធំ';

    const redSpan = (val) => (
      <span
        style={{
          color: '#dc2626',
          fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
          fontWeight: 'normal'
        }}
      >
        {val}
      </span>
    );

    const isJustify = praiseAlign === 'justify';
    const lineStyle = {
      textAlign: isJustify ? 'justify' : (praiseAlign || 'center'),
      textAlignLast: isJustify ? 'justify' : (praiseAlign || 'center'),
      textJustify: 'inter-word',
      width: '100%',
      display: 'block'
    };

    const defaultContent = (
      <>
        <div style={lineStyle}>
          <span>សូមសរសើរសិស្សឈ្មោះ </span>
          {redSpan(student?.nameKh)}
          <span> ភេទ </span>
          {redSpan(student?.gender || 'ប្រុស')}
          <span> រៀននៅថ្នាក់ទី </span>
          {redSpan(formattedClass)}
          <span> នៃ </span>
          <span>{schoolNameStr}</span>
        </div>
        <div style={lineStyle}>
          <span>ដែលខិតខំប្រឹងសិក្សារហូតទទួលបានលទ្ធផល </span>
          {redSpan(gradeResult)}
          <span> ក្នុងការសិក្សា នឹងទទួលបានចំណាត់ថ្នាក់លេខ </span>
          {redSpan(studentRankKh)}
          <span style={{ whiteSpace: 'nowrap' }}>
            <span> ក្នុងឆ្នាំសិក្សា </span>
            <span>{academicYearStr}</span>
            <span> ។</span>
          </span>
        </div>
      </>
    );

    if (!templateText) {
      return defaultContent;
    }

    const tokenReplacements = [
      { pattern: /\[\s*ឈ្មោះសិស្ស\s*\]/g, node: <React.Fragment key="name">{redSpan(student?.nameKh)}</React.Fragment> },
      { pattern: /\[\s*ភេទ\s*\]/g, node: <React.Fragment key="gender">{redSpan(student?.gender || 'ប្រុស')}</React.Fragment> },
      { pattern: /\[\s*ថ្នាក់(រៀន)?\s*\]/g, node: <React.Fragment key="class">{redSpan(formattedClass)}</React.Fragment> },
      { pattern: /\[\s*(និទ្ទេស|លទ្ធផល)\s*\]/g, node: <React.Fragment key="result">{redSpan(gradeResult)}</React.Fragment> },
      { pattern: /\[\s*(លេខ\.\.\.|លេខ|ចំណាត់ថ្នាក់)\s*\]/g, node: <React.Fragment key="rank">{redSpan(studentRankKh)}</React.Fragment> },
      { pattern: /\[\s*ឆ្នាំសិក្សា\s*\]/g, node: <span key="year">{academicYearStr}</span> }
    ];

    const hasTokens = /\[\s*(ឈ្មោះសិស្ស|ភេទ|ថ្នាក់|និទ្ទេស|លទ្ធផល|លេខ|ចំណាត់ថ្នាក់|ឆ្នាំសិក្សា)/.test(templateText);
    if (!hasTokens) {
      return defaultContent;
    }

    const lines = templateText.split('\n');
    return lines.map((line, lineIdx) => {
      const parts = line.split(/(\[[^\]]+\])/g);
      return (
        <div key={lineIdx} style={lineStyle}>
          {parts.map((part, partIdx) => {
            for (const t of tokenReplacements) {
              if (t.pattern.test(part)) {
                return t.node;
              }
            }
            return part;
          })}
        </div>
      );
    });
  };

  // Render a single certificate card item for any student (100% Exact Replica of Bos Thom Certificate PDF)
  const renderCertificateItem = (student, index) => {
    const rawStudentTeacher =
      classList.find((c) => c.id === student?.classId || c.name === student?.className)?.homeroomTeacher ||
      currentClass?.homeroomTeacher ||
      'ផាត សីម៉ា';
    const studentTeacher = rawStudentTeacher ? rawStudentTeacher.replace(/^(លោកគ្រូ|អ្នកគ្រូ)\s+/, '') : 'ផាត សីម៉ា';

    const studentPhoto = customPhotos[student?.id] || student?.photo || null;
    const gradeResult =
      student?.evaluation ||
      getRubricByAverage(Number(student?.avg) || 0, subjectConfig?.rubricTable).evaluation;

    const isOfficialState = certFrameStyle === 'official';
    const isTextOnlyNoFrame = certFrameStyle === 'none';
    const isOfficialOrNone = isOfficialState || isTextOnlyNoFrame;

    const formattedSchoolName = schoolInfo.nameKh
      ? schoolInfo.nameKh.replace(/^សាលាបឋមសិក្សា(?!\s)/, 'សាលាបឋមសិក្សា ')
      : 'សាលាបឋមសិក្សា បុស្សធំ';

    const rawSchoolEl = certElements.find((e) => e.id === 'cert-school') || {};
    const schoolEl = {
      x: 135,
      y: 135,
      width: 400,
      fontSize: 16,
      lineHeight: 1.8,
      color: '#0f172a',
      text: `ការិយាល័យអប់រំយុវជន និងកីឡា\n${schoolInfo.district || 'ស្រុកសូទ្រនិគម'}\n${formattedSchoolName}`,
      ...rawSchoolEl,
      width: Math.max(rawSchoolEl.width || 0, 400),
      fontSize: rawSchoolEl.fontSize || 16,
      lineHeight: rawSchoolEl.lineHeight || 1.8,
      y: rawSchoolEl.y && rawSchoolEl.y >= 130 ? rawSchoolEl.y : 135,
      x: rawSchoolEl.x && rawSchoolEl.x >= 120 ? rawSchoolEl.x : 135
    };

    const rawKingdomEl = certElements.find((e) => e.id === 'cert-kingdom') || {};
    const kingdomEl = {
      x: 710,
      y: 135,
      width: 360,
      fontSize: 16,
      lineHeight: 1.8,
      color: '#111827',
      text: 'ព្រះរាជាណាចក្រកម្ពុជា\nជាតិ សាសនា ព្រះមហាក្សត្រ',
      ...rawKingdomEl,
      width: Math.max(rawKingdomEl.width || 0, 360),
      fontSize: rawKingdomEl.fontSize || 16,
      lineHeight: rawKingdomEl.lineHeight || 1.8,
      y: rawKingdomEl.y && rawKingdomEl.y >= 130 ? rawKingdomEl.y : 135,
      x: rawKingdomEl.x && rawKingdomEl.x >= 700 ? rawKingdomEl.x : 710
    };

    const rawTitleEl = certElements.find((e) => e.id === 'cert-main-title') || {};
    const titleEl = {
      x: 261,
      y: 238,
      width: 600,
      fontSize: 52,
      color: '#dc2626',
      text: 'ប័ណ្ណសរសើរ',
      ...rawTitleEl,
      y: rawTitleEl.y && rawTitleEl.y >= 230 && rawTitleEl.y <= 250 ? rawTitleEl.y : 238,
      fontSize: 52
    };

    const rawRefEl = certElements.find((e) => e.id === 'cert-reference') || {};
    const cleanRefText = (rawRefEl.text || '').replace(/អយក\.ថបទ\./g, 'អយក.បបទ.');
    const refEl = {
      x: rawRefEl.x && rawRefEl.x >= 60 ? rawRefEl.x : 101,
      y: rawRefEl.y && rawRefEl.y >= 315 && rawRefEl.y <= 345 ? rawRefEl.y : 325,
      width: rawRefEl.width && rawRefEl.width >= 800 ? rawRefEl.width : 920,
      fontSize: rawRefEl.fontSize || 16,
      lineHeight: rawRefEl.lineHeight || 1.7,
      color: '#1e293b',
      text: cleanRefText || 'យោង៖ សេចក្តីណែនាំរបស់ក្រសួងអប់រំ និងកីឡា លេខ ២៤៩១ អយក.បបទ. ថ្ងៃទី១៣ ខែកញ្ញា ឆ្នាំ១៩៩៧\nស្តីពីការវាយតម្លៃការសិក្សារបស់សិស្សនៅសាលាបឋមសិក្សា។',
      ...rawRefEl,
      text: cleanRefText || 'យោង៖ សេចក្តីណែនាំរបស់ក្រសួងអប់រំ និងកីឡា លេខ ២៤៩១ អយក.បបទ. ថ្ងៃទី១៣ ខែកញ្ញា ឆ្នាំ១៩៩៧\nស្តីពីការវាយតម្លៃការសិក្សារបស់សិស្សនៅសាលាបឋមសិក្សា។',
      y: rawRefEl.y && rawRefEl.y >= 315 && rawRefEl.y <= 345 ? rawRefEl.y : 325,
      fontSize: rawRefEl.fontSize || 16,
      lineHeight: rawRefEl.lineHeight || 1.7
    };

    const rawAuthorityEl = certElements.find((e) => e.id === 'cert-authority') || {};
    const baseAuthorityY = rawAuthorityEl.y && rawAuthorityEl.y >= 378 && rawAuthorityEl.y <= 395 ? rawAuthorityEl.y : 385;
    const authorityEl = {
      x: 211,
      y: baseAuthorityY,
      width: 700,
      fontSize: 21,
      lineHeight: 1.7,
      color: '#003380',
      text: schoolInfo.principalTitle && schoolInfo.principalTitle.includes('នាយក') && !schoolInfo.principalTitle.includes('នាយិកា') ? 'នាយកសាលាបឋមសិក្សាបុស្សធំ' : 'នាយិកាសាលាបឋមសិក្សាបុស្សធំ',
      ...rawAuthorityEl,
      y: baseAuthorityY,
      fontSize: 21,
      lineHeight: rawAuthorityEl.lineHeight || 1.7
    };

    const rawPraiseEl = certElements.find((e) => e.id === 'cert-praise-text') || {};
    const basePraiseY = rawPraiseEl.y && rawPraiseEl.y >= 418 && rawPraiseEl.y <= 438 ? rawPraiseEl.y : 426;
    const praiseEl = {
      x: rawPraiseEl.x && rawPraiseEl.x >= 60 ? rawPraiseEl.x : 101,
      y: basePraiseY,
      width: rawPraiseEl.width && rawPraiseEl.width >= 800 ? rawPraiseEl.width : 920,
      fontSize: rawPraiseEl.fontSize || 16,
      color: '#0f172a',
      align: rawPraiseEl.align || 'center',
      lineHeight: rawPraiseEl.lineHeight || 1.7,
      letterSpacing: rawPraiseEl.letterSpacing !== undefined ? rawPraiseEl.letterSpacing : 0.2,
      ...rawPraiseEl,
      y: basePraiseY,
      fontSize: rawPraiseEl.fontSize || 16,
      lineHeight: rawPraiseEl.lineHeight || 1.7
    };

    const rawPrincipalEl = certElements.find((e) => e.id === 'cert-principal-block' || e.type === 'signature-principal') || {};
    const principalEl = {
      x: 180,
      y: 535,
      width: 220,
      principalName: schoolInfo.principal || '',
      ...rawPrincipalEl,
      y: rawPrincipalEl.y && rawPrincipalEl.y >= 520 && rawPrincipalEl.y <= 550 ? rawPrincipalEl.y : 535,
      x: rawPrincipalEl.x && rawPrincipalEl.x >= 160 && rawPrincipalEl.x <= 200 ? rawPrincipalEl.x : 180
    };

    const rawPhotoEl = certElements.find((e) => e.id === 'cert-student-slot' || e.type === 'photo-slot') || {};
    const photoEl = {
      x: 505,
      y: 518,
      width: 112,
      height: 148,
      label: rawPhotoEl.label || 'រូបថត 4x6',
      ...rawPhotoEl,
      y: rawPhotoEl.y && rawPhotoEl.y >= 510 && rawPhotoEl.y <= 530 ? rawPhotoEl.y : 518,
      x: rawPhotoEl.x && rawPhotoEl.x >= 495 && rawPhotoEl.x <= 515 ? rawPhotoEl.x : 505,
      width: 112,
      height: 148
    };

    const rawTeacherEl = certElements.find((e) => e.id === 'cert-teacher-block' || e.type === 'signature-teacher') || {};
    const teacherEl = {
      x: 630,
      y: 525,
      width: 420,
      teacherName: studentTeacher || 'ផាត សីម៉ា',
      ...rawTeacherEl,
      y: rawTeacherEl.y && rawTeacherEl.y >= 520 ? rawTeacherEl.y : 525,
      x: rawTeacherEl.x && rawTeacherEl.x >= 615 && rawTeacherEl.x <= 645 ? rawTeacherEl.x : 630,
      width: 420
    };
    const isFemalePrincipal = schoolInfo.principal && schoolInfo.principal.includes('ស្រី');

    return (
      <div
        key={student?.id || index}
        className="certificate-page-canvas"
        style={{
          width: '297mm',
          height: '210mm',
          minHeight: '210mm',
          backgroundColor: '#ffffff',
          position: 'relative',
          boxSizing: 'border-box',
          boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
          fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
          overflow: 'hidden',
          pageBreakAfter: 'always',
          breakAfter: 'page',
          pageBreakInside: 'avoid',
          breakInside: 'avoid',
          color: '#111827'
        }}
      >
        {/* 1. OFFICIAL STATE BACKGROUND (cert_state.png with Blue/Gold Waves, Ministry Logo, and Corners) */}
        {isOfficialState && (
          <img
            src="/cert_state.png"
            alt="ប័ណ្ណសរសើររដ្ឋផ្លូវការ"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              objectFit: 'fill',
              zIndex: 0,
              pointerEvents: 'none'
            }}
          />
        )}

        {/* 2. DYNAMIC FRAME OVERLAY (Only if not official state or text-only) */}
        {!isOfficialOrNone && certFrameStyle !== 'none' && (
          <FrameOverlay
            frameStyle={certFrameStyle === 'drive' ? 'custom' : certFrameStyle}
            frameColor={activeFrameColor}
            frameThickness={activeFrameThickness}
            customFrameImage={
              certFrameStyle === 'drive'
                ? selectedCertDriveFrame?.imageUrl || null
                : (certFrameStyle === 'custom' ? templateConfig.customFrameImage : null)
            }
            inset={certFrameStyle === 'drive' ? '0mm' : (certFrameStyle === 'custom' ? (templateConfig.frameInset || '0mm') : '6mm')}
          />
        )}

        {/* 3. CENTER WATERMARK (Only if custom/digital border mode) */}
        {!isOfficialOrNone && (
          <div
            style={{
              position: 'absolute',
              top: '52%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '125mm',
              height: '125mm',
              opacity: 0.07,
              pointerEvents: 'none',
              zIndex: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <img
              src={GOVERNMENT_EMBLEM_SVG}
              alt="Watermark"
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </div>
        )}

        {/* 4. CONTENT RENDERING - 100% Exact Match with F:\MMO\SMS\សាលាបឋមសិក្សាបុស្សធំ.pdf */}
        <div style={{ position: 'relative', zIndex: 2, width: '100%', height: '100%' }}>
          
          {/* Pre-printed Headers & Title (Rendered in HTML with authentic typography matching Image 1) */}
          <>
            {/* Top Left: School & Ministry Header */}
            <div
              style={{
                position: 'absolute',
                top: `${schoolEl.y}px`,
                left: `${schoolEl.x}px`,
                width: `${schoolEl.width || 400}px`,
                textAlign: schoolEl.align || 'left',
                fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                fontSize: `${schoolEl.fontSize || 16}px`,
                fontWeight: 'normal',
                fontStyle: schoolEl.italic ? 'italic' : 'normal',
                textDecoration: schoolEl.underline ? 'underline' : 'none',
                color: schoolEl.color || '#0f172a',
                lineHeight: schoolEl.lineHeight || 1.8,
                letterSpacing: '0.3px',
                whiteSpace: 'pre'
              }}
            >
              {schoolEl.text || `ការិយាល័យអប់រំយុវជន និងកីឡា\n${schoolInfo.district || 'ស្រុកសូទ្រនិគម'}\n${formattedSchoolName}`}
            </div>

            {/* Top Right: Kingdom Header */}
            <div
              style={{
                position: 'absolute',
                top: `${kingdomEl.y}px`,
                left: `${kingdomEl.x}px`,
                width: `${kingdomEl.width || 360}px`,
                textAlign: kingdomEl.align || 'center',
                fontFamily: 'var(--font-formal)',
                fontSize: `${kingdomEl.fontSize || 16}px`,
                fontWeight: 'normal',
                fontStyle: kingdomEl.italic ? 'italic' : 'normal',
                textDecoration: kingdomEl.underline ? 'underline' : 'none',
                color: kingdomEl.color || '#111827',
                lineHeight: kingdomEl.lineHeight || 1.8
              }}
            >
              <div style={{ whiteSpace: 'nowrap' }}>ព្រះរាជាណាចក្រកម្ពុជា</div>
              <div style={{ whiteSpace: 'nowrap' }}>
                ជាតិ សាសនា ព្រះមហាក្សត្រ
              </div>
              <KingdomFlourish color={kingdomEl.color || '#111827'} width={140} />
            </div>

            {/* Center: Certificate Main Title */}
            <div
              style={{
                position: 'absolute',
                top: `${titleEl.y}px`,
                left: `${titleEl.x}px`,
                width: `${titleEl.width || 600}px`,
                textAlign: titleEl.align || 'center',
                fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                fontSize: `${titleEl.fontSize || 52}px`,
                fontWeight: 'normal',
                fontStyle: titleEl.italic ? 'italic' : 'normal',
                textDecoration: titleEl.underline ? 'underline' : 'none',
                color: titleEl.color || '#dc2626',
                letterSpacing: '1.2px'
              }}
            >
              {titleEl.text || 'ប័ណ្ណសរសើរ'}
            </div>

            {/* Center: Reference Legal Notice */}
            <div
              style={{
                position: 'absolute',
                top: `${refEl.y}px`,
                left: `${refEl.x || 101}px`,
                width: `${refEl.width || 920}px`,
                textAlign: refEl.align || 'center',
                fontFamily: refEl.fontFamily || "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                fontSize: `${refEl.fontSize || 16}px`,
                fontWeight: refEl.bold ? 'bold' : 'normal',
                fontStyle: refEl.italic ? 'italic' : 'normal',
                textDecoration: refEl.underline ? 'underline' : 'none',
                color: refEl.color || '#1e293b',
                lineHeight: refEl.lineHeight || 1.7,
                letterSpacing: refEl.letterSpacing ? `${refEl.letterSpacing}px` : '0.2px',
                whiteSpace: 'pre-line'
              }}
            >
              {(() => {
                const refText = (refEl.text || 'យោង៖ សេចក្តីណែនាំរបស់ក្រសួងអប់រំ និងកីឡា លេខ ២៤៩១ អយក.បបទ. ថ្ងៃទី១៣ ខែកញ្ញា ឆ្នាំ១៩៩៧\nស្តីពីការវាយតម្លៃការសិក្សារបស់សិស្សនៅសាលាបឋមសិក្សា។').replace(/អយក\.ថបទ\./g, 'អយក.បបទ.');
                const match = refText.match(/^(យោង\s*៖?)/);
                if (!match) return refText;
                return (
                  <>
                    <span
                      style={{
                        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                        fontWeight: 'normal'
                      }}
                    >
                      {match[1]}
                    </span>
                    {refText.slice(match[1].length)}
                  </>
                );
              })()}
            </div>
          </>

          {/* Authority Title (Exact Match with F:\MMO\SMS\សាលាបឋមសិក្សាបុស្សធំ.pdf at y=48.9%) */}
          <div
            style={{
              position: 'absolute',
              top: `${authorityEl.y}px`,
              left: `${authorityEl.x}px`,
              width: `${authorityEl.width || 700}px`,
              textAlign: 'center',
              fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
              fontSize: `${authorityEl.fontSize || 21}px`,
              fontWeight: 'normal',
              lineHeight: authorityEl.lineHeight || 1.7,
              letterSpacing: '0.4px',
              color: '#003380'
            }}
          >
            {authorityEl.text || (schoolInfo.principalTitle && schoolInfo.principalTitle.includes('នាយក') && !schoolInfo.principalTitle.includes('នាយិកា') ? 'នាយកសាលាបឋមសិក្សាបុស្សធំ' : 'នាយិកាសាលាបឋមសិក្សាបុស្សធំ')}
          </div>

          {/* Praise Citation Text (Exact Match with F:\MMO\SMS\សាលាបឋមសិក្សាបុស្សធំ.pdf at y=54.4%) */}
          {/* Praise Citation Text (Exact Match with F:\\MMO\\SMS\\សាលាបឋមសិក្សាបុស្សធំ.pdf with balanced spacing) */}
          <div
            style={{
              position: 'absolute',
              top: `${praiseEl.y}px`,
              left: `${praiseEl.x || 101}px`,
              width: `${praiseEl.width || 920}px`,
              fontFamily: praiseEl.fontFamily || "'Khmer OS Siemreap', 'Siemreap', sans-serif",
              fontSize: `${praiseEl.fontSize || 16}px`,
              fontWeight: praiseEl.bold ? 'bold' : 'normal',
              fontStyle: praiseEl.italic ? 'italic' : 'normal',
              textDecoration: praiseEl.underline ? 'underline' : 'none',
              lineHeight: praiseEl.lineHeight || 1.7,
              letterSpacing: praiseEl.letterSpacing !== undefined ? `${praiseEl.letterSpacing}px` : '0.2px',
              color: praiseEl.color || '#0f172a'
            }}
          >
            {renderDynamicPraiseContent(praiseEl.text, student, gradeResult, studentTeacher, praiseEl.align)}
          </div>
          {/* Left: Principal Signature Block with Official Stamp & Principal Name */}
          <div
            style={{
              position: 'absolute',
              top: `${principalEl.y}px`,
              left: `${principalEl.x}px`,
              width: `${principalEl.width || 220}px`,
              textAlign: 'center',
              zIndex: 20
            }}
          >
            {/* Official School Stamp positioned underneath the text */}
            {certShowStampAndName && (schoolInfo.schoolStamp || '/school_stamp.svg') ? (
              <img
                src={schoolInfo.schoolStamp || '/school_stamp.svg'}
                alt="ត្រាសាលា"
                style={{
                  position: 'absolute',
                  top: `-${Math.round(((schoolInfo.stampSize || 185) - 92) * 0.2 + 4)}px`,
                  left: '50%',
                  transform: 'translateX(-50%) rotate(-4deg)',
                  width: `${schoolInfo.stampSize || 185}px`,
                  height: `${schoolInfo.stampSize || 185}px`,
                  objectFit: 'contain',
                  opacity: 0.88,
                  zIndex: 1,
                  pointerEvents: 'none'
                }}
              />
            ) : null}
            <div style={{ position: 'relative', zIndex: 2 }}>
              <div
                style={{
                  fontSize: '16px',
                  color: '#0f172a',
                  fontWeight: 'normal',
                  fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                  lineHeight: 1.5,
                  whiteSpace: 'nowrap'
                }}
              >
                {schoolInfo.principalApprovalText || 'បានឃើញ និងឯកភាព'}
              </div>
              <div
                style={{
                  fontSize: '16px',
                  fontWeight: 'normal',
                  fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                  color: '#0f172a',
                  marginTop: '8px',
                  lineHeight: 1.5,
                  whiteSpace: 'nowrap'
                }}
              >
                {schoolInfo.principalTitle || 'នាយិកាសាលា'}
              </div>
            </div>
            <div style={{ height: '64px' }} />
            {certShowStampAndName && (
              <div
                style={{
                  fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                  fontSize: '16px',
                  fontWeight: 'normal',
                  color: '#dc2626',
                  lineHeight: 1.5,
                  position: 'relative',
                  left: '2cm',
                  whiteSpace: 'nowrap',
                  letterSpacing: '0.2px',
                  zIndex: 2
                }}
              >
                {cleanPersonName((schoolInfo.principal === 'លោក សុខ ផល្លា' || schoolInfo.principal === 'សុខ ផល្លា' || !schoolInfo.principal) ? 'វ៉ាន់ សាម៉ុន' : schoolInfo.principal)}
              </div>
            )}
          </div>

          {/* Center: 4x6 Photo Slot (Exact Match with F:\MMO\SMS\សាលាបឋមសិក្សាបុស្សធំ.pdf at x=44.35%, y=68.6%) */}
          {certShowPhoto && (
            <div
              style={{
                position: 'absolute',
                top: `${photoEl.y}px`,
                left: `${photoEl.x}px`,
                width: `${photoEl.width || 112}px`,
                height: `${photoEl.height || 148}px`,
                border: '1.5px solid #94a3b8',
                borderRadius: '4px',
                backgroundColor: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                boxSizing: 'border-box',
                zIndex: 20
              }}
            >
              {studentPhoto ? (
                <img
                  src={studentPhoto}
                  alt={student?.nameKh}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#1e293b', fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif", lineHeight: 1.5 }}>
                  <span style={{ fontSize: '14px', fontWeight: 'normal' }}>រូបថត</span>
                  <span style={{ fontSize: '13px', fontWeight: 'normal', marginTop: '2px' }}>4x6</span>
                </div>
              )}
            </div>
          )}

          {/* Right: Date & Homeroom Teacher Block (Exact Match with F:\MMO\SMS\សាលាបឋមសិក្សាបុស្សធំ.pdf at y=64%) */}
          <div
            style={{
              position: 'absolute',
              top: `${teacherEl.y}px`,
              left: `calc(${teacherEl.x}px - 0.5cm)`,
              width: `${teacherEl.width || 420}px`,
              textAlign: 'center',
              zIndex: 20
            }}
          >
            <div
              style={{
                fontSize: '16px',
                color: '#0f172a',
                fontWeight: 'normal',
                fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                lineHeight: 1.5,
                whiteSpace: 'nowrap'
              }}
            >
              {getReportDates('certificate').lunar}
            </div>
            <div
              style={{
                fontSize: '16px',
                color: '#0f172a',
                marginTop: '8px',
                fontWeight: 'normal',
                fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                lineHeight: 1.5,
                whiteSpace: 'nowrap'
              }}
            >
              {getReportDates('certificate').solar}
            </div>
            <div
              style={{
                fontSize: '16px',
                fontWeight: 'normal',
                color: '#0f172a',
                marginTop: '8px',
                fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                lineHeight: 1.5,
                whiteSpace: 'nowrap'
              }}
            >
              {isAllClasses ? 'គណៈគ្រប់គ្រងសាលា' : 'គ្រូបន្ទុកថ្នាក់'}
            </div>
            {renderTeacherSignatureSlot(
              classList.find((c) => c.id === student?.classId || c.name === student?.className) || currentClass,
              42,
              studentTeacher || teacherEl.teacherName,
              certShowStampAndName && !isAllClasses
            )}
            {certShowStampAndName && (
              <div
                style={{
                  position: 'relative',
                  left: '2cm',
                  fontWeight: 'normal',
                  fontSize: '16px',
                  color: '#dc2626',
                  fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                  lineHeight: 1.5,
                  letterSpacing: '0.2px',
                  whiteSpace: 'nowrap'
                }}
              >
                {studentTeacher || teacherEl.teacherName || 'ផាត សីម៉ា'}
              </div>
            )}
          </div>

          {/* Additional Custom Elements from Design Studio */}
          {certElements
            .filter((el) => {
              if (!el || !el.id) return false;
              if (['cert-school', 'cert-kingdom', 'cert-main-title', 'cert-reference', 'cert-authority', 'cert-praise-text', 'cert-principal-block', 'cert-student-slot', 'cert-teacher-block'].includes(el.id)) return false;
              if (el.type === 'signature-principal' || el.type === 'signature-teacher' || el.type === 'photo-slot') return false;
              const t = el.text || '';
              if (t.includes('ប័ណ្ណសរសើរ') && t.length < 50 && (el.y || 0) < 200) return false;
              if (t.includes('យោង៖') && (el.y || 0) < 250) return false;
              if (t.includes('សូមប្រគល់ប័ណ្ណសរសើរ') || ((t.includes('នាយកសាលា') || t.includes('នាយិកាសាលា')) && (el.y || 0) < 350)) return false;
              if (t.includes('សូមសរសើរលើសិស្ស') || t.includes('សូមសរសើរសិស្ស') || t.includes('[ ឈ្មោះសិស្ស ]') || t.includes('[ឈ្មោះសិស្ស]')) return false;
              return true;
            })
            .map((el) => {
              if (el.type === 'image') {
                return (
                  <div
                    key={el.id}
                    style={{
                      position: 'absolute',
                      left: `${el.x}px`,
                      top: `${el.y}px`,
                      width: `${el.width || 120}px`,
                      height: `${el.height || 120}px`,
                      borderRadius: `${el.borderRadius || 0}px`,
                      opacity: el.opacity ?? 1,
                      zIndex: 15
                    }}
                  >
                    <img src={el.src} alt={el.name || ''} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  </div>
                );
              }
              if (el.type === 'text' && el.curved) {
                return (
                  <div
                    key={el.id}
                    style={{
                      position: 'absolute',
                      left: `${el.x}px`,
                      top: `${el.y}px`,
                      width: `${el.width || 340}px`,
                      zIndex: 10
                    }}
                  >
                    <CurvedText
                      id={`cert-custom-${el.id}`}
                      text={el.text || ''}
                      width={el.width || 340}
                      fontSize={el.fontSize || 14}
                      fontFamily={el.fontFamily || "'Khmer OS Siemreap', 'Siemreap', sans-serif"}
                      fontWeight={el.bold ? 800 : 400}
                      fontStyle={el.italic ? 'italic' : 'normal'}
                      textDecoration={el.underline ? 'underline' : 'none'}
                      fill={el.color || '#111827'}
                      curveAmount={el.curveAmount ?? 35}
                      curveDirection={el.curveDirection || 'up'}
                      shadow={getSvgDropShadow(el)}
                    />
                  </div>
                );
              }
              return (
                <div
                  key={el.id}
                  style={{
                    position: 'absolute',
                    left: `${el.x}px`,
                    top: `${el.y}px`,
                    width: el.width ? `${el.width}px` : 'auto',
                    fontSize: `${el.fontSize || 14}px`,
                    fontFamily: el.fontFamily || "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                    fontWeight: el.bold ? 800 : 400,
                    fontStyle: el.italic ? 'italic' : 'normal',
                    textDecoration: el.underline ? 'underline' : 'none',
                    color: el.color || '#111827',
                    textAlign: el.align || 'center',
                    backgroundColor: el.bgColor || 'transparent',
                    whiteSpace: 'pre-line',
                    lineHeight: 1.6,
                    textShadow: computeTextShadow(el),
                    zIndex: 10
                  }}
                >
                  {el.text}
                </div>
              );
            })}
        </div>
      </div>
    );
  };

  return (
    <div className="page-content">
      {/* Dynamic CSS for Print & Multi-page PDF */}
      <style>{`
        @media print {
          @page {
            size: ${reportType === 'tracking_book'
              ? (trackingPaperSize === 'a5' ? 'A5 portrait' : 'A4 landscape')
              : (reportType === 'biodata'
                ? (biodataPaperSize === 'a3' ? 'A3 landscape' : 'A4 landscape')
                : (reportType === 'certificate' || reportType === 'grades' || reportType === 'monthly_attendance_matrix' || reportType === 'attendance' || reportType === 'committee' || reportType === 'class_mgmt_committee' || reportType === 'age_report' || reportType === 'grade_mention_report'
                  ? 'A4 landscape'
                  : (reportType === 'grades_2col' || reportType === 'student_transcript' ? 'A4 portrait' : 'auto')))};
            margin: ${reportType === 'certificate' || reportType === 'grades' || reportType === 'grades_2col' || reportType === 'student_transcript' || reportType === 'tracking_book' || reportType === 'monthly_attendance_matrix' || reportType === 'attendance' || reportType === 'committee' || reportType === 'class_mgmt_committee' || reportType === 'age_report' || reportType === 'grade_mention_report' ? '0mm' : '8mm'};
          }

          html, body {
            background: #ffffff !important;
            background-color: #ffffff !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          /* Hide All App Navigation, Headers, Sidebars, and Controls */
          .sidebar,
          .top-header,
          header,
          header.top-header,
          .header-mobile-brand,
          .header-right,
          .header-left,
          .sidebar-backdrop,
          .mobile-sidebar-close-btn,
          .control-bar,
          .sub-header-banner,
          .btn-action-primary,
          .btn-action-print,
          .btn-action-pdf,
          .no-print,
          .report-floating-zoom-bar,
          .toast-container,
          .modal-overlay,
          button {
            display: none !important;
            visibility: hidden !important;
            position: static !important;
            height: 0 !important;
            min-height: 0 !important;
            max-height: 0 !important;
            width: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            opacity: 0 !important;
          }

          .app-layout,
          .main-wrapper,
          .page-content {
            margin: 0 !important;
            padding: 0 !important;
            padding-top: 0 !important;
            margin-left: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            height: auto !important;
            background: transparent !important;
            background-color: transparent !important;
            border: none !important;
            box-shadow: none !important;
            display: block !important;
            overflow: visible !important;
          }

          /* Reset Scroll Container & Zoom Stage */
          .report-preview-scroll-container {
            background: transparent !important;
            background-color: transparent !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            overflow: visible !important;
            display: block !important;
            width: 100% !important;
            min-height: auto !important;
          }

          .report-zoom-stage {
            zoom: 1 !important;
            transform: none !important;
            margin: 0 auto !important;
            padding: 0 !important;
            display: block !important;
            width: 100% !important;
          }

          #report-pdf-canvas {
            box-shadow: none !important;
            background: transparent !important;
            background-color: transparent !important;
            margin: 0 auto !important;
            padding: 0 !important;
            display: flex !important;
            flex-direction: column !important;
            gap: 0 !important;
          }

          .certificate-page-canvas {
            page-break-after: always !important;
            break-after: page !important;
            box-shadow: none !important;
            margin: 0 auto !important;
            width: 297mm !important;
            height: 210mm !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .grade-report-page-sheet {
            page-break-after: always !important;
            break-after: page !important;
            box-shadow: none !important;
            border: none !important;
            margin: 0 auto !important;
            width: 297mm !important;
            height: 210mm !important;
            min-height: 210mm !important;
            max-height: 210mm !important;
            padding: 6mm 10mm 6mm 10mm !important;
            box-sizing: border-box !important;
            background: #ffffff !important;
            background-color: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .grade-report-page-sheet:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
            margin-bottom: 0 !important;
          }

          .grade-2col-page-sheet {
            page-break-after: always !important;
            break-after: page !important;
            box-shadow: none !important;
            border: none !important;
            margin: 0 auto !important;
            width: 210mm !important;
            height: 297mm !important;
            min-height: 297mm !important;
            max-height: 297mm !important;
            padding: 8mm 10mm 8mm 10mm !important;
            box-sizing: border-box !important;
            background: #ffffff !important;
            background-color: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .grade-2col-page-sheet:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
            margin-bottom: 0 !important;
          }

          .idcard-page-sheet {
            page-break-after: always !important;
            break-after: page !important;
            box-shadow: none !important;
            margin-bottom: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .tracking-book-sheet {
            page-break-after: always !important;
            break-after: page !important;
            box-shadow: none !important;
            border: none !important;
            margin: 0 auto !important;
            width: ${reportType === 'tracking_book' && trackingPaperSize === 'a5' ? '148.5mm' : '297mm'} !important;
            min-height: ${reportType === 'tracking_book' && trackingPaperSize === 'a5' ? '206mm' : '210mm'} !important;
            height: auto !important;
            padding: ${reportType === 'tracking_book' && trackingPaperSize === 'a5' ? '5mm 6mm' : '5mm 8mm'} !important;
            box-sizing: border-box !important;
            background: #ffffff !important;
            background-color: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .tracking-book-sheet:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
            margin-bottom: 0 !important;
          }

          .attendance-matrix-page-sheet {
            page-break-after: always !important;
            break-after: page !important;
            box-shadow: none !important;
            border: none !important;
            margin: 0 auto !important;
            width: 297mm !important;
            height: 210mm !important;
            min-height: 210mm !important;
            max-height: 210mm !important;
            padding: 6mm 8mm 6mm 8mm !important;
            box-sizing: border-box !important;
            background: #ffffff !important;
            background-color: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .attendance-matrix-page-sheet:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
            margin-bottom: 0 !important;
          }

          .biodata-page-sheet {
            box-shadow: none !important;
            margin: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          #report-pdf-canvas {
            gap: 0 !important;
          }

          .class-mgmt-page-sheet {
            box-shadow: none !important;
            height: 204mm !important;
            min-height: 204mm !important;
            max-height: 204mm !important;
            margin: 0 !important;
          }

          .class-mgmt-page-sheet:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
          }
        }
      `}</style>

      {/* Control Bar */}
      <div className="control-bar no-print">
        <div className="control-bar-left" style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '8px', width: '100%', minWidth: 0 }}>
          {/* 3 Report Submenu Tabs */}
          {(() => {
            const normalizedType = reportType === 'monthly_attendance_matrix' ? 'attendance' : reportType;
            const activeSubmenu =
              REPORT_SUBMENUS.find((sm) => sm.items.some((item) => item.value === normalizedType)) ||
              REPORT_SUBMENUS[0];

            return (
              <>
                {/* 3 Report Submenu Tabs */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    width: '100%',
                    overflowX: 'auto',
                    scrollbarWidth: 'none',
                    padding: '4px',
                    backgroundColor: '#f1f5f9',
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0'
                  }}
                >
                  {REPORT_SUBMENUS.map((sm) => {
                    const isActive = activeSubmenu.id === sm.id;
                    return (
                      <button
                        key={sm.id}
                        type="button"
                        onClick={() => {
                          if (!isActive && sm.items[0]) {
                            setReportType(sm.items[0].value);
                          }
                        }}
                        style={{
                          flex: '1 0 auto',
                          padding: '7px 10px',
                          borderRadius: '8px',
                          border: 'none',
                          fontSize: '12px',
                          fontWeight: isActive ? 700 : 600,
                          fontFamily: 'inherit',
                          whiteSpace: 'nowrap',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          backgroundColor: isActive ? 'var(--primary-red, #1e3a8a)' : 'transparent',
                          color: isActive ? '#ffffff' : '#475569',
                          boxShadow: isActive ? '0 2px 6px rgba(15, 23, 42, 0.16)' : 'none'
                        }}
                      >
                        {sm.label}
                      </button>
                    );
                  })}
                </div>

                {/* Main Top Row: Report Type Selector + Filter Button + Quick Print */}
                <div className="reports-top-controls-row">
                  {/* Report Type Selector (Filtered by active submenu) */}
                  <select
                    className="filter-select report-type-select"
                    value={normalizedType}
                    onChange={(e) => setReportType(e.target.value)}
                    style={{ fontWeight: 800, color: '#82101e' }}
                  >
                    {activeSubmenu.items.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>

            {/* Filter Toggle Button */}
            <button
              type="button"
              className={`btn-report-toolbar-action btn-report-filter ${showMobileFilters ? 'active' : ''}`}
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              title={showMobileFilters ? 'លាក់ផ្ទាំងត្រងជម្រើស' : 'បង្ហាញផ្ទាំងត្រងជម្រើស (ថ្នាក់, ខែ...)'}
              aria-label="Filter"
            >
              <Filter size={16} />
              {(selectedClassId !== 'all' || (isPeriodFilterSupported && periodFilterType !== 'monthly') || effectiveAcademicYear !== defaultSchoolAcademicYear) && (
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: '#1d4ed8',
                    display: 'inline-block'
                  }}
                />
              )}
            </button>

            {/* Setting Button (Placed directly next to Filter!) */}
            <button
              type="button"
              className="btn-report-toolbar-action btn-report-setting"
              onClick={() => handleOpenSettingsModal()}
              title="កំណត់ទម្រង់របាយការណ៍ (កម្ពស់តារាង, ត្រា, ទម្រង់...)"
              aria-label="Setting"
            >
              <Settings size={16} color="#0284c7" />
            </button>

            {/* Print Button */}
            <button
              type="button"
              className="btn-report-toolbar-action btn-report-print"
              onClick={handlePrint}
              title="បោះពុម្ពរបាយការណ៍"
              aria-label="បោះពុម្ព"
            >
              <Printer size={16} />
            </button>
                </div>
              </>
            );
          })()}

          {/* Collapsible Filter Panel (ថ្នាក់, ខែ និងជម្រើសត្រងនានា) */}
          <div
            className={`filter-group-collapsible ${showMobileFilters ? 'expanded' : ''}`}
            style={{
              display: showMobileFilters ? 'flex' : 'none',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
              width: '100%',
              padding: '8px 10px',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              marginTop: '4px'
            }}
          >
            {/* Class Selector */}
            <select
              className="filter-select"
              value={selectedClassId}
              onChange={(e) => {
                setSelectedClassId(e.target.value);
                setSelectedStudentId('');
              }}
            >
              {!isTeacherScoped && (
                <option value="all">គ្រប់ថ្នាក់ទាំងអស់ (សរុប {studentList.length} នាក់)</option>
              )}
              {classList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.room})
                </option>
              ))}
            </select>

            {isAllClasses && (reportType === 'honors' || reportType === 'grades' || reportType === 'grades_2col' || reportType === 'attendance' || reportType === 'monthly_attendance_matrix' || reportType === 'book_borrowing' || reportType === 'inventory' || reportType === 'committee' || reportType === 'class_mgmt_committee') && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  backgroundColor: '#ecfdf5',
                  color: '#047857',
                  border: '1px solid #a7f3d0',
                  borderRadius: '6px',
                  padding: '4px 9px',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  whiteSpace: 'nowrap'
                }}
                title="បង្កើតតារាងដាច់ដោយឡែកតាមថ្នាក់នីមួយៗ"
              >
                ✓ បំបែកតាមថ្នាក់នីមួយៗ ({reportType === 'honors' ? honorsSheets.length : targetClasses.length} ថ្នាក់)
              </span>
            )}

            {/* Period Filter (តាមខែ, ឆមាស និង ឆ្នាំ) for Score/Breakdown Reports */}
            {isPeriodFilterSupported && (
              <>
                <select
                  className="filter-select"
                  value={periodFilterType}
                  onChange={(e) => setPeriodFilterType(e.target.value)}
                  style={{ fontWeight: 700, color: '#0369a1' }}
                  title="ជ្រើសរើសប្រភេទរយៈពេល (តាមខែ ឆមាស ឬឆ្នាំ)"
                >
                  <option value="monthly">តាមខែ</option>
                  <option value="semester">តាមឆមាស</option>
                  <option value="annual">ប្រចាំឆ្នាំ</option>
                </select>

                {periodFilterType === 'monthly' && (
                  <select
                    className="filter-select"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    title="ជ្រើសរើសខែសម្រាប់ស្រង់ពិន្ទុ និងនិទ្ទេស"
                  >
                    {months.map((m) => (
                      <option key={m} value={m}>
                        ប្រចាំខែ {m}
                      </option>
                    ))}
                  </select>
                )}

                {periodFilterType === 'semester' && (
                  <select
                    className="filter-select"
                    value={selectedSemester}
                    onChange={(e) => setSelectedSemester(e.target.value)}
                    style={{ fontWeight: 700, color: '#0f172a' }}
                    title="ជ្រើសរើសឆមាស"
                  >
                    <option value="1">ឆមាសទី ១</option>
                    <option value="2">ឆមាសទី ២</option>
                  </select>
                )}
              </>
            )}

            {/* Month-only Selector for Attendance Matrix Reports */}
            {(reportType === 'attendance' || reportType === 'monthly_attendance_matrix') && (
              <select
                className="filter-select"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              >
                {months.map((m) => (
                  <option key={m} value={m}>
                    ប្រចាំខែ {m}
                  </option>
                ))}
              </select>
            )}

            {/* Academic Year Selector */}
            {(isPeriodFilterSupported || reportType === 'age_report' || reportType === 'stats') && (
              <select
                className="filter-select"
                value={effectiveAcademicYear}
                onChange={(e) => setSelectedAcademicYear(e.target.value)}
                title="ជ្រើសរើសឆ្នាំសិក្សា"
              >
                {academicYearOptions.map((yr) => (
                  <option key={yr} value={yr}>
                    ឆ្នាំសិក្សា {yr}
                  </option>
                ))}
              </select>
            )}

            {/* Certificate Mode Selector (Single vs Top 5 vs All) */}
            {reportType === 'certificate' && (
              <select
                className="filter-select"
                value={certMode}
                onChange={(e) => setCertMode(e.target.value)}
                style={{ fontWeight: 800, color: '#82101e' }}
              >
                <option value="single">ប័ណ្ណទោល (សិស្ស ១ នាក់)</option>
                <option value="top5">ប័ណ្ណសិស្សឆ្នើម Top 5 (៥ សន្លឹក)</option>
                <option value="all">ប័ណ្ណសិស្សទាំងអស់ ({rankedStudents.length} សន្លឹក)</option>
              </select>
            )}

            {/* Tracking Book Mode Selector (Single vs All) */}
            {reportType === 'tracking_book' && (
              <select
                className="filter-select"
                value={trackingBookMode}
                onChange={(e) => setTrackingBookMode(e.target.value)}
                style={{ fontWeight: 800, color: '#0288d1' }}
              >
                <option value="single">សៀវភៅទោល (សិស្ស ១ នាក់)</option>
                <option value="all">សៀវភៅសិស្សទាំងអស់ ({classStudents.length} សន្លឹក - A4)</option>
              </select>
            )}

            {/* Student Transcript Mode Selector (Single vs All) */}
            {reportType === 'student_transcript' && (
              <select
                className="filter-select"
                value={transcriptMode}
                onChange={(e) => setTranscriptMode(e.target.value)}
                style={{ fontWeight: 800, color: '#1e3a8a' }}
              >
                <option value="single">ព្រឹត្តិបត្រទោល (សិស្ស ១ នាក់)</option>
                <option value="all">ព្រឹត្តិបត្រសិស្សទាំងអស់ ({rankedStudents.length} សន្លឹក - A4)</option>
              </select>
            )}

            {/* Student Selector (When on Single Certificate, Single ID Card, Single Tracking Book, or Single Transcript) */}
            {((reportType === 'certificate' && certMode === 'single') || (reportType === 'idcard' && idCardMode === 'single') || (reportType === 'tracking_book' && trackingBookMode === 'single') || (reportType === 'student_transcript' && transcriptMode === 'single')) && (
              <select
                className="filter-select"
                value={selectedStudentId || currStudent.id}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                style={{ fontWeight: 700, color: '#1565c0' }}
              >
                {rankedStudents.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.rank ? `[លេខ ${st.rank}] ` : ''}{st.nameKh} ({st.gender}) {isAllClasses && st.className ? `• ${st.className} ` : ''}- {st.id}
                  </option>
                ))}
              </select>
            )}

            {/* ID Card Mode Toggle (Single vs All) */}
            {reportType === 'idcard' && (
              <select
                className="filter-select"
                value={idCardMode}
                onChange={(e) => setIdCardMode(e.target.value)}
                style={{ fontWeight: 700 }}
              >
                <option value="single">កាតទោល (Single Preview)</option>
                <option value="all">កាតសិស្សទាំងអស់ ({classStudents.length} នាក់ - A4)</option>
              </select>
            )}
          </div>
        </div>

        {/* Desktop-Only Action Buttons */}
        <div className="control-bar-right desktop-only">
          {/* Export Biodata Excel Button */}
          {reportType === 'biodata' && (
            <button
              className="btn-action-primary"
              style={{ backgroundColor: '#0284c7', display: 'flex', alignItems: 'center', gap: '6px' }}
              onClick={handleExportBiodataExcel}
              title="ទាញយកជាឯកសារ Excel/CSV (UTF-8)"
            >
              <Download size={16} />
              <span>ទាញយក Excel (CSV)</span>
            </button>
          )}

          {/* Batch Individual Download Button (When in Certificate multi mode) */}
          {reportType === 'certificate' && certMode !== 'single' && (
            <button
              className="btn-action-primary"
              style={{ backgroundColor: '#0284c7', display: 'flex', alignItems: 'center', gap: '6px' }}
              onClick={handleDownloadIndividualPDFs}
              disabled={isGenerating}
              title="ទាញយកជា PDF ដាច់ដោយឡែកម្នាក់មួយសន្លឹក"
            >
              <Download size={16} />
              <span>ទាញយកម្នាក់មួយៗ ({certStudents.length})</span>
            </button>
          )}
        </div>
      </div>



      {/* REPORT VIEWER CANVAS CONTAINER WITH VISIBLE SCROLLBAR & ZOOM STAGE */}
      <div className="report-preview-scroll-container" ref={scrollContainerRef}>
        <div
          className="report-zoom-stage"
          style={{
            zoom: isGenerating ? 1 : zoomLevel,
            '--report-zoom': isGenerating ? 1 : zoomLevel
          }}
        >
        {/* =========================================================================
            REPORT 1: តារាងកិត្តិយស (HONORS ROLL TOP 5) - USING SAVED MASTER TEMPLATE
            ========================================================================= */}
        {reportType === 'honors' && (
          <div
            ref={reportRef}
            id="report-pdf-canvas"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: isGenerating ? '0px' : (honorsSheets.length > 1 ? '32px' : '0px')
            }}
          >
            {honorsSheets.map((sheet, sheetIdx) => {
              const cls = sheet.classInfo;
              const sheetTop5 = sheet.top5Students;
              const isLastSheet = sheetIdx === honorsSheets.length - 1;
              return (
                <div
                  key={cls?.id || `honors-sheet-${sheetIdx}`}
                  style={{
                    width: dimensions.width,
                    minHeight: dimensions.minHeight,
                    backgroundColor: '#ffffff',
                    position: 'relative',
                    boxSizing: 'border-box',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                    fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                    overflow: 'hidden',
                    pageBreakAfter: isLastSheet ? 'auto' : 'always',
                    breakAfter: isLastSheet ? 'auto' : 'page',
                    pageBreakInside: 'avoid',
                    breakInside: 'avoid'
                  }}
                >
            {(selectedHonorsDriveFrame || driveFrames[0])?.imageUrl && (
              <FrameOverlay
                frameStyle="custom"
                frameColor="#d4af37"
                frameThickness={4}
                customFrameImage={(selectedHonorsDriveFrame || driveFrames[0]).imageUrl}
                inset="0mm"
              />
            )}

            {/* Official Header Matching Score Table (តារាងពិន្ទុ) */}
            <div style={{ position: 'relative', zIndex: 10, padding: 'calc(28px + 1cm) 40px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                {/* Top Left: School Administration Hierarchy */}
                <div
                  style={{
                    textAlign: 'left',
                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                    fontWeight: 'normal',
                    lineHeight: 1.7,
                    paddingTop: '24px'
                  }}
                >
                  <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', whiteSpace: 'nowrap' }}>
                    ការិយាល័យអប់រំ យុវជន និងកីឡា
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', whiteSpace: 'nowrap' }}>
                    ស្រុក{(schoolInfo.district || 'ត្រាំកក់').replace(/^ស្រុក\s*/, '')}
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', whiteSpace: 'nowrap' }}>
                    សាលាបឋមសិក្សា{(schoolInfo.nameKh || 'បុស្សធំ').replace(/^សាលាបឋមសិក្សា\s*/, '')}
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', whiteSpace: 'nowrap' }}>
                    {formatHonorsClassHeader(cls?.name)}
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

              {/* Center: Honors Title & Academic Year (Exact Match with តារាងពិន្ទុ) */}
              <div style={{ textAlign: 'center', marginTop: '4px' }}>
                <div
                  style={{
                    fontFamily: 'var(--font-formal)',
                    fontSize: '22px',
                    fontWeight: 'normal',
                    color: '#0288d1',
                    margin: '0 0 1px 0',
                    letterSpacing: '0.5px'
                  }}
                >
                  តារាងកិត្តិយស{periodTitlePrefix}
                </div>
                <div style={{ fontSize: '14px', fontWeight: 'normal', color: '#0288d1', marginTop: '1px' }}>
                  {`ឆ្នាំសិក្សា ៖ ${effectiveAcademicYear}`}
                </div>
                <KingdomFlourish color="#0288d1" width={140} />
              </div>
            </div>

            {/* Centered Top-5 Honors Pyramid Layout (Always centered on A4/A5) */}
            {(() => {
              const studentSlots = [0, 1, 2, 3, 4].map((idx) => {
                const student = sheetTop5[idx];
                if (!student) return null;
                const slotEl = honorsElements.find((e) => e.id === `student-${idx + 1}`) || {};
                const actualRank =
                  typeof student.rank === 'number' && student.rank > 0
                    ? student.rank
                    : (slotEl.rank || (idx + 1));
                return { idx, student, rank: actualRank };
              });

              const renderStudentCard = ({ idx, student, rank }) => {
                const isEmptySlot = Boolean(student?.isEmpty) || !student?.nameKh || (student?.total || 0) <= 0;
                const photoKey = student?.id || `${cls?.id || 'cls'}_${idx}`;
                const realPhoto = isEmptySlot ? null : (customPhotos[photoKey] || (!isAllClasses ? customPhotos[idx] : null) || student?.photo || null);
                const cardBg = isEmptySlot ? '#ffffff' : (realPhoto ? '#e8e8e8' : HONOR_AVATAR_BG_TINTS[idx % HONOR_AVATAR_BG_TINTS.length]);
                return (
                  <div
                    key={`honors-student-${sheetIdx}-${idx + 1}`}
                    style={{
                      width: '120px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      position: 'relative',
                      zIndex: 20
                    }}
                  >
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '103.5px',
                        height: '138px',
                        aspectRatio: '3 / 4',
                        border: '3px solid #82101e',
                        borderRadius: '6px',
                        overflow: 'hidden',
                        backgroundColor: cardBg,
                        boxShadow: '0 3px 8px rgba(0,0,0,0.15)',
                        position: 'relative',
                        cursor: isEmptySlot ? 'default' : 'pointer'
                      }}
                      title={isEmptySlot ? undefined : 'ចុចលើរូបដើម្បីប្ដូររូបថត'}
                    >
                      {!isEmptySlot && renderStudentAvatarImg(realPhoto, student?.gender, student.nameKh, idx)}
                      {!isEmptySlot && (
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => handlePhotoUpload(photoKey, e)}
                        />
                      )}
                    </label>

                    <div
                      style={{
                        position: 'absolute',
                        left: '-6px',
                        top: '-14px',
                        zIndex: 25,
                        pointerEvents: 'none'
                      }}
                    >
                      <AwardRibbonBadge rank={rank} size={48} />
                    </div>

                    <StudentNameRibbon name={isEmptySlot ? '' : student.nameKh} rankIndex={idx} />
                  </div>
                );
              };

              return (
                <div style={{ position: 'relative', zIndex: 10, padding: '16px 48px 36px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  {/* Row 1: Rank 1 */}
                  <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
                    {studentSlots[0] && renderStudentCard(studentSlots[0])}
                  </div>

                  {/* Row 2: Rank 2 & Rank 3 */}
                  {(studentSlots[1] || studentSlots[2]) && (
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 'calc(150px + 4cm)', width: '100%', marginTop: '14px' }}>
                      {studentSlots[1] && renderStudentCard(studentSlots[1])}
                      {studentSlots[2] && renderStudentCard(studentSlots[2])}
                    </div>
                  )}

                  {/* Row 3: Rank 4 & Rank 5 */}
                  {(studentSlots[3] || studentSlots[4]) && (
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 'calc(150px + 4cm)', width: '100%', marginTop: '14px' }}>
                      {studentSlots[3] && renderStudentCard(studentSlots[3])}
                      {studentSlots[4] && renderStudentCard(studentSlots[4])}
                    </div>
                  )}

                  {/* Bottom Signatures (Matching Certificate Footer Style) */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%', padding: '0 10px', marginTop: '30px', boxSizing: 'border-box' }}>
                    {/* Left: Principal & Official Stamp */}
                    <div style={{ width: '210px', textAlign: 'center', position: 'relative', paddingTop: '10px', zIndex: 20 }}>
                      {(schoolInfo.schoolStamp || '/school_stamp.svg') ? (
                        <img
                          src={schoolInfo.schoolStamp || '/school_stamp.svg'}
                          alt="ត្រាសាលា"
                          style={{
                            position: 'absolute',
                            top: `-${Math.round(((schoolInfo.stampSize || 185) - 92) * 0.2 + 2)}px`,
                            left: '50%',
                            transform: 'translateX(-50%) rotate(-4deg)',
                            width: `${Math.round((schoolInfo.stampSize || 185) * 0.9)}px`,
                            height: `${Math.round((schoolInfo.stampSize || 185) * 0.9)}px`,
                            objectFit: 'contain',
                            opacity: 0.88,
                            zIndex: 1,
                            pointerEvents: 'none'
                          }}
                        />
                      ) : null}
                      <div style={{ position: 'relative', zIndex: 2 }}>
                        <div
                          style={{
                            fontSize: '14px',
                            color: '#0f172a',
                            fontWeight: 'normal',
                            fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                            lineHeight: 1.5,
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {schoolInfo.principalApprovalText || 'បានឃើញ និងឯកភាព'}
                        </div>
                        <div
                          style={{
                            fontSize: '14px',
                            fontWeight: 'normal',
                            fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                            color: '#0f172a',
                            marginTop: '6px',
                            lineHeight: 1.5,
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {schoolInfo.principalTitle || 'នាយិកាសាលា'}
                        </div>
                      </div>
                      <div style={{ height: '52px' }} />
                      <div
                        style={{
                          fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                          fontSize: '14px',
                          fontWeight: 'normal',
                          color: '#dc2626',
                          lineHeight: 1.5,
                          position: 'relative',
                          left: '2cm',
                          whiteSpace: 'nowrap',
                          letterSpacing: '0.2px',
                          zIndex: 2
                        }}
                      >
                        {cleanPersonName((schoolInfo.principal === 'លោក សុខ ផល្លា' || schoolInfo.principal === 'សុខ ផល្លា' || !schoolInfo.principal) ? 'វ៉ាន់ សាម៉ុន' : schoolInfo.principal)}
                      </div>
                    </div>

                    {/* Right: Lunar/Solar Date & Homeroom Teacher */}
                    <div style={{ width: '290px', textAlign: 'center', zIndex: 20 }}>
                      <div
                        style={{
                          fontSize: '13.5px',
                          color: '#0f172a',
                          fontWeight: 'normal',
                          fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                          lineHeight: 1.5,
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {getReportDates('honors').lunar}
                      </div>
                      <div
                        style={{
                          fontSize: '13.5px',
                          color: '#0f172a',
                          marginTop: '5px',
                          fontWeight: 'normal',
                          fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                          lineHeight: 1.5,
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {getReportDates('honors').solar}
                      </div>
                      <div
                        style={{
                          fontSize: '14px',
                          fontWeight: 'normal',
                          color: '#0f172a',
                          marginTop: '6px',
                          fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                          lineHeight: 1.5,
                          whiteSpace: 'nowrap'
                        }}
                      >
                        គ្រូបន្ទុកថ្នាក់
                      </div>
                      {renderTeacherSignatureSlot(cls, 38, cls?.homeroomTeacher)}
                      <div
                        style={{
                          position: 'relative',
                          left: '2cm',
                          fontWeight: 'normal',
                          fontSize: '14px',
                          color: '#dc2626',
                          fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                          lineHeight: 1.5,
                          letterSpacing: '0.2px',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {cleanPersonName(cls?.homeroomTeacher || 'ផាត សីម៉ា')}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Custom Additional Elements (Images / Extra Text from Design Studio) */}
            {honorsElements
              .filter((el) => !['school-header', 'kingdom-header', 'main-title', 'subtitle-month', 'class-title', 'student-1', 'student-2', 'student-3', 'student-4', 'student-5', 'principal-block', 'teacher-block'].includes(el.id) && el.type !== 'student-slot' && el.type !== 'signature-principal' && el.type !== 'signature-teacher')
              .map((el) => {
              // Image Elements (Custom uploaded images or preset graphics)
              if (el.type === 'image') {
                return (
                  <div
                    key={el.id}
                    style={{
                      position: 'absolute',
                      left: `${el.x}px`,
                      top: `${el.y}px`,
                      width: `${el.width || 120}px`,
                      height: `${el.height || 120}px`,
                      borderRadius: `${el.borderRadius || 0}px`,
                      opacity: el.opacity ?? 1,
                      zIndex: 15,
                      pointerEvents: 'none'
                    }}
                  >
                    <img
                      src={el.src}
                      alt={el.name || 'Graphic'}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        borderRadius: `${el.borderRadius || 0}px`,
                        display: 'block'
                      }}
                    />
                  </div>
                );
              }

              // 1. Text elements (Titles, Headers, etc.)
              if (el.type === 'text') {
                let displayText = el.text || '';
                // Dynamic replacements
                displayText = displayText
                  .replace(/\[ខែជាក់ស្តែង\]/g, periodFilterType === 'semester' ? `ឆមាសទី ${toKhmerNum(selectedSemester)}` : periodFilterType === 'annual' ? `ឆ្នាំសិក្សា ${effectiveAcademicYear}` : selectedMonth)
                  .replace(/\[ថ្នាក់រៀនជាក់ស្តែង\]/g, `${cls?.name || 'ថ្នាក់ទី១ក'} (${cls?.shift || ''})`);

                if (el.curved) {
                  return (
                    <div
                      key={el.id}
                      style={{
                        position: 'absolute',
                        left: `${el.x}px`,
                        top: `${el.y}px`,
                        width: el.width ? `${el.width}px` : '340px',
                        zIndex: 10
                      }}
                    >
                      <CurvedText
                        id={`honors-${sheetIdx}-${el.id}`}
                        text={displayText}
                        width={el.width || 340}
                        fontSize={el.fontSize || 14}
                        fontFamily={el.fontFamily || "'Khmer OS Siemreap', 'Siemreap', sans-serif"}
                        fontWeight={el.bold ? 800 : 400}
                        fontStyle={el.italic ? 'italic' : 'normal'}
                        textDecoration={el.underline ? 'underline' : 'none'}
                        fill={el.color || '#111827'}
                        curveAmount={el.curveAmount ?? 35}
                        curveDirection={el.curveDirection || 'up'}
                        shadow={getSvgDropShadow(el)}
                      />
                    </div>
                  );
                }

                return (
                  <div
                    key={el.id}
                    style={{
                      position: 'absolute',
                      left: `${el.x}px`,
                      top: `${el.y}px`,
                      width: el.width ? `${el.width}px` : 'auto',
                      fontFamily: el.fontFamily || "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                      fontSize: `${el.fontSize || 14}px`,
                      fontWeight: el.bold ? 800 : 400,
                      fontStyle: el.italic ? 'italic' : 'normal',
                      textDecoration: el.underline ? 'underline' : 'none',
                      color: el.color || '#111827',
                      textAlign: el.align || 'center',
                      backgroundColor: el.bgColor || 'transparent',
                      whiteSpace: 'pre-line',
                      lineHeight: 1.4,
                      textShadow: computeTextShadow(el),
                      zIndex: 10
                    }}
                  >
                    {displayText}
                  </div>
                );
              }

              return null;
            })}
                </div>
              );
            })}
          </div>
        )}

        {/* =========================================================================
            REPORT 2: ប័ណ្ណសរសើរ (CERTIFICATE OF COMMENDATION) - USING SAVED MASTER TEMPLATE
            ========================================================================= */}
        {reportType === 'certificate' && (
          <div
            ref={reportRef}
            id="report-pdf-canvas"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: certMode === 'single' ? '0' : '32px'
            }}
          >
            {certStudents.map((st, i) => renderCertificateItem(st, i))}
          </div>
        )}

        {/* =========================================================================
            REPORT 3: កាតសិស្ស (STUDENT ID CARD) - USING SAVED MASTER TEMPLATE
            ========================================================================= */}
        {reportType === 'idcard' && (
          <div ref={reportRef} id="report-pdf-canvas">
            {/* SINGLE ID CARD PREVIEW */}
            {idCardMode === 'single' && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px'
                }}
              >
                {/* Lanyard Hole Preview */}
                <div
                  style={{
                    width: '50px',
                    height: '16px',
                    borderRadius: '8px',
                    backgroundColor: '#1e293b',
                    border: '2px solid #94a3b8',
                    marginBottom: '-6px',
                    zIndex: 10
                  }}
                />

                <div
                  style={{
                    width: '320px',
                    height: '480px',
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    position: 'relative',
                    boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
                    fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                    border: '2px solid #cbd5e1',
                    overflow: 'hidden'
                  }}
                >
                  {/* Header Maroon Background Banner */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: '95px',
                      backgroundColor: '#82101e',
                      borderBottom: '3px solid #ffca28',
                      pointerEvents: 'none'
                    }}
                  />

                  {/* Render Elements Populated with Selected Real Student */}
                  {idCardElements.map((el) => {
                    if (el.type === 'photo-slot') {
                      const realPhoto = customPhotos[currStudent?.id] || currStudent?.photo || null;
                      return (
                        <div
                          key={el.id}
                          style={{
                            position: 'absolute',
                            left: `${el.x}px`,
                            top: `${el.y}px`,
                            width: `${el.width || 100}px`,
                            height: `${el.height || 115}px`,
                            borderRadius: '8px',
                            border: '2px solid #82101e',
                            overflow: 'hidden',
                            backgroundColor: '#e8e8e8',
                            boxShadow: '0 3px 8px rgba(0,0,0,0.15)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 20
                          }}
                        >
                          {renderStudentAvatarImg(realPhoto, currStudent?.gender, currStudent?.nameKh)}
                        </div>
                      );
                    }

                    if (el.type === 'text') {
                      let displayText = el.text || '';

                      if (el.id === 'id-student-name') {
                        displayText = currStudent.nameKh;
                      } else if (el.id === 'id-student-latin') {
                        displayText = currStudent.nameEn || 'STUDENT NAME';
                      } else if (el.id === 'id-details') {
                        displayText = `អត្តលេខ ៖ ${currStudent.id}\nថ្នាក់រៀន ៖ ${currStudent.className || currentClass.name}\nថ្ងៃកំណើត ៖ ${currStudent.dob || '2014-01-01'}\nអាណាព្យាបាល ៖ ${currStudent.guardianPhone || '012 345 678'}`;
                      } else if (el.id === 'id-barcode') {
                        displayText = `||||| ${currStudent.id} |||||`;
                      }

                      if (el.curved) {
                        return (
                          <div
                            key={el.id}
                            style={{
                              position: 'absolute',
                              left: `${el.x}px`,
                              top: `${el.y}px`,
                              width: el.width ? `${el.width}px` : '290px',
                              zIndex: 10
                            }}
                          >
                            <CurvedText
                              id={`id-${el.id}`}
                              text={displayText}
                              width={el.width || 290}
                              fontSize={el.fontSize || 12}
                              fontFamily={el.fontFamily || "'Khmer OS Siemreap', 'Siemreap', sans-serif"}
                              fontWeight={el.bold ? 800 : 400}
                              fontStyle={el.italic ? 'italic' : 'normal'}
                              textDecoration={el.underline ? 'underline' : 'none'}
                              fill={el.color || '#111827'}
                              curveAmount={el.curveAmount ?? 35}
                              curveDirection={el.curveDirection || 'up'}
                              shadow={getSvgDropShadow(el)}
                            />
                          </div>
                        );
                      }

                      return (
                        <div
                          key={el.id}
                          style={{
                            position: 'absolute',
                            left: `${el.x}px`,
                            top: `${el.y}px`,
                            width: el.width ? `${el.width}px` : 'auto',
                            fontFamily: el.fontFamily || "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                            fontSize: `${el.fontSize || 12}px`,
                            fontWeight: el.bold ? 800 : 400,
                            fontStyle: el.italic ? 'italic' : 'normal',
                            textDecoration: el.underline ? 'underline' : 'none',
                            color: el.color || '#111827',
                            textAlign: el.align || 'center',
                            backgroundColor: el.bgColor || 'transparent',
                            whiteSpace: 'pre-line',
                            lineHeight: 1.4,
                            padding: '2px 4px',
                            textShadow: computeTextShadow(el),
                            zIndex: 10
                          }}
                        >
                          {displayText}
                        </div>
                      );
                    }

                    return null;
                  })}
                </div>
              </div>
            )}

            {/* ALL CLASS STUDENTS ID CARD BATCH SHEET (PRINT READY - PAGINATED 8 CARDS PER A4) */}
            {idCardMode === 'all' && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '32px' }}>
                {idCardPages.map((pageStudents, pageIdx) => (
                  <div
                    key={pageIdx}
                    className="idcard-page-sheet"
                    style={{
                      width: '210mm',
                      minHeight: '297mm',
                      height: '297mm',
                      backgroundColor: '#ffffff',
                      padding: '10mm 12mm',
                      boxSizing: 'border-box',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, 1fr)',
                      gridTemplateRows: 'repeat(4, 63mm)',
                      gap: '5mm 10mm',
                      fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                      pageBreakAfter: 'always',
                      breakAfter: 'page',
                      pageBreakInside: 'avoid',
                      breakInside: 'avoid',
                      overflow: 'hidden',
                      position: 'relative'
                    }}
                  >
                    {pageStudents.map((st) => (
                      <div
                        key={st.id}
                        style={{
                          height: '63mm',
                          backgroundColor: '#ffffff',
                          borderRadius: '8px',
                          border: '1.5px solid #82101e',
                          overflow: 'hidden',
                          position: 'relative',
                          display: 'flex',
                          flexDirection: 'column',
                          boxSizing: 'border-box'
                        }}
                      >
                        <div style={{ backgroundColor: '#82101e', color: '#fff', padding: '4px 6px', textAlign: 'center' }}>
                          <div style={{ fontSize: '8px' }}>ព្រះរាជាណាចក្រកម្ពុជា • {schoolInfo.nameKh}</div>
                          <div style={{ fontSize: '10px', fontWeight: 800, color: '#ffd54f' }}>ប័ណ្ណសម្គាល់ខ្លួនសិស្ស</div>
                        </div>

                        <div style={{ display: 'flex', padding: '6px 8px', gap: '8px', flex: 1, alignItems: 'center' }}>
                          <div
                            style={{
                              width: '48px',
                              height: '58px',
                              borderRadius: '5px',
                              border: '1.5px solid #82101e',
                              backgroundColor: '#e8e8e8',
                              overflow: 'hidden',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}
                          >
                            {renderStudentAvatarImg(customPhotos[st.id] || st.photo || null, st.gender, st.nameKh)}
                          </div>

                          <div style={{ flex: 1, fontSize: '9.5px', lineHeight: 1.35 }}>
                            <div style={{ fontSize: '12px', fontWeight: 800, color: '#82101e' }}>{st.nameKh}</div>
                            <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#666', textTransform: 'uppercase' }}>{st.nameEn}</div>
                            <div style={{ marginTop: '2px', color: '#333' }}>អត្តលេខ ៖ <strong>{st.id}</strong> • ភេទ ៖ <strong>{st.gender}</strong></div>
                            <div style={{ color: '#333' }}>ថ្នាក់ ៖ <strong>{st.className || currentClass.name}</strong></div>
                            <div style={{ color: '#333' }}>ថ្ងៃកំណើត ៖ <strong>{st.dob}</strong></div>
                            <div style={{ color: '#333' }}>ទូរស័ព្ទ ៖ <strong>{st.guardianPhone}</strong></div>
                          </div>
                        </div>

                        <div style={{ borderTop: '1px solid #eee', padding: '2px 8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fafafa', fontSize: '8px' }}>
                          <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>|||| {st.id} ||||</span>
                          <span style={{ color: '#82101e', fontWeight: 700 }}>នាយក ៖ {schoolInfo.principal}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            REPORT 4: FULL CLASS MONTHLY GRADE & RANK SHEET (MOEYS STANDARD - IMAGE 2)
            ========================================================================= */}
        {reportType === 'grades' && (() => {
          const totalGradeStudents = rankedStudents.length;
          const femaleGradeStudents = rankedStudents.filter(
            (st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស'
          ).length;

          const b1Students = rankedStudents.filter((st) => st.avg < 5.0);
          const b1Count = b1Students.length;
          const b1Fem = b1Students.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;
          const b1Pct = totalGradeStudents > 0 ? ((b1Count / totalGradeStudents) * 100).toFixed(2) : '00.00';

          const b2Students = rankedStudents.filter((st) => st.avg >= 5.0 && st.avg < 6.0);
          const b2Count = b2Students.length;
          const b2Fem = b2Students.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;
          const b2Pct = totalGradeStudents > 0 ? ((b2Count / totalGradeStudents) * 100).toFixed(2) : '00.00';

          const b3Students = rankedStudents.filter((st) => st.avg >= 6.0 && st.avg < 7.0);
          const b3Count = b3Students.length;
          const b3Fem = b3Students.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;
          const b3Pct = totalGradeStudents > 0 ? ((b3Count / totalGradeStudents) * 100).toFixed(2) : '00.00';

          const b4Students = rankedStudents.filter((st) => st.avg >= 7.0 && st.avg < 8.0);
          const b4Count = b4Students.length;
          const b4Fem = b4Students.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;
          const b4Pct = totalGradeStudents > 0 ? ((b4Count / totalGradeStudents) * 100).toFixed(2) : '00.00';

          const b5Students = rankedStudents.filter((st) => st.avg >= 8.0 && st.avg < 9.0);
          const b5Count = b5Students.length;
          const b5Fem = b5Students.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;
          const b5Pct = totalGradeStudents > 0 ? ((b5Count / totalGradeStudents) * 100).toFixed(2) : '00.00';

          const b6Students = rankedStudents.filter((st) => st.avg >= 9.0);
          const b6Count = b6Students.length;
          const b6Fem = b6Students.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;
          const b6Pct = totalGradeStudents > 0 ? ((b6Count / totalGradeStudents) * 100).toFixed(2) : '00.00';

          return (
            <div
              ref={reportRef}
              id="report-pdf-canvas"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '24px',
                alignItems: 'center',
                backgroundColor: 'transparent'
              }}
            >
              {gradeReportPages.map((page, pageIndex) => {
                const classRanked = page.classRankedStudents || rankedStudents;
                const totalGradeStudents = classRanked.length;
                const femaleGradeStudents = classRanked.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;

                const b1Students = classRanked.filter((st) => st.avg < 5.0);
                const b1Count = b1Students.length;
                const b1Fem = b1Students.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;
                const b1Pct = totalGradeStudents > 0 ? ((b1Count / totalGradeStudents) * 100).toFixed(2) : '00.00';

                const b2Students = classRanked.filter((st) => st.avg >= 5.0 && st.avg < 6.0);
                const b2Count = b2Students.length;
                const b2Fem = b2Students.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;
                const b2Pct = totalGradeStudents > 0 ? ((b2Count / totalGradeStudents) * 100).toFixed(2) : '00.00';

                const b3Students = classRanked.filter((st) => st.avg >= 6.0 && st.avg < 7.0);
                const b3Count = b3Students.length;
                const b3Fem = b3Students.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;
                const b3Pct = totalGradeStudents > 0 ? ((b3Count / totalGradeStudents) * 100).toFixed(2) : '00.00';

                const b4Students = classRanked.filter((st) => st.avg >= 7.0 && st.avg < 8.0);
                const b4Count = b4Students.length;
                const b4Fem = b4Students.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;
                const b4Pct = totalGradeStudents > 0 ? ((b4Count / totalGradeStudents) * 100).toFixed(2) : '00.00';

                const b5Students = classRanked.filter((st) => st.avg >= 8.0 && st.avg < 9.0);
                const b5Count = b5Students.length;
                const b5Fem = b5Students.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;
                const b5Pct = totalGradeStudents > 0 ? ((b5Count / totalGradeStudents) * 100).toFixed(2) : '00.00';

                const b6Students = classRanked.filter((st) => st.avg >= 9.0);
                const b6Count = b6Students.length;
                const b6Fem = b6Students.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;
                const b6Pct = totalGradeStudents > 0 ? ((b6Count / totalGradeStudents) * 100).toFixed(2) : '00.00';

                return (
                  <div
                    key={`${page.classInfo?.id || 'cls'}-grades-p${page.pageNumber}-${pageIndex}`}
                    className="grade-report-page-sheet"
                    style={{
                      width: '297mm',
                      height: '210mm',
                      minHeight: '210mm',
                      maxHeight: '210mm',
                      backgroundColor: '#ffffff',
                      padding: '6mm 10mm 6mm 10mm',
                      boxSizing: 'border-box',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                      fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                      color: '#000000',
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-start',
                      overflow: 'hidden'
                    }}
                  >
                    {/* UPPER SECTION: Headers and Table */}
                    <div>
                      {/* Top Full Header: ONLY on Page 1 (No header on Page 2+) */}
                      {page.isFirst && (
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            marginBottom: '6px'
                          }}
                        >
                          {/* Top Left: School Administration Hierarchy (aligned left, level with ជាតិ សាសនា ព្រះមហាក្សត្រ) */}
                          <div
                            style={{
                              textAlign: 'left',
                              minWidth: '220px',
                              fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                              fontWeight: 'normal',
                              lineHeight: 1.55,
                              paddingTop: '21px'
                            }}
                          >
                            <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', whiteSpace: 'nowrap' }}>
                              ការិយាល័យអប់រំ យុវជន និងកីឡា
                            </div>
                            <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', whiteSpace: 'nowrap' }}>
                              ស្រុក{(schoolInfo.district || 'ត្រាំកក់').replace(/^ស្រុក\s*/, '')}
                            </div>
                            <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', whiteSpace: 'nowrap' }}>
                              សាលាបឋមសិក្សា{(schoolInfo.nameKh || 'បុស្សធំ').replace(/^សាលាបឋមសិក្សា\s*/, '')}
                            </div>
                            <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', marginTop: '2px', whiteSpace: 'nowrap' }}>
                              {formatHonorsClassHeader(page.classInfo?.name || currentClass?.name)}
                            </div>
                          </div>

                        {/* Center: Title / Year (moved down to level with សាលាបឋមសិក្សាបុស្សធំ) */}
                        <div style={{ textAlign: 'center', flex: 1, padding: '0 15px', paddingTop: '50px' }}>
                          {/* Cyan/Sky-blue Title (ដូចរូបទី២ - អក្សរធម្មតា មិនដិត) */}
                          <div
                            style={{
                              fontFamily: 'var(--font-formal)',
                              fontSize: '22px',
                              fontWeight: 'normal',
                              color: '#0288d1',
                              margin: '0 0 1px 0',
                              letterSpacing: '0.5px'
                            }}
                          >
                            តារាងពិន្ទុ{periodTitlePrefix}
                          </div>

                          {/* Academic Year in Cyan/Sky-blue */}
                          <div
                            style={{
                              fontSize: '14px',
                              fontWeight: 'normal',
                              color: '#0288d1',
                              marginTop: '1px'
                            }}
                          >
                            {`ឆ្នាំសិក្សា ៖ ${effectiveAcademicYear}`}
                          </div>

                          {/* Decorative flourish under Year in Cyan/Sky-blue */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '2px auto 0', width: '140px' }}>
                            <svg width="140" height="12" viewBox="0 0 140 12" fill="none">
                              <path d="M10 6 H55 M85 6 H130" stroke="#0288d1" strokeWidth="1.2" />
                              <polygon points="70,1 75,6 70,11 65,6" fill="#0288d1" />
                              <circle cx="58" cy="6" r="1.8" fill="#0288d1" />
                              <circle cx="82" cy="6" r="1.8" fill="#0288d1" />
                            </svg>
                          </div>
                        </div>

                        {/* Top Right: Kingdom / Motto / Decorative flourish */}
                        <div style={{ minWidth: '220px', textAlign: 'center', lineHeight: 1.55 }}>
                          <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12px', fontWeight: 'normal', color: '#111827' }}>
                            ព្រះរាជាណាចក្រកម្ពុជា
                          </div>
                          <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12px', fontWeight: 'normal', color: '#111827', marginTop: '1px' }}>
                            ជាតិ សាសនា ព្រះមហាក្សត្រ
                          </div>

                          {/* Decorative flourish under motto */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '2px auto 0', width: '130px' }}>
                            <svg width="120" height="10" viewBox="0 0 120 10" fill="none">
                              <path d="M5 5 H48 M72 5 H115" stroke="#111827" strokeWidth="1" />
                              <polygon points="60,1 64,5 60,9 56,5" fill="#111827" />
                              <circle cx="51" cy="5" r="1.5" fill="#111827" />
                              <circle cx="69" cy="5" r="1.5" fill="#111827" />
                            </svg>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Main Score Table */}
                    <table
                      style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        fontSize: '11px',
                        textAlign: 'left',
                        border: '1.5px solid #000',
                        backgroundColor: '#ffffff'
                      }}
                    >
                      {/* Explicit Colgroup to ensure identical column widths across Sheet 1 and Sheet 2 */}
                      <colgroup>
                        <col style={{ width: '32px' }} />
                        <col style={{ width: 'auto', minWidth: '150px' }} />
                        <col style={{ width: '30px' }} />
                        {activeSubjects.map((sub) => (
                          <col key={sub.id} style={{ width: '32px', minWidth: '30px', maxWidth: '36px' }} />
                        ))}
                        <col style={{ width: '34px' }} />
                        <col style={{ width: '36px' }} />
                        <col style={{ width: '34px' }} />
                        <col style={{ width: '44px' }} />
                        <col style={{ width: '32px' }} />
                      </colgroup>

                      {/* Table Header ONLY on Page 1 (No table header on Page 2+) */}
                      {page.isFirst && (
                        <thead>
                          {hasAnyGroupHeaders ? (
                            <>
                              {/* Row 1: Subject Groups Header (ភាសាខ្មែរ, គណិតវិទ្យា, វិទ្យាសាស្ត្រ, សិក្សាសង្គម, ...) */}
                              <tr style={{ backgroundColor: '#ffffff', height: '26px' }}>
                                <th
                                  rowSpan={2}
                                  style={{
                                    border: '1px solid #000',
                                    padding: '3px 2px',
                                    textAlign: 'center',
                                    width: '32px',
                                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                    fontWeight: 'normal',
                                    verticalAlign: 'middle',
                                    fontSize: headerFontSize
                                  }}
                                >
                                  ល.រ
                                </th>
                                <th
                                  rowSpan={2}
                                  style={{
                                    border: '1px solid #000',
                                    padding: '3px 6px',
                                    textAlign: 'center',
                                    minWidth: '150px',
                                    maxWidth: '180px',
                                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                    fontWeight: 'normal',
                                    verticalAlign: 'middle',
                                    fontSize: headerFontSize
                                  }}
                                >
                                  ឈ្មោះសិស្ស
                                </th>
                                <th
                                  rowSpan={2}
                                  style={{
                                    border: '1px solid #000',
                                    padding: '3px 2px',
                                    textAlign: 'center',
                                    width: '30px',
                                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                    fontWeight: 'normal',
                                    verticalAlign: 'middle',
                                    fontSize: headerFontSize
                                  }}
                                >
                                  ភេទ
                                </th>

                                {/* Horizontal Subject Groups and Standalone Subjects (rowSpan=2 like Total Score) */}
                                {headerStructure.map((item, idx) => {
                                  if (item.type === 'group') {
                                    return (
                                      <th
                                        key={`grp-${idx}`}
                                        colSpan={item.count}
                                        style={{
                                          border: '1px solid #000',
                                          padding: '2px 3px',
                                          textAlign: 'center',
                                          verticalAlign: 'middle',
                                          fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                          fontSize: '11px',
                                          fontWeight: 'normal',
                                          color: '#000000',
                                          backgroundColor: '#ffffff',
                                          height: '26px',
                                          whiteSpace: 'nowrap'
                                        }}
                                      >
                                        {item.name}
                                      </th>
                                    );
                                  }

                                  // Standalone subject without group (អនាម័យ, អប់រំកាយ, គំនូរ, ចម្រៀង, បំណិនជីវិត...)
                                  // Spans both rows (rowSpan=2) all the way straight to the top like Total Score
                                  return (
                                    <th
                                      key={`single-${item.subject.id}`}
                                      rowSpan={2}
                                      style={{
                                        border: '1px solid #000',
                                        width: '32px',
                                        minWidth: '30px',
                                        maxWidth: '36px',
                                        height: `${tableHeaderHeight + 26}px`,
                                        verticalAlign: 'bottom',
                                        padding: '3px 1px',
                                        textAlign: 'center',
                                        backgroundColor: '#ffffff'
                                      }}
                                    >
                                      <div
                                        style={{
                                          writingMode: 'vertical-rl',
                                          transform: 'rotate(180deg)',
                                          whiteSpace: 'nowrap',
                                          height: `${Math.max(30, tableHeaderHeight + 26 - 7)}px`,
                                          width: '100%',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'flex-start',
                                          fontSize: headerFontSize,
                                          fontWeight: 'normal',
                                          color: '#000000',
                                          paddingLeft: '2px',
                                          boxSizing: 'border-box'
                                        }}
                                      >
                                        {item.subject.name}
                                      </div>
                                    </th>
                                  );
                                })}

                                {/* Group: លទ្ធផលប្រចាំខែ (គ្របដណ្ដប់លើ ពិន្ទុសរុប, មធ្យមភាគ, ចំណាត់ថ្នាក់, និទ្ទេស) */}
                                <th
                                  colSpan={4}
                                  style={{
                                    border: '1px solid #000',
                                    padding: '2px 3px',
                                    textAlign: 'center',
                                    verticalAlign: 'middle',
                                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                    fontSize: '11px',
                                    fontWeight: 'normal',
                                    color: '#000000',
                                    backgroundColor: '#ffffff',
                                    height: '26px',
                                    whiteSpace: 'nowrap'
                                  }}
                                >
                                  លទ្ធផលប្រចាំខែ
                                </th>

                                {/* ផ្សេងៗ (រត់ត្រង់ទៅលើពេញ ២ជួរ rowSpan=2) */}
                                <th
                                  rowSpan={2}
                                  style={{
                                    border: '1px solid #000',
                                    width: '32px',
                                    height: `${tableHeaderHeight + 26}px`,
                                    verticalAlign: 'bottom',
                                    padding: '3px 1px',
                                    textAlign: 'center',
                                    backgroundColor: '#ffffff'
                                  }}
                                >
                                  <div
                                    style={{
                                      writingMode: 'vertical-rl',
                                      transform: 'rotate(180deg)',
                                      whiteSpace: 'nowrap',
                                      height: `${Math.max(30, tableHeaderHeight + 26 - 7)}px`,
                                      width: '100%',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'flex-start',
                                      fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                      fontSize: headerFontSize,
                                      fontWeight: 'normal',
                                      color: '#000000'
                                    }}
                                  >
                                    ផ្សេងៗ
                                  </div>
                                </th>
                              </tr>

                              {/* Row 2: Vertical Subject Names under groups & Results under លទ្ធផលប្រចាំខែ */}
                              <tr style={{ backgroundColor: '#ffffff', height: `${tableHeaderHeight}px` }}>
                                {headerStructure
                                  .filter((item) => item.type === 'group')
                                  .flatMap((item) => item.subjects)
                                  .map((sub) => (
                                    <th
                                      key={sub.id}
                                      style={{
                                        border: '1px solid #000',
                                        width: '32px',
                                        minWidth: '30px',
                                        maxWidth: '36px',
                                        height: `${tableHeaderHeight}px`,
                                        verticalAlign: 'bottom',
                                        padding: '3px 1px',
                                        textAlign: 'center',
                                        backgroundColor: '#ffffff'
                                      }}
                                    >
                                      <div
                                        style={{
                                          writingMode: 'vertical-rl',
                                          transform: 'rotate(180deg)',
                                          whiteSpace: 'nowrap',
                                          height: `${Math.max(30, tableHeaderHeight - 7)}px`,
                                          width: '100%',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'flex-start',
                                          fontSize: headerFontSize,
                                          fontWeight: 'normal',
                                          color: '#000000',
                                          paddingLeft: '2px',
                                          boxSizing: 'border-box'
                                        }}
                                      >
                                        {sub.name}
                                      </div>
                                    </th>
                                  ))}

                                {/* ពិន្ទុសរុប (បញ្ឈរ) ក្រោមក្រុមលទ្ធផលប្រចាំខែ */}
                                <th
                                  style={{
                                    border: '1px solid #000',
                                    width: '34px',
                                    height: `${tableHeaderHeight}px`,
                                    verticalAlign: 'bottom',
                                    padding: '3px 1px',
                                    textAlign: 'center',
                                    backgroundColor: '#ffffff'
                                  }}
                                >
                                  <div
                                    style={{
                                      writingMode: 'vertical-rl',
                                      transform: 'rotate(180deg)',
                                      whiteSpace: 'nowrap',
                                      height: `${Math.max(30, tableHeaderHeight - 7)}px`,
                                      width: '100%',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'flex-start',
                                      fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                      fontSize: headerFontSize,
                                      fontWeight: 'normal',
                                      color: '#000000'
                                    }}
                                  >
                                    ពិន្ទុសរុប
                                  </div>
                                </th>

                                {/* មធ្យមភាគ (បញ្ឈរ ពណ៌ខៀវ #0288d1) ក្រោមក្រុមលទ្ធផលប្រចាំខែ */}
                                <th
                                  style={{
                                    border: '1px solid #000',
                                    width: '36px',
                                    height: `${tableHeaderHeight}px`,
                                    verticalAlign: 'bottom',
                                    padding: '3px 1px',
                                    textAlign: 'center',
                                    backgroundColor: '#ffffff'
                                  }}
                                >
                                  <div
                                    style={{
                                      writingMode: 'vertical-rl',
                                      transform: 'rotate(180deg)',
                                      whiteSpace: 'nowrap',
                                      height: `${Math.max(30, tableHeaderHeight - 7)}px`,
                                      width: '100%',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'flex-start',
                                      fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                      fontSize: headerFontSize,
                                      fontWeight: 'normal',
                                      color: '#0288d1'
                                    }}
                                  >
                                    មធ្យមភាគ
                                  </div>
                                </th>

                                {/* ចំណាត់ថ្នាក់ (បញ្ឈរ ពណ៌ក្រហម #d32f2f) ក្រោមក្រុមលទ្ធផលប្រចាំខែ */}
                                <th
                                  style={{
                                    border: '1px solid #000',
                                    width: '34px',
                                    height: `${tableHeaderHeight}px`,
                                    verticalAlign: 'bottom',
                                    padding: '3px 1px',
                                    textAlign: 'center',
                                    backgroundColor: '#ffffff'
                                  }}
                                >
                                  <div
                                    style={{
                                      writingMode: 'vertical-rl',
                                      transform: 'rotate(180deg)',
                                      whiteSpace: 'nowrap',
                                      height: `${Math.max(30, tableHeaderHeight - 7)}px`,
                                      width: '100%',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'flex-start',
                                      fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                      fontSize: headerFontSize,
                                      fontWeight: 'normal',
                                      color: '#d32f2f'
                                    }}
                                  >
                                    ចំណាត់ថ្នាក់
                                  </div>
                                </th>

                                {/* និទ្ទេស (បញ្ឈរ) ក្រោមក្រុមលទ្ធផលប្រចាំខែ */}
                                <th
                                  style={{
                                    border: '1px solid #000',
                                    width: '44px',
                                    height: `${tableHeaderHeight}px`,
                                    verticalAlign: 'bottom',
                                    padding: '3px 1px',
                                    textAlign: 'center',
                                    backgroundColor: '#ffffff'
                                  }}
                                >
                                  <div
                                    style={{
                                      writingMode: 'vertical-rl',
                                      transform: 'rotate(180deg)',
                                      whiteSpace: 'nowrap',
                                      height: `${Math.max(30, tableHeaderHeight - 7)}px`,
                                      width: '100%',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'flex-start',
                                      fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                      fontSize: headerFontSize,
                                      fontWeight: 'normal',
                                      color: '#000000'
                                    }}
                                  >
                                    និទ្ទេស
                                  </div>
                                </th>
                              </tr>
                            </>
                          ) : (
                            /* Single Row Header (Legacy / without group row) */
                            <tr style={{ backgroundColor: '#ffffff', height: `${tableHeaderHeight}px` }}>
                              <th
                                style={{
                                  border: '1px solid #000',
                                  padding: '3px 2px',
                                  textAlign: 'center',
                                  width: '32px',
                                  fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                  fontWeight: 'normal',
                                  verticalAlign: 'middle',
                                  height: `${tableHeaderHeight}px`,
                                  fontSize: headerFontSize
                                }}
                              >
                                ល.រ
                              </th>
                              <th
                                style={{
                                  border: '1px solid #000',
                                  padding: '3px 6px',
                                  textAlign: 'center',
                                  minWidth: '150px',
                                  maxWidth: '180px',
                                  fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                  fontWeight: 'normal',
                                  verticalAlign: 'middle',
                                  height: `${tableHeaderHeight}px`,
                                  fontSize: headerFontSize
                                }}
                              >
                                ឈ្មោះសិស្ស
                              </th>
                              <th
                                style={{
                                  border: '1px solid #000',
                                  padding: '3px 2px',
                                  textAlign: 'center',
                                  width: '30px',
                                  fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                  fontWeight: 'normal',
                                  verticalAlign: 'middle',
                                  height: `${tableHeaderHeight}px`,
                                  fontSize: headerFontSize
                                }}
                              >
                                ភេទ
                              </th>

                              {/* Vertical Subject Headers */}
                              {activeSubjects.map((sub) => (
                                <th
                                  key={sub.id}
                                  style={{
                                    border: '1px solid #000',
                                    width: '32px',
                                    minWidth: '30px',
                                    maxWidth: '36px',
                                    height: `${tableHeaderHeight}px`,
                                    verticalAlign: 'bottom',
                                    padding: '3px 1px',
                                    textAlign: 'center',
                                    backgroundColor: '#ffffff'
                                  }}
                                >
                                  <div
                                    style={{
                                      writingMode: 'vertical-rl',
                                      transform: 'rotate(180deg)',
                                      whiteSpace: 'nowrap',
                                      height: `${Math.max(30, tableHeaderHeight - 7)}px`,
                                      width: '100%',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'flex-start',
                                      fontSize: headerFontSize,
                                      fontWeight: 'normal',
                                      color: '#000000',
                                      paddingLeft: '2px',
                                      boxSizing: 'border-box'
                                    }}
                                  >
                                    {sub.name}
                                  </div>
                                </th>
                              ))}

                              {/* ពិន្ទុសរុប (បញ្ឈរ) */}
                              <th
                                style={{
                                  border: '1px solid #000',
                                  width: '34px',
                                  height: `${tableHeaderHeight}px`,
                                  verticalAlign: 'bottom',
                                  padding: '3px 1px',
                                  textAlign: 'center',
                                  backgroundColor: '#ffffff'
                                }}
                              >
                                <div
                                  style={{
                                    writingMode: 'vertical-rl',
                                    transform: 'rotate(180deg)',
                                    whiteSpace: 'nowrap',
                                    height: `${Math.max(30, tableHeaderHeight - 7)}px`,
                                    width: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'flex-start',
                                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                    fontSize: headerFontSize,
                                    fontWeight: 'normal',
                                    color: '#000000'
                                  }}
                                >
                                  ពិន្ទុសរុប
                                </div>
                              </th>

                              {/* មធ្យមភាគ (បញ្ឈរ ពណ៌ខៀវ #0288d1) */}
                              <th
                                style={{
                                  border: '1px solid #000',
                                  width: '36px',
                                  height: `${tableHeaderHeight}px`,
                                  verticalAlign: 'bottom',
                                  padding: '3px 1px',
                                  textAlign: 'center',
                                  backgroundColor: '#ffffff'
                                }}
                              >
                                <div
                                  style={{
                                    writingMode: 'vertical-rl',
                                    transform: 'rotate(180deg)',
                                    whiteSpace: 'nowrap',
                                    height: `${Math.max(30, tableHeaderHeight - 7)}px`,
                                    width: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'flex-start',
                                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                    fontSize: headerFontSize,
                                    fontWeight: 'normal',
                                    color: '#0288d1'
                                  }}
                                >
                                  មធ្យមភាគ
                                </div>
                              </th>

                              {/* ចំណាត់ថ្នាក់ (បញ្ឈរ ពណ៌ក្រហម #d32f2f) */}
                              <th
                                style={{
                                  border: '1px solid #000',
                                  width: '34px',
                                  height: `${tableHeaderHeight}px`,
                                  verticalAlign: 'bottom',
                                  padding: '3px 1px',
                                  textAlign: 'center',
                                  backgroundColor: '#ffffff'
                                }}
                              >
                                <div
                                  style={{
                                    writingMode: 'vertical-rl',
                                    transform: 'rotate(180deg)',
                                    whiteSpace: 'nowrap',
                                    height: `${Math.max(30, tableHeaderHeight - 7)}px`,
                                    width: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'flex-start',
                                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                    fontSize: headerFontSize,
                                    fontWeight: 'normal',
                                    color: '#d32f2f'
                                  }}
                                >
                                  ចំណាត់ថ្នាក់
                                </div>
                              </th>

                              {/* និទ្ទេស (បញ្ឈរ) */}
                              <th
                                style={{
                                  border: '1px solid #000',
                                  width: '44px',
                                  height: `${tableHeaderHeight}px`,
                                  verticalAlign: 'bottom',
                                  padding: '3px 1px',
                                  textAlign: 'center',
                                  backgroundColor: '#ffffff'
                                }}
                              >
                                <div
                                  style={{
                                    writingMode: 'vertical-rl',
                                    transform: 'rotate(180deg)',
                                    whiteSpace: 'nowrap',
                                    height: `${Math.max(30, tableHeaderHeight - 7)}px`,
                                    width: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'flex-start',
                                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                    fontSize: headerFontSize,
                                    fontWeight: 'normal',
                                    color: '#000000'
                                  }}
                                >
                                  និទ្ទេស
                                </div>
                              </th>

                              {/* ផ្សេងៗ (បញ្ឈរ) */}
                              <th
                                style={{
                                  border: '1px solid #000',
                                  width: '32px',
                                  height: `${tableHeaderHeight}px`,
                                  verticalAlign: 'bottom',
                                  padding: '3px 1px',
                                  textAlign: 'center',
                                  backgroundColor: '#ffffff'
                                }}
                              >
                                <div
                                  style={{
                                    writingMode: 'vertical-rl',
                                    transform: 'rotate(180deg)',
                                    whiteSpace: 'nowrap',
                                    height: `${Math.max(30, tableHeaderHeight - 7)}px`,
                                    width: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'flex-start',
                                    fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                    fontSize: headerFontSize,
                                    fontWeight: 'normal',
                                    color: '#000000'
                                  }}
                                >
                                  ផ្សេងៗ
                                </div>
                              </th>
                            </tr>
                          )}
                        </thead>
                      )}
                      <tbody>
                        {page.students.length === 0 ? (
                          <tr style={{ height: '60px' }}>
                            <td
                              colSpan={activeSubjects.length + 6}
                              style={{
                                border: '1px solid #000',
                                textAlign: 'center',
                                color: '#64748b',
                                fontSize: '13px',
                                padding: '20px'
                              }}
                            >
                              មិនទាន់មានទិន្នន័យសិស្សក្នុង{page.classInfo?.name || 'ថ្នាក់នេះ'}នៅឡើយទេ
                            </td>
                          </tr>
                        ) : (
                          page.students.map((st, i) => (
                          <tr key={st.id || i} style={{ height: `${tableRowHeight}px` }}>
                            {/* ល.រ */}
                            <td
                              style={{
                                border: '1px solid #000',
                                padding: `${Math.max(1, Math.round((tableRowHeight - 16) / 2))}px 2px`,
                                textAlign: 'center',
                                fontWeight: 'normal',
                                fontSize: tableRowHeight >= 28 ? '12px' : (tableRowHeight <= 18 ? '10.5px' : '11px')
                              }}
                            >
                              {page.startIndex + i + 1}
                            </td>

                            {/* ឈ្មោះសិស្ស (តម្រឹមខាងឆ្វេង) */}
                            <td
                              style={{
                                border: '1px solid #000',
                                padding: `${Math.max(1, Math.round((tableRowHeight - 16) / 2))}px 8px`,
                                textAlign: 'left',
                                whiteSpace: 'nowrap',
                                fontWeight: 'normal',
                                fontSize: tableRowHeight >= 28 ? '12px' : (tableRowHeight <= 18 ? '10.5px' : '11px')
                              }}
                            >
                              <span style={{ fontWeight: 'normal' }}>{st.nameKh}</span>
                            </td>

                            {/* ភេទ */}
                            <td
                              style={{
                                border: '1px solid #000',
                                padding: `${Math.max(1, Math.round((tableRowHeight - 16) / 2))}px 2px`,
                                textAlign: 'center',
                                fontWeight: 'normal',
                                fontSize: tableRowHeight >= 28 ? '12px' : (tableRowHeight <= 18 ? '10.5px' : '11px')
                              }}
                            >
                              {st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស' ? 'ស' : 'ប'}
                            </td>

                            {/* ពិន្ទុមុខវិជ្ជានីមួយៗ */}
                            {(page.activeSubjects || activeSubjects).map((sub) => (
                              <td
                                key={sub.id}
                                style={{
                                  border: '1px solid #000',
                                  padding: `${Math.max(1, Math.round((tableRowHeight - 16) / 2))}px 1px`,
                                  textAlign: 'center',
                                  fontWeight: 'normal',
                                  fontSize: tableRowHeight >= 28 ? '12px' : (tableRowHeight <= 18 ? '10.5px' : '11px')
                                }}
                              >
                                {(() => {
                                  const raw = getStudentScoreOrNull(st, sub);
                                  if (raw !== null) return raw;
                                  return Array.isArray(st.testedSubjectIds) &&
                                    st.testedSubjectIds.includes(sub.id)
                                    ? 0
                                    : '-';
                                })()}
                              </td>
                            ))}

                            {/* ពិន្ទុសរុប */}
                            <td
                              style={{
                                border: '1px solid #000',
                                padding: `${Math.max(1, Math.round((tableRowHeight - 16) / 2))}px 2px`,
                                textAlign: 'center',
                                fontWeight: 'normal',
                                fontSize: tableRowHeight >= 28 ? '12px' : (tableRowHeight <= 18 ? '10.5px' : '11px')
                              }}
                            >
                              {st.total}
                            </td>

                            {/* មធ្យមភាគ (ពណ៌ខៀវ #0288d1 - មិនដិត) */}
                            <td
                              style={{
                                border: '1px solid #000',
                                padding: `${Math.max(1, Math.round((tableRowHeight - 16) / 2))}px 2px`,
                                textAlign: 'center',
                                fontWeight: 'normal',
                                color: '#0288d1',
                                fontSize: tableRowHeight >= 28 ? '12px' : (tableRowHeight <= 18 ? '10.5px' : '11px')
                              }}
                            >
                              {st.avg}
                            </td>

                            {/* ចំណាត់ថ្នាក់ (ពណ៌ក្រហម #d32f2f - មិនដិត) */}
                            <td
                              style={{
                                border: '1px solid #000',
                                padding: `${Math.max(1, Math.round((tableRowHeight - 16) / 2))}px 2px`,
                                textAlign: 'center',
                                fontWeight: 'normal',
                                color: '#d32f2f',
                                fontSize: tableRowHeight >= 28 ? '12px' : (tableRowHeight <= 18 ? '10.5px' : '11px')
                              }}
                            >
                              {st.rank}
                            </td>

                            {/* និទ្ទេស (A, B, C...) */}
                            <td
                              style={{
                                border: '1px solid #000',
                                padding: `${Math.max(1, Math.round((tableRowHeight - 16) / 2))}px 2px`,
                                textAlign: 'center',
                                fontWeight: 'normal',
                                fontSize: tableRowHeight >= 28 ? '12px' : (tableRowHeight <= 18 ? '10.5px' : '11px'),
                                color: st.gradeColor || '#111827'
                              }}
                            >
                              {st.grade}
                            </td>

                            {/* ផ្សេងៗ */}
                            <td
                              style={{
                                border: '1px solid #000',
                                padding: `${Math.max(1, Math.round((tableRowHeight - 16) / 2))}px 2px`,
                                textAlign: 'center'
                              }}
                            />
                          </tr>
                        )))}
                      </tbody>
                    </table>
                  </div>

                  {/* LOWER SECTION: Bottom statistics & signatures (Only on final page) */}
                  {page.isLast && (
                    <div style={{ marginTop: '10px' }}>
                      {/* Bottom Statistics Section (ស្ថិតិដូចរូបទី២ - អក្សរធម្មតា មិនដិត) */}
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          marginTop: '8px',
                          fontSize: '11px'
                        }}
                      >
                        {/* Left: សិស្សសរុប និង សិស្សស្រី */}
                        <div style={{ fontWeight: 'normal', color: '#111827', fontSize: '11.5px' }}>
                          *សិស្សសរុប &nbsp;
                          <span style={{ color: '#0288d1', fontWeight: 'normal' }}>
                            {totalGradeStudents}នាក់
                          </span>{' '}
                          &nbsp;&nbsp;&nbsp;&nbsp; ស្រី &nbsp;
                          <span style={{ color: '#d32f2f', fontWeight: 'normal' }}>
                            {femaleGradeStudents}នាក់
                          </span>
                        </div>

                        {/* Center / Right: 5 GPA Breakdown Rows */}
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '2px',
                            fontSize: '11px',
                            fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif"
                          }}
                        >
                          {/* Bracket 1: F (< 5.00) */}
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            <span style={{ width: '175px', color: '#111827', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
                              សិស្សបានមធ្យមភាគ 0-4.99 (F)
                            </span>
                            <span
                              style={{
                                width: '46px',
                                color: '#0288d1',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              {String(b1Count).padStart(2, '0')} នាក់
                            </span>
                            <span
                              style={{
                                width: '64px',
                                color: '#d32f2f',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              ស្រី{String(b1Fem).padStart(2, '0')} នាក់
                            </span>
                            <span
                              style={{
                                width: '56px',
                                color: '#2e7d32',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              {b1Pct}%
                            </span>
                          </div>

                          {/* Bracket 2: E (5.00 - 5.99) */}
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            <span style={{ width: '175px', color: '#111827', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
                              សិស្សបានមធ្យមភាគ 5-5.9 (E)
                            </span>
                            <span
                              style={{
                                width: '46px',
                                color: '#0288d1',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              {String(b2Count).padStart(2, '0')} នាក់
                            </span>
                            <span
                              style={{
                                width: '64px',
                                color: '#d32f2f',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              ស្រី{String(b2Fem).padStart(2, '0')} នាក់
                            </span>
                            <span
                              style={{
                                width: '56px',
                                color: '#2e7d32',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              {b2Pct}%
                            </span>
                          </div>

                          {/* Bracket 3: D (6.00 - 6.99) */}
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            <span style={{ width: '175px', color: '#111827', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
                              សិស្សបានមធ្យមភាគ 6-6.9 (D)
                            </span>
                            <span
                              style={{
                                width: '46px',
                                color: '#0288d1',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              {String(b3Count).padStart(2, '0')} នាក់
                            </span>
                            <span
                              style={{
                                width: '64px',
                                color: '#d32f2f',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              ស្រី{String(b3Fem).padStart(2, '0')} នាក់
                            </span>
                            <span
                              style={{
                                width: '56px',
                                color: '#2e7d32',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              {b3Pct}%
                            </span>
                          </div>

                          {/* Bracket 4: C (7.00 - 7.99) */}
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            <span style={{ width: '175px', color: '#111827', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
                              សិស្សបានមធ្យមភាគ 7-7.9 (C)
                            </span>
                            <span
                              style={{
                                width: '46px',
                                color: '#0288d1',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              {String(b4Count).padStart(2, '0')} នាក់
                            </span>
                            <span
                              style={{
                                width: '64px',
                                color: '#d32f2f',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              ស្រី{String(b4Fem).padStart(2, '0')} នាក់
                            </span>
                            <span
                              style={{
                                width: '56px',
                                color: '#2e7d32',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              {b4Pct}%
                            </span>
                          </div>

                          {/* Bracket 5: B (8.00 - 8.99) */}
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            <span style={{ width: '175px', color: '#111827', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
                              សិស្សបានមធ្យមភាគ 8-8.9 (B)
                            </span>
                            <span
                              style={{
                                width: '46px',
                                color: '#0288d1',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              {String(b5Count).padStart(2, '0')} នាក់
                            </span>
                            <span
                              style={{
                                width: '64px',
                                color: '#d32f2f',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              ស្រី{String(b5Fem).padStart(2, '0')} នាក់
                            </span>
                            <span
                              style={{
                                width: '56px',
                                color: '#2e7d32',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              {b5Pct}%
                            </span>
                          </div>

                          {/* Bracket 6: A (9.00 - 10.00) */}
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            <span style={{ width: '175px', color: '#111827', fontWeight: 'normal', whiteSpace: 'nowrap' }}>
                              សិស្សបានមធ្យមភាគ 9-10.00 (A)
                            </span>
                            <span
                              style={{
                                width: '46px',
                                color: '#0288d1',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              {String(b6Count).padStart(2, '0')} នាក់
                            </span>
                            <span
                              style={{
                                width: '64px',
                                color: '#d32f2f',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              ស្រី{String(b6Fem).padStart(2, '0')} នាក់
                            </span>
                            <span
                              style={{
                                width: '56px',
                                color: '#2e7d32',
                                fontWeight: 'normal',
                                textAlign: 'right'
                              }}
                            >
                              {b6Pct}%
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Date and Signature Block (ហត្ថលេខាដូចរូបទី២ - អក្សរធម្មតា មិនដិត) */}
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          marginTop: page.students.length <= 12 ? '14px' : '6px',
                          padding: '0 40px',
                          fontSize: '11.5px'
                        }}
                      >
                        {/* Left: Principal Signature */}
                        <div style={{ textAlign: 'center', minWidth: '180px', position: 'relative' }}>
                          {/* Official School Stamp: 2x Bigger (~185px) & positioned underneath the text */}
                          {(schoolInfo.schoolStamp || '/school_stamp.svg') ? (
                            <img
                              src={schoolInfo.schoolStamp || '/school_stamp.svg'}
                              alt="ត្រាសាលា"
                              style={{
                                position: 'absolute',
                                top: `-${Math.round(((schoolInfo.stampSize || 185) * 0.9 - 92) * 0.35 + 8)}px`,
                                left: '50%',
                                transform: 'translateX(-50%) rotate(-4deg)',
                                width: `${Math.round((schoolInfo.stampSize || 185) * 0.9)}px`,
                                height: `${Math.round((schoolInfo.stampSize || 185) * 0.9)}px`,
                                objectFit: 'contain',
                                opacity: 0.88,
                                zIndex: 1,
                                pointerEvents: 'none'
                              }}
                            />
                          ) : (
                            <svg
                              viewBox="0 0 100 100"
                              width={Math.round((schoolInfo.stampSize || 185) * 0.65)}
                              height={Math.round((schoolInfo.stampSize || 185) * 0.65)}
                              style={{
                                position: 'absolute',
                                top: `-${Math.round(((schoolInfo.stampSize || 185) - 92) * 0.25 + 10)}px`,
                                left: '50%',
                                transform: 'translateX(-50%) rotate(-4deg)',
                                opacity: 0.85,
                                zIndex: 1,
                                pointerEvents: 'none'
                              }}
                            >
                              <circle cx="50" cy="50" r="46" fill="none" stroke="#d32f2f" strokeWidth="2.4" />
                              <circle cx="50" cy="50" r="41" fill="none" stroke="#d32f2f" strokeWidth="1" strokeDasharray="3,2" />
                              <circle cx="50" cy="50" r="26" fill="none" stroke="#d32f2f" strokeWidth="1.4" />
                              <path id={`curve-gr-${page.classInfo?.id || 'cls'}-${page.pageNumber}-${pageIndex}`} d="M 16,50 A 34,34 0 1,1 84,50" fill="none" />
                              <text fill="#d32f2f" fontSize="7.5" fontWeight="bold">
                                <textPath href={`#curve-gr-${page.classInfo?.id || 'cls'}-${page.pageNumber}-${pageIndex}`} startOffset="50%" textAnchor="middle">
                                  {schoolInfo.nameKh || 'សាលាបឋមសិក្សា'}
                                </textPath>
                              </text>
                              <text x="50" y="52" fill="#d32f2f" fontSize="8" fontWeight="bold" textAnchor="middle">
                                {schoolInfo.principalTitle || (schoolInfo.principal && (schoolInfo.principal.includes('ស្រី') || schoolInfo.principal.includes('នាយិកា')) ? 'នាយិកា' : 'នាយក')}
                              </text>
                              <text x="50" y="62" fill="#d32f2f" fontSize="6.5" textAnchor="middle">
                                ★ ★ ★
                              </text>
                            </svg>
                          )}
                          <div style={{ position: 'relative', zIndex: 2 }}>
                            <div
                              style={{
                                fontFamily: 'var(--font-formal)',
                                fontSize: '12.5px',
                                fontWeight: 'normal',
                                color: '#111827'
                              }}
                            >
                              {schoolInfo.principalApprovalText || schoolInfo.approvalText || 'បានឃើញ និងឯកភាព'}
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
                              {schoolInfo.principalTitle && schoolInfo.principalTitle !== 'នាយិកាសាលា' ? schoolInfo.principalTitle : 'នាយកសាលា'}
                            </div>
                          </div>
                          {/* Space for stamp / manual sign (No fake signature stroke) */}
                          <div style={{ height: page.students.length <= 12 ? '36px' : '26px' }} />
                          {/* Principal Name (បង្ហាញតែឈ្មោះ ប្រើ font Khmer OS Muol Light រំកិល ២cm ពណ៌ក្រហម) */}
                          <div
                            style={{
                              fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                              fontSize: '12px',
                              fontWeight: 'normal',
                              color: '#d32f2f',
                              position: 'relative',
                              left: '2cm',
                              whiteSpace: 'nowrap',
                              letterSpacing: '0.2px',
                              zIndex: 2
                            }}
                          >
                            {cleanPersonName((schoolInfo.principal === 'លោក សុខ ផល្លា' || schoolInfo.principal === 'សុខ ផល្លា' || !schoolInfo.principal) ? 'វ៉ាន់ សាម៉ុន' : schoolInfo.principal)}
                          </div>
                        </div>

                        {/* Right: Teacher Signature with Date */}
                        <div style={{ textAlign: 'center', minWidth: '280px' }}>
                          {/* Lunar Date (ដូចរូបទី២) */}
                          <div
                            style={{
                              fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                              fontSize: '11px',
                              color: '#111827',
                              fontWeight: 'normal',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {getReportDates('grades', activeDatePeriodKey, page.classInfo?.id).lunar}
                          </div>
                          {/* Solar Date */}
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
                            {getReportDates('grades', activeDatePeriodKey, page.classInfo?.id).solar}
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
                            គ្រូបន្ទុកថ្នាក់
                          </div>
                          {renderTeacherSignatureSlot(
                            page.classInfo || currentClass,
                            page.students.length <= 12 ? 28 : 18,
                            page.classInfo?.homeroomTeacher || currentClass?.homeroomTeacher
                          )}
                          {/* Teacher Name in RED font (បង្ហាញតែឈ្មោះ ប្រើ font Khmer OS Muol Light រំកិល ២cm) */}
                          <div
                            style={{
                              fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                              fontSize: '12px',
                              fontWeight: 'normal',
                              color: '#d32f2f',
                              position: 'relative',
                              left: '2cm',
                              whiteSpace: 'nowrap',
                              letterSpacing: '0.2px'
                            }}
                          >
                            {cleanPersonName(page.classInfo?.homeroomTeacher || currentClass?.homeroomTeacher || 'សុខ ផារ៉ា')}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            </div>
          );
        })()}

        {/* =========================================================================
            REPORT: 2-COLUMN GRADE REPORT (តារាងពិន្ទុ ២ជួរ) - A4 PORTRAIT
            ========================================================================= */}
        {reportType === 'grades_2col' && (() => {
          const totalGradeStudents = rankedStudents.length;
          const femaleGradeStudents = rankedStudents.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;

          const passStudents = rankedStudents.filter((st) => st.avg >= 5.0);
          const passCount = passStudents.length;
          const passFem = passStudents.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;
          const passPct = totalGradeStudents > 0 ? ((passCount / totalGradeStudents) * 100).toFixed(2) : '00.00';

          const failStudents = rankedStudents.filter((st) => st.avg < 5.0);
          const failCount = failStudents.length;
          const failFem = failStudents.filter((st) => st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស').length;
          const failPct = totalGradeStudents > 0 ? ((failCount / totalGradeStudents) * 100).toFixed(2) : '00.00';

          const getGradeLetter = (st) => {
            if (st?.grade && /^[A-F]$/i.test(String(st.grade).trim())) {
              return String(st.grade).trim().toUpperCase();
            }
            return getRubricByAverage(Number(st?.avg) || 0, subjectConfig?.rubricTable).grade;
          };

          const renderTable = (studentsList, startIdx) => (
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: tableRowHeight >= 28 ? '12px' : (tableRowHeight <= 18 ? '10.5px' : '11px'),
                textAlign: 'center',
                border: '1.5px solid #000',
                backgroundColor: '#ffffff',
                tableLayout: 'fixed'
              }}
            >
              <colgroup>
                <col style={{ width: '30px' }} />
                <col style={{ width: 'auto' }} />
                <col style={{ width: '30px' }} />
                <col style={{ width: '34px' }} />
                <col style={{ width: '34px' }} />
                <col style={{ width: '30px' }} />
                <col style={{ width: '30px' }} />
                <col style={{ width: '30px' }} />
              </colgroup>
              <thead>
                <tr style={{ height: `${tableHeaderHeight}px`, backgroundColor: '#ffffff' }}>
                  <th
                    style={{
                      border: '1px solid #000',
                      textAlign: 'center',
                      fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                      fontWeight: 'normal',
                      fontSize: '11px',
                      verticalAlign: 'middle',
                      padding: '2px 1px',
                      whiteSpace: 'nowrap',
                      height: `${tableHeaderHeight}px`
                    }}
                  >
                    ល.រ
                  </th>
                  <th
                    style={{
                      border: '1px solid #000',
                      textAlign: 'center',
                      fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                      fontWeight: 'normal',
                      fontSize: '11.5px',
                      verticalAlign: 'middle',
                      padding: '2px',
                      height: `${tableHeaderHeight}px`
                    }}
                  >
                    ឈ្មោះសិស្ស
                  </th>
                  <th
                    style={{
                      border: '1px solid #000',
                      textAlign: 'center',
                      fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                      fontWeight: 'normal',
                      fontSize: '11px',
                      verticalAlign: 'middle',
                      padding: '2px 1px',
                      whiteSpace: 'nowrap',
                      height: `${tableHeaderHeight}px`
                    }}
                  >
                    ភេទ
                  </th>
                  <th
                    style={{
                      border: '1px solid #000',
                      verticalAlign: 'bottom',
                      padding: '3px 1px',
                      textAlign: 'center',
                      height: `${tableHeaderHeight}px`
                    }}
                  >
                    <div
                      style={{
                        writingMode: 'vertical-rl',
                        transform: 'rotate(180deg)',
                        whiteSpace: 'nowrap',
                        height: `${Math.max(30, tableHeaderHeight - 8)}px`,
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                        fontSize: headerFontSize,
                        fontWeight: 'normal',
                        color: '#000000'
                      }}
                    >
                      ពិន្ទុសរុប
                    </div>
                  </th>
                  <th
                    style={{
                      border: '1px solid #000',
                      verticalAlign: 'bottom',
                      padding: '3px 1px',
                      textAlign: 'center',
                      height: `${tableHeaderHeight}px`
                    }}
                  >
                    <div
                      style={{
                        writingMode: 'vertical-rl',
                        transform: 'rotate(180deg)',
                        whiteSpace: 'nowrap',
                        height: `${Math.max(30, tableHeaderHeight - 8)}px`,
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                        fontSize: headerFontSize,
                        fontWeight: 'normal',
                        color: '#0288d1'
                      }}
                    >
                      មធ្យមភាគ
                    </div>
                  </th>
                  <th
                    style={{
                      border: '1px solid #000',
                      verticalAlign: 'bottom',
                      padding: '3px 1px',
                      textAlign: 'center',
                      height: `${tableHeaderHeight}px`
                    }}
                  >
                    <div
                      style={{
                        writingMode: 'vertical-rl',
                        transform: 'rotate(180deg)',
                        whiteSpace: 'nowrap',
                        height: `${Math.max(30, tableHeaderHeight - 8)}px`,
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                        fontSize: headerFontSize,
                        fontWeight: 'normal',
                        color: '#d32f2f'
                      }}
                    >
                      ចំណាត់ថ្នាក់
                    </div>
                  </th>
                  <th
                    style={{
                      border: '1px solid #000',
                      verticalAlign: 'bottom',
                      padding: '3px 1px',
                      textAlign: 'center',
                      height: `${tableHeaderHeight}px`
                    }}
                  >
                    <div
                      style={{
                        writingMode: 'vertical-rl',
                        transform: 'rotate(180deg)',
                        whiteSpace: 'nowrap',
                        height: `${Math.max(30, tableHeaderHeight - 8)}px`,
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                        fontSize: headerFontSize,
                        fontWeight: 'normal',
                        color: '#000000'
                      }}
                    >
                      និទ្ទេស
                    </div>
                  </th>
                  <th
                    style={{
                      border: '1px solid #000',
                      verticalAlign: 'bottom',
                      padding: '3px 1px',
                      textAlign: 'center',
                      height: `${tableHeaderHeight}px`
                    }}
                  >
                    <div
                      style={{
                        writingMode: 'vertical-rl',
                        transform: 'rotate(180deg)',
                        whiteSpace: 'nowrap',
                        height: `${Math.max(30, tableHeaderHeight - 8)}px`,
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                        fontSize: headerFontSize,
                        fontWeight: 'normal',
                        color: '#000000'
                      }}
                    >
                      ផ្សេងៗ
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {studentsList.map((st, i) => {
                  const cellPadding = `${Math.max(1, Math.round((tableRowHeight - 17) / 2))}px 2px`;
                  const cellFontSize = tableRowHeight >= 28 ? '12px' : (tableRowHeight <= 18 ? '10.5px' : '11px');

                  if (!st) {
                    return (
                      <tr key={`empty-${i}`} style={{ height: `${tableRowHeight}px`, backgroundColor: '#e8f5e9' }}>
                        <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: cellFontSize, padding: cellPadding, lineHeight: '1.2', boxSizing: 'border-box', backgroundColor: '#e8f5e9' }}><span style={{ visibility: 'hidden' }}>-</span></td>
                        <td style={{ border: '1px solid #000', textAlign: 'left', fontSize: cellFontSize, padding: `${Math.max(1, Math.round((tableRowHeight - 17) / 2))}px 6px`, lineHeight: '1.2', boxSizing: 'border-box', backgroundColor: '#e8f5e9' }}><span style={{ visibility: 'hidden' }}>ក</span></td>
                        <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: cellFontSize, padding: cellPadding, lineHeight: '1.2', boxSizing: 'border-box', backgroundColor: '#e8f5e9' }}><span style={{ visibility: 'hidden' }}>-</span></td>
                        <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: cellFontSize, padding: cellPadding, lineHeight: '1.2', boxSizing: 'border-box', backgroundColor: '#e8f5e9' }}><span style={{ visibility: 'hidden' }}>-</span></td>
                        <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: cellFontSize, padding: cellPadding, lineHeight: '1.2', boxSizing: 'border-box', backgroundColor: '#e8f5e9' }}><span style={{ visibility: 'hidden' }}>-</span></td>
                        <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: cellFontSize, padding: cellPadding, lineHeight: '1.2', boxSizing: 'border-box', backgroundColor: '#e8f5e9' }}><span style={{ visibility: 'hidden' }}>-</span></td>
                        <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: cellFontSize, padding: cellPadding, lineHeight: '1.2', boxSizing: 'border-box', backgroundColor: '#e8f5e9' }}><span style={{ visibility: 'hidden' }}>-</span></td>
                        <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: cellFontSize, padding: cellPadding, lineHeight: '1.2', boxSizing: 'border-box', backgroundColor: '#e8f5e9' }}><span style={{ visibility: 'hidden' }}>-</span></td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={st.id || i} style={{ height: `${tableRowHeight}px`, backgroundColor: i % 2 === 1 ? '#fafafa' : '#ffffff' }}>
                      <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: cellFontSize, padding: cellPadding, lineHeight: '1.2', boxSizing: 'border-box', whiteSpace: 'nowrap' }}>
                        {st.displayIndex || startIdx + i + 1}
                      </td>
                      <td style={{ border: '1px solid #000', textAlign: 'left', padding: `${Math.max(1, Math.round((tableRowHeight - 17) / 2))}px 6px`, fontSize: cellFontSize, lineHeight: '1.2', boxSizing: 'border-box', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {st.nameKh}
                      </td>
                      <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: cellFontSize, padding: cellPadding, lineHeight: '1.2', boxSizing: 'border-box', whiteSpace: 'nowrap' }}>
                        {st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស' ? 'ស' : 'ប'}
                      </td>
                      <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: cellFontSize, padding: cellPadding, lineHeight: '1.2', boxSizing: 'border-box', whiteSpace: 'nowrap' }}>
                        {st.total != null ? Number(Number(st.total).toFixed(2)) : '-'}
                      </td>
                      <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: cellFontSize, color: '#0288d1', fontWeight: 600, padding: cellPadding, lineHeight: '1.2', boxSizing: 'border-box', whiteSpace: 'nowrap' }}>
                        {st.avg != null ? Number(st.avg).toFixed(2) : '-'}
                      </td>
                      <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: cellFontSize, color: '#d32f2f', fontWeight: 600, padding: cellPadding, lineHeight: '1.2', boxSizing: 'border-box', whiteSpace: 'nowrap' }}>
                        {st.rank || '-'}
                      </td>
                      <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: cellFontSize, fontWeight: 'bold', color: st.gradeColor || '#111827', padding: cellPadding, lineHeight: '1.2', boxSizing: 'border-box', whiteSpace: 'nowrap' }}>
                        {getGradeLetter(st)}
                      </td>
                      <td style={{ border: '1px solid #000', textAlign: 'center', fontSize: '10px', padding: cellPadding, lineHeight: '1.2', boxSizing: 'border-box', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {st.notes || ''}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          );

          return (
            <div
              ref={reportRef}
              id="report-pdf-canvas"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '24px',
                alignItems: 'center',
                backgroundColor: 'transparent'
              }}
            >
              {grade2ColPages.map((page, pageIndex) => {
                const clsStudents = page.classStudents || page.students || [];
                const clsTotal = clsStudents.length;
                const clsFem = clsStudents.filter((st) => st?.gender === 'ស្រី' || st?.gender === 'F' || st?.gender === 'ស').length;

                const passStudents = clsStudents.filter((st) => (st?.avg || 0) >= 5.0);
                const passCount = passStudents.length;
                const passFem = passStudents.filter((st) => st?.gender === 'ស្រី' || st?.gender === 'F' || st?.gender === 'ស').length;
                const passPct = clsTotal > 0 ? ((passCount / clsTotal) * 100).toFixed(2) : '00.00';

                const failStudents = clsStudents.filter((st) => (st?.avg || 0) < 5.0);
                const failCount = failStudents.length;
                const failFem = failStudents.filter((st) => st?.gender === 'ស្រី' || st?.gender === 'F' || st?.gender === 'ស').length;
                const failPct = clsTotal > 0 ? ((failCount / clsTotal) * 100).toFixed(2) : '00.00';

                const pageStudents = page.students;
                const mid = Math.ceil(pageStudents.length / 2);
                const leftStudents = pageStudents.slice(0, mid);
                const rightStudents = pageStudents.slice(mid);
                const rightStudentsPadded = [...rightStudents];
                while (rightStudentsPadded.length < leftStudents.length) {
                  rightStudentsPadded.push(null);
                }

                return (
                  <div
                    key={`${page.classInfo?.id || 'cls'}-2col-p${page.pageNumber}-${pageIndex}`}
                    className="grade-2col-page-sheet"
                    style={{
                      width: '210mm',
                      height: '297mm',
                      minHeight: '297mm',
                      maxHeight: '297mm',
                      backgroundColor: '#ffffff',
                      padding: '8mm 10mm 8mm 10mm',
                      boxSizing: 'border-box',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                      fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                      color: '#000000',
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-start',
                      overflow: 'hidden'
                    }}
                  >
                    {/* Top Header */}
                    {page.isFirst && (
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          marginBottom: '8px'
                        }}
                      >
                        {/* Top Left: School Administration Hierarchy */}
                        <div
                          style={{
                            textAlign: 'left',
                            minWidth: '170px',
                            fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                            fontWeight: 'normal',
                            lineHeight: 1.55,
                            paddingTop: '18px'
                          }}
                        >
                          <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', whiteSpace: 'nowrap' }}>
                            ការិយាល័យអប់រំ យុវជន និងកីឡា
                          </div>
                          <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', whiteSpace: 'nowrap' }}>
                            ស្រុក{(schoolInfo.district || 'ត្រាំកក់').replace(/^ស្រុក\s*/, '')}
                          </div>
                          <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', whiteSpace: 'nowrap' }}>
                            សាលាបឋមសិក្សា{(schoolInfo.nameKh || 'ដេង').replace(/^សាលាបឋមសិក្សា\s*/, '')}
                          </div>
                          <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', marginTop: '2px', whiteSpace: 'nowrap' }}>
                            {formatHonorsClassHeader(page.classInfo?.name || currentClass?.name)}
                          </div>
                        </div>

                        {/* Center: Title / Year */}
                        <div style={{ textAlign: 'center', flex: 1, padding: '0 8px', paddingTop: '44px' }}>
                          <div
                            style={{
                              fontFamily: 'var(--font-formal)',
                              fontSize: '20px',
                              fontWeight: 'normal',
                              color: '#0288d1',
                              margin: '0 0 1px 0',
                              letterSpacing: '0.5px',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            តារាងពិន្ទុ{periodTitlePrefix}
                          </div>
                          <div
                            style={{
                              fontSize: '13px',
                              fontWeight: 'normal',
                              color: '#0288d1',
                              marginTop: '1px',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {`ឆ្នាំសិក្សា ៖ ${effectiveAcademicYear}`}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '2px auto 0', width: '130px' }}>
                            <svg width="130" height="10" viewBox="0 0 140 12" fill="none">
                              <path d="M10 6 H55 M85 6 H130" stroke="#0288d1" strokeWidth="1.2" />
                              <polygon points="70,1 75,6 70,11 65,6" fill="#0288d1" />
                              <circle cx="58" cy="6" r="1.8" fill="#0288d1" />
                              <circle cx="82" cy="6" r="1.8" fill="#0288d1" />
                            </svg>
                          </div>
                        </div>

                        {/* Top Right: Kingdom / Motto / Decorative flourish */}
                        <div style={{ minWidth: '170px', textAlign: 'center', lineHeight: 1.55 }}>
                          <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12px', fontWeight: 'normal', color: '#111827' }}>
                            ព្រះរាជាណាចក្រកម្ពុជា
                          </div>
                          <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12px', fontWeight: 'normal', color: '#111827', marginTop: '1px' }}>
                            ជាតិ សាសនា ព្រះមហាក្សត្រ
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '2px auto 0', width: '120px' }}>
                            <svg width="110" height="10" viewBox="0 0 120 10" fill="none">
                              <path d="M5 5 H48 M72 5 H115" stroke="#111827" strokeWidth="1" />
                              <polygon points="60,1 64,5 60,9 56,5" fill="#111827" />
                              <circle cx="51" cy="5" r="1.5" fill="#111827" />
                              <circle cx="69" cy="5" r="1.5" fill="#111827" />
                            </svg>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Side-by-Side 2 Tables & Aligned Footer */}
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', width: '100%' }}>
                      {/* Left Column (Table 1 + Principal Sign-off) */}
                      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                        {renderTable(leftStudents, page.startIndex)}

                        {page.isLast && (
                          <div style={{ marginTop: '12px', fontSize: '11px', fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif" }}>
                            <div style={{ fontWeight: 'normal', color: '#111827', fontSize: '11px', marginBottom: '14px' }}>
                              *សិស្សសរុប &nbsp;
                              <span style={{ color: '#0288d1', fontWeight: 'normal' }}>
                                {clsTotal}នាក់
                              </span>
                              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ស្រី &nbsp;
                              <span style={{ color: '#d32f2f', fontWeight: 'normal' }}>
                                {clsFem}នាក់
                              </span>
                            </div>

                            <div style={{ textAlign: 'center', width: '200px', margin: '0 auto', position: 'relative' }}>
                              {/* Official School Stamp: 2x Bigger (~185px) & positioned underneath the text */}
                              {schoolInfo.schoolStamp ? (
                                <img
                                  src={schoolInfo.schoolStamp}
                                  alt="ត្រាសាលា"
                                  style={{
                                    position: 'absolute',
                                    top: `-${Math.round(((schoolInfo.stampSize || 185) - 92) * 0.35 + 10)}px`,
                                    left: '50%',
                                    transform: 'translateX(-50%) rotate(-4deg)',
                                    width: `${schoolInfo.stampSize || 185}px`,
                                    height: `${schoolInfo.stampSize || 185}px`,
                                    objectFit: 'contain',
                                    opacity: 0.88,
                                    zIndex: 1,
                                    pointerEvents: 'none'
                                  }}
                                />
                              ) : (
                                <svg
                                  viewBox="0 0 100 100"
                                  width={Math.round((schoolInfo.stampSize || 185) * 0.72)}
                                  height={Math.round((schoolInfo.stampSize || 185) * 0.72)}
                                  style={{
                                    position: 'absolute',
                                    top: `-${Math.round(((schoolInfo.stampSize || 185) - 92) * 0.25 + 10)}px`,
                                    left: '50%',
                                    transform: 'translateX(-50%) rotate(-4deg)',
                                    opacity: 0.85,
                                    zIndex: 1,
                                    pointerEvents: 'none'
                                  }}
                                >
                                  <circle cx="50" cy="50" r="46" fill="none" stroke="#d32f2f" strokeWidth="2.4" />
                                  <circle cx="50" cy="50" r="41" fill="none" stroke="#d32f2f" strokeWidth="1" strokeDasharray="3,2" />
                                  <circle cx="50" cy="50" r="26" fill="none" stroke="#d32f2f" strokeWidth="1.4" />
                                  <path id={`curve-2col-${page.classInfo?.id || 'cls'}-${page.pageNumber}-${pageIndex}`} d="M 16,50 A 34,34 0 1,1 84,50" fill="none" />
                                  <text fill="#d32f2f" fontSize="7.5" fontWeight="bold">
                                    <textPath href={`#curve-2col-${page.classInfo?.id || 'cls'}-${page.pageNumber}-${pageIndex}`} startOffset="50%" textAnchor="middle">
                                      {schoolInfo.nameKh || 'សាលាបឋមសិក្សា'}
                                    </textPath>
                                  </text>
                                  <text x="50" y="52" fill="#d32f2f" fontSize="8" fontWeight="bold" textAnchor="middle">
                                    {schoolInfo.principalTitle || (schoolInfo.principal && (schoolInfo.principal.includes('ស្រី') || schoolInfo.principal.includes('នាយិកា')) ? 'នាយិកា' : 'នាយក')}
                                  </text>
                                  <text x="50" y="62" fill="#d32f2f" fontSize="6.5" textAnchor="middle">
                                    ★ ★ ★
                                  </text>
                                </svg>
                              )}
                              <div style={{ position: 'relative', zIndex: 2 }}>
                                <div style={{ fontFamily: 'var(--font-formal)', fontSize: '12px', fontWeight: 'normal', color: '#111827' }}>
                                  {schoolInfo.principalApprovalText || 'បានឃើញ និងឯកភាព'}
                                </div>
                                <div style={{ fontFamily: 'var(--font-formal)', fontSize: '12.5px', fontWeight: 'normal', color: '#111827', marginTop: '2px' }}>
                                  {schoolInfo.principalTitle || (schoolInfo.principal && (schoolInfo.principal.includes('ស្រី') || schoolInfo.principal.includes('នាយិកា')) ? 'នាយិកាសាលា' : 'នាយកសាលា')}
                                </div>
                              </div>
                              {/* Space for stamp / manual sign (No fake signature stroke) */}
                              <div style={{ height: '36px' }} />
                              <div
                                style={{
                                  fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                  fontSize: '11.5px',
                                  fontWeight: 'normal',
                                  color: '#d32f2f',
                                  position: 'relative',
                                  left: '2cm',
                                  zIndex: 2,
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                {cleanPersonName(schoolInfo.principal || 'វ៉ាន់ សាម៉ុន')}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Right Column (Table 2 + Statistics & Teacher Sign-off) */}
                      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                        {renderTable(rightStudentsPadded, page.startIndex + mid)}

                        {page.isLast && (
                          <div style={{ marginTop: '12px', fontSize: '11px', fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif", width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            {/* 4 Statistics Rows (Centered under Table 2) */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '10.5px', marginBottom: '8px', width: '290px', margin: '0 auto 8px auto' }}>
                              <div style={{ display: 'flex', alignItems: 'center' }}>
                                <span style={{ width: '135px', color: '#111827', whiteSpace: 'nowrap' }}>សិស្សជាប់មធ្យមភាគសរុប</span>
                                <span style={{ width: '45px', color: '#0288d1', textAlign: 'right' }}>{String(passCount).padStart(2, '0')}នាក់</span>
                                <span style={{ width: '60px', color: '#d32f2f', textAlign: 'right' }}>ស្រី {String(passFem).padStart(2, '0')}នាក់</span>
                                <span style={{ width: '50px', color: '#2e7d32', textAlign: 'right' }}>{passPct}%</span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center' }}>
                                <span style={{ width: '135px', color: '#111827', whiteSpace: 'nowrap' }}>សិស្សធ្លាក់មធ្យមភាគសរុប</span>
                                <span style={{ width: '45px', color: '#0288d1', textAlign: 'right' }}>{String(failCount).padStart(2, '0')}នាក់</span>
                                <span style={{ width: '60px', color: '#d32f2f', textAlign: 'right' }}>ស្រី {String(failFem).padStart(2, '0')}នាក់</span>
                                <span style={{ width: '50px', color: '#2e7d32', textAlign: 'right' }}>{failPct}%</span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center' }}>
                                <span style={{ width: '135px', color: '#111827', whiteSpace: 'nowrap' }}>សិស្សបោះបង់ការសិក្សាសរុប</span>
                                <span style={{ width: '45px', color: '#0288d1', textAlign: 'right' }}>00នាក់</span>
                                <span style={{ width: '60px', color: '#d32f2f', textAlign: 'right' }}>ស្រី 00នាក់</span>
                                <span style={{ width: '50px', color: '#2e7d32', textAlign: 'right' }}>0.00%</span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center' }}>
                                <span style={{ width: '135px', color: '#111827', whiteSpace: 'nowrap' }}>សិស្សផ្ទេរការសិក្សាសរុប</span>
                                <span style={{ width: '45px', color: '#0288d1', textAlign: 'right' }}>00នាក់</span>
                                <span style={{ width: '60px', color: '#d32f2f', textAlign: 'right' }}>ស្រី 00នាក់</span>
                                <span style={{ width: '50px', color: '#2e7d32', textAlign: 'right' }}>0.00%</span>
                              </div>
                            </div>

                            {/* Teacher Sign-off (Strictly Centered under Table 2) */}
                            <div style={{ textAlign: 'center', width: '100%', marginTop: '6px' }}>
                              <div style={{ fontSize: '10.5px', color: '#111827', whiteSpace: 'nowrap', textAlign: 'center' }}>
                                {getReportDates('grades_2col', activeDatePeriodKey, page.classInfo?.id).lunar}
                              </div>
                              <div style={{ fontSize: '10.5px', color: '#111827', marginTop: '1px', whiteSpace: 'nowrap', textAlign: 'center' }}>
                                {getReportDates('grades_2col', activeDatePeriodKey, page.classInfo?.id).solar}
                              </div>
                              <div style={{ fontFamily: 'var(--font-formal)', fontSize: '12px', fontWeight: 'normal', color: '#111827', marginTop: '2px', textAlign: 'center' }}>
                                គ្រូបន្ទុកថ្នាក់
                              </div>
                              {renderTeacherSignatureSlot(
                                page.classInfo || currentClass,
                                36,
                                page.classInfo?.homeroomTeacher || currentClass?.homeroomTeacher
                              )}
                              <div
                                style={{
                                  fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                  fontSize: '11.5px',
                                  fontWeight: 'normal',
                                  color: '#d32f2f',
                                  textAlign: 'center',
                                  position: 'relative',
                                  left: '2cm',
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                {cleanPersonName(page.classInfo?.homeroomTeacher || currentClass?.homeroomTeacher || 'សុខ ផារ៉ា')}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* =========================================================================
            REPORT: 31-DAY MONTHLY ATTENDANCE MATRIX SHEET (សម្រង់អវត្តមានប្រចាំខែ A4 LANDSCAPE)
            ========================================================================= */}
        {(reportType === 'attendance' || reportType === 'monthly_attendance_matrix') && (
          <div
            ref={reportRef}
            id="report-pdf-canvas"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '24px',
              alignItems: 'center',
              backgroundColor: 'transparent'
            }}
          >
            {attendanceMatrixPages.map((page, pageIndex) => {
              const pageClassStats = page.classStats || attendanceMatrixStats;
              const totalRowsInPage = page.students.length;

              return (
                <div
                  key={`${page.classInfo?.id || 'cls'}-matrix-p${page.pageNumber}-${pageIndex}`}
                  className="attendance-matrix-page-sheet"
                  style={{
                    width: '297mm',
                    height: '210mm',
                    minHeight: '210mm',
                    maxHeight: '210mm',
                    backgroundColor: '#ffffff',
                    padding: '5mm 8mm 5mm 8mm',
                    boxSizing: 'border-box',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                    fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                    color: '#000000',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-start',
                    overflow: 'hidden'
                  }}
                >
                  {/* UPPER SECTION: Headers and 31-Day Grid Table */}
                  <div>
                    {/* Top Full Header: ONLY on Page 1 (No header on Page 2+) */}
                    {page.isFirst && (
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          marginBottom: '4px'
                        }}
                      >
                        {/* Top Left: School Administration Hierarchy (aligned left, level with ជាតិ សាសនា ព្រះមហាក្សត្រ) */}
                        <div
                          style={{
                            textAlign: 'left',
                            minWidth: '220px',
                            fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                            fontWeight: 'normal',
                            lineHeight: 1.55,
                            paddingTop: '16px'
                          }}
                        >
                          <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', whiteSpace: 'nowrap' }}>
                            ការិយាល័យអប់រំ យុវជន និងកីឡា
                          </div>
                          <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', whiteSpace: 'nowrap' }}>
                            ស្រុក{(schoolInfo?.district || 'ត្រាំកក់').replace(/^ស្រុក\s*/, '')}
                          </div>
                          <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', whiteSpace: 'nowrap' }}>
                            សាលាបឋមសិក្សា{(schoolInfo?.nameKh || 'បុស្សធំ').replace(/^សាលាបឋមសិក្សា\s*/, '')}
                          </div>
                          <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#111827', marginTop: '2px', whiteSpace: 'nowrap' }}>
                            {formatHonorsClassHeader(page.classInfo?.name || currentClass?.name)}
                          </div>
                        </div>

                        {/* Center: Title / Year in Cyan/Sky-blue (ក្បាលតារាងដូចទម្រង់តារាងពិន្ទុ) */}
                        <div style={{ textAlign: 'center', flex: 1, padding: '0 15px', paddingTop: '36px' }}>
                          <div
                            style={{
                              fontFamily: 'var(--font-formal)',
                              fontSize: '22px',
                              fontWeight: 'normal',
                              color: '#0288d1',
                              margin: '0 0 1px 0',
                              letterSpacing: '0.5px'
                            }}
                          >
                            សម្រង់អវត្តមានប្រចាំ ខែ{selectedMonth}
                          </div>

                          <div
                            style={{
                              fontSize: '14px',
                              fontWeight: 'normal',
                              color: '#0288d1',
                              marginTop: '1px'
                            }}
                          >
                            {schoolInfo?.academicYear?.startsWith('ឆ្នាំសិក្សា')
                              ? schoolInfo.academicYear
                              : `ឆ្នាំសិក្សា ៖ ${schoolInfo?.academicYear || '២០២៤-២០២៥'}`}
                          </div>

                          {/* Decorative flourish under Year in Cyan/Sky-blue */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '2px auto 0', width: '140px' }}>
                            <svg width="140" height="12" viewBox="0 0 140 12" fill="none">
                              <path d="M10 6 H55 M85 6 H130" stroke="#0288d1" strokeWidth="1.2" />
                              <polygon points="70,1 75,6 70,11 65,6" fill="#0288d1" />
                              <circle cx="58" cy="6" r="1.8" fill="#0288d1" />
                              <circle cx="82" cy="6" r="1.8" fill="#0288d1" />
                            </svg>
                          </div>
                        </div>

                        {/* Top Right: Kingdom / Motto / Decorative flourish */}
                        <div style={{ minWidth: '220px', textAlign: 'center', lineHeight: 1.55 }}>
                          <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12px', fontWeight: 'normal', color: '#111827' }}>
                            ព្រះរាជាណាចក្រកម្ពុជា
                          </div>
                          <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12px', fontWeight: 'normal', color: '#111827', marginTop: '1px' }}>
                            ជាតិ សាសនា ព្រះមហាក្សត្រ
                          </div>

                          {/* Decorative flourish under motto */}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '2px auto 0', width: '130px' }}>
                            <svg width="120" height="10" viewBox="0 0 120 10" fill="none">
                              <path d="M5 5 H48 M72 5 H115" stroke="#111827" strokeWidth="1" />
                              <polygon points="60,1 64,5 60,9 56,5" fill="#111827" />
                              <circle cx="51" cy="5" r="1.5" fill="#111827" />
                              <circle cx="69" cy="5" r="1.5" fill="#111827" />
                            </svg>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 31-Day Attendance Matrix Table */}
                    <table
                      style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        fontSize: '10px',
                        tableLayout: 'fixed',
                        border: '1.5px solid #000',
                        backgroundColor: '#ffffff'
                      }}
                    >
                      {/* Explicit Colgroup to ensure identical column widths across Sheet 1 and Sheet 2+ */}
                      <colgroup>
                        <col style={{ width: '28px' }} />
                        <col style={{ width: '130px' }} />
                        <col style={{ width: '26px' }} />
                        {dayColumns.map((col) => (
                          <col key={`col-${col.day}`} style={{ width: 'auto' }} />
                        ))}
                        <col style={{ width: '28px' }} />
                        <col style={{ width: '28px' }} />
                        <col style={{ width: '30px' }} />
                      </colgroup>

                      {/* Table Header ONLY on Page 1 (No table header on Page 2+) */}
                      {page.isFirst && (
                        <thead>
                          {/* Header Row 1: Columns and Day-of-week abbreviations */}
                          <tr style={{ height: '24px' }}>
                            <th
                              rowSpan={2}
                              style={{
                                width: '28px',
                                border: '1px solid #000',
                                backgroundColor: '#ffffff',
                                textAlign: 'center',
                                fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                fontWeight: 'normal',
                                fontSize: '11px',
                                verticalAlign: 'middle'
                              }}
                            >
                              ល.រ
                            </th>
                            <th
                              rowSpan={2}
                              style={{
                                width: '130px',
                                border: '1px solid #000',
                                backgroundColor: '#ffffff',
                                textAlign: 'center',
                                fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                fontWeight: 'normal',
                                fontSize: '11px',
                                verticalAlign: 'middle'
                              }}
                            >
                              ឈ្មោះសិស្ស
                            </th>
                            <th
                              rowSpan={2}
                              style={{
                                width: '26px',
                                border: '1px solid #000',
                                backgroundColor: '#ffffff',
                                textAlign: 'center',
                                fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                fontWeight: 'normal',
                                fontSize: '10.5px',
                                verticalAlign: 'middle'
                              }}
                            >
                              ភេទ
                            </th>

                            {/* 31 Days: Row 1 Day Abbreviation (e.g. ព, ព្រ, សុ, ស, អា, ច, អ) */}
                            {dayColumns.map((col) => (
                              <th
                                key={`abbr-${col.day}`}
                                style={{
                                  border: '1px solid #000',
                                  backgroundColor: col.isSunday ? '#991b1b' : (col.isHoliday ? '#fef3c7' : (col.disabled ? '#f1f5f9' : '#ffffff')),
                                  color: col.isSunday ? '#ffffff' : (col.isHoliday ? '#92400e' : (col.disabled ? '#94a3b8' : '#000000')),
                                  textAlign: 'center',
                                  fontWeight: 'bold',
                                  fontSize: '9.5px',
                                  padding: '1px 0'
                                }}
                                title={col.isHoliday ? col.holidayName : ''}
                              >
                                {col.dayAbbr}
                              </th>
                            ))}

                            {/* Summary Columns Header Row 1 */}
                            <th
                              rowSpan={2}
                              style={{
                                width: '28px',
                                border: '1px solid #000',
                                backgroundColor: '#e0f2fe',
                                color: '#0369a1',
                                textAlign: 'center',
                                fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                fontWeight: 'normal',
                                fontSize: '10.5px',
                                verticalAlign: 'middle'
                              }}
                              title="អវត្តមានមានច្បាប់"
                            >
                              ច្ប
                            </th>
                            <th
                              rowSpan={2}
                              style={{
                                width: '28px',
                                border: '1px solid #000',
                                backgroundColor: '#fee2e2',
                                color: '#b91c1c',
                                textAlign: 'center',
                                fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                fontWeight: 'normal',
                                fontSize: '10.5px',
                                verticalAlign: 'middle'
                              }}
                              title="អវត្តមានឥតច្បាប់"
                            >
                              អច្ប
                            </th>
                            <th
                              rowSpan={2}
                              style={{
                                width: '30px',
                                border: '1px solid #000',
                                backgroundColor: '#f1f5f9',
                                color: '#000000',
                                textAlign: 'center',
                                fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                                fontWeight: 'normal',
                                fontSize: '10.5px',
                                verticalAlign: 'middle'
                              }}
                              title="អវត្តមានសរុប"
                            >
                              សរុប
                            </th>
                          </tr>

                          {/* Header Row 2: 2-digit dates (01 to 31) */}
                          <tr style={{ height: '20px' }}>
                            {dayColumns.map((col) => (
                              <th
                                key={`num-${col.day}`}
                                onClick={() => {
                                  if (!col.disabled) {
                                    setNewHolidayDay(col.day);
                                    setShowHolidayModal(true);
                                  }
                                }}
                                title={col.isHoliday ? `${col.holidayName} (ចុចដើម្បីគ្រប់គ្រងថ្ងៃបុណ្យ)` : (col.disabled ? '' : `ថ្ងៃទី ${col.dayKh} (ចុចដើម្បីកំណត់ថ្ងៃបុណ្យ)`)}
                                style={{
                                  border: '1px solid #000',
                                  backgroundColor: col.isSunday ? '#991b1b' : (col.isHoliday ? '#fef3c7' : (col.disabled ? '#f1f5f9' : '#ffffff')),
                                  color: col.isSunday ? '#ffffff' : (col.isHoliday ? '#92400e' : (col.disabled ? '#94a3b8' : '#000000')),
                                  textAlign: 'center',
                                  fontWeight: col.isSunday || col.isHoliday ? 'bold' : 'normal',
                                  fontSize: '9px',
                                  padding: '1px 0',
                                  cursor: col.disabled ? 'default' : 'pointer'
                                }}
                              >
                                {col.dayKh}
                              </th>
                            ))}
                          </tr>
                        </thead>
                      )}

                      <tbody>
                        {page.students.length === 0 ? (
                          <tr style={{ height: '60px' }}>
                            <td
                              colSpan={37}
                              style={{
                                border: '1px solid #000',
                                textAlign: 'center',
                                color: '#64748b',
                                fontSize: '13px',
                                padding: '20px'
                              }}
                            >
                              មិនទាន់មានទិន្នន័យសិស្សក្នុង{page.classInfo?.name || 'ថ្នាក់នេះ'}នៅឡើយទេ
                            </td>
                          </tr>
                        ) : (
                          page.students.map((st, sIdx) => {
                            const globalIdx = page.startIndex + sIdx;
                            const stAbsence = (page.classStats?.studentAbsenceMap || attendanceMatrixStats.studentAbsenceMap)?.[st.id] || { excused: 0, unexcused: 0, total: 0 };
                            const totalRowsInPage = page.students.length;

                          return (
                            <tr key={st.id} style={{ height: `${matrixTableRowHeight}px` }}>
                              <td
                                style={{
                                  border: '1px solid #000',
                                  textAlign: 'center',
                                  fontSize: matrixTableRowHeight >= 26 ? '11px' : (matrixTableRowHeight <= 18 ? '9px' : '10px')
                                }}
                              >
                                {toKhmerNum(globalIdx + 1)}
                              </td>
                              <td
                                style={{
                                  border: '1px solid #000',
                                  textAlign: 'left',
                                  paddingLeft: '6px',
                                  paddingRight: '2px',
                                  fontSize: matrixTableRowHeight >= 26 ? '11.5px' : (matrixTableRowHeight <= 18 ? '9.5px' : '10.5px'),
                                  fontWeight: 500,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}
                              >
                                {st.nameKh}
                              </td>
                              <td
                                style={{
                                  border: '1px solid #000',
                                  textAlign: 'center',
                                  fontSize: matrixTableRowHeight >= 26 ? '11px' : (matrixTableRowHeight <= 18 ? '9px' : '10px')
                                }}
                              >
                                {st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស' ? 'ស' : 'ប'}
                              </td>

                              {/* Day Columns */}
                              {dayColumns.map((col) => {
                                if (col.disabled) {
                                  return (
                                    <td
                                      key={`cell-${st.id}-${col.day}`}
                                      style={{
                                        border: '1px solid #000',
                                        backgroundColor: '#f1f5f9'
                                      }}
                                    />
                                  );
                                }

                                if (col.isHoliday) {
                                  if (sIdx === 0) {
                                    const showHolidayLabel = totalRowsInPage >= 5;
                                    return (
                                      <td
                                        key={`cell-${st.id}-${col.day}`}
                                        rowSpan={totalRowsInPage}
                                        style={{
                                          border: '1px solid #000',
                                          backgroundColor: '#fef3c7',
                                          textAlign: 'center',
                                          verticalAlign: 'middle',
                                          writingMode: showHolidayLabel ? 'vertical-rl' : 'horizontal-tb',
                                          textOrientation: 'mixed',
                                          fontSize: '10px',
                                          fontWeight: 700,
                                          color: '#92400e',
                                          letterSpacing: showHolidayLabel ? '2px' : '0px',
                                          padding: showHolidayLabel ? '4px 0' : '0'
                                        }}
                                      >
                                        {showHolidayLabel ? col.holidayName : ''}
                                      </td>
                                    );
                                  }
                                  return null;
                                }

                                if (col.isSunday) {
                                  return (
                                    <td
                                      key={`cell-${st.id}-${col.day}`}
                                      style={{
                                        border: '1px solid #000',
                                        backgroundColor: '#fee2e2',
                                        textAlign: 'center'
                                      }}
                                    />
                                  );
                                }

                                const cellVal = getCellAttendance(st.id, col.dateStr);

                                return (
                                  <td
                                    key={`cell-${st.id}-${col.day}`}
                                    title={`${st.nameKh} (ថ្ងៃទី ${col.dayKh})`}
                                    style={{
                                      border: '1px solid #000',
                                      textAlign: 'center',
                                      fontSize: matrixTableRowHeight >= 26 ? '10.5px' : (matrixTableRowHeight <= 18 ? '8.5px' : '9.5px'),
                                      fontWeight: 700,
                                      color: cellVal === 'អច្ប' ? '#dc2626' : (cellVal === 'ច្ប' ? '#16a34a' : 'transparent'),
                                      backgroundColor: cellVal === 'អច្ប' ? '#fee2e2' : (cellVal === 'ច្ប' ? '#dcfce7' : '#ffffff'),
                                      cursor: 'default',
                                      userSelect: 'none',
                                      padding: 0
                                    }}
                                  >
                                    {cellVal || ''}
                                  </td>
                                );
                              })}

                              {/* Summary Columns */}
                              <td
                                style={{
                                  border: '1px solid #000',
                                  textAlign: 'center',
                                  fontSize: matrixTableRowHeight >= 26 ? '11px' : (matrixTableRowHeight <= 18 ? '9px' : '10px'),
                                  fontWeight: 700,
                                  color: stAbsence.excused > 0 ? '#0284c7' : '#cbd5e1',
                                  backgroundColor: '#f0f9ff'
                                }}
                              >
                                {stAbsence.excused > 0 ? toKhmerNum(String(stAbsence.excused).padStart(2, '0')) : ''}
                              </td>
                              <td
                                style={{
                                  border: '1px solid #000',
                                  textAlign: 'center',
                                  fontSize: matrixTableRowHeight >= 26 ? '11px' : (matrixTableRowHeight <= 18 ? '9px' : '10px'),
                                  fontWeight: 700,
                                  color: stAbsence.unexcused > 0 ? '#dc2626' : '#cbd5e1',
                                  backgroundColor: '#fef2f2'
                                }}
                              >
                                {stAbsence.unexcused > 0 ? toKhmerNum(String(stAbsence.unexcused).padStart(2, '0')) : ''}
                              </td>
                              <td
                                style={{
                                  border: '1px solid #000',
                                  textAlign: 'center',
                                  fontSize: matrixTableRowHeight >= 26 ? '11px' : (matrixTableRowHeight <= 18 ? '9px' : '10px'),
                                  fontWeight: 700,
                                  color: stAbsence.total > 0 ? '#0f172a' : '#cbd5e1',
                                  backgroundColor: '#f8fafc'
                                }}
                              >
                                {stAbsence.total > 0 ? toKhmerNum(String(stAbsence.total).padStart(2, '0')) : ''}
                              </td>
                            </tr>
                          );
                        }))}
                      </tbody>
                    </table>
                  </div>

                  {/* LOWER SECTION: Statistics & Official Signatures (on Last Page) */}
                  {page.isLastPage && (
                    <div style={{ marginTop: '6px' }}>
                      {/* Attendance Mathematical Statistics */}
                      <div
                        style={{
                          fontSize: '11px',
                          color: '#0f172a',
                          lineHeight: '1.6',
                          borderTop: '1px solid #94a3b8',
                          paddingTop: '4px'
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'nowrap'
                          }}
                        >
                          <div>
                            - ចំនួនសិស្សក្នុងបញ្ជី ៖ <span style={{ fontWeight: 600 }}>{toKhmerNum(pageClassStats.totalStudentsInList)}</span> នាក់ &nbsp; ស្រី ៖ <span style={{ fontWeight: 600 }}>{toKhmerNum(pageClassStats.femaleStudentsInList)}</span> នាក់
                          </div>
                          <div>
                            ចំនួនពេលដែលសិស្សត្រូវមករៀន ៖ <span style={{ fontWeight: 600 }}>{toKhmerNum(pageClassStats.totalRequiredSessions)}</span> ពេល
                          </div>
                          <div>
                            ចំនួនពេលអវត្តមាន ៖ <span style={{ fontWeight: 600, color: pageClassStats.totalAbsenceSessions > 0 ? '#dc2626' : 'inherit' }}>{toKhmerNum(pageClassStats.totalAbsenceSessions)}</span> ពេល
                          </div>
                          <div>
                            ចំនួនពេលដែលសិស្សមករៀនពិតប្រាកដ ៖ <span style={{ fontWeight: 600 }}>{toKhmerNum(pageClassStats.totalActualAttendedSessions)}</span> ពេល
                          </div>
                          <div>
                            ភាគរយអវត្តមាន ៖ <span style={{ fontWeight: 600 }}>{toKhmerNum(pageClassStats.absencePercentage)}%</span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', marginTop: '2px' }}>
                          <div>
                            - បញ្ចប់បញ្ជីក្នុងខែនេះនូវចំនួន <span style={{ fontWeight: 600 }}>{toKhmerNum(pageClassStats.schoolSessionsInMonth)}</span> ពេល
                          </div>
                        </div>
                      </div>

                      {/* Official Cambodian Signature Block (ដូចទម្រង់តារាងពិន្ទុ) */}
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          marginTop: '8px',
                          padding: '0 40px',
                          fontSize: '11.5px'
                        }}
                      >
                        {/* Left: Principal Signature */}
                        <div style={{ textAlign: 'center', minWidth: '180px', position: 'relative' }}>
                          {/* Official School Stamp: 2x Bigger (~185px) & positioned underneath the text */}
                          {(schoolInfo.schoolStamp || '/school_stamp.svg') ? (
                            <img
                              src={schoolInfo.schoolStamp || '/school_stamp.svg'}
                              alt="ត្រាសាលា"
                              style={{
                                position: 'absolute',
                                top: `-${Math.round(((schoolInfo.stampSize || 185) * 0.9 - 92) * 0.35 + 8)}px`,
                                left: '50%',
                                transform: 'translateX(-50%) rotate(-4deg)',
                                width: `${Math.round((schoolInfo.stampSize || 185) * 0.9)}px`,
                                height: `${Math.round((schoolInfo.stampSize || 185) * 0.9)}px`,
                                objectFit: 'contain',
                                opacity: 0.88,
                                zIndex: 1,
                                pointerEvents: 'none'
                              }}
                            />
                          ) : (
                            <svg
                              viewBox="0 0 100 100"
                              width={Math.round((schoolInfo.stampSize || 185) * 0.65)}
                              height={Math.round((schoolInfo.stampSize || 185) * 0.65)}
                              style={{
                                position: 'absolute',
                                top: `-${Math.round(((schoolInfo.stampSize || 185) - 92) * 0.25 + 10)}px`,
                                left: '50%',
                                transform: 'translateX(-50%) rotate(-4deg)',
                                opacity: 0.85,
                                zIndex: 1,
                                pointerEvents: 'none'
                              }}
                            >
                              <circle cx="50" cy="50" r="46" fill="none" stroke="#d32f2f" strokeWidth="2.4" />
                              <circle cx="50" cy="50" r="41" fill="none" stroke="#d32f2f" strokeWidth="1" strokeDasharray="3,2" />
                              <circle cx="50" cy="50" r="26" fill="none" stroke="#d32f2f" strokeWidth="1.4" />
                              <path id={`curve-matrix-${page.classInfo?.id || 'cls'}-${page.pageNumber}-${pageIndex}`} d="M 16,50 A 34,34 0 1,1 84,50" fill="none" />
                              <text fill="#d32f2f" fontSize="7.5" fontWeight="bold">
                                <textPath href={`#curve-matrix-${page.classInfo?.id || 'cls'}-${page.pageNumber}-${pageIndex}`} startOffset="50%" textAnchor="middle">
                                  {schoolInfo.nameKh || 'សាលាបឋមសិក្សា'}
                                </textPath>
                              </text>
                              <text x="50" y="52" fill="#d32f2f" fontSize="8" fontWeight="bold" textAnchor="middle">
                                {schoolInfo.principalTitle || (schoolInfo.principal && (schoolInfo.principal.includes('ស្រី') || schoolInfo.principal.includes('នាយិកា')) ? 'នាយិកា' : 'នាយក')}
                              </text>
                              <text x="50" y="62" fill="#d32f2f" fontSize="6.5" textAnchor="middle">
                                ★ ★ ★
                              </text>
                            </svg>
                          )}
                          <div style={{ position: 'relative', zIndex: 2 }}>
                            <div
                              style={{
                                fontFamily: 'var(--font-formal)',
                                fontSize: '12.5px',
                                fontWeight: 'normal',
                                color: '#111827'
                              }}
                            >
                              {schoolInfo.principalApprovalText || schoolInfo.approvalText || 'បានឃើញ និងឯកភាព'}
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
                              {schoolInfo.principalTitle && schoolInfo.principalTitle !== 'នាយិកាសាលា' ? schoolInfo.principalTitle : 'នាយកសាលា'}
                            </div>
                          </div>
                          {/* Space for stamp / manual sign */}
                          <div style={{ height: '28px' }} />
                          {/* Principal Name (បង្ហាញតែឈ្មោះ ប្រើ font Khmer OS Muol Light រំកិល ២cm ពណ៌ក្រហម) */}
                          <div
                            style={{
                              fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                              fontSize: '12px',
                              fontWeight: 'normal',
                              color: '#d32f2f',
                              position: 'relative',
                              left: '2cm',
                              whiteSpace: 'nowrap',
                              letterSpacing: '0.2px',
                              zIndex: 2
                            }}
                          >
                            {cleanPersonName((schoolInfo.principal === 'លោក សុខ ផល្លា' || schoolInfo.principal === 'សុខ ផល្លា' || !schoolInfo.principal) ? 'វ៉ាន់ សាម៉ុន' : schoolInfo.principal)}
                          </div>
                        </div>

                        {/* Right: Teacher Signature with Date */}
                        <div style={{ textAlign: 'center', minWidth: '280px' }}>
                          {/* Lunar Date (ដូចទម្រង់តារាងពិន្ទុ) */}
                          <div
                            style={{
                              fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                              fontSize: '11px',
                              color: '#111827',
                              fontWeight: 'normal',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {getReportDates('attendance', activeDatePeriodKey, page.classInfo?.id).lunar}
                          </div>
                          {/* Solar Date */}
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
                            {getReportDates('attendance', activeDatePeriodKey, page.classInfo?.id).solar}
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
                            គ្រូបន្ទុកថ្នាក់
                          </div>
                          {renderTeacherSignatureSlot(
                            page.classInfo || currentClass,
                            28,
                            page.classInfo?.homeroomTeacher || currentClass?.homeroomTeacher
                          )}
                          {/* Teacher Name in RED font (បង្ហាញតែឈ្មោះ ប្រើ font Khmer OS Muol Light រំកិល ២cm) */}
                          <div
                            style={{
                              fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                              fontSize: '12px',
                              fontWeight: 'normal',
                              color: '#d32f2f',
                              position: 'relative',
                              left: '2cm',
                              whiteSpace: 'nowrap',
                              letterSpacing: '0.2px'
                            }}
                          >
                            {cleanPersonName(page.classInfo?.homeroomTeacher || currentClass?.homeroomTeacher || 'សុខ ផារ៉ា')}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* =========================================================================
            REPORT 6: ANNUAL SCHOOL STATISTICS & DEMOGRAPHICS
            ========================================================================= */}
        {reportType === 'stats' && (
          <div
            ref={reportRef}
            id="report-pdf-canvas"
            style={{
              width: '210mm',
              minHeight: '297mm',
              backgroundColor: '#ffffff',
              padding: '16mm 14mm',
              boxSizing: 'border-box',
              boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
              fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif"
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <KingdomHeader titleSize={12} mottoSize={12} color="#111827" fontFamily="'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif" style={{ marginBottom: '10px' }} />
              <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12px', fontWeight: 'normal' }}>ក្រសួងអប់រំ យុវជន និងកីឡា • មន្ទីរអប់រំ {schoolInfo.province}</div>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 800, color: '#82101e', marginTop: '6px' }}>
                របាយការណ៍ស្ថិតិ និងជំរឿនទិន្នន័យសាលារៀនប្រចាំឆ្នាំ {schoolInfo.academicYear}
              </h2>
              <div style={{ fontSize: '13px', color: '#555' }}>
                {schoolInfo.nameKh} ({schoolInfo.village} {schoolInfo.commune} {schoolInfo.district} {schoolInfo.province})
              </div>
            </div>

            {/* School Summary Table */}
            <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '8px', color: '#82101e' }}>
              ១. ស្ថិតិសិស្សានុសិស្សតាមកម្រិតថ្នាក់ (ទី១ ដល់ ទី៦)
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', border: '1px solid #333', marginBottom: '20px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f3f4f6' }}>
                  <th style={{ border: '1px solid #333', padding: '8px' }}>កម្រិតថ្នាក់</th>
                  <th style={{ border: '1px solid #333', padding: '8px' }}>បន្ទប់</th>
                  <th style={{ border: '1px solid #333', padding: '8px' }}>វេនសិក្សា</th>
                  <th style={{ border: '1px solid #333', padding: '8px' }}>គ្រូប្រចាំថ្នាក់</th>
                  <th style={{ border: '1px solid #333', padding: '8px', textAlign: 'center' }}>សិស្សសរុប</th>
                  <th style={{ border: '1px solid #333', padding: '8px', textAlign: 'center' }}>សិស្សស្រី</th>
                </tr>
              </thead>
              <tbody>
                {classList.map((c) => (
                  <tr key={c.id}>
                    <td style={{ border: '1px solid #333', padding: '8px', fontWeight: 700 }}>{c.name}</td>
                    <td style={{ border: '1px solid #333', padding: '8px' }}>{c.room}</td>
                    <td style={{ border: '1px solid #333', padding: '8px' }}>{c.shift}</td>
                    <td style={{ border: '1px solid #333', padding: '8px' }}>{c.homeroomTeacher}</td>
                    <td style={{ border: '1px solid #333', padding: '8px', textAlign: 'center', fontWeight: 700 }}>{c.studentCount} នាក់</td>
                    <td style={{ border: '1px solid #333', padding: '8px', textAlign: 'center' }}>{c.femaleCount} នាក់</td>
                  </tr>
                ))}
                <tr style={{ backgroundColor: '#fff8e1', fontWeight: 800 }}>
                  <td colSpan={4} style={{ border: '1px solid #333', padding: '8px', textAlign: 'right' }}>សរុបរួមទូទាំងសាលា៖</td>
                  <td style={{ border: '1px solid #333', padding: '8px', textAlign: 'center', color: '#82101e' }}>
                    {classList.reduce((a, b) => a + b.studentCount, 0)} នាក់
                  </td>
                  <td style={{ border: '1px solid #333', padding: '8px', textAlign: 'center', color: '#82101e' }}>
                    {classList.reduce((a, b) => a + b.femaleCount, 0)} នាក់
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Staff Summary */}
            <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '8px', color: '#82101e' }}>
              ២. ស្ថិតិបុគ្គលិក និងលោកគ្រូ-អ្នកគ្រូ
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', border: '1px solid #333' }}>
              <thead>
                <tr style={{ backgroundColor: '#f3f4f6' }}>
                  <th style={{ border: '1px solid #333', padding: '8px' }}>បុគ្គលិកសរុប</th>
                  <th style={{ border: '1px solid #333', padding: '8px' }}>ស្រី</th>
                  <th style={{ border: '1px solid #333', padding: '8px' }}>គរុកោសល្យបឋម</th>
                  <th style={{ border: '1px solid #333', padding: '8px' }}>បរិញ្ញាបត្រ</th>
                  <th style={{ border: '1px solid #333', padding: '8px' }}>កំពុងបម្រើការងារ</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ border: '1px solid #333', padding: '8px', textAlign: 'center', fontWeight: 700 }}>{staffList.length} នាក់</td>
                  <td style={{ border: '1px solid #333', padding: '8px', textAlign: 'center' }}>{staffList.filter((s) => s.gender === 'ស្រី').length} នាក់</td>
                  <td style={{ border: '1px solid #333', padding: '8px', textAlign: 'center' }}>៩ នាក់</td>
                  <td style={{ border: '1px solid #333', padding: '8px', textAlign: 'center' }}>៣ នាក់</td>
                  <td style={{ border: '1px solid #333', padding: '8px', textAlign: 'center', color: '#2e7d32', fontWeight: 700 }}>
                    {staffList.filter((s) => s.status === 'active').length} នាក់
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Signatures */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '40px', paddingRight: '20px', fontSize: '13px' }}>
              <div style={{ textAlign: 'center' }}>
                <div>{getReportDates('stats').solar}<br /><strong>នាយកសាលាបឋមសិក្សាបុស្សធំ</strong></div>
                <div style={{ height: '70px' }}></div>
                <div style={{ fontWeight: 700, fontSize: '14px' }}>{schoolInfo.principal || 'សុខ ផល្លា'}</div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            REPORT 7: ជីវប្រវត្តិសង្ខេបរបស់សិស្ស (STUDENT BIODATA PROFILE - A3 LANDSCAPE)
            ========================================================================= */}
        {reportType === 'biodata' && (
          <div
            ref={reportRef}
            id="report-pdf-canvas"
            className="biodata-page-sheet"
            style={{
              width: biodataPaperSize === 'a3' ? '420mm' : '297mm',
              minHeight: biodataPaperSize === 'a3' ? '297mm' : '210mm',
              backgroundColor: '#ffffff',
              padding: biodataPaperSize === 'a3' ? '12mm 14mm' : '8mm 6mm',
              boxSizing: 'border-box',
              boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
              fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
              color: '#111827'
            }}
          >
            {/* 3-Column Official Header (Matches Branch Committee style) */}
            {renderLandscapeOfficialHeader({
              classLabel: isAllClasses ? 'គ្រប់កម្រិតថ្នាក់' : formatHonorsClassHeader(currentClass?.name),
              titleText: 'ជីវប្រវត្តិសង្ខេបរបស់សិស្ស',
              marginBottom: '8px'
            })}

            {/* 15 Columns Table (Exact replica of user's image, exact student count) */}
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: biodataPaperSize === 'a3' ? '11px' : '9.5px',
                border: '1px solid #718096',
                tableLayout: 'auto'
              }}
            >
              <thead>
                <tr style={{ backgroundColor: '#ebf2ea', color: '#0f172a' }}>
                  <th style={{ border: '1px solid #718096', padding: '4px 2px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>ល.រ</th>
                  <th style={{ border: '1px solid #718096', padding: '4px 3px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>អត្តលេខ</th>
                  <th style={{ border: '1px solid #718096', padding: '4px 4px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>គោត្តនាម និងនាម</th>
                  <th style={{ border: '1px solid #718096', padding: '4px 2px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>ភេទ</th>
                  <th style={{ border: '1px solid #718096', padding: '4px 2px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>ថ្ងៃ/ខែ/ឆ្នាំកំណើត</th>
                  <th style={{ border: '1px solid #718096', padding: '4px 2px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>អាយុ</th>
                  <th style={{ border: '1px solid #718096', padding: '4px 4px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>ទីកន្លែងកំណើត</th>
                  <th style={{ border: '1px solid #718096', padding: '4px 3px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>ឈ្មោះឪពុក និងមុខរបរ</th>
                  <th style={{ border: '1px solid #718096', padding: '4px 3px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>ឈ្មោះម្តាយ និងមុខរបរ</th>
                  <th style={{ border: '1px solid #718096', padding: '4px 4px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>អាសយដ្ឋានសព្វថ្ងៃ</th>
                  <th style={{ border: '1px solid #718096', padding: '4px 2px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>ក្រីក្រ</th>
                  <th style={{ border: '1px solid #718096', padding: '4px 2px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>កំព្រា</th>
                  <th style={{ border: '1px solid #718096', padding: '4px 2px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>ពិការ</th>
                  <th style={{ border: '1px solid #718096', padding: '4px 3px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>លេខទូរស័ព្ទ</th>
                  <th style={{ border: '1px solid #718096', padding: '4px 2px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>សេចក្តីផ្សេងៗ</th>
                </tr>
              </thead>
              <tbody>
                {classStudents.length === 0 ? (
                  <tr>
                    <td colSpan={15} style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '24px', color: '#64748b', fontSize: '13px' }}>
                      មិនទាន់មានទិន្នន័យសិស្សក្នុងថ្នាក់នេះនៅឡើយទេ
                    </td>
                  </tr>
                ) : (
                  classStudents.map((st, idx) => {
                    const fatherInfo = st.fatherName ? `${st.fatherName}${st.fatherJob ? ` (${st.fatherJob})` : ''}` : '';
                    const motherInfo = st.motherName ? `${st.motherName}${st.motherJob ? ` (${st.motherJob})` : ''}` : '';
                    const pobInfo = st.pob || st.birthPlace || st.address || st.village || 'ភូមិបុស្សធំ';
                    const currentAddress = st.address || (st.village ? `${st.village}${schoolInfo.commune ? `, ${schoolInfo.commune}` : ''}` : 'ភូមិបុស្សធំ');
                    const poorDisplay = st.idPoorType ? st.idPoorType : (st.isPoor ? '✓' : '');

                    return (
                      <tr
                        key={st.id || idx}
                        style={{
                          minHeight: `${biodataRowHeight}px`,
                          backgroundColor: idx % 2 === 1 ? '#fafafa' : '#ffffff',
                          breakInside: 'avoid',
                          pageBreakInside: 'avoid'
                        }}
                      >
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: 'normal', color: '#334155', padding: '2px 3px', whiteSpace: 'nowrap' }}>
                          {toKhmerNum(idx + 1)}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', fontSize: '9.5px', color: '#1e3a8a', fontWeight: 'normal', padding: '2px 4px', whiteSpace: 'nowrap' }}>
                          {st.id}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '2px 5px', fontWeight: 'normal', color: '#0f172a', whiteSpace: 'nowrap' }}>
                          {st.nameKh}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', color: st.gender === 'ស្រី' ? '#b71c1c' : '#0d47a1', fontWeight: 'normal', padding: '2px 3px', whiteSpace: 'nowrap' }}>
                          {st.gender}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', fontSize: '9.5px', padding: '2px 3px', whiteSpace: 'nowrap' }}>
                          {formatDOB(st.dob)}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: 'normal', padding: '2px 3px', whiteSpace: 'nowrap' }}>
                          {calculateAge(st.dob)}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '2px 4px', fontSize: '9px', lineHeight: 1.3, whiteSpace: 'normal', wordBreak: 'break-word' }}>
                          {pobInfo}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '2px 4px', fontSize: '9.5px', whiteSpace: 'nowrap' }}>
                          {fatherInfo}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '2px 4px', fontSize: '9.5px', whiteSpace: 'nowrap' }}>
                          {motherInfo}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '2px 4px', fontSize: '9px', lineHeight: 1.3, whiteSpace: 'normal', wordBreak: 'break-word' }}>
                          {currentAddress}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: 'normal', fontSize: '9.5px', color: '#c62828', padding: '2px 3px', whiteSpace: 'nowrap' }}>
                          {poorDisplay}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: 'normal', color: '#d97706', padding: '2px 3px', whiteSpace: 'nowrap' }}>
                          {st.isOrphan ? '✓' : ''}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: 'normal', color: '#4338ca', padding: '2px 3px', whiteSpace: 'nowrap' }}>
                          {st.isDisability ? '✓' : ''}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', fontSize: '9.5px', color: '#334155', padding: '2px 3px', whiteSpace: 'nowrap' }}>
                          {st.guardianPhone || ''}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', fontSize: '9.5px', padding: '2px 3px' }}>
                          {st.note || ''}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {/* Bottom Official Stamp & Signatures Block */}
            {renderOfficialSignatureFooter({
              cls: currentClass,
              dateKey: 'biodata',
              rightTitle: isAllClasses ? 'គណៈគ្រប់គ្រងសាលា' : 'គ្រូបន្ទុកថ្នាក់',
              marginTop: '14px',
              summaryNode: (
                <>
                  *បញ្ឈប់បញ្ជីត្រឹមចំនួនសិស្ស{' '}
                  <span style={{ color: '#0288d1', fontWeight: 'normal' }}>
                    {toKhmerNum(String(classStudents.length).padStart(2, '0'))} នាក់
                  </span>
                  {' '}ស្រី{' '}
                  <span style={{ color: '#dc2626', fontWeight: 'normal' }}>
                    {toKhmerNum(String(classStudents.filter((s) => s.gender === 'ស្រី').length).padStart(2, '0'))} នាក់
                  </span>
                  {' '}• ក្រីក្រ{' '}
                  <span style={{ fontWeight: 'normal' }}>
                    {toKhmerNum(String(classStudents.filter((s) => Boolean(s.isPoor || s.idPoorType)).length).padStart(2, '0'))} នាក់
                  </span>
                </>
              )
            })}
          </div>
        )}

        {/* =========================================================================
            REPORT 9: សៀវភៅតាមដានការសិក្សា (STUDENT RECORD BOOK - A4 LANDSCAPE)
            ========================================================================= */}
        {reportType === 'tracking_book' && (
          <div
            ref={reportRef}
            id="report-pdf-canvas"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: trackingBookMode === 'all' ? '24px' : '0',
              alignItems: 'center',
              width: '100%'
            }}
          >
            {trackingBookStudents.map((st, idx) => {
              const fatherInfo = st.fatherName
                ? `${st.fatherName}${st.fatherJob ? ` (${st.fatherJob})` : ''}`
                : (st.father || 'យាន យ៉ាយ (កសិករ)');

              const motherInfo = st.motherName
                ? `${st.motherName}${st.motherJob ? ` (${st.motherJob})` : ''}`
                : (st.mother || 'យ៉ាត ឈាន (កសិករ)');

              const pobText = st.pob || st.birthPlace || (
                [st.village || schoolInfo.village || 'បុស្សធំ', schoolInfo.commune || 'ខ្នុរពោធិ៍', schoolInfo.district || 'ស្ទឹងត្រង់', schoolInfo.province || 'កំពង់ចាម'].filter(Boolean).join('/')
              );

              const currentAddressText = st.currentAddress || st.address || (
                [st.village || schoolInfo.village || 'បុស្សធំ', schoolInfo.commune || 'ខ្នុរពោធិ៍', schoolInfo.district || 'ស្ទឹងត្រង់', schoolInfo.province || 'កំពង់ចាម'].filter(Boolean).join('/')
              );

              const matchedProfile = studentList.find((s) => s.id === st?.id) ||
                studentList.find((s) => s.nameKh && st?.nameKh && s.nameKh.trim() === st.nameKh.trim());
              const rawPhoneCandidates = [
                st?.guardianPhone,
                st?.phone,
                st?.parentPhone,
                st?.contactPhone,
                st?.tel,
                matchedProfile?.guardianPhone,
                matchedProfile?.phone,
                matchedProfile?.parentPhone
              ];
              const phoneText = rawPhoneCandidates.find((p) => p && String(p).trim() && String(p).trim() !== '-') || '';

              // Actual subjects configured for this class (or fallback to standard primary subjects)
              const trackingSubjects = activeSubjects && activeSubjects.length > 0 ? activeSubjects : TRACKING_BOOK_SUBJECTS;
              const rowHeight = trackingTableRowHeight || 22;
              const showFront = trackingPrintSide !== 'back';
              const showBack = trackingPrintSide !== 'front';
              const isA5Mode = trackingPaperSize === 'a5';
              const isLastStudent = idx === trackingBookStudents.length - 1;

              const leftHalfContent = (
                    <div>
                      {/* Kingdom Header Center */}
                      <div style={{ textAlign: 'center', marginBottom: '6px' }}>
                        <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12px', fontWeight: 'normal', color: '#0a1d37', lineHeight: 1.45 }}>
                          ព្រះរាជាណាចក្រកម្ពុជា
                        </div>
                        <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif", fontSize: '12px', fontWeight: 'normal', color: '#0a1d37', lineHeight: 1.45 }}>
                          ជាតិ សាសនា ព្រះមហាក្សត្រ
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '4px 0 6px' }}>
                          <svg width="100" height="9" viewBox="0 0 100 9" fill="none">
                            <line x1="8" y1="4.5" x2="38" y2="4.5" stroke="#0f172a" strokeWidth="1" />
                            <circle cx="43" cy="4.5" r="1.4" fill="#0f172a" />
                            <polygon points="50,1.2 53.8,4.5 50,7.8 46.2,4.5" fill="#0f172a" />
                            <circle cx="57" cy="4.5" r="1.4" fill="#0f172a" />
                            <line x1="62" y1="4.5" x2="92" y2="4.5" stroke="#0f172a" strokeWidth="1" />
                          </svg>
                        </div>
                      </div>

                      {/* School Administrative Hierarchy (Top Left) */}
                      <div
                        style={{
                          textAlign: 'left',
                          fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moulpali', 'Moul', serif",
                          fontWeight: 'normal',
                          lineHeight: 1.55,
                          marginBottom: '14px',
                          color: '#0f172a'
                        }}
                      >
                        <div style={{ fontSize: '12px', fontWeight: 'normal' }}>ការិយាល័យអប់រំ យុវជន និងកីឡា</div>
                        <div style={{ fontSize: '12px', fontWeight: 'normal' }}>ស្រុក{(schoolInfo.district || 'សូទ្រនិគម').replace(/^ស្រុក\s*/, '')}</div>
                        <div style={{ fontSize: '12px', fontWeight: 'normal' }}>{schoolInfo.nameKh || 'សាលាបឋមសិក្សាបុស្សធំ'}</div>
                        <div style={{ fontSize: '12px', fontWeight: 'normal' }}>{formatHonorsClassHeader(st.className || currentClass?.name)}</div>
                      </div>

                      {/* Main Title: សៀវភៅតាមដានការសិក្សា */}
                      <div style={{ textAlign: 'center', margin: '18px 0 22px' }}>
                        <h1
                          style={{
                            fontFamily: 'var(--font-formal)',
                            fontSize: '24px',
                            fontWeight: 'normal',
                            color: '#0288d1',
                            margin: 0,
                            letterSpacing: '0.4px',
                            textShadow: '0 1px 2px rgba(2,136,209,0.15)'
                          }}
                        >
                          សៀវភៅតាមដានការសិក្សា
                        </h1>
                      </div>

                      {/* Student Biodata Lines */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '11px', color: '#0f172a' }}>
                        {/* Line 1: Name and ID */}
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'flex-end', flex: '1 1 58%' }}>
                            <span style={{ whiteSpace: 'nowrap', fontWeight: 'normal' }}>សិស្សឈ្មោះ ៖</span>
                            <span style={{ flex: 1, borderBottom: '1px solid #475569', textAlign: 'center', fontWeight: 'normal', padding: '0 4px', minHeight: '19px' }}>
                              {st.nameKh}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'flex-end', flex: '1 1 42%' }}>
                            <span style={{ whiteSpace: 'nowrap', fontWeight: 'normal' }}>អត្តលេខ ៖</span>
                            <span style={{ flex: 1, borderBottom: '1px solid #475569', textAlign: 'center', fontWeight: 'normal', padding: '0 4px', minHeight: '19px', fontFamily: 'monospace', fontSize: '10.5px' }}>
                              {st.id}
                            </span>
                          </div>
                        </div>

                        {/* Line 2: Class and DOB */}
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'flex-end', flex: '1 1 50%' }}>
                            <span style={{ whiteSpace: 'nowrap', fontWeight: 'normal' }}>ជាសិស្សរៀននៅថ្នាក់ទី ៖</span>
                            <span style={{ flex: 1, borderBottom: '1px solid #475569', textAlign: 'center', fontWeight: 'normal', padding: '0 4px', minHeight: '19px' }}>
                              {formatClassSection(st.className || currentClass?.name)}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'flex-end', flex: '1 1 50%' }}>
                            <span style={{ whiteSpace: 'nowrap', fontWeight: 'normal' }}>ថ្ងៃខែឆ្នាំកំណើត ៖</span>
                            <span style={{ flex: 1, borderBottom: '1px solid #475569', textAlign: 'center', fontWeight: 'normal', padding: '0 4px', minHeight: '19px' }}>
                              {formatDOBKhmerName(st.dob) || '05/មិថុនា/2014'}
                            </span>
                          </div>
                        </div>

                        {/* Line 3: POB */}
                        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                          <span style={{ whiteSpace: 'nowrap', fontWeight: 'normal' }}>ទីកន្លែងកំណើត ៖</span>
                          <span style={{ flex: 1, borderBottom: '1px solid #475569', textAlign: 'center', fontWeight: 'normal', padding: '0 4px', minHeight: '19px' }}>
                            {pobText}
                          </span>
                        </div>

                        {/* Line 4: Father Info */}
                        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                          <span style={{ whiteSpace: 'nowrap', fontWeight: 'normal' }}>ឪពុកឈ្មោះ/មុខរបរ ៖</span>
                          <span style={{ flex: 1, borderBottom: '1px solid #475569', textAlign: 'center', fontWeight: 'normal', padding: '0 4px', minHeight: '19px' }}>
                            {fatherInfo}
                          </span>
                        </div>

                        {/* Line 5: Mother Info */}
                        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                          <span style={{ whiteSpace: 'nowrap', fontWeight: 'normal' }}>ម្តាយឈ្មោះ/មុខរបរ ៖</span>
                          <span style={{ flex: 1, borderBottom: '1px solid #475569', textAlign: 'center', fontWeight: 'normal', padding: '0 4px', minHeight: '19px' }}>
                            {motherInfo}
                          </span>
                        </div>

                        {/* Line 6: Current Address */}
                        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                          <span style={{ whiteSpace: 'nowrap', fontWeight: 'normal' }}>ទីលំនៅបច្ចុប្បន្ន ៖</span>
                          <span style={{ flex: 1, borderBottom: '1px solid #475569', textAlign: 'center', fontWeight: 'normal', padding: '0 4px', minHeight: '19px' }}>
                            {currentAddressText}
                          </span>
                        </div>

                        {/* Line 7: Contact Phone */}
                        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                          <span style={{ whiteSpace: 'nowrap', fontWeight: 'normal' }}>លេខទំនាក់ទំនង ៖</span>
                          <span style={{ flex: 1, borderBottom: '1px solid #475569', textAlign: 'center', fontWeight: 'normal', padding: '0 4px', minHeight: '19px', letterSpacing: '0.4px' }}>
                            {phoneText}
                          </span>
                        </div>
                      </div>

                      {/* Academic Year (Placed right below Contact Phone as requested) */}
                      <div style={{ textAlign: 'center', marginTop: '18px', marginBottom: '2px' }}>
                        <div style={{ fontFamily: 'var(--font-formal)', fontSize: '13px', fontWeight: 'normal', color: '#0288d1' }}>
                          ឆ្នាំសិក្សា {schoolInfo.academicYear || '២០២៤-២០២៥'}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '3px' }}>
                          <svg width="70" height="7" viewBox="0 0 70 7" fill="none">
                            <path d="M35 1 C37 2, 40 3.5, 46 3.5 C40 3.5, 37 5, 35 6 C33 5, 30 3.5, 24 3.5 C30 3.5, 33 2, 35 1 Z" fill="#0288d1" />
                            <line x1="5" y1="3.5" x2="22" y2="3.5" stroke="#0288d1" strokeWidth="0.7" />
                            <line x1="48" y1="3.5" x2="65" y2="3.5" stroke="#0288d1" strokeWidth="0.7" />
                          </svg>
                        </div>
                      </div>
                    </div>
              );

              const rightHalfContent = (
                    <>
                    <div>
                      {/* Top Header Row */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', fontSize: '10px', color: '#0f172a', gap: '6px' }}>
                        <div style={{ fontWeight: 'normal' }}>
                          <span style={{ marginRight: '8px', color: '#0f172a' }}>
                            {formatHonorsClassHeader(st.className || currentClass?.name)}
                          </span>
                          លទ្ធផលសិក្សា{periodFilterType === 'monthly' ? 'ប្រចាំខែ ' : ' '}
                          <span style={{ color: '#0288d1' }}>
                            {periodFilterType === 'semester'
                              ? `ឆមាសទី ${toKhmerNum(selectedSemester)}`
                              : periodFilterType === 'annual'
                              ? `ប្រចាំឆ្នាំ (${effectiveAcademicYear})`
                              : selectedMonth}
                          </span>
                          <span style={{ marginLeft: '8px', color: '#0f172a' }}>
                            ឆ្នាំសិក្សា ៖ <span style={{ color: '#0288d1' }}>{effectiveAcademicYear}</span>
                          </span>
                        </div>
                        <div style={{ fontWeight: 'normal' }}>
                          សិស្សឈ្មោះ ៖ <span style={{ color: '#0f172a' }}>{st.nameKh}</span>
                        </div>
                      </div>

                      {/* Subject Assessment Table (Actual Class Subjects) */}
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.5px', border: '1px solid #334155', tableLayout: 'fixed' }}>
                        {trackingTableLayout === 'evaluation' ? (
                          <>
                            <thead>
                              <tr style={{ backgroundColor: '#ffffff', color: '#0f172a', height: '22px' }}>
                                <th rowSpan={2} style={{ width: '26px', border: '1px solid #334155', padding: '2px', textAlign: 'center', fontWeight: 'normal' }}>ល.រ</th>
                                <th rowSpan={2} style={{ width: 'auto', border: '1px solid #334155', padding: '2px 4px', textAlign: 'center', fontWeight: 'normal' }}>មុខវិជ្ជា</th>
                                <th style={{ width: '54px', border: '1px solid #334155', padding: '2px', textAlign: 'center', fontWeight: 'normal' }}>ល្អ</th>
                                <th style={{ width: '54px', border: '1px solid #334155', padding: '2px', textAlign: 'center', fontWeight: 'normal' }}>ល្អបង្គួរ</th>
                                <th style={{ width: '54px', border: '1px solid #334155', padding: '2px', textAlign: 'center', fontWeight: 'normal' }}>មធ្យម</th>
                                <th style={{ width: '54px', border: '1px solid #334155', padding: '2px', textAlign: 'center', fontWeight: 'normal' }}>ខ្សោយ</th>
                                <th rowSpan={2} style={{ width: '54px', border: '1px solid #334155', padding: '2px', textAlign: 'center', fontWeight: 'normal' }}>ផ្សេងៗ</th>
                              </tr>
                              <tr style={{ backgroundColor: '#ffffff', color: '#475569', fontSize: '8px', height: '22px' }}>
                                <th style={{ border: '1px solid #334155', padding: '1px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>ពិន្ទុ 8-10</th>
                                <th style={{ border: '1px solid #334155', padding: '1px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>ពិន្ទុ 6.5-7.99</th>
                                <th style={{ border: '1px solid #334155', padding: '1px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>ពិន្ទុ 5-6.49</th>
                                <th style={{ border: '1px solid #334155', padding: '1px', textAlign: 'center', fontWeight: 'normal', whiteSpace: 'nowrap' }}>ពិន្ទុ 4.99-0</th>
                              </tr>
                            </thead>
                            <tbody>
                              {trackingSubjects.map((sub, sIdx) => {
                                const gradeCol = getGradeColumnForSubject(st, sub);
                                return (
                                  <tr key={sub.id || sIdx} style={{ height: `${rowHeight}px` }}>
                                    <td style={{ border: '1px solid #334155', textAlign: 'center', fontWeight: 'normal', padding: '0 2px', verticalAlign: 'middle' }}>
                                      {toKhmerNum(sIdx + 1)}
                                    </td>
                                    <td style={{ border: '1px solid #334155', padding: '0 6px', fontWeight: 'normal', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'middle', fontSize: '10.5px' }}>
                                      {sub.name}
                                    </td>
                                    <td style={{ border: '1px solid #334155', textAlign: 'center', padding: 0, verticalAlign: 'middle' }}>
                                      {gradeCol === 'excellent' && <span style={{ color: '#d32f2f', fontSize: '15px', lineHeight: 1 }}>✓</span>}
                                    </td>
                                    <td style={{ border: '1px solid #334155', textAlign: 'center', padding: 0, verticalAlign: 'middle' }}>
                                      {gradeCol === 'very_good' && <span style={{ color: '#d32f2f', fontSize: '15px', lineHeight: 1 }}>✓</span>}
                                    </td>
                                    <td style={{ border: '1px solid #334155', textAlign: 'center', padding: 0, verticalAlign: 'middle' }}>
                                      {gradeCol === 'medium' && <span style={{ color: '#d32f2f', fontSize: '15px', lineHeight: 1 }}>✓</span>}
                                    </td>
                                    <td style={{ border: '1px solid #334155', textAlign: 'center', padding: 0, verticalAlign: 'middle' }}>
                                      {gradeCol === 'weak' && <span style={{ color: '#d32f2f', fontSize: '15px', lineHeight: 1 }}>✓</span>}
                                    </td>
                                    <td style={{ border: '1px solid #334155', textAlign: 'center', padding: 0, verticalAlign: 'middle' }}></td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </>
                        ) : (
                          <>
                            {/* New Format (ដូចរូបដែលបានបង្ហាញ: ល.រ, មុខវិជ្ជា, ពិន្ទុ, និទ្ទេស, ផ្សេងៗ) */}
                            <thead>
                              <tr style={{ backgroundColor: '#ddebf7', color: '#0f172a', height: '24px' }}>
                                <th style={{ width: '36px', border: '1px solid #334155', padding: '2px', textAlign: 'center', fontWeight: 'normal' }}>ល.រ</th>
                                <th style={{ width: 'auto', border: '1px solid #334155', padding: '2px 8px', textAlign: 'center', fontWeight: 'normal' }}>មុខវិជ្ជា</th>
                                <th style={{ width: '70px', border: '1px solid #334155', padding: '2px', textAlign: 'center', fontWeight: 'normal' }}>ពិន្ទុ</th>
                                <th style={{ width: '70px', border: '1px solid #334155', padding: '2px', textAlign: 'center', fontWeight: 'normal' }}>និទ្ទេស</th>
                                <th style={{ width: '130px', border: '1px solid #334155', padding: '2px', textAlign: 'center', fontWeight: 'normal' }}>ផ្សេងៗ</th>
                              </tr>
                            </thead>
                            <tbody>
                              {trackingSubjects.map((sub, sIdx) => {
                                const { scoreText, grade, gradeColor } = getSubjectScoreAndGrade(st, sub);
                                return (
                                  <tr key={sub.id || sIdx} style={{ height: `${rowHeight}px` }}>
                                    <td style={{ border: '1px solid #334155', textAlign: 'center', fontWeight: 'normal', padding: '0 2px', verticalAlign: 'middle', backgroundColor: '#ddebf7', color: '#0f172a' }}>
                                      {toKhmerNum(sIdx + 1)}
                                    </td>
                                    <td style={{ border: '1px solid #334155', padding: '0 8px', fontWeight: 'normal', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'middle', fontSize: '10.5px', backgroundColor: '#ddebf7' }}>
                                      {sub.name}
                                    </td>
                                    <td style={{ border: '1px solid #334155', textAlign: 'center', padding: '0 2px', verticalAlign: 'middle', backgroundColor: '#ffffff', color: '#0f172a', fontSize: '10.5px' }}>
                                      {scoreText}
                                    </td>
                                    <td style={{ border: '1px solid #334155', textAlign: 'center', padding: '0 2px', verticalAlign: 'middle', backgroundColor: '#ffffff', color: gradeColor || '#0f172a', fontSize: '10.5px' }}>
                                      {grade}
                                    </td>
                                    <td style={{ border: '1px solid #334155', textAlign: 'center', padding: '0 2px', verticalAlign: 'middle', backgroundColor: '#ffffff', color: '#0f172a' }}></td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </>
                        )}
                      </table>

                      {/* Bottom Summary Table (2 Sections: Academic Result + Attendance) */}
                      <div style={{ display: 'flex', width: '100%', marginTop: '3px' }}>
                        {/* Academic Result Section */}
                        <table style={{ width: '65%', borderCollapse: 'collapse', fontSize: '9px', border: '1px solid #334155', borderRight: 'none' }}>
                          <thead>
                            <tr style={{ height: '22px' }}>
                              <th colSpan={4} style={{ border: '1px solid #334155', backgroundColor: '#ddebf7', color: '#0369a1', padding: '2px', textAlign: 'center', fontWeight: 'normal' }}>
                                ផ្នែកលទ្ធផលសិក្សា
                              </th>
                            </tr>
                            <tr style={{ backgroundColor: '#ffffff', color: '#334155', fontWeight: 'normal', height: '22px' }}>
                              <th style={{ border: '1px solid #334155', padding: '2px', textAlign: 'center', width: '25%', fontWeight: 'normal' }}>ពិន្ទុសរុប</th>
                              <th style={{ border: '1px solid #334155', padding: '2px', textAlign: 'center', width: '25%', fontWeight: 'normal' }}>មធ្យមភាគ</th>
                              <th style={{ border: '1px solid #334155', padding: '2px', textAlign: 'center', width: '25%', fontWeight: 'normal' }}>ចំណាត់ថ្នាក់</th>
                              <th style={{ border: '1px solid #334155', padding: '2px', textAlign: 'center', width: '25%', fontWeight: 'normal' }}>និទ្ទេស</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr style={{ height: '22px' }}>
                              <td style={{ border: '1px solid #334155', textAlign: 'center', fontWeight: 'normal', color: '#0f172a' }}>
                                {st.total !== undefined ? st.total : 0}
                              </td>
                              <td style={{ border: '1px solid #334155', textAlign: 'center', fontWeight: 'normal', color: '#0284c7' }}>
                                {st.avg !== undefined ? Number(st.avg).toFixed(2) : '0.00'}
                              </td>
                              <td style={{ border: '1px solid #334155', textAlign: 'center', fontWeight: 'normal', color: '#dc2626' }}>
                                {st.total > 0 && st.rank ? st.rank : '-'}
                              </td>
                              <td style={{ border: '1px solid #334155', textAlign: 'center', fontWeight: 'normal', color: '#16a34a' }}>
                                {st.total > 0 && st.grade ? st.grade : '-'}
                              </td>
                            </tr>
                          </tbody>
                        </table>

                        {/* Attendance Section */}
                        <table style={{ width: '35%', borderCollapse: 'collapse', fontSize: '9px', border: '1px solid #334155' }}>
                          <thead>
                            <tr style={{ height: '22px' }}>
                              <th colSpan={2} style={{ border: '1px solid #334155', backgroundColor: '#ddebf7', color: '#0369a1', padding: '2px', textAlign: 'center', fontWeight: 'normal' }}>
                                ផ្នែកវត្តមាន
                              </th>
                            </tr>
                            <tr style={{ backgroundColor: '#ffffff', color: '#334155', fontWeight: 'normal', height: '22px' }}>
                              <th style={{ border: '1px solid #334155', padding: '2px', textAlign: 'center', width: '50%', fontWeight: 'normal' }}>មានច្បាប់</th>
                              <th style={{ border: '1px solid #334155', padding: '2px', textAlign: 'center', width: '50%', fontWeight: 'normal' }}>ឥតច្បាប់</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr style={{ height: '22px' }}>
                              <td style={{ border: '1px solid #334155', textAlign: 'center', fontWeight: 'normal', color: '#0f172a' }}>
                                {toKhmerNum(attendanceMatrixStats.studentAbsenceMap?.[st?.id]?.excused || 0)} ដង
                              </td>
                              <td style={{ border: '1px solid #334155', textAlign: 'center', fontWeight: 'normal', color: '#0f172a' }}>
                                {toKhmerNum(attendanceMatrixStats.studentAbsenceMap?.[st?.id]?.unexcused || 0)} ដង
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* Guardian Feedback Lines (2 Lines as requested) */}
                      <div style={{ fontSize: '10px', color: '#0f172a', marginTop: '6px', marginBottom: '4px', display: 'flex', flexDirection: 'column', gap: '7px' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-end', width: '100%' }}>
                          <span style={{ whiteSpace: 'nowrap', fontWeight: 'normal' }}>មតិអាណាព្យាបាលសិស្ស ៖</span>
                          <span style={{ flex: 1, borderBottom: '1px solid #334155', minHeight: '14px', marginLeft: '6px' }} />
                        </div>
                        <div style={{ width: '100%', borderBottom: '1px solid #334155', minHeight: '14px' }} />
                      </div>
                    </div>

                    {/* Signature Block (Placed right with Guardian Feedback) */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: '10px', fontSize: '10px', color: '#0f172a' }}>
                      {/* Left: Principal */}
                      <div style={{ textAlign: 'center', minWidth: '105px', position: 'relative' }}>
                        {/* School Official Stamp: 2x Bigger (~185px) & positioned underneath the text */}
                        {schoolInfo.schoolStamp ? (
                          <img
                            src={schoolInfo.schoolStamp}
                            alt="ត្រាសាលា"
                            style={{
                              position: 'absolute',
                              top: `-${Math.round(((schoolInfo.stampSize || 185) * 0.85 - 92) * 0.35 + 6)}px`,
                              left: '50%',
                              transform: 'translateX(-50%) rotate(-4deg)',
                              width: `${Math.round((schoolInfo.stampSize || 185) * 0.85)}px`,
                              height: `${Math.round((schoolInfo.stampSize || 185) * 0.85)}px`,
                              objectFit: 'contain',
                              opacity: 0.88,
                              zIndex: 1,
                              pointerEvents: 'none'
                            }}
                          />
                        ) : (
                          <svg
                            viewBox="0 0 100 100"
                            width={Math.round((schoolInfo.stampSize || 185) * 0.61)}
                            height={Math.round((schoolInfo.stampSize || 185) * 0.61)}
                            style={{
                              position: 'absolute',
                              top: `-${Math.round(((schoolInfo.stampSize || 185) * 0.85 - 92) * 0.25 + 6)}px`,
                              left: '50%',
                              transform: 'translateX(-50%) rotate(-4deg)',
                              opacity: 0.85,
                              zIndex: 1,
                              pointerEvents: 'none'
                            }}
                          >
                            <circle cx="50" cy="50" r="46" fill="none" stroke="#d32f2f" strokeWidth="2.4" />
                            <circle cx="50" cy="50" r="41" fill="none" stroke="#d32f2f" strokeWidth="1" strokeDasharray="3,2" />
                            <circle cx="50" cy="50" r="26" fill="none" stroke="#d32f2f" strokeWidth="1.4" />
                            <path id={`curve-tb-${student?.id || index}`} d="M 16,50 A 34,34 0 1,1 84,50" fill="none" />
                            <text fill="#d32f2f" fontSize="7.5" fontWeight="bold">
                              <textPath href={`#curve-tb-${student?.id || index}`} startOffset="50%" textAnchor="middle">
                                {schoolInfo.nameKh || 'សាលាបឋមសិក្សា'}
                              </textPath>
                            </text>
                            <text x="50" y="52" fill="#d32f2f" fontSize="8" fontWeight="bold" textAnchor="middle">
                              {schoolInfo.principalTitle || (schoolInfo.principal && (schoolInfo.principal.includes('ស្រី') || schoolInfo.principal.includes('នាយិកា')) ? 'នាយិកា' : 'នាយក')}
                            </text>
                            <text x="50" y="62" fill="#d32f2f" fontSize="6.5" textAnchor="middle">
                              ★ ★ ★
                            </text>
                          </svg>
                        )}
                        <div style={{ position: 'relative', zIndex: 2 }}>
                          <div style={{ fontSize: '9.5px', color: '#0f172a', fontWeight: 'normal' }}>
                            {schoolInfo.principalApprovalText || 'បានឃើញ និងពិនិត្យ'}
                          </div>
                          <div style={{ fontFamily: 'var(--font-formal)', fontSize: '10.5px', fontWeight: 'normal', marginTop: '1px', color: '#0f172a' }}>
                            {schoolInfo.principalTitle || (schoolInfo.principal && (schoolInfo.principal.includes('ស្រី') || schoolInfo.principal.includes('នាយិកា')) ? 'នាយិកាសាលា' : 'នាយកសាលា')}
                          </div>
                        </div>
                        {/* Space for stamp & sign - No fake signature stroke */}
                        <div style={{ height: '36px' }} />
                        <div style={{ fontFamily: "'Khmer OS Muol Light', 'Moul Light', 'Khmer OS Muol', 'Moul', serif", fontSize: '10.5px', fontWeight: 'normal', color: '#d32f2f', letterSpacing: '0.2px', position: 'relative', left: '2cm', zIndex: 2, whiteSpace: 'nowrap' }}>
                          {cleanPersonName(schoolInfo.principal || 'វ៉ាន់ សាម៉ុន')}
                        </div>
                      </div>

                      {/* Center: Guardian */}
                      <div style={{ textAlign: 'center', minWidth: '95px' }}>
                        <div style={{ fontSize: '10px', fontWeight: 'normal', marginTop: '14px' }}>
                          អាណាព្យាបាលសិស្ស
                        </div>
                        <div style={{ height: '36px' }}></div>
                        <div style={{ borderBottom: '1px solid #64748b', width: '80px', margin: '0 auto' }}></div>
                      </div>

                      {/* Right: Homeroom Teacher */}
                      <div style={{ textAlign: 'center', minWidth: '120px' }}>
                        <div style={{ fontSize: '9px', color: '#334155', whiteSpace: 'nowrap' }}>
                          {getReportDates('tracking_book', activeDatePeriodKey, st?.classId || currentClass?.id).solar}
                        </div>
                        <div style={{ fontFamily: 'var(--font-formal)', fontSize: '10.5px', fontWeight: 'normal', marginTop: '1px' }}>
                          គ្រូបន្ទុកថ្នាក់
                        </div>
                        {(() => {
                          const tbSig = findTeacherSignature(staffList, currentClass, currentClass?.homeroomTeacher);
                          return (
                            <div style={{ height: tbSig ? '52px' : '36px', marginTop: '4px', padding: '2px 0', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: '4px', overflow: 'hidden' }}>
                              {tbSig ? (
                                <img
                                  src={tbSig}
                                  alt="ហត្ថលេខាគ្រូបន្ទុកថ្នាក់"
                                  style={{ width: '145px', height: '100%', objectFit: 'contain', mixBlendMode: 'multiply' }}
                                />
                              ) : (
                                <svg width="60" height="26" viewBox="0 0 60 26" fill="none">
                                  <path d="M5 20 Q 20 2, 32 18 T 55 12" stroke="#2563eb" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                                  <path d="M25 5 L 35 22" stroke="#2563eb" strokeWidth="1.2" strokeLinecap="round" />
                                </svg>
                              )}
                            </div>
                          );
                        })()}
                        <div style={{ fontFamily: "'Khmer OS Muol Light', 'Moul Light', 'Khmer OS Muol', 'Moul', serif", fontSize: '10.5px', fontWeight: 'normal', color: '#d32f2f', letterSpacing: '0.2px', width: '100%', textAlign: 'right', paddingRight: '2px', whiteSpace: 'nowrap' }}>
                          {cleanPersonName(currentClass?.homeroomTeacher || 'សែ រស្មី')}
                        </div>
                      </div>
                    </div>
                    </>
              );

              if (isA5Mode) {
                return (
                  <React.Fragment key={st.id || idx}>
                    {showFront && (
                      <div
                        className="tracking-book-sheet"
                        style={{
                          width: '148.5mm',
                          minHeight: '210mm',
                          height: 'auto',
                          backgroundColor: '#ffffff',
                          padding: '5mm 7mm',
                          boxSizing: 'border-box',
                          boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                          fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                          position: 'relative',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                          color: '#0f172a',
                          pageBreakAfter: (showBack || !isLastStudent) ? 'always' : 'auto',
                          breakAfter: (showBack || !isLastStudent) ? 'page' : 'auto'
                        }}
                      >
                        {leftHalfContent}
                      </div>
                    )}
                    {showBack && (
                      <div
                        className="tracking-book-sheet"
                        style={{
                          width: '148.5mm',
                          minHeight: '210mm',
                          height: 'auto',
                          backgroundColor: '#ffffff',
                          padding: '5mm 7mm',
                          boxSizing: 'border-box',
                          boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                          fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                          position: 'relative',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'flex-start',
                          color: '#0f172a',
                          pageBreakAfter: !isLastStudent ? 'always' : 'auto',
                          breakAfter: !isLastStudent ? 'page' : 'auto'
                        }}
                      >
                        {rightHalfContent}
                      </div>
                    )}
                  </React.Fragment>
                );
              }

              return (
                <div
                  key={st.id || idx}
                  className="tracking-book-sheet"
                  style={{
                    width: '297mm',
                    minHeight: '210mm',
                    height: 'auto',
                    backgroundColor: '#ffffff',
                    padding: '5mm 8mm',
                    boxSizing: 'border-box',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                    fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'stretch',
                    color: '#0f172a',
                    pageBreakAfter: !isLastStudent ? 'always' : 'auto',
                    breakAfter: !isLastStudent ? 'page' : 'auto'
                  }}
                >
                  {/* LEFT HALF: Cover & Student Identification */}
                  <div
                    style={{
                      width: '48.5%',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      paddingRight: '10px',
                      boxSizing: 'border-box'
                    }}
                  >
                    {showFront ? leftHalfContent : null}
                  </div>

                  {/* Vertical Center Fold Divider */}
                  {trackingPrintSide === 'both' && (
                    <div style={{ width: '1.5px', backgroundColor: '#0288d1', opacity: 0.75, alignSelf: 'stretch', margin: '0 2px' }} />
                  )}

                  {/* RIGHT HALF: Monthly Assessment Table & Signatures */}
                  <div
                    style={{
                      width: '48.5%',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-start',
                      paddingLeft: '10px',
                      boxSizing: 'border-box'
                    }}
                  >
                    {showBack ? rightHalfContent : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* =========================================================================
            REPORT 10: បញ្ជីសិស្សខ្ចីសៀវភៅ (BOOK BORROWING LIST - A4 PORTRAIT)
            ========================================================================= */}
        {reportType === 'book_borrowing' && (
          <div
            ref={reportRef}
            id="report-pdf-canvas"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: isGenerating ? '0px' : (bookBorrowingPages.length > 1 ? '28px' : '0px')
            }}
          >
            {bookBorrowingPages.map((page, pageIdx) => {
              const cls = page.classInfo || currentClass;
              const isLastOverall = pageIdx === bookBorrowingPages.length - 1;
              const femaleCount = page.classStudents.filter(
                (s) => s.gender === 'ស្រី' || s.gender === 'F' || s.gender === 'ស'
              ).length;
              const clsBookCols = getEffectiveSetting(
                cls?.id,
                'sms_book_borrowing_columns',
                bookBorrowingColumns,
                (v) => {
                  const p = parseJsonSafe(v, null);
                  return Array.isArray(p) && p.length > 0 ? p : bookBorrowingColumns;
                }
              );
              const clsBookRowH = getEffectiveSetting(
                cls?.id,
                'sms_book_borrowing_row_height_v2',
                bookBorrowingRowHeight,
                (v) => parseIntClamped(v, 20, 60, 40)
              );

              return (
                <div
                  key={`book-borrow-${cls?.id || pageIdx}-${page.pageNumber}`}
                  style={{
                    width: '210mm',
                    height: '297mm',
                    minHeight: '297mm',
                    maxHeight: '297mm',
                    backgroundColor: '#ffffff',
                    padding: '10mm 12mm',
                    boxSizing: 'border-box',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                    fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                    color: '#000000',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-start',
                    overflow: 'hidden',
                    pageBreakAfter: isLastOverall ? 'auto' : 'always',
                    breakAfter: isLastOverall ? 'auto' : 'page',
                    pageBreakInside: 'avoid',
                    breakInside: 'avoid'
                  }}
                >
                  {/* Top Header (First page of each class) */}
                  {page.isFirst &&
                    renderPortraitFormHeader({
                      cls,
                      titleText: `បញ្ជីសិស្សខ្ចីសៀវភៅ${formatHonorsClassHeader(cls?.name)}`
                    })}

                  {/* Book Borrowing Table */}
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      border: '1.5px solid #000',
                      fontSize: '11.5px',
                      backgroundColor: '#ffffff'
                    }}
                  >
                    <colgroup>
                      <col style={{ width: '36px' }} />
                      <col style={{ width: 'auto', minWidth: '140px' }} />
                      <col style={{ width: '36px' }} />
                      {clsBookCols.map((col, ci) => (
                        <col key={`col-w-${ci}`} style={{ width: '48px' }} />
                      ))}
                      <col style={{ width: '92px' }} />
                      <col style={{ width: '78px' }} />
                    </colgroup>

                    {page.isFirst && (
                      <thead>
                        <tr style={{ height: '112px', backgroundColor: '#ffffff' }}>
                          <th
                            style={{
                              border: '1px solid #000',
                              textAlign: 'center',
                              verticalAlign: 'middle',
                              fontWeight: 700,
                              padding: '4px 2px',
                              color: '#111827'
                            }}
                          >
                            ល.រ
                          </th>
                          <th
                            style={{
                              border: '1px solid #000',
                              textAlign: 'center',
                              verticalAlign: 'middle',
                              fontWeight: 700,
                              padding: '4px 6px',
                              color: '#111827'
                            }}
                          >
                            ឈ្មោះសិស្ស
                          </th>
                          <th
                            style={{
                              border: '1px solid #000',
                              textAlign: 'center',
                              verticalAlign: 'middle',
                              fontWeight: 700,
                              padding: '4px 2px',
                              color: '#111827'
                            }}
                          >
                            ភេទ
                          </th>
                          {clsBookCols.map((colName, ci) => (
                            <th
                              key={`hdr-${ci}`}
                              style={{
                                border: '1px solid #000',
                                height: '112px',
                                verticalAlign: 'bottom',
                                padding: '4px 2px',
                                textAlign: 'center'
                              }}
                            >
                              <div
                                style={{
                                  writingMode: 'vertical-rl',
                                  transform: 'rotate(180deg)',
                                  whiteSpace: 'nowrap',
                                  height: '104px',
                                  width: '100%',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'flex-start',
                                  fontWeight: 700,
                                  fontSize: '11px',
                                  color: '#111827'
                                }}
                              >
                                {colName}
                              </div>
                            </th>
                          ))}
                          <th
                            style={{
                              border: '1px solid #000',
                              textAlign: 'center',
                              verticalAlign: 'middle',
                              fontWeight: 700,
                              padding: '4px',
                              color: '#111827'
                            }}
                          >
                            ស្នាមមេដៃ
                          </th>
                          <th
                            style={{
                              border: '1px solid #000',
                              textAlign: 'center',
                              verticalAlign: 'middle',
                              fontWeight: 700,
                              padding: '4px',
                              color: '#111827'
                            }}
                          >
                            ផ្សេងៗ
                          </th>
                        </tr>
                      </thead>
                    )}

                    <tbody>
                      {page.rows.length === 0 ? (
                        <tr style={{ height: '40px' }}>
                          <td colSpan={5 + clsBookCols.length} style={{ border: '1px solid #000', textAlign: 'center', color: '#64748b', fontSize: '12px' }}>
                            មិនទាន់មានទិន្នន័យសិស្សក្នុងថ្នាក់នេះទេ
                          </td>
                        </tr>
                      ) : page.rows.map((st, rowIdx) => {
                        const rowNumber = page.startIndex + rowIdx + 1;
                        const isFemale = st && (st.gender === 'ស្រី' || st.gender === 'F' || st.gender === 'ស');
                        const genderShort = st ? (isFemale ? 'ស' : 'ប') : '';
                        return (
                          <tr key={st?.id || `empty-${pageIdx}-${rowIdx}`} style={{ height: `${clsBookRowH}px` }}>
                            <td style={{ border: '1px solid #000', textAlign: 'center', color: '#111827' }}>
                              {rowNumber}
                            </td>
                            <td style={{ border: '1px solid #000', padding: '0 8px', textAlign: 'center', color: '#111827', whiteSpace: 'nowrap' }}>
                              {st?.nameKh || ''}
                            </td>
                            <td style={{ border: '1px solid #000', textAlign: 'center', color: '#111827' }}>
                              {genderShort}
                            </td>
                            {clsBookCols.map((_, ci) => {
                              const rawVal = st ? bookBorrowingMarks[`${st.id}::${ci}`] : '';
                              const selectedId = typeof rawVal === 'string' ? rawVal : '';
                              const condObj = BOOK_CONDITION_TYPES.find((c) => c.id === selectedId);
                              return (
                                <td
                                  key={`cell-${rowIdx}-${ci}`}
                                  title={st ? 'ចុចដើម្បីជ្រើសប្រភេទសៀវភៅ (ថ្មី / មធ្យម / ចាស់)' : undefined}
                                  style={{
                                    position: 'relative',
                                    border: '1px solid #000',
                                    textAlign: 'center',
                                    verticalAlign: 'middle',
                                    padding: '0 2px',
                                    cursor: st ? 'pointer' : 'default'
                                  }}
                                >
                                  <span
                                    style={{
                                      fontSize: '11px',
                                      fontWeight: 700,
                                      color: condObj?.color || '#111827',
                                      pointerEvents: 'none',
                                      whiteSpace: 'nowrap'
                                    }}
                                  >
                                    {condObj ? condObj.label : ''}
                                  </span>
                                  {st && !isGenerating && (
                                    <select
                                      value={selectedId}
                                      onChange={(e) => setBookBorrowingCondition(st.id, ci, e.target.value)}
                                      style={{
                                        position: 'absolute',
                                        inset: 0,
                                        width: '100%',
                                        height: '100%',
                                        opacity: 0,
                                        cursor: 'pointer'
                                      }}
                                    >
                                      <option value="">-- ទទេ --</option>
                                      {BOOK_CONDITION_TYPES.map((cond) => (
                                        <option key={cond.id} value={cond.id}>
                                          {cond.label}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                </td>
                              );
                            })}
                            <td style={{ border: '1px solid #000' }} />
                            <td style={{ border: '1px solid #000', padding: '0 4px' }}>
                              {st ? (
                                <input
                                  type="text"
                                  value={bookBorrowingNotes[st.id] || ''}
                                  onChange={(e) =>
                                    setBookBorrowingNotes((prev) => ({
                                      ...prev,
                                      [st.id]: e.target.value
                                    }))
                                  }
                                  style={{
                                    width: '100%',
                                    border: 'none',
                                    outline: 'none',
                                    backgroundColor: 'transparent',
                                    fontFamily: 'inherit',
                                    fontSize: '10.5px',
                                    textAlign: 'center',
                                    color: '#111827'
                                  }}
                                />
                              ) : null}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {/* Bottom Summary & Signatures (Last page of each class) */}
                  {page.isLast &&
                    renderOfficialSignatureFooter({
                      cls,
                      dateKey: 'book_borrowing',
                      summaryNode: (
                        <>
                          <span>*បញ្ឈប់បញ្ជីត្រឹមចំនួនសិស្ស</span>
                          <span style={{ color: '#0288d1' }}>{String(page.classStudents.length).padStart(2, '0')} នាក់</span>
                          <span style={{ marginLeft: '10px', color: '#111827' }}>ស្រី</span>
                          <span style={{ color: '#d32f2f' }}>{String(femaleCount).padStart(2, '0')} នាក់</span>
                        </>
                      )
                    })}
                </div>
              );
            })}
          </div>
        )}

        {/* =========================================================================
            REPORT 11: បញ្ជីសារពើភ័ណ្ឌ (CLASSROOM INVENTORY LIST - A4 PORTRAIT)
            ========================================================================= */}
        {reportType === 'inventory' && (
          <div
            ref={reportRef}
            id="report-pdf-canvas"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: isGenerating ? '0px' : (inventoryPages.length > 1 ? '28px' : '0px')
            }}
          >
            {inventoryPages.map((page, pageIdx) => {
              const cls = page.classInfo || currentClass;
              const clsRows = page.rows || [];
              const isLastOverall = pageIdx === inventoryPages.length - 1;

              return (
                <div
                  key={`inventory-${cls?.id || pageIdx}-${page.pageNumber}`}
                  style={{
                    width: '210mm',
                    height: '297mm',
                    minHeight: '297mm',
                    maxHeight: '297mm',
                    backgroundColor: '#ffffff',
                    padding: '10mm 12mm',
                    boxSizing: 'border-box',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                    fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                    color: '#000000',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-start',
                    overflow: 'hidden',
                    pageBreakAfter: isLastOverall ? 'auto' : 'always',
                    breakAfter: isLastOverall ? 'auto' : 'page',
                    pageBreakInside: 'avoid',
                    breakInside: 'avoid'
                  }}
                >
                  {page.isFirst &&
                    renderPortraitFormHeader({
                      cls,
                      titleText: `បញ្ជីសារពើភ័ណ្ឌ${formatHonorsClassHeader(cls?.name)}`
                    })}

                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      border: '1.5px solid #000',
                      fontSize: '12px',
                      backgroundColor: '#ffffff'
                    }}
                  >
                    <colgroup>
                      <col style={{ width: '44px' }} />
                      <col style={{ width: 'auto' }} />
                      <col style={{ width: '130px' }} />
                      <col style={{ width: '130px' }} />
                    </colgroup>

                    <thead>
                      <tr style={{ height: '36px', backgroundColor: '#ffffff' }}>
                        <th style={{ border: '1px solid #000', textAlign: 'center', fontWeight: 700, padding: '4px', color: '#111827' }}>
                          ល.រ
                        </th>
                        <th style={{ border: '1px solid #000', textAlign: 'center', fontWeight: 700, padding: '4px 8px', color: '#111827' }}>
                          ឈ្មោះសម្ភារៈ
                        </th>
                        <th style={{ border: '1px solid #000', textAlign: 'center', fontWeight: 700, padding: '4px 8px', color: '#111827' }}>
                          ចំនួន
                        </th>
                        <th style={{ border: '1px solid #000', textAlign: 'center', fontWeight: 700, padding: '4px 8px', color: '#111827' }}>
                          ផ្សេងៗ
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {page.rowIndices.map((rowIdx) => {
                        const rowData = clsRows[rowIdx] || {};
                        const clsInvRowH = getEffectiveSetting(
                          cls?.id,
                          'sms_inventory_row_height',
                          inventoryRowHeight,
                          (v) => parseIntClamped(v, 22, 50, 32)
                        );
                        const inputStyle = {
                          width: '100%',
                          height: '100%',
                          border: 'none',
                          outline: 'none',
                          backgroundColor: 'transparent',
                          fontFamily: 'inherit',
                          fontSize: '12px',
                          color: '#111827',
                          boxSizing: 'border-box'
                        };
                        return (
                          <tr key={`inv-row-${cls?.id || 'default'}-${rowIdx}`} style={{ height: `${clsInvRowH}px` }}>
                            <td style={{ border: '1px solid #000', textAlign: 'center', color: '#111827' }}>
                              {rowIdx + 1}
                            </td>
                            <td style={{ border: '1px solid #000', padding: '0 8px' }}>
                              <input
                                type="text"
                                value={rowData.name || ''}
                                onChange={(e) => updateInventoryCell(cls?.id, rowIdx, 'name', e.target.value)}
                                placeholder={rowIdx === 0 && !isGenerating ? 'វាយឈ្មោះសម្ភារៈ...' : undefined}
                                style={{ ...inputStyle, textAlign: 'left' }}
                              />
                            </td>
                            <td style={{ border: '1px solid #000', padding: '0 6px' }}>
                              <input
                                type="text"
                                value={rowData.qty || ''}
                                onChange={(e) => updateInventoryCell(cls?.id, rowIdx, 'qty', e.target.value)}
                                style={{ ...inputStyle, textAlign: 'center' }}
                              />
                            </td>
                            <td style={{ border: '1px solid #000', padding: '0 6px', position: 'relative' }}>
                              <input
                                type="text"
                                value={rowData.note || ''}
                                onChange={(e) => updateInventoryCell(cls?.id, rowIdx, 'note', e.target.value)}
                                style={{ ...inputStyle, textAlign: 'center', paddingRight: clsRows.length > 1 && !isGenerating ? '18px' : '0' }}
                              />
                              {clsRows.length > 1 && !isGenerating && (
                                <button
                                  type="button"
                                  className="no-print"
                                  onClick={() => removeInventoryRow(cls?.id, rowIdx)}
                                  title="លុបជួរនេះ"
                                  style={{
                                    position: 'absolute',
                                    right: '2px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    border: 'none',
                                    background: 'transparent',
                                    color: '#dc2626',
                                    fontSize: '11px',
                                    cursor: 'pointer',
                                    padding: '2px 4px',
                                    lineHeight: 1
                                  }}
                                >
                                  ✕
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {page.isLast && !isGenerating && (
                    <div className="no-print" style={{ marginTop: '8px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => addInventoryRow(cls?.id)}
                        style={{
                          padding: '5px 12px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          borderRadius: '6px',
                          border: '1px solid #93c5fd',
                          backgroundColor: '#eff6ff',
                          color: '#1d4ed8',
                          cursor: 'pointer'
                        }}
                      >
                        + បន្ថែមជួរថ្មី
                      </button>
                    </div>
                  )}

                  {page.isLast &&
                    renderOfficialSignatureFooter({
                      cls,
                      dateKey: 'inventory',
                      summaryNode: (
                        <>
                          <span>*បញ្ឈប់បញ្ជីត្រឹមចំនួនសម្ភារៈ</span>
                          <span style={{ color: '#0288d1' }}> {String(page.totalItems).padStart(2, '0')} មុខ</span>
                        </>
                      )
                    })}
                </div>
              );
            })}
          </div>
        )}

        {/* =========================================================================
            REPORT 12: រចនាសម្ព័ន្ធគណៈកម្មាធិការសាខា (BRANCH COMMITTEE STRUCTURE - A4 LANDSCAPE)
            ========================================================================= */}
        {reportType === 'committee' && (
          <div
            ref={reportRef}
            id="report-pdf-canvas"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: isGenerating ? '0px' : (committeeSheets.length > 1 || committeeBreakFooterPage ? '28px' : '0px')
            }}
          >
            {committeeSheets.map((sheet, sheetIdx) => {
              const cls = sheet.classInfo || currentClass;
              const isLastOverall = sheetIdx === committeeSheets.length - 1;
              const datalistId = `committee-roster-${cls?.id || sheetIdx}`;

              const stripCommitteeRole = (val) =>
                String(val || '').replace(/\s*\((ប្រធាន|អនុ\.)\)\s*$/, '').trim();

              const usedStudentNames = new Set(
                [
                  sheet.chair,
                  sheet.vice1,
                  sheet.vice2,
                  ...sheet.branches.flatMap((br) => br.members)
                ]
                  .map(stripCommitteeRole)
                  .filter(Boolean)
              );

              const getAvailableStudentOptions = (currentRawVal) => {
                const currentBase = stripCommitteeRole(currentRawVal);
                const available = sheet.roster.filter((st) => {
                  const stName = String(st?.nameKh || '').trim();
                  return stName && (!usedStudentNames.has(stName) || stName === currentBase);
                });
                const hasCurrentInList = currentBase && available.some((st) => String(st?.nameKh || '').trim() === currentBase);
                return { currentBase, available, hasCurrentInList };
              };

              const ROLE_BANNER_META = {
                advisor: { img: '/banners/role_1.png', border: '#e05a28' },
                chair: { img: '/banners/role_2.png', border: '#6b21a8' },
                vice1: { img: '/banners/role_3.png', border: '#0369a1' },
                vice2: { img: '/banners/role_4.png', border: '#3f8c08' }
              };

              const renderRoleCard = (title, value, fieldKey, width = '210px') => {
                const meta = ROLE_BANNER_META[fieldKey] || ROLE_BANNER_META.chair;
                const isStudentSelect = fieldKey !== 'advisor';
                const { currentBase, available, hasCurrentInList } = isStudentSelect
                  ? getAvailableStudentOptions(value)
                  : { currentBase: value, available: [], hasCurrentInList: false };
                return (
                  <div
                    style={{
                      width,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      boxSizing: 'border-box'
                    }}
                  >
                    {/* Ornate Khmer-curled header banner */}
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: '33px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 2
                      }}
                    >
                      <img
                        src={meta.img}
                        alt=""
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: 'fill',
                          pointerEvents: 'none',
                          display: 'block'
                        }}
                      />
                      <span
                        style={{
                          position: 'relative',
                          zIndex: 1,
                          color: '#ffffff',
                          fontWeight: 700,
                          fontSize: '12px',
                          textShadow: '0 1px 2px rgba(0, 0, 0, 0.55)',
                          lineHeight: 1.2
                        }}
                      >
                        {title}
                      </span>
                    </div>

                    {/* Matching White Name Card tucked neatly beneath the banner */}
                    <div
                      style={{
                        position: 'relative',
                        width: '82%',
                        marginTop: '-3px',
                        padding: '5px 8px 4px',
                        minHeight: '26px',
                        backgroundColor: '#ffffff',
                        border: `1.5px solid ${meta.border}`,
                        borderTop: 'none',
                        borderRadius: '0 0 8px 8px',
                        boxShadow: '0 2px 5px rgba(15, 23, 42, 0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                        boxSizing: 'border-box',
                        cursor: isStudentSelect && !isGenerating ? 'pointer' : 'default',
                        zIndex: 1
                      }}
                      title={isStudentSelect ? 'ចុចដើម្បីជ្រើសរើសសិស្សក្នុងថ្នាក់' : undefined}
                    >
                      {isStudentSelect ? (
                        <>
                          {value ? (
                            <span
                              style={{
                                fontSize: '12px',
                                fontWeight: 600,
                                color: '#0f172a',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                pointerEvents: 'none'
                              }}
                            >
                              {value}
                            </span>
                          ) : (
                            !isGenerating && (
                              <span
                                className="no-print"
                                style={{
                                  fontSize: '10.5px',
                                  color: '#94a3b8',
                                  pointerEvents: 'none'
                                }}
                              >
                                ជ្រើសរើសសិស្ស ▾
                              </span>
                            )
                          )}
                          {!isGenerating && (
                            <select
                              value={currentBase}
                              onChange={(e) => updateCommitteeField(cls?.id, fieldKey, e.target.value)}
                              style={{
                                position: 'absolute',
                                inset: 0,
                                width: '100%',
                                height: '100%',
                                opacity: 0,
                                cursor: 'pointer',
                                fontFamily: 'inherit',
                                fontSize: '12px'
                              }}
                            >
                              <option value="">-- ជ្រើសរើសសិស្ស (ទទេ) --</option>
                              {currentBase && !hasCurrentInList && (
                                <option value={currentBase}>{currentBase}</option>
                              )}
                              {available.map((st) => {
                                const stName = String(st.nameKh).trim();
                                return (
                                  <option key={st.id} value={stName}>
                                    {stName}
                                  </option>
                                );
                              })}
                            </select>
                          )}
                        </>
                      ) : (
                        <input
                          type="text"
                          list={datalistId}
                          value={value}
                          onChange={(e) => updateCommitteeField(cls?.id, fieldKey, e.target.value)}
                          style={{
                            width: '100%',
                            border: 'none',
                            outline: 'none',
                            backgroundColor: 'transparent',
                            fontFamily: 'inherit',
                            fontSize: '12px',
                            fontWeight: 600,
                            textAlign: 'center',
                            color: '#0f172a'
                          }}
                        />
                      )}
                    </div>
                  </div>
                );
              };

              const ribbonPalettes = [
                { main: '#e23e57', dark: '#9e1c32' }, // 01 Coral Red
                { main: '#f8bf2a', dark: '#c2880a' }, // 02 Warm Gold
                { main: '#41aba6', dark: '#21716d' }, // 03 Teal
                { main: '#3d7793', dark: '#204a5e' }, // 04 Steel Blue
                { main: '#7c5cbf', dark: '#4f3587' }, // 05 Violet
                { main: '#2ea86f', dark: '#186c45' }  // 06 Emerald
              ];

              const renderBranchGroup = (branchIndices) => (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  {/* Vertical drop -> 3-way split crossbar */}
                  <div style={{ width: '2px', height: '10px', backgroundColor: '#334155' }} />
                  <div
                    style={{
                      width: '66.666%',
                      height: '12px',
                      borderTop: '2px solid #334155',
                      borderLeft: '2px solid #334155',
                      borderRight: '2px solid #334155',
                      position: 'relative',
                      boxSizing: 'border-box'
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: 0,
                        bottom: 0,
                        width: '2px',
                        backgroundColor: '#334155',
                        transform: 'translateX(-50%)'
                      }}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', width: '100%' }}>
                    {branchIndices.map((bIdx) => {
                      const branch = sheet.branches[bIdx];
                      const rowH = branch.members.length > 6 ? 22 : 26;
                      return (
                        <div
                          key={`branch-${bIdx}`}
                          style={{
                            width: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px'
                          }}
                        >
                          {/* Ornate Khmer Gold Sub-branch Banner (branch_1..branch_6) */}
                          <div
                            style={{
                              position: 'relative',
                              width: '100%',
                              height: '35px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginBottom: '2px'
                            }}
                          >
                            <img
                              src={`/banners/branch_${(bIdx % 6) + 1}.png`}
                              alt=""
                              style={{
                                position: 'absolute',
                                inset: 0,
                                width: '100%',
                                height: '100%',
                                objectFit: 'fill',
                                pointerEvents: 'none',
                                display: 'block'
                              }}
                            />
                            <span
                              style={{
                                position: 'relative',
                                zIndex: 1,
                                color: '#ffffff',
                                fontWeight: 700,
                                fontSize: '11.5px',
                                letterSpacing: '0.2px',
                                textShadow: '0 1px 2px rgba(0, 0, 0, 0.7)',
                                lineHeight: 1.2
                              }}
                            >
                              {branch.title}
                            </span>
                          </div>

                          {/* Folded 3D Infographic Ribbon Member Rows */}
                          {branch.members.map((memberVal, mIdx) => {
                            const palette = ribbonPalettes[mIdx % ribbonPalettes.length];
                            const numLabel = String(mIdx + 1).padStart(2, '0');
                            return (
                              <div
                                key={`b-${bIdx}-m-${mIdx}`}
                                style={{
                                  position: 'relative',
                                  display: 'flex',
                                  alignItems: 'center',
                                  height: `${rowH}px`
                                }}
                              >
                                {/* Left 3D Folded Ribbon Tag */}
                                <svg
                                  width="34"
                                  height={rowH + 4}
                                  viewBox="0 0 34 30"
                                  style={{
                                    flexShrink: 0,
                                    zIndex: 2,
                                    marginTop: '-3px',
                                    display: 'block',
                                    filter: 'drop-shadow(0 1px 2px rgba(15, 23, 42, 0.16))'
                                  }}
                                >
                                  {/* Curved dark fold lip at top-left */}
                                  <path d="M 1 5 C 1 0.5 6.5 0.5 6.5 5 L 6.5 8 L 1 8 Z" fill={palette.dark} />
                                  {/* Main pointed ribbon badge */}
                                  <path
                                    d="M 1 5 L 24 5 L 33 17.5 L 24 30 L 6.5 30 Q 1 30 1 23.5 Z"
                                    fill={palette.main}
                                  />
                                  <text
                                    x="14"
                                    y="18.5"
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                    fill="#ffffff"
                                    fontSize="11.5"
                                    fontWeight="800"
                                    fontFamily="'Inter', 'Segoe UI', sans-serif"
                                  >
                                    {numLabel}
                                  </text>
                                </svg>

                                {/* Off-white Strip + Smart Filtered Student Dropbox + Right Color Tab */}
                                <div
                                  title="ចុចដើម្បីជ្រើសរើសសិស្សក្នុងថ្នាក់ដែលមិនទាន់បានជ្រើស"
                                  style={{
                                    position: 'relative',
                                    flex: 1,
                                    minWidth: 0,
                                    height: `${rowH}px`,
                                    marginLeft: '-10px',
                                    paddingLeft: '14px',
                                    background: 'linear-gradient(180deg, #f8fafc 0%, #eef2f6 100%)',
                                    borderTop: '1px solid #e2e8f0',
                                    borderBottom: '1px solid #cbd5e1',
                                    borderRadius: '0 4px 4px 0',
                                    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.08)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    overflow: 'hidden',
                                    cursor: !isGenerating ? 'pointer' : 'default',
                                    zIndex: 1
                                  }}
                                >
                                  {(() => {
                                    const { currentBase, available, hasCurrentInList } = getAvailableStudentOptions(memberVal);
                                    const handlePickBranchStudent = (e) => {
                                      const picked = e.target.value;
                                      let formatted = picked;
                                      if (picked) {
                                        if (mIdx === 0) formatted = `${picked} (ប្រធាន)`;
                                        else if (mIdx === 1) formatted = `${picked} (អនុ.)`;
                                      }
                                      updateCommitteeField(cls?.id, `b_${bIdx}_${mIdx}`, formatted);
                                    };
                                    return (
                                      <>
                                        {memberVal ? (
                                          <span
                                            style={{
                                              flex: 1,
                                              minWidth: 0,
                                              fontSize: '10.5px',
                                              fontWeight: 500,
                                              color: '#1e293b',
                                              textAlign: 'left',
                                              padding: '0 4px 0 2px',
                                              whiteSpace: 'nowrap',
                                              overflow: 'hidden',
                                              textOverflow: 'ellipsis',
                                              pointerEvents: 'none'
                                            }}
                                          >
                                            {memberVal}
                                          </span>
                                        ) : (
                                          <span
                                            className={!isGenerating ? 'no-print' : undefined}
                                            style={{
                                              flex: 1,
                                              minWidth: 0,
                                              fontSize: '10px',
                                              color: isGenerating ? 'transparent' : '#94a3b8',
                                              textAlign: 'left',
                                              padding: '0 4px 0 2px',
                                              whiteSpace: 'nowrap',
                                              pointerEvents: 'none'
                                            }}
                                          >
                                            {isGenerating ? '' : 'ជ្រើសរើសសិស្ស ▾'}
                                          </span>
                                        )}
                                        {!isGenerating && (
                                          <select
                                            value={currentBase}
                                            onChange={handlePickBranchStudent}
                                            style={{
                                              position: 'absolute',
                                              top: 0,
                                              bottom: 0,
                                              left: 0,
                                              right: '24px',
                                              width: 'calc(100% - 24px)',
                                              height: '100%',
                                              opacity: 0,
                                              cursor: 'pointer',
                                              fontFamily: 'inherit',
                                              fontSize: '11px',
                                              zIndex: 2
                                            }}
                                          >
                                            <option value="">-- ជ្រើសរើសសិស្ស (ទទេ) --</option>
                                            {currentBase && !hasCurrentInList && (
                                              <option value={currentBase}>{currentBase}</option>
                                            )}
                                            {available.map((st) => {
                                              const stName = String(st.nameKh).trim();
                                              return (
                                                <option key={st.id} value={stName}>
                                                  {stName}
                                                </option>
                                              );
                                            })}
                                          </select>
                                        )}
                                      </>
                                    );
                                  })()}
                                  {!isGenerating && (
                                    <button
                                      type="button"
                                      className="no-print"
                                      onClick={() => removeCommitteeBranchMember(cls?.id, bIdx, mIdx, branch.members)}
                                      title="លុបជួរនេះ"
                                      style={{
                                        position: 'absolute',
                                        right: '11px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        border: 'none',
                                        background: 'rgba(241, 245, 249, 0.85)',
                                        borderRadius: '3px',
                                        color: '#94a3b8',
                                        cursor: 'pointer',
                                        fontSize: '9.5px',
                                        lineHeight: 1,
                                        padding: '2px 3px',
                                        zIndex: 3
                                      }}
                                    >
                                      ✕
                                    </button>
                                  )}
                                  <div
                                    style={{
                                      width: '10px',
                                      height: '100%',
                                      backgroundColor: palette.main,
                                      flexShrink: 0
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}

                          {/* Add Member Row Button at bottom (hidden on print / PDF export) */}
                          {!isGenerating && (
                            <button
                              type="button"
                              className="no-print"
                              onClick={() => addCommitteeBranchMember(cls?.id, bIdx, branch.members.length)}
                              style={{
                                marginTop: '2px',
                                padding: '3px 6px',
                                fontSize: '10px',
                                fontWeight: 600,
                                color: '#0369a1',
                                backgroundColor: '#f0f9ff',
                                border: '1px dashed #7dd3fc',
                                borderRadius: '5px',
                                cursor: 'pointer',
                                textAlign: 'center',
                                fontFamily: 'inherit'
                              }}
                              title="បន្ថែមជួរសមាជិកថ្មី"
                            >
                              + បន្ថែម
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );

              return (
                <React.Fragment key={`committee-${cls?.id || sheetIdx}`}>
                  <div
                    className="class-mgmt-page-sheet"
                    style={{
                      width: '297mm',
                      height: '208mm',
                      minHeight: '208mm',
                      maxHeight: '208mm',
                      backgroundColor: '#ffffff',
                      padding: '8mm 12mm',
                      boxSizing: 'border-box',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                      fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                      color: '#000000',
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-start',
                      overflow: 'hidden',
                      pageBreakAfter: (committeeBreakFooterPage || !isLastOverall) ? 'always' : 'auto',
                      breakAfter: (committeeBreakFooterPage || !isLastOverall) ? 'page' : 'auto',
                      pageBreakInside: 'avoid',
                      breakInside: 'avoid'
                    }}
                  >
                  <datalist id={datalistId}>
                    {sheet.roster.map((st) => (
                      <option key={st.id} value={st.nameKh} />
                    ))}
                  </datalist>

                  <div>
                    {renderLandscapeOfficialHeader({
                      classLabel: formatHonorsClassHeader(cls?.name),
                      titleText: 'រចនាសម្ព័ន្ធគណៈកម្មាធិការសាខា'
                    })}

                    {/* Row 1: Advisor <-> Chair */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 210px 1fr', alignItems: 'center', marginTop: '4px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: '10px' }}>
                        {renderRoleCard('ទីប្រឹក្សា', sheet.advisor, 'advisor', '195px')}
                        <svg width="195" height="32" viewBox="0 0 195 32" fill="none" style={{ flexShrink: 0 }}>
                          <defs>
                            <linearGradient id={`committee-blue-arrow-${sheetIdx}`} x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor="#38bdf8" />
                              <stop offset="100%" stopColor="#0284c7" />
                            </linearGradient>
                            <linearGradient id={`committee-red-arrow-${sheetIdx}`} x1="1" y1="0" x2="0" y2="0">
                              <stop offset="0%" stopColor="#f87171" />
                              <stop offset="100%" stopColor="#dc2626" />
                            </linearGradient>
                          </defs>
                          {/* Top Blue Arrow (Left -> Right) shadow + tapered body */}
                          <path d="M 8 11 Q 95 9.5 174 8 L 174 4 L 190 10.5 L 174 17 L 174 13 Q 95 11.5 8 11 Z" fill="#e2e8f0" />
                          <path d="M 6 9 Q 93 7.5 172 6 L 172 2 L 188 8.5 L 172 15 L 172 11 Q 93 9.5 6 9 Z" fill={`url(#committee-blue-arrow-${sheetIdx})`} />

                          {/* Bottom Red Arrow (Right -> Left) shadow + tapered body */}
                          <path d="M 189 24.5 Q 102 23 23 21.5 L 23 17.5 L 7 24 L 23 30.5 L 23 26.5 Q 102 25 189 24.5 Z" fill="#e2e8f0" />
                          <path d="M 187 22.5 Q 100 21 21 19.5 L 21 15.5 L 5 22 L 21 28.5 L 21 24.5 Q 100 23 187 22.5 Z" fill={`url(#committee-red-arrow-${sheetIdx})`} />
                        </svg>
                      </div>

                      <div>{renderRoleCard('ប្រធាន', sheet.chair, 'chair', '210px')}</div>
                      <div />
                    </div>

                    {/* Connector: Chair -> Vice-Chair 1 & 2 */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div style={{ width: '2px', height: '10px', backgroundColor: '#334155' }} />
                      <div
                        style={{
                          width: '50%',
                          height: '12px',
                          borderTop: '2px solid #334155',
                          borderLeft: '2px solid #334155',
                          borderRight: '2px solid #334155',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>

                    {/* Row 2: Vice-Chair 1 + Sub-branches 1..3 & Vice-Chair 2 + Sub-branches 4..6 */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                          {renderRoleCard('អនុប្រធានទី១', sheet.vice1, 'vice1', '210px')}
                        </div>
                        {renderBranchGroup([0, 1, 2])}
                      </div>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                          {renderRoleCard('អនុប្រធានទី២', sheet.vice2, 'vice2', '210px')}
                        </div>
                        {renderBranchGroup([3, 4, 5])}
                      </div>
                    </div>
                  </div>

                    {!committeeBreakFooterPage && (
                      <div style={{ marginTop: '18px' }}>
                        {renderOfficialSignatureFooter({
                          cls,
                          dateKey: 'committee',
                          showStamp: committeeShowStamp,
                          showNames: committeeShowNames
                        })}
                      </div>
                    )}
                  </div>

                  {committeeBreakFooterPage && (
                    <div
                      style={{
                        width: '297mm',
                        height: '210mm',
                        minHeight: '210mm',
                        maxHeight: '210mm',
                        backgroundColor: '#ffffff',
                        padding: '22mm 14mm 12mm',
                        boxSizing: 'border-box',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                        color: '#000000',
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-start',
                        overflow: 'hidden',
                        pageBreakAfter: isLastOverall ? 'auto' : 'always',
                        breakAfter: isLastOverall ? 'auto' : 'page',
                        pageBreakInside: 'avoid',
                        breakInside: 'avoid'
                      }}
                    >
                      {renderOfficialSignatureFooter({
                        cls,
                        dateKey: 'committee',
                        showStamp: committeeShowStamp,
                        showNames: committeeShowNames
                      })}
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* =========================================================================
            REPORT 12B: រចនាសម្ព័ន្ធគណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន (A4 PORTRAIT - គ.គ.ថ)
            ========================================================================= */}
        {reportType === 'class_mgmt_committee' && (
          <div
            ref={reportRef}
            id="report-pdf-canvas"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: isGenerating ? '0px' : (classMgmtSheets.length > 1 || committeeBreakFooterPage ? '28px' : '0px')
            }}
          >
            {classMgmtSheets.map((sheet, sheetIdx) => {
              const cls = sheet.classInfo || currentClass;
              const isLastOverall = sheetIdx === classMgmtSheets.length - 1;
              const datalistId = `class-mgmt-roster-${cls?.id || sheetIdx}`;

              const handleCardPhotoUpload = (fieldKey, file) => {
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (ev) => {
                  const img = new Image();
                  img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const maxDim = 220;
                    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
                    canvas.width = Math.round(img.width * scale);
                    canvas.height = Math.round(img.height * scale);
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    updateClassMgmtField(cls?.id, `${fieldKey}_photo`, canvas.toDataURL('image/jpeg', 0.82));
                  };
                  img.src = ev.target.result;
                };
                reader.readAsDataURL(file);
              };

              const MGMT_BANNER_META = {
                advisor: { img: '/banners/role_1.png', border: '#e05a28' },
                president: { img: '/banners/role_2.png', border: '#6b21a8' },
                vice1: { img: '/banners/role_3.png', border: '#0369a1' },
                vice2: { img: '/banners/role_4.png', border: '#3f8c08' },
                member1: { img: '/banners/branch_1.png', border: '#c27803' },
                member2: { img: '/banners/branch_2.png', border: '#c83e72' },
                member3: { img: '/banners/branch_3.png', border: '#2690a8' },
                member4: { img: '/banners/branch_4.png', border: '#d97706' }
              };

              const renderMgmtBox = (fieldKey, boxWidth = '100%', compact = false) => {
                const entry = sheet.entries[fieldKey] || { role: '', name: '', duty: '', photo: '' };
                const meta = MGMT_BANNER_META[fieldKey] || MGMT_BANNER_META.president;
                const inputId = `mgmt-photo-${cls?.id || sheetIdx}-${fieldKey}`;
                return (
                  <div
                    style={{
                      width: boxWidth,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      boxSizing: 'border-box',
                      position: 'relative',
                      zIndex: 2
                    }}
                  >
                    {/* Ornate Khmer-curled header banner */}
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: compact ? '31px' : '33px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 2
                      }}
                    >
                      <img
                        src={meta.img}
                        alt=""
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: 'fill',
                          pointerEvents: 'none',
                          display: 'block'
                        }}
                      />
                      <span
                        style={{
                          position: 'relative',
                          zIndex: 1,
                          color: '#ffffff',
                          fontWeight: 700,
                          fontSize: '12.5px',
                          textShadow: '0 1px 2px rgba(0, 0, 0, 0.55)',
                          lineHeight: 1.2
                        }}
                      >
                        {entry.role}
                      </span>
                    </div>

                    {/* Matching White Card tucked neatly beneath the banner */}
                    <div
                      style={{
                        width: '84%',
                        marginTop: '-3px',
                        backgroundColor: '#ffffff',
                        border: `1.5px solid ${meta.border}`,
                        borderTop: 'none',
                        borderRadius: '0 0 8px 8px',
                        padding: compact ? '6px 7px 6px' : '6px 10px 6px',
                        minHeight: compact ? '86px' : '74px',
                        boxSizing: 'border-box',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: '0 2px 5px rgba(15, 23, 42, 0.1)',
                        zIndex: 1
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: compact ? '6px' : '9px' }}>
                        {/* Left Photo Slot (Click to upload or shows blue silhouette) */}
                        <label
                          htmlFor={isGenerating ? undefined : inputId}
                          title={isGenerating ? undefined : 'ចុចដើម្បីបញ្ចូលរូបថត'}
                          style={{
                            width: '38px',
                            height: '46px',
                            flexShrink: 0,
                            backgroundColor: '#25408f',
                            border: `1px solid ${meta.border}`,
                            borderRadius: '3px',
                            overflow: 'hidden',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: isGenerating ? 'default' : 'pointer'
                          }}
                        >
                          {entry.photo ? (
                            <img src={entry.photo} alt={entry.name} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center', display: 'block' }} />
                          ) : (
                            <svg width="22" height="28" viewBox="0 0 26 32" fill="none">
                              <circle cx="13" cy="10" r="5.5" fill="#93c5fd" />
                              <path d="M3 29 C3 22, 8 18.5, 13 18.5 C18 18.5, 23 22, 23 29 Z" fill="#93c5fd" />
                            </svg>
                          )}
                          {!isGenerating && (
                            <input
                              id={inputId}
                              type="file"
                              accept="image/*"
                              style={{ display: 'none' }}
                              onChange={(e) => handleCardPhotoUpload(fieldKey, e.target.files?.[0])}
                            />
                          )}
                        </label>

                        {/* Editable Name */}
                        <div style={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
                          <input
                            type="text"
                            list={datalistId}
                            value={entry.name}
                            onChange={(e) => updateClassMgmtField(cls?.id, fieldKey, e.target.value)}
                            placeholder="................................"
                            style={{
                              width: '100%',
                              border: 'none',
                              borderBottom: '1px dashed #94a3b8',
                              outline: 'none',
                              background: 'transparent',
                              textAlign: 'center',
                              fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                              fontSize: '13px',
                              fontWeight: 700,
                              color: '#0f172a',
                              padding: '2px 0'
                            }}
                          />
                        </div>
                      </div>

                      {/* Duty Description */}
                      <textarea
                        rows={compact ? 3 : 2}
                        value={entry.duty}
                        onChange={(e) => updateClassMgmtField(cls?.id, `${fieldKey}_duty`, e.target.value)}
                        style={{
                          width: '100%',
                          border: 'none',
                          outline: 'none',
                          resize: 'none',
                          background: 'transparent',
                          textAlign: 'center',
                          fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                          fontSize: '11.5px',
                          fontWeight: 500,
                          color: '#334155',
                          lineHeight: 1.38,
                          marginTop: '4px',
                          padding: 0,
                          overflow: 'hidden'
                        }}
                      />
                    </div>
                  </div>
                );
              };

              return (
                <React.Fragment key={`class-mgmt-${cls?.id || sheetIdx}`}>
                  <div
                    className="class-mgmt-page-sheet"
                    style={{
                      width: '297mm',
                      height: '208mm',
                      minHeight: '208mm',
                      maxHeight: '208mm',
                      backgroundColor: '#ffffff',
                      padding: '15mm',
                      boxSizing: 'border-box',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                      fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                      color: '#0f172a',
                      position: 'relative',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-start',
                      pageBreakAfter: (committeeBreakFooterPage || !isLastOverall) ? 'always' : 'auto',
                      breakAfter: (committeeBreakFooterPage || !isLastOverall) ? 'page' : 'auto',
                      pageBreakInside: 'avoid',
                      breakInside: 'avoid'
                    }}
                  >
                    <datalist id={datalistId}>
                      {sheet.parentNames.map((nm) => (
                        <option key={nm} value={nm} />
                      ))}
                    </datalist>

                      {/* Top Official Header (Matching តារាងពិន្ទុ) */}
                    {classMgmtFrameStyle === 'drive' && (selectedClassMgmtDriveFrame || classMgmtDriveFrames[0])?.imageUrl && (
                      <FrameOverlay
                        frameStyle="custom"
                        frameColor="#d4af37"
                        frameThickness={4}
                        customFrameImage={(selectedClassMgmtDriveFrame || classMgmtDriveFrames[0]).imageUrl}
                        inset="0mm"
                      />
                    )}

                    <div style={{ position: 'relative', zIndex: 10 }}>
                      {renderLandscapeOfficialHeader({
                        classLabel: formatHonorsClassHeader(cls?.name),
                        titleText: 'រចនាសម្ព័ន្ធគណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន',
                        subtitleText: `ឆ្នាំសិក្សា ${effectiveAcademicYear}`,
                        marginBottom: '6px'
                      })}
                    </div>

                      {/* 3-Level Org Chart: Advisor <-> President -> 2 Vice-Presidents -> 4 Members */}
                    <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' }}>
                      {/* Level 1: ទីប្រឹក្សា <-> ប្រធាន គ.គ.ថ */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 255px 1fr', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: '6px' }}>
                          {renderMgmtBox('advisor', '215px', true)}
                          <svg width="115" height="32" viewBox="0 0 195 32" fill="none" style={{ flexShrink: 0 }}>
                            <defs>
                              <linearGradient id={`mgmt-blue-arrow-${sheetIdx}`} x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor="#38bdf8" />
                                <stop offset="100%" stopColor="#0284c7" />
                              </linearGradient>
                              <linearGradient id={`mgmt-red-arrow-${sheetIdx}`} x1="1" y1="0" x2="0" y2="0">
                                <stop offset="0%" stopColor="#f87171" />
                                <stop offset="100%" stopColor="#dc2626" />
                              </linearGradient>
                            </defs>
                            <path d="M 8 11 Q 95 9.5 174 8 L 174 4 L 190 10.5 L 174 17 L 174 13 Q 95 11.5 8 11 Z" fill="#e2e8f0" />
                            <path d="M 6 9 Q 93 7.5 172 6 L 172 2 L 188 8.5 L 172 15 L 172 11 Q 93 9.5 6 9 Z" fill={`url(#mgmt-blue-arrow-${sheetIdx})`} />
                            <path d="M 189 24.5 Q 102 23 23 21.5 L 23 17.5 L 7 24 L 23 30.5 L 23 26.5 Q 102 25 189 24.5 Z" fill="#e2e8f0" />
                            <path d="M 187 22.5 Q 100 21 21 19.5 L 21 15.5 L 5 22 L 21 28.5 L 21 24.5 Q 100 23 187 22.5 Z" fill={`url(#mgmt-red-arrow-${sheetIdx})`} />
                          </svg>
                        </div>

                        <div>{renderMgmtBox('president', '255px', false)}</div>
                        <div />
                      </div>

                      {/* Connector: 1 -> 2 */}
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div style={{ width: '2px', height: '8px', backgroundColor: '#1e3a8a' }} />
                        <div
                          style={{
                            width: '50%',
                            height: '8px',
                            borderTop: '2px solid #1e3a8a',
                            borderLeft: '2px solid #1e3a8a',
                            borderRight: '2px solid #1e3a8a',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      {/* Level 2: អនុប្រធានទី១ & អនុប្រធានទី២ */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', justifyItems: 'center', gap: '20px', padding: '0 40px' }}>
                        {renderMgmtBox('vice1', '255px', false)}
                        {renderMgmtBox('vice2', '255px', false)}
                      </div>

                      {/* Connector: 2 -> 4 */}
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div style={{ width: '50%', display: 'flex', justifyContent: 'space-between' }}>
                          <div style={{ width: '2px', height: '8px', backgroundColor: '#1e3a8a' }} />
                          <div style={{ width: '2px', height: '8px', backgroundColor: '#1e3a8a' }} />
                        </div>
                        <div
                          style={{
                            width: '76%',
                            height: '8px',
                            borderTop: '2px solid #1e3a8a',
                            borderLeft: '2px solid #1e3a8a',
                            borderRight: '2px solid #1e3a8a',
                            position: 'relative',
                            boxSizing: 'border-box'
                          }}
                        >
                          {[33.333, 66.666].map((pct) => (
                            <div
                              key={pct}
                              style={{
                                position: 'absolute',
                                left: `${pct}%`,
                                top: 0,
                                bottom: 0,
                                width: '2px',
                                backgroundColor: '#1e3a8a',
                                transform: 'translateX(-50%)'
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Level 3: 4 Members (សមាជិក) */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                        {renderMgmtBox('member1', '100%', true)}
                        {renderMgmtBox('member2', '100%', true)}
                        {renderMgmtBox('member3', '100%', true)}
                        {renderMgmtBox('member4', '100%', true)}
                      </div>
                    </div>

                    {!committeeBreakFooterPage && (
                      <div style={{ marginTop: '4px', position: 'relative', zIndex: 10 }}>
                        {renderOfficialSignatureFooter({
                          cls,
                          dateKey: 'class_mgmt_committee',
                          showStamp: committeeShowStamp,
                          showNames: committeeShowNames,
                          marginTop: '0px'
                        })}
                      </div>
                    )}
                  </div>

                  {committeeBreakFooterPage && (
                    <div
                      style={{
                        width: '297mm',
                        height: '210mm',
                        minHeight: '210mm',
                        maxHeight: '210mm',
                        backgroundColor: '#ffffff',
                        padding: '22mm 14mm 12mm',
                        boxSizing: 'border-box',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                        color: '#000000',
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-start',
                        overflow: 'hidden',
                        pageBreakAfter: isLastOverall ? 'auto' : 'always',
                        breakAfter: isLastOverall ? 'auto' : 'page',
                        pageBreakInside: 'avoid',
                        breakInside: 'avoid'
                      }}
                    >
                      {renderOfficialSignatureFooter({
                        cls,
                        dateKey: 'class_mgmt_committee',
                        showStamp: committeeShowStamp,
                        showNames: committeeShowNames
                      })}
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* =========================================================================
            REPORT 13: របាយការណ៍ចំនួនសិស្សតាមអាយុ (STUDENT AGE BREAKDOWN - A4 LANDSCAPE)
            ========================================================================= */}
        {reportType === 'age_report' && (
          <div
            ref={reportRef}
            id="report-pdf-canvas"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center'
            }}
          >
            <div
              style={{
                width: '297mm',
                minHeight: '210mm',
                backgroundColor: '#ffffff',
                padding: '10mm 12mm',
                boxSizing: 'border-box',
                boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                color: '#111827',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start'
              }}
            >
              {/* 3-Column Landscape Header Matching តារាងពិន្ទុ */}
              {renderLandscapeOfficialHeader({
                classLabel: isAllClasses ? 'គ្រប់កម្រិតថ្នាក់' : formatHonorsClassHeader(currentClass?.name),
                titleText: 'របាយការណ៍ចំនួនសិស្សតាមអាយុ',
                subtitleText: `ឆ្នាំសិក្សា ៖ ${effectiveAcademicYear}`,
                marginBottom: '14px'
              })}

              {/* Single Unified Age Breakdown Table (hides empty ages, places ៧០ខែ right after ៥ឆ្នាំ) */}
              {(() => {
                const yearCols = ageReportData.ageColumns.map((age) => ({
                  key: age,
                  label: `${toKhmerNum(age)}ឆ្នាំ`,
                  isHighlight: age > 12 || age < 3
                }));
                const col70m = { key: '70m', label: '៧០ខែ', isHighlight: true };
                const idxAfter5 = yearCols.findIndex((c) => Number(c.key) > 5);
                const orderedCols =
                  idxAfter5 === -1
                    ? [...yearCols, col70m]
                    : [...yearCols.slice(0, idxAfter5), col70m, ...yearCols.slice(idxAfter5)];

                return renderSummaryMatrixTable({
                  columns: orderedCols,
                  rows: ageReportData.rows,
                  colTotals: ageReportData.ageTotals,
                  grandTotal: ageReportData.grandTotal,
                  grandFemale: ageReportData.grandFemale,
                  rowHeight: ageTableRowHeight,
                  isCompact: orderedCols.length > 10
                });
              })()}
              <div style={{ fontSize: '11px', color: '#475569', marginTop: '6px' }}>
                * បញ្ជាក់៖ ការគណនាអាយុត្រូវយក ថ្ងៃទី ០១ ខែ ១១ ឆ្នាំ {toKhmerNum(ageReferenceYear)} ដកជាមួយ ថ្ងៃ ខែ ឆ្នាំកំណើតរបស់សិស្ស។
              </div>

              {/* Official Signature Footer */}
              {renderOfficialSignatureFooter({
                cls: currentClass,
                dateKey: 'age_report',
                rightTitle: isAllClasses ? 'គណៈគ្រប់គ្រងសាលា' : 'គ្រូបន្ទុកថ្នាក់',
                marginTop: '20px'
              })}
            </div>
          </div>
        )}

        {/* =========================================================================
            REPORT 14: របាយការណ៍ចំនួនសិស្សតាមនិទ្ទេស (STUDENT GRADE MENTION BREAKDOWN - A4 LANDSCAPE)
            ========================================================================= */}
        {reportType === 'grade_mention_report' && (
          <div
            ref={reportRef}
            id="report-pdf-canvas"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center'
            }}
          >
            <div
              style={{
                width: '297mm',
                minHeight: '210mm',
                backgroundColor: '#ffffff',
                padding: '10mm 12mm',
                boxSizing: 'border-box',
                boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                color: '#111827',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start'
              }}
            >
              {/* 3-Column Landscape Header Matching តារាងពិន្ទុ */}
              {renderLandscapeOfficialHeader({
                classLabel: isAllClasses ? 'គ្រប់កម្រិតថ្នាក់' : formatHonorsClassHeader(currentClass?.name),
                titleText: 'របាយការណ៍ចំនួនសិស្សតាមនិទ្ទេស',
                subtitleText: `${periodTitlePrefix} • ឆ្នាំសិក្សា ៖ ${effectiveAcademicYear}`,
                marginBottom: '14px'
              })}

              {/* Grade Mention Matrix Table (និទ្ទេស A..F + សរុប) */}
              {renderSummaryMatrixTable({
                columns: GRADE_MENTION_COLUMNS.map((m) => ({
                  key: m,
                  label: `និទ្ទេស ${m}`,
                  isHighlight: false
                })),
                rows: gradeMentionReportData.rows,
                colTotals: gradeMentionReportData.colTotals,
                grandTotal: gradeMentionReportData.grandTotal,
                grandFemale: gradeMentionReportData.grandFemale,
                rowHeight: gradeMentionRowHeight,
                isCompact: false
              })}

              {/* Official Signature Footer */}
              {renderOfficialSignatureFooter({
                cls: currentClass,
                dateKey: 'grade_mention_report',
                rightTitle: isAllClasses ? 'គណៈគ្រប់គ្រងសាលា' : 'គ្រូបន្ទុកថ្នាក់',
                marginTop: '20px'
              })}
            </div>
          </div>
        )}

        {/* =========================================================================
            REPORT 15: ព្រឹត្តិបត្រពិន្ទុសិស្សប្រចាំខែ (MONTHLY STUDENT TRANSCRIPT - A4 PORTRAIT)
            ========================================================================= */}
        {reportType === 'student_transcript' && (
          <div
            ref={reportRef}
            id="report-pdf-canvas"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: transcriptMode === 'all' ? '24px' : '0',
              alignItems: 'center',
              width: '100%'
            }}
          >
            {transcriptStudents.map((st, sIdx) => {
              const isLastPage = sIdx === transcriptStudents.length - 1;
              const studentClass = classList.find((c) => c.id === st?.classId || c.name === st?.className) || currentClass;
              const subjectsForStudent = getActiveSubjectsForClass(studentClass);
              const rowsList = subjectsForStudent && subjectsForStudent.length > 0 ? subjectsForStudent : TRACKING_BOOK_SUBJECTS;
              const isCompactRows = rowsList.length > 10;

              const avgNum = Number(st?.avg || 0);
              const overallRubric = getRubricByAverage(avgNum, subjectConfig?.rubricTable);
              const overallLetter = st?.total > 0 ? overallRubric.grade : '-';

              const evalLabelMap = {
                A: 'ល្អប្រសើរ',
                B: 'ល្អណាស់',
                C: 'ល្អ',
                D: 'ល្អបង្គួរ',
                E: 'មធ្យម',
                F: 'ខ្សោយ'
              };

              const teacherComment = avgNum >= 9.0
                ? 'លទ្ធផលសិក្សាល្អប្រសើរ ខិតខំប្រឹងប្រែងរៀនសូត្រ'
                : avgNum >= 8.0
                ? 'លទ្ធផលសិក្សាល្អណាស់ បន្តខិតខំប្រឹងប្រែងបន្ថែមទៀត'
                : avgNum >= 7.0
                ? 'លទ្ធផលសិក្សាល្អ គួរបន្តខិតខំប្រឹងប្រែងរៀនសូត្រ'
                : avgNum >= 6.0
                ? 'លទ្ធផលសិក្សាល្អបង្គួរ ខិតខំបន្ថែមទៀតដើម្បីឈានឡើងខ្ពស់'
                : avgNum >= 5.0
                ? 'លទ្ធផលសិក្សាមធ្យម ត្រូវខិតខំរៀនសូត្របន្ថែម'
                : 'ត្រូវខិតខំប្រឹងប្រែងរៀនសូត្របន្ថែមឱ្យបានខ្លាំង';

              const excusedDays = attendanceMatrixStats.studentAbsenceMap?.[st?.id]?.excused || 0;
              const unexcusedDays = attendanceMatrixStats.studentAbsenceMap?.[st?.id]?.unexcused || 0;
              const teacherName = studentClass?.homeroomTeacher || '';
              const formattedSchoolName = schoolInfo.nameKh
                ? schoolInfo.nameKh.replace(/^សាលាបឋមសិក្សា(?!\s)/, 'សាលាបឋមសិក្សា ')
                : 'សាលាបឋមសិក្សា បុស្សធំ';

              return (
                <div
                  key={st?.id || sIdx}
                  className="printable-paper landscape-preview-sheet"
                  style={{
                    width: '210mm',
                    minHeight: '297mm',
                    backgroundColor: '#ffffff',
                    padding: '11mm 14mm',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.12)',
                    fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
                    color: '#0f172a',
                    position: 'relative',
                    overflow: 'hidden',
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    pageBreakAfter: isLastPage ? 'auto' : 'always',
                    breakAfter: isLastPage ? 'auto' : 'page'
                  }}
                >
                  {/* Subtle Watermark Logo */}
                  <img
                    src="/logo.png"
                    alt=""
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      top: '52%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      width: '300px',
                      height: '300px',
                      objectFit: 'contain',
                      opacity: 0.08,
                      pointerEvents: 'none',
                      zIndex: 0
                    }}
                  />

                  <div style={{ position: 'relative', zIndex: 1 }}>
                    {/* Kingdom Header (Top Center) */}
                    <div style={{ textAlign: 'center', marginBottom: '4px' }}>
                      <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif", fontSize: '13px', color: '#0f172a', lineHeight: 1.55 }}>
                        ព្រះរាជាណាចក្រកម្ពុជា
                      </div>
                      <div style={{ fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif", fontSize: '13px', color: '#0f172a', lineHeight: 1.55 }}>
                        ជាតិ សាសនា ព្រះមហាក្សត្រ
                      </div>
                      <div style={{ width: '130px', height: '1px', backgroundColor: '#334155', margin: '5px auto 0' }} />
                    </div>

                    {/* Top Row: School Office (Left) & Gold Grade Medal Badge (Right) */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: '2px' }}>
                      <div style={{ fontSize: '12.5px', lineHeight: 1.65, color: '#0f172a' }}>
                        <div>ការិយាល័យ អប់រំ យុវជន និងកីឡា</div>
                        <div>{schoolInfo.district || 'ស្រុកសូទ្រនិគម'}</div>
                        <div style={{ fontWeight: 700 }}>{formattedSchoolName}</div>
                      </div>

                      {/* Gold Ribbon Grade Badge */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: '8px', marginTop: '-10px' }}>
                        <svg width="78" height="84" viewBox="0 0 80 86" fill="none" aria-hidden="true">
                          {/* Ribbon Tails */}
                          <path d="M26 52 L16 80 L28 73 L34 83 L40 55 Z" fill="#c2410c" />
                          <path d="M54 52 L64 80 L52 73 L46 83 L40 55 Z" fill="#ea580c" />
                          {/* Outer Scalloped Gold Medal */}
                          <circle cx="40" cy="34" r="24" fill="#d97706" />
                          <circle cx="40" cy="34" r="20" fill="#fbbf24" stroke="#ffffff" strokeWidth="2.5" />
                          <circle cx="40" cy="34" r="16" fill="#ffffff" />
                          {/* Grade Letter */}
                          <text
                            x="40"
                            y="41"
                            textAnchor="middle"
                            fontFamily="'Inter', 'Arial', sans-serif"
                            fontWeight="900"
                            fontSize="21"
                            fill="#b45309"
                          >
                            {overallLetter}
                          </text>
                          {/* Sparkles */}
                          <path d="M68 12 L70 17 L75 19 L70 21 L68 26 L66 21 L61 19 L66 17 Z" fill="#d97706" />
                          <path d="M10 60 L11.5 64 L15.5 65.5 L11.5 67 L10 71 L8.5 67 L4.5 65.5 L8.5 64 Z" fill="#d97706" />
                        </svg>
                      </div>
                    </div>

                    {/* Main Title */}
                    <div style={{ textAlign: 'center', marginTop: '4px', marginBottom: '12px' }}>
                      <h2
                        style={{
                          fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
                          fontSize: '20px',
                          fontWeight: 'normal',
                          color: '#c62828',
                          margin: 0,
                          lineHeight: 1.5
                        }}
                      >
                        ព្រឹត្តិបត្រពិន្ទុសិស្ស{periodTitlePrefix}
                      </h2>
                      <div style={{ fontSize: '13px', color: '#334155', marginTop: '2px' }}>
                        ឆ្នាំសិក្សា៖ {effectiveAcademicYear}
                      </div>
                    </div>

                    {/* Student Info Strip */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '4px 4px 10px',
                        fontSize: '13.5px',
                        color: '#0f172a'
                      }}
                    >
                      <div>
                        ឈ្មោះសិស្ស៖ <strong style={{ fontWeight: 700 }}>{st?.nameKh || ''}</strong>
                      </div>
                      <div>
                        ភេទ៖ <strong style={{ fontWeight: 700 }}>{st?.gender || ''}</strong>
                      </div>
                      <div>
                        ថ្នាក់ទី៖ <strong style={{ fontWeight: 700 }}>{formatHonorsClassHeader(studentClass?.name || st?.className || '')}</strong>
                      </div>
                    </div>

                    {/* Rounded Score Table + Summary Footer */}
                    <div
                      style={{
                        borderRadius: '12px',
                        border: '1.5px solid #cbd5e1',
                        overflow: 'hidden',
                        backgroundColor: 'rgba(255, 255, 255, 0.88)'
                      }}
                    >
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: isCompactRows ? '11.5px' : '12.5px' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#1e3a8a', color: '#ffffff', height: '38px' }}>
                            <th style={{ width: '48px', textAlign: 'center', fontWeight: 700, padding: '6px 4px' }}>ល.រ</th>
                            <th style={{ textAlign: 'left', fontWeight: 700, padding: '6px 10px' }}>មុខវិជ្ជា</th>
                            <th style={{ width: '115px', textAlign: 'center', fontWeight: 700, padding: '6px 6px' }}>ពិន្ទុទទួលបាន</th>
                            <th style={{ width: '85px', textAlign: 'center', fontWeight: 700, padding: '6px 6px' }}>និទ្ទេស</th>
                            <th style={{ width: '175px', textAlign: 'left', fontWeight: 700, padding: '6px 12px' }}>ការវាយតម្លៃ/កត់សម្គាល់</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rowsList.map((subj, rIdx) => {
                            const { scoreText, grade, gradeColor } = getSubjectScoreAndGrade(st, subj);
                            const evalText = evalLabelMap[grade] || '';
                            return (
                              <tr
                                key={subj.id || rIdx}
                                style={{
                                  height: isCompactRows ? '26px' : '38px',
                                  borderBottom: '1px solid #e2e8f0',
                                  backgroundColor: rIdx % 2 === 1 ? 'rgba(248, 250, 252, 0.7)' : 'transparent'
                                }}
                              >
                                <td style={{ textAlign: 'center', color: '#475569', padding: '4px' }}>
                                  {rIdx + 1}
                                </td>
                                <td style={{ textAlign: 'left', color: '#0f172a', padding: '4px 10px', fontWeight: 600 }}>
                                  {subj.name}
                                </td>
                                <td style={{ textAlign: 'center', color: '#0f172a', padding: '4px 6px', fontWeight: 700 }}>
                                  {scoreText !== '' ? scoreText : '-'}
                                </td>
                                <td style={{ textAlign: 'center', padding: '4px 6px' }}>
                                  {grade && grade !== '-' ? (
                                    <span
                                      style={{
                                        display: 'inline-block',
                                        minWidth: '28px',
                                        padding: '1px 8px',
                                        borderRadius: '6px',
                                        border: '1px solid #cbd5e1',
                                        backgroundColor: '#f8fafc',
                                        color: gradeColor || '#1e3a8a',
                                        fontWeight: 700,
                                        fontSize: isCompactRows ? '11px' : '12px'
                                      }}
                                    >
                                      {grade}
                                    </span>
                                  ) : (
                                    '-'
                                  )}
                                </td>
                                <td style={{ textAlign: 'left', color: '#334155', padding: '4px 12px' }}>
                                  {evalText || '-'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>

                      {/* Summary Bar inside Rounded Card */}
                      <div
                        style={{
                          backgroundColor: '#f8fafc',
                          borderTop: '1.5px solid #cbd5e1',
                          padding: '10px 18px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '13px',
                          color: '#0f172a'
                        }}
                      >
                        <div>
                          ពិន្ទុសរុប៖ <strong style={{ color: '#1d4ed8', fontSize: '14px' }}>{st?.total ?? 0}</strong>
                        </div>
                        <div>
                          មធ្យមភាគ៖ <strong style={{ color: '#059669', fontSize: '14px' }}>{st?.avg !== undefined ? Number(st.avg).toFixed(2) : '0.00'}</strong>
                        </div>
                        <div>
                          ចំណាត់ថ្នាក់៖ <strong style={{ color: '#dc2626', fontSize: '14px' }}>{st?.total > 0 && st?.rank ? st.rank : '-'}</strong>
                        </div>
                        <div>
                          និទ្ទេស៖ <strong style={{ color: '#7c3aed', fontSize: '14px' }}>{st?.total > 0 && st?.grade ? st.grade : '-'}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Conduct, Attendance & Teacher/Parent Feedback Box */}
                    <div
                      style={{
                        marginTop: '14px',
                        border: '1px solid #cbd5e1',
                        borderRadius: '10px',
                        padding: '12px 16px',
                        backgroundColor: 'rgba(255, 255, 255, 0.9)',
                        fontSize: '12.5px',
                        color: '#0f172a'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                        <div>អាកប្បកិរិយា៖ <strong>ល្អ</strong></div>
                        <div>សីលធម៌៖ <strong>ល្អ</strong></div>
                        <div>អវត្តមានមានច្បាប់៖ <strong style={{ color: '#0284c7' }}>{excusedDays} ថ្ងៃ</strong></div>
                        <div>អវត្តមានឥតច្បាប់៖ <strong style={{ color: '#dc2626' }}>{unexcusedDays} ថ្ងៃ</strong></div>
                      </div>
                      <div style={{ marginTop: '10px', paddingBottom: '8px', borderBottom: '1px dashed #cbd5e1' }}>
                        មតិយោបល់គ្រូបន្ទុកថ្នាក់៖{' '}
                        <span style={{ color: '#1d4ed8', fontStyle: 'italic', fontWeight: 600 }}>
                          "{teacherComment}"
                        </span>
                      </div>
                      <div style={{ marginTop: '10px', paddingBottom: '14px', borderBottom: '1px dashed #cbd5e1' }}>
                        មតិយោបល់អាណាព្យាបាល៖
                      </div>
                    </div>
                  </div>

                  {/* 3-Column Signature Footer */}
                  <div
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      marginTop: '16px',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1.2fr 1fr',
                      gap: '12px',
                      textAlign: 'center',
                      fontSize: '12px',
                      color: '#0f172a'
                    }}
                  >
                    <div>
                      <div>បានឃើញ និងបញ្ជាក់</div>
                      <div style={{ fontWeight: 700, marginTop: '2px' }}>មាតាបិតា ឬអាណាព្យាបាល</div>
                      <div style={{ height: '56px' }} />
                      <div style={{ borderTop: '1px dashed #94a3b8', paddingTop: '5px', color: '#64748b' }}>
                        (ហត្ថលេខា)
                      </div>
                    </div>

                    <div>
                      <div>{getReportDates('student_transcript').solar}</div>
                      <div style={{ fontWeight: 700, marginTop: '2px' }}>{isAllClasses ? 'គណៈគ្រប់គ្រងសាលា' : 'គ្រូបន្ទុកថ្នាក់'}</div>
                      <div style={{ height: '56px' }} />
                      <div style={{ borderTop: '1px dashed #94a3b8', paddingTop: '5px', fontWeight: 700 }}>
                        {teacherName || '....................'}
                      </div>
                    </div>

                    <div>
                      <div>{schoolInfo.principalApprovalText || 'បានឃើញ និងឯកភាព'}</div>
                      <div style={{ fontWeight: 700, marginTop: '2px' }}>{schoolInfo.principalTitle || 'នាយកសាលា'}</div>
                      <div style={{ height: '56px' }} />
                      <div style={{ borderTop: '1px dashed #94a3b8', paddingTop: '5px', fontWeight: 700 }}>
                        {schoolInfo.principal || '....................'}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </div>
      </div>

      {/* =========================================================================
          SETTINGS MODAL: បំបែកដាច់ដោយឡែកតាមប្រភេទរបាយការណ៍នីមួយៗ
          ========================================================================= */}
      {showSettingsModal && (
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
          onClick={() => setShowSettingsModal(false)}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '680px',
              maxHeight: '92vh',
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
                padding: '16px 22px',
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
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    backgroundColor: '#e0f2fe',
                    color: '#0284c7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <SlidersHorizontal size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>
                    កំណត់
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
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
                ✕
              </button>
            </div>

            {/* Scrollable Body: Matches Active Report Type */}
            <div
              style={{
                padding: '18px 22px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                maxHeight: 'calc(92vh - 130px)'
              }}
            >
              {/* TAB 1: 📊 តារាងស្រង់ពិន្ទុប្រចាំខែ (GRADES) */}
              {activeSettingsTab === 'grades' && (
                <>
                  {/* Card 1: Table Row Height */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '15px' }}>📏</span>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                          កម្ពស់ជួរតារាង
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          កំណត់គម្លាតជួរដេកសិស្សក្នុងតារាងស្រង់ពិន្ទុប្រចាំខែ
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setTableRowHeight((prev) => Math.max(16, Math.min(38, prev - 1)))}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#f8fafc',
                          cursor: 'pointer',
                          fontSize: '15px',
                          fontWeight: 'bold',
                          color: '#334155'
                        }}
                        title="បន្ថយកម្ពស់ 1px"
                      >
                        -
                      </button>
                      <span
                        style={{
                          minWidth: '46px',
                          textAlign: 'center',
                          fontWeight: 700,
                          fontSize: '13px',
                          color: '#0284c7'
                        }}
                      >
                        {tableRowHeight}px
                      </span>
                      <button
                        type="button"
                        onClick={() => setTableRowHeight((prev) => Math.max(16, Math.min(38, prev + 1)))}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#f8fafc',
                          cursor: 'pointer',
                          fontSize: '15px',
                          fontWeight: 'bold',
                          color: '#334155'
                        }}
                        title="បង្កើនកម្ពស់ 1px"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Card 2: Header Height */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '15px' }}>📐</span>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                          កម្ពស់ក្បាលតារាង
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          កំណត់កម្ពស់ជួរឈរមុខវិជ្ជានៅក្នុងតារាងពិន្ទុទូទាំងថ្នាក់
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setTableHeaderHeight((prev) => Math.max(70, Math.min(220, prev - 5)))}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#f8fafc',
                          cursor: 'pointer',
                          fontSize: '15px',
                          fontWeight: 'bold',
                          color: '#334155'
                        }}
                        title="បន្ថយកម្ពស់ 5px"
                      >
                        -
                      </button>
                      <span
                        style={{
                          minWidth: '50px',
                          textAlign: 'center',
                          fontWeight: 700,
                          fontSize: '13px',
                          color: '#0284c7'
                        }}
                      >
                        {tableHeaderHeight}px
                      </span>
                      <button
                        type="button"
                        onClick={() => setTableHeaderHeight((prev) => Math.max(70, Math.min(220, prev + 5)))}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#f8fafc',
                          cursor: 'pointer',
                          fontSize: '15px',
                          fontWeight: 'bold',
                          color: '#334155'
                        }}
                        title="បង្កើនកម្ពស់ 5px"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Card 3: Subject groups header toggle */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                        ក្បាលក្រុមមុខវិជ្ជា
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        បង្ហាញ/លាក់ ជួរក្បាលក្រុមភាសាខ្មែរ គណិតវិទ្យា... ខាងលើមុខវិជ្ជា
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setShowSubjectGroups(true)}
                        style={{
                          padding: '5px 12px',
                          fontSize: '11.5px',
                          fontWeight: showSubjectGroups ? 700 : 500,
                          backgroundColor: showSubjectGroups ? '#0284c7' : '#f8fafc',
                          color: showSubjectGroups ? '#ffffff' : '#334155',
                          border: '1px solid',
                          borderColor: showSubjectGroups ? '#0284c7' : '#cbd5e1',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        បង្ហាញក្បាលក្រុម
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowSubjectGroups(false)}
                        style={{
                          padding: '5px 12px',
                          fontSize: '11.5px',
                          fontWeight: !showSubjectGroups ? 700 : 500,
                          backgroundColor: !showSubjectGroups ? '#0284c7' : '#f8fafc',
                          color: !showSubjectGroups ? '#ffffff' : '#334155',
                          border: '1px solid',
                          borderColor: !showSubjectGroups ? '#0284c7' : '#cbd5e1',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        លាក់ក្បាលក្រុម
                      </button>
                    </div>
                  </div>

                  {renderReportDatesCard()}
                </>
              )}

              {/* TAB 2: 📑 តារាងពិន្ទុ ២ជួរ (GRADES 2-COLUMN) */}
              {activeSettingsTab === 'grades_2col' && (
                <>
                  {/* Card 1: Row Height */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '15px' }}>📏</span>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                          កម្ពស់ជួរតារាង
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          កំណត់កម្ពស់ជួរដេកសិស្សក្នុងតារាង
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setTableRowHeight((prev) => Math.max(16, Math.min(38, prev - 1)))}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#f8fafc',
                          cursor: 'pointer',
                          fontSize: '15px',
                          fontWeight: 'bold',
                          color: '#334155'
                        }}
                        title="បន្ថយកម្ពស់ 1px"
                      >
                        -
                      </button>
                      <span
                        style={{
                          minWidth: '46px',
                          textAlign: 'center',
                          fontWeight: 700,
                          fontSize: '13px',
                          color: '#0284c7'
                        }}
                      >
                        {tableRowHeight}px
                      </span>
                      <button
                        type="button"
                        onClick={() => setTableRowHeight((prev) => Math.max(16, Math.min(38, prev + 1)))}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#f8fafc',
                          cursor: 'pointer',
                          fontSize: '15px',
                          fontWeight: 'bold',
                          color: '#334155'
                        }}
                        title="បង្កើនកម្ពស់ 1px"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Card 2: 2-Column Sort Order */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                        លំដាប់តម្រៀបសិស្ស
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        តម្រៀបតាមឈ្មោះ ឬតាមលេខ
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => setTwoColSortBy('rank')}
                        style={{
                          padding: '6px 16px',
                          fontSize: '12.5px',
                          fontWeight: twoColSortBy === 'rank' ? 700 : 500,
                          backgroundColor: twoColSortBy === 'rank' ? '#0284c7' : '#f8fafc',
                          color: twoColSortBy === 'rank' ? '#ffffff' : '#334155',
                          border: '1px solid',
                          borderColor: twoColSortBy === 'rank' ? '#0284c7' : '#cbd5e1',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                        title="តម្រៀបតាមចំណាត់ថ្នាក់ (លេខ ១, ២, ៣...)"
                      >
                        ចំណាត់ថ្នាក់
                      </button>
                      <button
                        type="button"
                        onClick={() => setTwoColSortBy('name')}
                        style={{
                          padding: '6px 18px',
                          fontSize: '12.5px',
                          fontWeight: twoColSortBy === 'name' ? 700 : 500,
                          backgroundColor: twoColSortBy === 'name' ? '#0284c7' : '#f8fafc',
                          color: twoColSortBy === 'name' ? '#ffffff' : '#334155',
                          border: '1px solid',
                          borderColor: twoColSortBy === 'name' ? '#0284c7' : '#cbd5e1',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                        title="តម្រៀបតាមឈ្មោះសិស្ស (ក-អ)"
                      >
                        ឈ្មោះ
                      </button>
                      <button
                        type="button"
                        onClick={() => setTwoColSortBy('roll')}
                        style={{
                          padding: '6px 18px',
                          fontSize: '12.5px',
                          fontWeight: twoColSortBy === 'roll' ? 700 : 500,
                          backgroundColor: twoColSortBy === 'roll' ? '#0284c7' : '#f8fafc',
                          color: twoColSortBy === 'roll' ? '#ffffff' : '#334155',
                          border: '1px solid',
                          borderColor: twoColSortBy === 'roll' ? '#0284c7' : '#cbd5e1',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                        title="តម្រៀបតាមលេខរៀងសិស្ស (១, ២...)"
                      >
                        លេខ
                      </button>
                    </div>
                  </div>

                  {renderReportDatesCard()}
                </>
              )}

              {/* TAB 3: 🗓️ សម្រង់អវត្តមានប្រចាំខែ (ATTENDANCE) */}
              {activeSettingsTab === 'attendance' && (
                <>
                  {/* Card 0: Import Attendance from Excel */}
                  <div
                    style={{
                      border: '1px solid #a7f3d0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#f0fdf4',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '10px',
                      marginBottom: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <FileSpreadsheet size={18} color="#047857" />
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#065f46' }}>
                          នាំចូលវត្តមានពី Excel (តារាង ៣១ ថ្ងៃ)
                        </div>
                        <div style={{ fontSize: '11px', color: '#047857' }}>
                          ទាញយកទិន្នន័យវត្តមានប្រចាំខែពីឯកសារ Excel ក្រសួង/PLP
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSettingsModal(false);
                        setIsAttendanceImportOpen(true);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#047857',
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
                      <FileSpreadsheet size={15} />
                      <span>នាំចូល Excel វត្តមាន</span>
                    </button>
                  </div>

                  {/* Card 1: Attendance Row Height */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '15px' }}>📏</span>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                          កម្ពស់ជួរតារាងវត្តមាន
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          កំណត់កម្ពស់ជួរដេកសិស្សក្នុងតារាងវត្តមាន ៣១ថ្ងៃ
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setMatrixTableRowHeight((prev) => Math.max(16, Math.min(32, prev - 1)))}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#f8fafc',
                          cursor: 'pointer',
                          fontSize: '15px',
                          fontWeight: 'bold',
                          color: '#334155'
                        }}
                        title="បន្ថយកម្ពស់ 1px"
                      >
                        -
                      </button>
                      <span
                        style={{
                          minWidth: '46px',
                          textAlign: 'center',
                          fontWeight: 700,
                          fontSize: '13px',
                          color: '#0284c7'
                        }}
                      >
                        {matrixTableRowHeight}px
                      </span>
                      <button
                        type="button"
                        onClick={() => setMatrixTableRowHeight((prev) => Math.max(16, Math.min(32, prev + 1)))}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#f8fafc',
                          cursor: 'pointer',
                          fontSize: '15px',
                          fontWeight: 'bold',
                          color: '#334155'
                        }}
                        title="បង្កើនកម្ពស់ 1px"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Card 2: Attendance Tools */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '14px 16px',
                      backgroundColor: '#ffffff'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span style={{ fontSize: '15px' }}>📅</span>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                          ឧបករណ៍ជំនួយការវត្តមាន (Attendance Tools)
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          គ្រប់គ្រងថ្ងៃបុណ្យជាតិ និងទាញទិន្នន័យវត្តមានប្រចាំថ្ងៃ
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px', marginTop: '10px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setShowSettingsModal(false);
                          setShowHolidayModal(true);
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          padding: '7px 12px',
                          backgroundColor: '#eff6ff',
                          color: '#1d4ed8',
                          border: '1px solid #bfdbfe',
                          borderRadius: '8px',
                          fontSize: '11.5px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        <span>📅</span> គ្រប់គ្រងថ្ងៃបុណ្យជាតិ...
                      </button>

                      <button
                        type="button"
                        onClick={handleSyncDailyAttendance}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          padding: '7px 12px',
                          backgroundColor: '#f0fdf4',
                          color: '#15803d',
                          border: '1px solid #bbf7d0',
                          borderRadius: '8px',
                          fontSize: '11.5px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        <span>🔄</span> ទាញពីវត្តមានប្រចាំថ្ងៃ
                      </button>

                      <button
                        type="button"
                        onClick={handleClearMatrixAttendance}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          padding: '7px 12px',
                          backgroundColor: '#f8fafc',
                          color: '#334155',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          fontSize: '11.5px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        <span>✓</span> កំណត់ "មក" គ្រប់គ្នា
                      </button>

                      <button
                        type="button"
                        onClick={handleFillDemoAttendance}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          padding: '7px 12px',
                          backgroundColor: '#faf5ff',
                          color: '#7e22ce',
                          border: '1px solid #e9d5ff',
                          borderRadius: '8px',
                          fontSize: '11.5px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        <span>✨</span> បំពេញគំរូវត្តមាន
                      </button>
                    </div>
                  </div>

                  {renderReportDatesCard()}
                </>
              )}

              {/* TAB 4: 📘 សៀវភៅតាមដានការសិក្សា (TRACKING BOOK) */}
              {activeSettingsTab === 'tracking_book' && (
                <>
                  {/* Card 0A: Paper Size (A4 / A2 / A5) */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                        📄 ទំហំក្រដាស (A4 / A5)
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        A4 ផ្ដេកបង្ហាញ ២ ចំណែកស្មើគ្នា • A5 កាត់ជា ២ ចំណែកស្មើគ្នា (១ ចំណែកក្នុង ១ ទំព័រ)
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      {[
                        { val: 'a4', label: 'A4 ផ្ដេក', sub: '297 × 210 mm' },
                        { val: 'a5', label: 'A5 បញ្ឈរ', sub: '148.5 × 210 mm' }
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setTrackingPaperSize(opt.val)}
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: trackingPaperSize === opt.val ? '1.5px solid #0284c7' : '1px solid #cbd5e1',
                            backgroundColor: trackingPaperSize === opt.val ? '#eff6ff' : '#f8fafc',
                            color: trackingPaperSize === opt.val ? '#1d4ed8' : '#334155',
                            cursor: 'pointer',
                            textAlign: 'center',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '2px'
                          }}
                        >
                          <span style={{ fontSize: '12.5px', fontWeight: 700 }}>{opt.label}</span>
                          <span style={{ fontSize: '10.5px', opacity: 0.8 }}>{opt.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Card 0B: Print Side Selection (Both / Front / Back) */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                        🖨️ ជម្រើសផ្នែកបោះពុម្ព (ខាងមុខ / ខាងក្រោយ)
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        ជ្រើសរើសព្រីនទាំង ២ ខាង ឬព្រីនតែ ១ ខាង (ខាងមុខ ឬ ខាងក្រោយ)
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                      {[
                        { val: 'both', label: 'ទាំង ២ ខាង', sub: 'មុខ + ក្រោយ' },
                        { val: 'front', label: 'តែខាងមុខ', sub: 'ព័ត៌មានសិស្ស' },
                        { val: 'back', label: 'តែខាងក្រោយ', sub: 'តារាងពិន្ទុ' }
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setTrackingPrintSide(opt.val)}
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: trackingPrintSide === opt.val ? '1.5px solid #0284c7' : '1px solid #cbd5e1',
                            backgroundColor: trackingPrintSide === opt.val ? '#eff6ff' : '#f8fafc',
                            color: trackingPrintSide === opt.val ? '#1d4ed8' : '#334155',
                            cursor: 'pointer',
                            textAlign: 'center',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '2px'
                          }}
                        >
                          <span style={{ fontSize: '12.5px', fontWeight: 700 }}>{opt.label}</span>
                          <span style={{ fontSize: '10.5px', opacity: 0.8 }}>{opt.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Card 1: Row Height */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '15px' }}>📏</span>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                          កម្ពស់ជួរតារាងសៀវភៅតាមដាន
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          កំណត់គម្លាតជួរមុខវិជ្ជា និងជួរពិន្ទុក្នុងសៀវភៅតាមដាន
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setTrackingTableRowHeight((prev) => Math.max(16, Math.min(32, prev - 1)))}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#f8fafc',
                          cursor: 'pointer',
                          fontSize: '15px',
                          fontWeight: 'bold',
                          color: '#334155'
                        }}
                        title="បន្ថយកម្ពស់ 1px"
                      >
                        -
                      </button>
                      <span
                        style={{
                          minWidth: '46px',
                          textAlign: 'center',
                          fontWeight: 700,
                          fontSize: '13px',
                          color: '#0284c7'
                        }}
                      >
                        {trackingTableRowHeight}px
                      </span>
                      <button
                        type="button"
                        onClick={() => setTrackingTableRowHeight((prev) => Math.max(16, Math.min(32, prev + 1)))}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: '#f8fafc',
                          cursor: 'pointer',
                          fontSize: '15px',
                          fontWeight: 'bold',
                          color: '#334155'
                        }}
                        title="បង្កើនកម្ពស់ 1px"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Card 2: Layout Type */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '14px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                        ទម្រង់តារាងសៀវភៅតាមដាន (Tracking Layout)
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        ប្ដូររវាងពិន្ទុ & និទ្ទេស ឬកម្រិតវាយតម្លៃ (ល្អ, ល្អបង្គួរ...)
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setTrackingTableLayout('score_grade')}
                        style={{
                          padding: '5px 12px',
                          fontSize: '11.5px',
                          fontWeight: trackingTableLayout === 'score_grade' ? 700 : 500,
                          backgroundColor: trackingTableLayout === 'score_grade' ? '#0284c7' : '#f8fafc',
                          color: trackingTableLayout === 'score_grade' ? '#ffffff' : '#334155',
                          border: '1px solid',
                          borderColor: trackingTableLayout === 'score_grade' ? '#0284c7' : '#cbd5e1',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        ពិន្ទុ & និទ្ទេស
                      </button>
                      <button
                        type="button"
                        onClick={() => setTrackingTableLayout('evaluation')}
                        style={{
                          padding: '5px 12px',
                          fontSize: '11.5px',
                          fontWeight: trackingTableLayout === 'evaluation' ? 700 : 500,
                          backgroundColor: trackingTableLayout === 'evaluation' ? '#0284c7' : '#f8fafc',
                          color: trackingTableLayout === 'evaluation' ? '#ffffff' : '#334155',
                          border: '1px solid',
                          borderColor: trackingTableLayout === 'evaluation' ? '#0284c7' : '#cbd5e1',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        កម្រិតវាយតម្លៃ
                      </button>
                    </div>
                  </div>

                  {renderReportDatesCard()}
                </>
              )}

              {/* TAB 5: 🏆 តារាងកិត្តិយស (HONORS ROLL TOP 5) */}
              {activeSettingsTab === 'honors' && (
                <>
                  {/* Card 1: Honor Roll Frame Style (Drive Frames Only) */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '14px 16px',
                      backgroundColor: '#ffffff'
                    }}
                  >
                    {renderDriveFramesPicker({
                      frames: driveFrames,
                      isLoading: isLoadingDriveFrames,
                      error: driveFramesError,
                      folderUrl: DEFAULT_DRIVE_FRAMES_FOLDER_URL,
                      onRefresh: () => loadDriveFrames(true),
                      selectedId: (selectedHonorsDriveFrame || driveFrames[0])?.id,
                      isDriveActive: true,
                      aspectRatio: '210 / 297',
                      title: '🖼️ ជម្រើសស៊ុមតារាងកិត្តិយស',
                      onSelectFrame: (file) => {
                        setSelectedHonorsDriveFrame(file);
                        setHonorsFrameStyle('drive');
                      }
                    })}
                  </div>

                  {/* Card 2: Report Dates (Auto Khmer Lunar + Solar Calendar) */}
                  {renderReportDatesCard()}
                </>
              )}

              {/* TAB 6: 📜 ប័ណ្ណសរសើរ & របាយការណ៍ផ្សេងៗ (CERTIFICATES & OTHERS) */}
              {activeSettingsTab === 'certificate' && (
                <>
                  {/* Card 1: Certificate Frame Style */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '14px 16px',
                      backgroundColor: '#ffffff'
                    }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                      🖼️ ជម្រើសស៊ុមប័ណ្ណសរសើរ (Certificate Frame Style)
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => setCertFrameStyle('official')}
                        style={{
                          padding: '8px 12px',
                          fontSize: '11.5px',
                          fontWeight: certFrameStyle === 'official' ? 700 : 500,
                          backgroundColor: certFrameStyle === 'official' ? '#eff6ff' : '#f8fafc',
                          color: certFrameStyle === 'official' ? '#1d4ed8' : '#334155',
                          border: '1.5px solid',
                          borderColor: certFrameStyle === 'official' ? '#3b82f6' : '#cbd5e1',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          textAlign: 'left'
                        }}
                      >
                        🏛️ ទម្រង់រដ្ឋផ្លូវការ
                      </button>
                    </div>

                    <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px dashed #cbd5e1' }}>
                      {renderDriveFramesPicker({
                        frames: certDriveFrames,
                        isLoading: isLoadingCertDriveFrames,
                        error: certDriveFramesError,
                        folderUrl: CERT_DRIVE_FRAMES_FOLDER_URL,
                        onRefresh: () => loadCertDriveFrames(true),
                        selectedId: selectedCertDriveFrame?.id,
                        isDriveActive: certFrameStyle === 'drive',
                        aspectRatio: '297 / 210',
                        title: '🖼️ ស៊ុមបន្ថែម',
                        onSelectFrame: (file) => {
                          setSelectedCertDriveFrame(file);
                          setCertFrameStyle('drive');
                        }
                      })}
                    </div>
                  </div>

                  {/* Card 2: Report Dates (Auto Khmer Lunar + Solar Calendar) */}
                  {renderReportDatesCard()}

                  {/* Card 3: Visibility Checkboxes */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '14px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                      ☑️ ជម្រើសការបង្ហាញលើប័ណ្ណសរសើរ
                    </div>

                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid',
                        borderColor: certShowStampAndName ? '#93c5fd' : '#e2e8f0',
                        backgroundColor: certShowStampAndName ? '#eff6ff' : '#f8fafc',
                        cursor: 'pointer'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={certShowStampAndName}
                        onChange={(e) => setCertShowStampAndName(e.target.checked)}
                        style={{ width: '16px', height: '16px', accentColor: '#0284c7', cursor: 'pointer' }}
                      />
                      <div>
                        <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a' }}>
                          បង្ហាញត្រា និងឈ្មោះ
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          បង្ហាញត្រាសាលា ឈ្មោះនាយក/នាយិកាសាលា និងឈ្មោះគ្រូបន្ទុកថ្នាក់
                        </div>
                      </div>
                    </label>

                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid',
                        borderColor: certShowPhoto ? '#93c5fd' : '#e2e8f0',
                        backgroundColor: certShowPhoto ? '#eff6ff' : '#f8fafc',
                        cursor: 'pointer'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={certShowPhoto}
                        onChange={(e) => setCertShowPhoto(e.target.checked)}
                        style={{ width: '16px', height: '16px', accentColor: '#0284c7', cursor: 'pointer' }}
                      />
                      <div>
                        <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a' }}>
                          បង្ហាញរូបថត (4x6)
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          បង្ហាញប្រអប់រូបថតសិស្ស 4x6 នៅផ្នែកកណ្តាលខាងក្រោម
                        </div>
                      </div>
                    </label>
                  </div>
                </>
              )}

              {/* TAB 7: 📚 បញ្ជីសិស្សខ្ចីសៀវភៅ (BOOK BORROWING LIST) */}
              {activeSettingsTab === 'book_borrowing' && (
                <>
                  {/* Card 1: Row Height */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                        📏 កម្ពស់ជួរដេកតារាង
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        កំណត់កម្ពស់ជួរសិស្សដើម្បីឱ្យសមសម្រាប់ស្នាមមេដៃ
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setBookBorrowingRowHeight((p) => Math.max(20, p - 1))}
                        style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        -
                      </button>
                      <span style={{ minWidth: '46px', textAlign: 'center', fontWeight: 700, fontSize: '13px', color: '#0284c7' }}>
                        {bookBorrowingRowHeight}px
                      </span>
                      <button
                        type="button"
                        onClick={() => setBookBorrowingRowHeight((p) => Math.min(60, p + 1))}
                        style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Card 2: Book Columns Editor */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '14px 16px',
                      backgroundColor: '#ffffff'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                        📚 ឈ្មោះសៀវភៅក្នុងតារាង ({bookBorrowingColumns.length})
                      </div>
                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {BOOK_CONDITION_TYPES.map((cond) => (
                          <button
                            key={cond.id}
                            type="button"
                            onClick={() => {
                              const next = { ...bookBorrowingMarks };
                              classStudents.forEach((st) => {
                                bookBorrowingColumns.forEach((_, ci) => {
                                  next[`${st.id}::${ci}`] = cond.id;
                                });
                              });
                              setBookBorrowingMarks(next);
                              showToast(`បានដាក់សញ្ញា ✓「${cond.label}」គ្រប់សៀវភៅជោគជ័យ!`, 'success');
                            }}
                            style={{ padding: '4px 8px', fontSize: '11px', fontWeight: 600, borderRadius: '6px', border: `1px solid ${cond.color}40`, backgroundColor: '#f8fafc', color: cond.color, cursor: 'pointer' }}
                          >
                            ✓ {cond.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const next = { ...bookBorrowingMarks };
                            classStudents.forEach((st) => {
                              bookBorrowingColumns.forEach((_, ci) => {
                                delete next[`${st.id}::${ci}`];
                              });
                            });
                            setBookBorrowingMarks(next);
                            showToast('បានលុបសញ្ញា ✓ ទាំងអស់!', 'info');
                          }}
                          style={{ padding: '4px 8px', fontSize: '11px', fontWeight: 600, borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', color: '#475569', cursor: 'pointer' }}
                        >
                          🧹 លុបធីក
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px' }}>
                      {bookBorrowingColumns.map((col, idx) => (
                        <div key={`book-col-edit-${idx}`} style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <span style={{ width: '20px', fontSize: '11px', color: '#64748b', textAlign: 'center' }}>{idx + 1}.</span>
                          <input
                            type="text"
                            value={col}
                            onChange={(e) => {
                              const updated = [...bookBorrowingColumns];
                              updated[idx] = e.target.value;
                              setBookBorrowingColumns(updated);
                            }}
                            style={{ flex: 1, padding: '6px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                          />
                          {bookBorrowingColumns.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setBookBorrowingColumns(bookBorrowingColumns.filter((_, i) => i !== idx))}
                              style={{ padding: '5px 8px', fontSize: '11px', borderRadius: '6px', border: '1px solid #fecaca', backgroundColor: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}
                              title="លុបសៀវភៅនេះ"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      <input
                        type="text"
                        value={newBookColName}
                        onChange={(e) => setNewBookColName(e.target.value)}
                        placeholder="បន្ថែមឈ្មោះសៀវភៅថ្មី..."
                        style={{ flex: 1, padding: '6px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = newBookColName.trim();
                          if (!trimmed) return;
                          setBookBorrowingColumns([...bookBorrowingColumns, trimmed]);
                          setNewBookColName('');
                        }}
                        style={{ padding: '6px 12px', fontSize: '12px', fontWeight: 700, borderRadius: '6px', border: 'none', backgroundColor: '#0284c7', color: '#ffffff', cursor: 'pointer' }}
                      >
                        + បន្ថែម
                      </button>
                    </div>
                  </div>

                  {renderReportDatesCard()}
                </>
              )}

              {/* TAB 8: 📦 បញ្ជីសារពើភ័ណ្ឌ (CLASSROOM INVENTORY) */}
              {activeSettingsTab === 'inventory' && (
                <>
                  {/* Card 1: Row Count for Current Class */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                        📋 ចំនួនជួរដេកក្នុងតារាង
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        បន្ថែម ឬកាត់បន្ថយចំនួនជួរសម្ភារៈសម្រាប់ថ្នាក់បច្ចុប្បន្ន
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          const rows = getInventoryRows(currentClass?.id);
                          if (rows.length > 1) removeInventoryRow(currentClass?.id, rows.length - 1);
                        }}
                        style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        -
                      </button>
                      <span style={{ minWidth: '46px', textAlign: 'center', fontWeight: 700, fontSize: '13px', color: '#0284c7' }}>
                        {getInventoryRows(currentClass?.id).length}
                      </span>
                      <button
                        type="button"
                        onClick={() => addInventoryRow(currentClass?.id)}
                        style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Card 2: Row Height */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                        📏 កម្ពស់ជួរដេកតារាង
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        កែកម្ពស់ជួរសម្ភារៈនីមួយៗ (22px–50px)
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setInventoryRowHeight((p) => Math.max(22, p - 1))}
                        style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        -
                      </button>
                      <span style={{ minWidth: '46px', textAlign: 'center', fontWeight: 700, fontSize: '13px', color: '#0284c7' }}>
                        {inventoryRowHeight}px
                      </span>
                      <button
                        type="button"
                        onClick={() => setInventoryRowHeight((p) => Math.min(50, p + 1))}
                        style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Card 3: Quick Actions (Prefill or Clear Current Class) */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                        📦 សកម្មភាពរហ័សសម្រាប់ថ្នាក់បច្ចុប្បន្ន
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        បញ្ចូលបញ្ជីសម្ភារៈគំរូ ឬកំណត់ត្រឹម ១ ជួរទទេ
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => {
                          const targets = isAllClasses ? targetClasses : [currentClass];
                          setInventoryByClass((prev) => {
                            const next = { ...prev };
                            targets.forEach((c) => {
                              if (!c?.id) return;
                              next[c.id] = DEFAULT_INVENTORY_SAMPLES.map((item) => ({ ...item }));
                            });
                            return next;
                          });
                          showToast('បានបញ្ចូលគំរូសម្ភារៈថ្នាក់រៀនជោគជ័យ!', 'success');
                        }}
                        style={{ padding: '5px 10px', fontSize: '11.5px', fontWeight: 600, borderRadius: '6px', border: '1px solid #93c5fd', backgroundColor: '#eff6ff', color: '#1d4ed8', cursor: 'pointer' }}
                      >
                        📝 បញ្ចូលគំរូសម្ភារៈ
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const targets = isAllClasses ? targetClasses : [currentClass];
                          setInventoryByClass((prev) => {
                            const next = { ...prev };
                            targets.forEach((c) => {
                              if (c?.id) next[c.id] = [{ name: '', qty: '', note: '' }];
                            });
                            return next;
                          });
                          showToast('បានកំណត់ត្រឹម ១ ជួរទទេវិញ!', 'info');
                        }}
                        style={{ padding: '5px 10px', fontSize: '11.5px', fontWeight: 600, borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', color: '#475569', cursor: 'pointer' }}
                      >
                        🧹 កំណត់ ១ ជួរ
                      </button>
                    </div>
                  </div>

                  {renderReportDatesCard()}
                </>
              )}

              {/* TAB 9: 🏛️ រចនាសម្ព័ន្ធគណៈកម្មាធិការសាខា & គណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន */}
              {activeSettingsTab === 'committee' && (
                <>
                  {/* Frame Picker for Classroom Management Committee (Google Drive) */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a' }}>
                        🏫 ស៊ុមគណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន
                      </span>
                      <button
                        type="button"
                        onClick={() => setClassMgmtFrameStyle('none')}
                        style={{
                          padding: '4px 10px',
                          fontSize: '11px',
                          fontWeight: 600,
                          borderRadius: '6px',
                          border: classMgmtFrameStyle === 'none' ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                          backgroundColor: classMgmtFrameStyle === 'none' ? '#eff6ff' : '#f8fafc',
                          color: classMgmtFrameStyle === 'none' ? '#1d4ed8' : '#475569',
                          cursor: 'pointer'
                        }}
                      >
                        គ្មានស៊ុម (ផ្ទៃស)
                      </button>
                    </div>
                    {renderDriveFramesPicker({
                      frames: classMgmtDriveFrames,
                      isLoading: isLoadingClassMgmtDriveFrames,
                      error: classMgmtDriveFramesError,
                      folderUrl: CLASS_MGMT_DRIVE_FRAMES_FOLDER_URL,
                      onRefresh: () => loadClassMgmtDriveFrames(true),
                      selectedId: (selectedClassMgmtDriveFrame || classMgmtDriveFrames[0])?.id,
                      isDriveActive: classMgmtFrameStyle === 'drive',
                      onSelectFrame: (file) => {
                        setSelectedClassMgmtDriveFrame(file);
                        setClassMgmtFrameStyle('drive');
                      },
                      aspectRatio: '297 / 210',
                      title: '🖼️ ជ្រើសរើសស៊ុមពី Google Drive'
                    })}
                  </div>
                  {/* Display & Footer Controls (3 Checkboxes) */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                      👁️ ជម្រើសបង្ហាញជើងតារាង និងទំព័រ
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                      {[
                        {
                          label: 'បង្ហាញត្រា',
                          checked: committeeShowStamp,
                          onChange: (val) => setCommitteeShowStamp(val)
                        },
                        {
                          label: 'បង្ហាញឈ្មោះ',
                          checked: committeeShowNames,
                          onChange: (val) => setCommitteeShowNames(val)
                        },
                        {
                          label: 'ផ្ដាច់ជើងតារាងទៅសន្លឹកបន្ទាប់',
                          checked: committeeBreakFooterPage,
                          onChange: (val) => setCommitteeBreakFooterPage(val)
                        }
                      ].map((opt) => (
                        <label
                          key={opt.label}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '7px 12px',
                            borderRadius: '8px',
                            border: opt.checked ? '1.5px solid #0284c7' : '1px solid #cbd5e1',
                            backgroundColor: opt.checked ? '#f0f9ff' : '#f8fafc',
                            color: opt.checked ? '#0369a1' : '#334155',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            userSelect: 'none'
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={opt.checked}
                            onChange={(e) => opt.onChange(e.target.checked)}
                            style={{ width: '15px', height: '15px', accentColor: '#0284c7', cursor: 'pointer' }}
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                        👥 ចំនួនជួរអនុសាខាស្មើចំនួនសិស្សជាក់ស្ដែង
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        ជួរសមាជិកក្នុងអនុសាខា ១–៦ ត្រូវបានរៀបចំស្វ័យប្រវត្តិស្មើចំនួនសិស្សក្នុងថ្នាក់ ហើយអាចចុច «+ បន្ថែម» នៅខាងក្រោមអនុសាខានីមួយៗ
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                        🔄 រៀបចំឈ្មោះសិស្សស្វ័យប្រវត្តិ
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        ទាញឈ្មោះសិស្សពីបញ្ជីថ្នាក់បច្ចុប្បន្នមកបំពេញក្នុងរចនាសម្ព័ន្ធឡើងវិញ
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        resetCommitteeForClass(isAllClasses ? targetClasses : [currentClass]);
                        showToast('បានរៀបចំឈ្មោះសិស្សក្នុងរចនាសម្ព័ន្ធឡើងវិញដោយជោគជ័យ!', 'success');
                      }}
                      style={{ padding: '6px 12px', fontSize: '11.5px', fontWeight: 600, borderRadius: '6px', border: '1px solid #93c5fd', backgroundColor: '#eff6ff', color: '#1d4ed8', cursor: 'pointer' }}
                    >
                      🔄 ទាញឈ្មោះស្វ័យប្រវត្តិ
                    </button>
                  </div>

                  {renderReportDatesCard()}
                </>
              )}

              {/* TAB 10: 📋 ជីវប្រវត្តិសង្ខេបរបស់សិស្ស (STUDENT BIODATA PROFILE) */}
              {activeSettingsTab === 'biodata' && (
                <>
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '14px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                        📄 ទំហំក្រដាស (A4 / A3)
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        ជ្រើសរើសទំហំក្រដាសសម្រាប់បង្ហាញ បោះពុម្ព និងទាញយក PDF
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      {[
                        { val: 'a4', label: 'A4 ផ្ដេក', sub: '297 × 210 mm' },
                        { val: 'a3', label: 'A3 ផ្ដេក', sub: '420 × 297 mm' }
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setBiodataPaperSize(opt.val)}
                          style={{
                            padding: '10px 12px',
                            borderRadius: '8px',
                            border: biodataPaperSize === opt.val ? '1.5px solid #0284c7' : '1px solid #cbd5e1',
                            backgroundColor: biodataPaperSize === opt.val ? '#eff6ff' : '#f8fafc',
                            color: biodataPaperSize === opt.val ? '#1d4ed8' : '#334155',
                            cursor: 'pointer',
                            textAlign: 'center',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '2px'
                          }}
                        >
                          <span style={{ fontSize: '13px', fontWeight: 700 }}>{opt.label}</span>
                          <span style={{ fontSize: '11px', opacity: 0.8 }}>{opt.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '14px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                          📏 កម្ពស់ជួរដេកតារាង (ពង្រីកជួរដេក)
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          ពង្រីក ឬបង្រួមកម្ពស់ជួរដេកសិស្សក្នុងតារាងជីវប្រវត្តិសង្ខេប (22px – 60px)
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => setBiodataRowHeight((p) => Math.max(22, p - 2))}
                          style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                          -
                        </button>
                        <span style={{ minWidth: '46px', textAlign: 'center', fontWeight: 700, fontSize: '13px', color: '#0284c7' }}>
                          {biodataRowHeight}px
                        </span>
                        <button
                          type="button"
                          onClick={() => setBiodataRowHeight((p) => Math.min(60, p + 2))}
                          style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <input
                      type="range"
                      min={22}
                      max={60}
                      value={biodataRowHeight}
                      onChange={(e) => setBiodataRowHeight(parseInt(e.target.value, 10))}
                      style={{ width: '100%', accentColor: '#0284c7', cursor: 'pointer' }}
                    />

                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {[
                        { label: 'តូច (26px)', val: 26 },
                        { label: 'លំនាំដើម (30px)', val: 30 },
                        { label: 'មធ្យម (38px)', val: 38 },
                        { label: 'ធំ (46px)', val: 46 }
                      ].map((preset) => (
                        <button
                          key={preset.val}
                          type="button"
                          onClick={() => setBiodataRowHeight(preset.val)}
                          style={{
                            padding: '4px 10px',
                            fontSize: '11px',
                            fontWeight: 600,
                            borderRadius: '6px',
                            border: biodataRowHeight === preset.val ? '1.5px solid #0284c7' : '1px solid #cbd5e1',
                            backgroundColor: biodataRowHeight === preset.val ? '#eff6ff' : '#f8fafc',
                            color: biodataRowHeight === preset.val ? '#1d4ed8' : '#475569',
                            cursor: 'pointer'
                          }}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {renderReportDatesCard()}
                </>
              )}

              {/* TAB 11: 👶 របាយការណ៍ចំនួនសិស្សតាមអាយុ (STUDENT AGE BREAKDOWN) */}
              {activeSettingsTab === 'age_report' && (
                <>
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                        🎂 ឆ្នាំគោលសម្រាប់គណនាអាយុសិស្ស
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        គណនាអាយុស្វ័យប្រវត្តិ = ឆ្នាំគោល - ឆ្នាំកំណើតសិស្ស
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setAgeReferenceYear((y) => Math.max(2020, y - 1))}
                        style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        -
                      </button>
                      <span style={{ minWidth: '52px', textAlign: 'center', fontWeight: 700, fontSize: '13px', color: '#0284c7' }}>
                        {ageReferenceYear}
                      </span>
                      <button
                        type="button"
                        onClick={() => setAgeReferenceYear((y) => Math.min(2035, y + 1))}
                        style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                          📏 កម្ពស់ជួរដេកតារាង
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          កំណត់កម្ពស់ជួរកម្រិតថ្នាក់នីមួយៗ (24px – 56px)
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => setAgeTableRowHeight((p) => Math.max(24, p - 2))}
                          style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                          -
                        </button>
                        <span style={{ minWidth: '46px', textAlign: 'center', fontWeight: 700, fontSize: '13px', color: '#0284c7' }}>
                          {ageTableRowHeight}px
                        </span>
                        <button
                          type="button"
                          onClick={() => setAgeTableRowHeight((p) => Math.min(56, p + 2))}
                          style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={24}
                      max={56}
                      value={ageTableRowHeight}
                      onChange={(e) => setAgeTableRowHeight(parseInt(e.target.value, 10))}
                      style={{ width: '100%', accentColor: '#0284c7', cursor: 'pointer' }}
                    />
                  </div>

                  {renderReportDatesCard()}
                </>
              )}

              {/* TAB 12: 🏅 របាយការណ៍ចំនួនសិស្សតាមនិទ្ទេស (GRADE MENTION BREAKDOWN) */}
              {activeSettingsTab === 'grade_mention_report' && (
                <>
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                          📏 កម្ពស់ជួរដេកតារាង
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          កំណត់កម្ពស់ជួរកម្រិតថ្នាក់នីមួយៗ (24px – 56px)
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => setGradeMentionRowHeight((p) => Math.max(24, p - 2))}
                          style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                          -
                        </button>
                        <span style={{ minWidth: '46px', textAlign: 'center', fontWeight: 700, fontSize: '13px', color: '#0284c7' }}>
                          {gradeMentionRowHeight}px
                        </span>
                        <button
                          type="button"
                          onClick={() => setGradeMentionRowHeight((p) => Math.min(56, p + 2))}
                          style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={24}
                      max={56}
                      value={gradeMentionRowHeight}
                      onChange={(e) => setGradeMentionRowHeight(parseInt(e.target.value, 10))}
                      style={{ width: '100%', accentColor: '#0284c7', cursor: 'pointer' }}
                    />
                  </div>

                  {renderReportDatesCard()}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div
              style={{
                padding: '14px 22px',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: '#f8fafc'
              }}
            >
              <button
                type="button"
                onClick={handleResetSettingsDefaults}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#ffffff',
                  color: '#64748b',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '7px 14px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <RotateCcw size={14} />
                <span>កំណត់ដើមឡើងវិញ</span>
              </button>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleConfirmSettings}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '7px 20px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 2px 4px rgba(2, 132, 199, 0.25)'
                  }}
                >
                  <Check size={16} />
                  <span>បញ្ជាក់</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cambodian Public Holiday Management Modal */}
      {showHolidayModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            backdropFilter: 'blur(3px)'
          }}
          onClick={() => setShowHolidayModal(false)}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              width: '560px',
              maxWidth: '95vw',
              maxHeight: '90vh',
              boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: '#fffbeb'
              }}
            >
              <div>
                <h3
                  style={{
                    margin: 0,
                    fontSize: '16px',
                    fontFamily: 'var(--font-formal)',
                    color: '#92400e',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <span>📅</span> ប្រតិទិនថ្ងៃបុណ្យ ខែ{selectedMonth} ឆ្នាំ{toKhmerNum(matrixYear)}
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '11.5px', color: '#78350f' }}>
                  អនុលោមតាមអនុក្រឹត្យប្រតិទិនឈប់សម្រាកការងារផ្លូវការរបស់រាជរដ្ឋាភិបាលកម្ពុជា
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHolidayModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '18px',
                  color: '#64748b',
                  cursor: 'pointer',
                  padding: '4px 8px'
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
              {/* List of holidays for current month */}
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#334155', marginBottom: '8px' }}>
                  បញ្ជីថ្ងៃបុណ្យក្នុងខែ{selectedMonth} ({currentMonthHolidays.length} ថ្ងៃ) ៖
                </div>

                {currentMonthHolidays.length === 0 ? (
                  <div
                    style={{
                      padding: '14px',
                      textAlign: 'center',
                      backgroundColor: '#f8fafc',
                      borderRadius: '8px',
                      color: '#64748b',
                      fontSize: '12px',
                      border: '1px dashed #cbd5e1'
                    }}
                  >
                    ខែ{selectedMonth} មិនមានថ្ងៃបុណ្យជាតិផ្លូវការឡើយ។ លោកអ្នកអាចកំណត់បន្ថែមថ្ងៃឈប់សម្រាករបស់សាលាខាងក្រោមបាន។
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {currentMonthHolidays.map((h) => (
                      <div
                        key={`hol-${h.day}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 12px',
                          backgroundColor: h.isCustom ? '#ecfdf5' : '#fef3c7',
                          border: `1px solid ${h.isCustom ? '#10b981' : '#f59e0b'}`,
                          borderRadius: '6px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span
                            style={{
                              backgroundColor: h.isCustom ? '#059669' : '#b45309',
                              color: '#ffffff',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: 'bold'
                            }}
                          >
                            ថ្ងៃទី {toKhmerNum(h.day)}
                          </span>
                          <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#1e293b' }}>
                            {h.name}
                          </span>
                          {h.isCustom && (
                            <span style={{ fontSize: '10px', backgroundColor: '#d1fae5', color: '#065f46', padding: '1px 6px', borderRadius: '4px' }}>
                              សាលាកំណត់
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleHolidayOff(matrixYear, selectedMonthIndex, h.day)}
                          title="បិទ/លុបថ្ងៃបុណ្យនេះចេញពីតារាង"
                          style={{
                            backgroundColor: '#fee2e2',
                            border: '1px solid #fca5a5',
                            color: '#b91c1c',
                            borderRadius: '4px',
                            padding: '3px 8px',
                            fontSize: '11px',
                            cursor: 'pointer'
                          }}
                        >
                          លុបចេញ
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add or Override a Holiday for this Month */}
              <div style={{ backgroundColor: '#f8fafc', padding: '12px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', marginTop: '16px' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '8px' }}>
                  ➕ បន្ថែម ឬកែប្រែថ្ងៃបុណ្យក្នុងខែ{selectedMonth} ៖
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <select
                    value={newHolidayDay}
                    onChange={(e) => setNewHolidayDay(parseInt(e.target.value, 10))}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12px',
                      backgroundColor: '#ffffff'
                    }}
                  >
                    {Array.from({ length: currentMonthDaysCount }, (_, i) => i + 1).map((d) => (
                      <option key={`day-opt-${d}`} value={d}>
                        ថ្ងៃទី {toKhmerNum(d)}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    placeholder="ឈ្មោះថ្ងៃបុណ្យ (ឧទាហរណ៍៖ ទិវាកុមារ...)"
                    value={newHolidayName}
                    onChange={(e) => setNewHolidayName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddCustomHoliday();
                    }}
                    style={{
                      flex: 1,
                      padding: '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12px'
                    }}
                  />

                  <button
                    type="button"
                    onClick={handleAddCustomHoliday}
                    style={{
                      backgroundColor: '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '6px 14px',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    បន្ថែម
                  </button>
                </div>
              </div>

              {/* Reset button */}
              <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-start' }}>
                <button
                  type="button"
                  onClick={handleResetHolidaysToOfficial}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#d97706',
                    fontSize: '11.5px',
                    cursor: 'pointer',
                    textDecoration: 'underline'
                  }}
                >
                  🔄 កំណត់ឡើងវិញតាមប្រតិទិនផ្លូវការរបស់រដ្ឋាភិបាល
                </button>
              </div>
            </div>

            {/* Modal Footer */}
            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'flex-end',
                backgroundColor: '#f8fafc'
              }}
            >
              <button
                type="button"
                onClick={() => setShowHolidayModal(false)}
                style={{
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '6px 18px',
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
              >
                រួចរាល់
              </button>
            </div>
          </div>
        </div>
      )}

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

      <AttendanceImportModal
        isOpen={isAttendanceImportOpen}
        onClose={() => setIsAttendanceImportOpen(false)}
        defaultClassId={selectedClassId}
        onImported={({ classId, monthName }) => {
          if (classId) setSelectedClassId(classId);
          if (monthName) setSelectedMonth(monthName);
        }}
      />
    </div>
  );
};

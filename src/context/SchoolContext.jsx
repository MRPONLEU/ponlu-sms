import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  isSupabaseConfigured,
  fetchAppDataFromSupabase,
  saveAppDataKeyToSupabase
} from '../lib/supabaseClient';
import { sendTelegramAnnouncement, sendTelegramToStaffList } from '../utils/telegramNotifier';
import {
  initialSchoolInfo,
  initialStaffList,
  initialClasses,
  initialStudents,
  initialAnnouncements,
  initialTimetable,
  initialTemplates,
  initialMeetings,
  initialAttendanceRecords
} from '../data/mockData';
import {
  initialSubjectTemplates,
  initialAdditionalSubjects,
  initialRubricTable,
  isAverageRubricValid
} from '../data/subjectData';

const SchoolContext = createContext(null);

export const SYSTEM_THEMES = [
  {
    id: 'maroon',
    nameKh: 'ពណ៌ក្រហមឈាមជ្រូក (Maroon Classic)',
    descKh: 'ពណ៌ប្រពៃណីរបស់សាលាបឋមសិក្សាបុស្សធំ',
    primaryColor: '#82101e',
    sidebarGradient: 'linear-gradient(135deg, #580a13 0%, #730f1b 100%)',
    accentColor: '#1976d2',
    bgPreview: '#f5f2eb'
  },
  {
    id: 'blue',
    nameKh: 'ពណ៌ខៀវចាស់ (Deep Navy Blue)',
    descKh: 'ពណ៌ខៀវរាជសម្បត្តិ ស័ក្តិសមសម្រាប់សាលារៀន និងវិស័យអប់រំ',
    primaryColor: '#1e3a8a',
    sidebarGradient: 'linear-gradient(135deg, #0a192f 0%, #1e3a8a 100%)',
    accentColor: '#0284c7',
    bgPreview: '#f0f4f9'
  },
  {
    id: 'green',
    nameKh: 'ពណ៌បៃតងចាស់ (Emerald Forest)',
    descKh: 'ពណ៌ធម្មជាតិ ស្រស់ស្រាយ និងភាពរីកចម្រើននៃការអប់រំ',
    primaryColor: '#065f46',
    sidebarGradient: 'linear-gradient(135deg, #064e3b 0%, #065f46 100%)',
    accentColor: '#059669',
    bgPreview: '#f0fdf4'
  },
  {
    id: 'purple',
    nameKh: 'ពណ៌ស្វាយរាជវាំង (Royal Violet)',
    descKh: 'ពណ៌ស្វាយប្រណិត និងភាពច្នៃប្រឌិតខ្ពស់',
    primaryColor: '#581c87',
    sidebarGradient: 'linear-gradient(135deg, #3b0764 0%, #581c87 100%)',
    accentColor: '#9333ea',
    bgPreview: '#faf5ff'
  },
  {
    id: 'dark',
    nameKh: 'ពណ៌ខ្មៅរលោង (Modern Charcoal)',
    descKh: 'រចនាបថទំនើបបែបបច្ចេកវិទ្យា ស្រទន់ភ្នែកពេលយប់',
    primaryColor: '#0f172a',
    sidebarGradient: 'linear-gradient(135deg, #090d16 0%, #0f172a 100%)',
    accentColor: '#3b82f6',
    bgPreview: '#f1f5f9'
  },
  {
    id: 'teal',
    nameKh: 'ពណ៌ផ្ទៃសមុទ្រចាស់ (Ocean Teal)',
    descKh: 'ពណ៌បៃតងលាយខៀវទឹកសមុទ្រ ទំនើប និងស្ងប់ចិត្ត',
    primaryColor: '#115e59',
    sidebarGradient: 'linear-gradient(135deg, #042f2e 0%, #115e59 100%)',
    accentColor: '#0d9488',
    bgPreview: '#f0fdfa'
  },
  {
    id: 'amber',
    nameKh: 'ពណ៌មាសត្នោត (Golden Amber)',
    descKh: 'ពណ៌ក្តៅឧណ្ហៗ បង្ហាញពីកិត្តិយស និងភាពកក់ក្តៅ',
    primaryColor: '#78350f',
    sidebarGradient: 'linear-gradient(135deg, #451a03 0%, #78350f 100%)',
    accentColor: '#d97706',
    bgPreview: '#fefce8'
  }
];

const STORAGE_KEY = 'bosthom_primary_sms_v1';

export const SYSTEM_MODULES = [
  { id: 'dashboard', label: 'ផ្ទាំងទំព័រដើម' },
  { id: 'staff', label: 'បុគ្គលិក' },
  { id: 'classes', label: 'ថ្នាក់រៀន' },
  { id: 'students', label: 'សិស្ស' },
  { id: 'attendance', label: 'វត្តមាន' },
  { id: 'grades', label: 'ពិន្ទុ & ចំណាត់ថ្នាក់' },
  { id: 'reports', label: 'របាយការណ៍ & PDF' },
  { id: 'meetings', label: 'គ្រប់គ្រងការប្រជុំ' },
  { id: 'leave', label: 'ពាក្យសុំច្បាប់' },
  { id: 'fundraising', label: 'ប្រមូលថវិកា' },
  { id: 'timetable', label: 'កាលវិភាគ' },
  { id: 'announcements', label: 'សេចក្តីជូនដំណឹង' },
  { id: 'settings', label: 'ការកំណត់ & បម្រុងទុក' }
];

export const DEFAULT_ROLE_PERMISSIONS = {
  នាយករងសាលា: ['dashboard', 'staff', 'classes', 'students', 'attendance', 'grades', 'reports', 'meetings', 'leave', 'fundraising', 'timetable', 'announcements', 'settings'],
  គ្រូបង្រៀន: ['dashboard', 'students', 'attendance', 'grades', 'reports', 'leave', 'fundraising', 'timetable', 'announcements'],
  'បណ្ណារក្ស / រដ្ឋបាល': ['dashboard', 'students', 'reports', 'leave', 'announcements'],
  គណនេយ្យករ: ['dashboard', 'fundraising', 'reports', 'leave', 'announcements'],
  អ្នកគ្រប់គ្រង: ['dashboard', 'staff', 'classes', 'students', 'attendance', 'grades', 'reports', 'meetings', 'leave', 'fundraising', 'timetable', 'announcements', 'settings']
};

const CALLIGRAPHY_SUBJECT_TEMPLATE =
  initialSubjectTemplates.find((s) => s.id === 'subj-kh-06') || {
    id: 'subj-kh-06',
    name: 'អក្សរផ្ចង់',
    group: 'ភាសាខ្មែរ',
    groupId: 'khmer',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ការសរសេរអក្សរផ្ចង់ ទម្រង់អក្សរខ្មែរស្អាត និងរបៀបសរសេរត្រឹមត្រូវ'
  };

const ensureCalligraphySubject = (list) => {
  if (!Array.isArray(list)) return list;
  if (list.some((s) => s?.id === 'subj-kh-06' || s?.name === 'អក្សរផ្ចង់')) {
    return list;
  }
  const next = [...list];
  const insertAfterIdx = next.findIndex((s) => s?.id === 'subj-kh-05' || s?.name === 'មេសូត្រ');
  if (insertAfterIdx !== -1) {
    next.splice(insertAfterIdx + 1, 0, { ...CALLIGRAPHY_SUBJECT_TEMPLATE });
  } else {
    next.push({ ...CALLIGRAPHY_SUBJECT_TEMPLATE });
  }
  return next;
};

const ensureCalligraphyInConfig = (cfg) => {
  if (!cfg || typeof cfg !== 'object') return cfg;
  const nextCustom = {};
  if (cfg.classCustomizations && typeof cfg.classCustomizations === 'object') {
    Object.keys(cfg.classCustomizations).forEach((cId) => {
      const custom = cfg.classCustomizations[cId];
      nextCustom[cId] = custom
        ? {
            ...custom,
            templates: Array.isArray(custom.templates)
              ? ensureCalligraphySubject(custom.templates)
              : custom.templates
          }
        : custom;
    });
  }
  return {
    ...cfg,
    templates: Array.isArray(cfg.templates)
      ? ensureCalligraphySubject(cfg.templates)
      : cfg.templates,
    rubricTable: isAverageRubricValid(cfg.rubricTable) ? cfg.rubricTable : initialRubricTable,
    classCustomizations: cfg.classCustomizations ? nextCustom : cfg.classCustomizations
  };
};

const mergeRolePermissionsWithDefaults = (raw, scope = 'local') => {
  const merged = { ...DEFAULT_ROLE_PERMISSIONS, ...(raw && typeof raw === 'object' ? raw : {}) };
  const migratedKey = `${STORAGE_KEY}_perm_v3_leave_${scope}`;
  const alreadyMigrated = localStorage.getItem(migratedKey) === '1';
  if (!alreadyMigrated) {
    Object.keys(DEFAULT_ROLE_PERMISSIONS).forEach((role) => {
      if (DEFAULT_ROLE_PERMISSIONS[role].includes('leave') && Array.isArray(merged[role]) && !merged[role].includes('leave')) {
        merged[role] = [...merged[role], 'leave'];
      }
    });
    localStorage.setItem(migratedKey, '1');
  }
  return merged;
};

export const SchoolProvider = ({ children }) => {
  // Load from local storage or defaults
  const [schoolInfo, setSchoolInfo] = useState(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_info`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.principal === 'លោក សុខ ផល្លា' || !parsed.principal) {
          parsed.principal = 'វ៉ាន់ សាម៉ុន';
        }
        if (!parsed.principalTitle) {
          parsed.principalTitle = 'នាយិកាសាលា';
        }
        parsed.district = 'ស្រុកសូទ្រនិគម';
        parsed.province = 'ខេត្តសៀមរាប';
        if (!parsed.principalApprovalText) {
          parsed.principalApprovalText = 'បានឃើញ និងឯកភាព';
        }
        if (!parsed.schoolStamp) {
          parsed.schoolStamp = '/school_stamp.svg';
        }
        return parsed;
      } catch {
        return initialSchoolInfo;
      }
    }
    return initialSchoolInfo;
  });

  const [staffList, setStaffList] = useState(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_staff`);
    return saved ? JSON.parse(saved) : initialStaffList;
  });

  const [classList, setClassList] = useState(() => {
    const isCleared = localStorage.getItem(`${STORAGE_KEY}_cleared`) === 'true';
    const saved = localStorage.getItem(`${STORAGE_KEY}_classes`);
    if (isCleared) {
      return saved ? JSON.parse(saved) : [];
    }
    let classes = saved ? JSON.parse(saved) : initialClasses;
    // Ensure all standard school classes (especially Grade 1 and Grade 2) are preserved
    if (!saved && Array.isArray(classes)) {
      initialClasses.forEach((initCls) => {
        if (!classes.some((c) => c.id === initCls.id || c.name === initCls.name)) {
          classes.push(initCls);
        }
      });
    } else if (!Array.isArray(classes)) {
      classes = initialClasses;
    }
    // Auto-migrate class subjects or old default homeroom teacher if outdated
    classes = classes.map((c) => {
      let updated = { ...c };
      if (updated.id === 'CLS-G1A' && (updated.homeroomTeacher === 'អ្នកគ្រូ លី ស្រីនិច' || updated.homeroomTeacher === 'សុខ ផារ៉ា' || !updated.homeroomTeacher)) {
        updated.homeroomTeacher = 'ផាត សីម៉ា';
      }
      if (c.subjects && !c.subjects.some((s) => s.name === 'ពិជគណិត')) {
        updated.subjects = initialSubjectTemplates.map((s) => ({ ...s }));
      } else if (Array.isArray(updated.subjects)) {
        updated.subjects = ensureCalligraphySubject(updated.subjects);
      }
      return updated;
    });
    return classes;
  });

  const [studentList, setStudentList] = useState(() => {
    const isCleared = localStorage.getItem(`${STORAGE_KEY}_cleared`) === 'true';
    const saved = localStorage.getItem(`${STORAGE_KEY}_students`);
    if (isCleared) {
      return saved ? JSON.parse(saved) : [];
    }
    let students = saved ? JSON.parse(saved) : initialStudents;
    if (Array.isArray(students)) {
      if (!saved) {
        initialStudents.forEach((initSt) => {
          if (!students.some((s) => s.id === initSt.id)) {
            students.push(initSt);
          }
        });
      }
      // Synchronize phone numbers between records with the same student name
      const phoneMap = {};
      students.forEach((s) => {
        const ph = s.guardianPhone || s.phone;
        if (s.nameKh && ph && ph !== '-' && ph.trim()) {
          phoneMap[s.nameKh.trim()] = ph.trim();
        }
      });
      students = students.map((s) => {
        const ph = s.guardianPhone || s.phone;
        if ((!ph || ph === '-' || !ph.trim()) && s.nameKh && phoneMap[s.nameKh.trim()]) {
          return { ...s, guardianPhone: phoneMap[s.nameKh.trim()], phone: phoneMap[s.nameKh.trim()] };
        }
        return s;
      });
    } else {
      students = initialStudents;
    }
    return students;
  });

  const [announcements, setAnnouncements] = useState(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_announcements`);
    return saved ? JSON.parse(saved) : initialAnnouncements;
  });

  const [attendanceRecords, setAttendanceRecords] = useState(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_attendance`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          const todayStr = new Date().toISOString().split('T')[0];
          const hasToday = Object.keys(parsed).some((k) => k.startsWith(`${todayStr}_`));
          if (!hasToday) {
            parsed[`${todayStr}_CLS-G1A`] = {
              "BT-2026-013": "absent",
              "BT-2026-016": "excused",
              "BT-2026-020": "absent"
            };
          }
          return parsed;
        }
      }
    } catch (e) {}
    return initialAttendanceRecords || {};
  });

  const [timetable, setTimetable] = useState(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_timetable`);
    return saved ? JSON.parse(saved) : initialTimetable;
  });

  const [meetings, setMeetings] = useState(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_meetings`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const hasOfficial = parsed.some((m) => m.id === 'MTG-2026-OFFICIAL');
        if (!hasOfficial) {
          return [initialMeetings[0], ...parsed];
        }
        return parsed;
      } catch (e) {
        console.error(e);
      }
    }
    return initialMeetings;
  });

  const [schoolCommittee, setSchoolCommittee] = useState(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_school_committee`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  const [fundraisingProjects, setFundraisingProjects] = useState(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_fundraising`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  const [leaveRequests, setLeaveRequests] = useState(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_leave_requests`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  const [scheduledAnnouncements, setScheduledAnnouncements] = useState(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_scheduled_announcements`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  const [rolePermissions, setRolePermissions] = useState(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_role_permissions`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return mergeRolePermissionsWithDefaults(parsed);
        }
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_ROLE_PERMISSIONS;
  });

  const [templates, setTemplates] = useState(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_templates`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          honors: {
            ...initialTemplates.honors,
            ...parsed.honors,
            elements:
              parsed.honors?.elements && parsed.honors.elements[0]?.text
                ? parsed.honors.elements
                : initialTemplates.honors.elements
          },
          certificate: {
            ...initialTemplates.certificate,
            certSubtitle: '',
            frameStyle: 'official',
            elements: initialTemplates.certificate.elements.map((el) => ({ ...el }))
          },
          idCard: {
            ...initialTemplates.idCard,
            ...parsed.idCard,
            elements:
              parsed.idCard?.elements && parsed.idCard.elements.length > 0
                ? parsed.idCard.elements
                : initialTemplates.idCard.elements
          },
          invitation: {
            ...initialTemplates.invitation,
            ...parsed.invitation,
            frameStyle:
              parsed.invitation?.frameStyle === 'modern' || !parsed.invitation?.frameStyle
                ? 'none'
                : parsed.invitation.frameStyle,
            elements:
              parsed.invitation?.elements &&
              parsed.invitation.elements.some((e) => e.id === 'inv-fields-block')
                ? parsed.invitation.elements.filter((el, idx, arr) => {
                    if (!el || !el.id) return false;
                    // Deduplicate by id
                    if (arr.findIndex((x) => x.id === el.id) !== idx) return false;
                    // Filter legacy elements that conflict with inv-fields-block
                    if (el.id !== 'inv-fields-block') {
                      const t = el.text || '';
                      if (
                        (t.includes('[កាលបរិច្ឆេទ]') || t.includes('កាលបរិច្ឆេទ')) &&
                        (t.includes('[ទីកន្លែង]') || t.includes('ទីកន្លែង') || t.includes('[គោរពជូន]') || t.includes('គោរពជូន'))
                      ) {
                        return false;
                      }
                      if (t.includes('[ប្រធានបទប្រជុំ') || t.includes('[អ្នកចូលរួម')) {
                        return false;
                      }
                    }
                    return true;
                  })
                : initialTemplates.invitation.elements
          }
        };
      } catch (e) {
        console.error('Error loading templates from storage:', e);
      }
    }
    return initialTemplates;
  });

  const [subjectConfig, setSubjectConfig] = useState(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_subjectConfig`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Auto-migrate if stored templates don't contain the updated 20 subjects (like ពិជគណិត)
        const hasUpdatedSubjects = Array.isArray(parsed.templates) && parsed.templates.some((t) => t.name === 'ពិជគណិត');
        
        // Auto-migrate each classCustomization to ensure all classes have the 20 subjects
        const nextCustom = {};
        if (parsed.classCustomizations && typeof parsed.classCustomizations === 'object') {
          Object.keys(parsed.classCustomizations).forEach((cId) => {
            const custom = parsed.classCustomizations[cId];
            if (custom) {
              const customHasUpdated = Array.isArray(custom.templates) && custom.templates.some((t) => t.name === 'ពិជគណិត');
              nextCustom[cId] = {
                ...custom,
                templates: customHasUpdated ? custom.templates : initialSubjectTemplates.map((s) => ({ ...s }))
              };
            }
          });
        }

        return ensureCalligraphyInConfig({
          templates: hasUpdatedSubjects ? parsed.templates : initialSubjectTemplates,
          additionalSubjects: Array.isArray(parsed.additionalSubjects) ? parsed.additionalSubjects : initialAdditionalSubjects,
          rubricTable: isAverageRubricValid(parsed.rubricTable)
            ? parsed.rubricTable
            : initialRubricTable,
          classCustomizations: nextCustom,
          plpScoreMappings: parsed.plpScoreMappings && typeof parsed.plpScoreMappings === 'object' ? parsed.plpScoreMappings : {}
        });
      } catch (e) {
        console.error('Error loading subjectConfig from localStorage:', e);
      }
    }
    return {
      templates: initialSubjectTemplates,
      additionalSubjects: initialAdditionalSubjects,
      rubricTable: initialRubricTable,
      classCustomizations: {},
      plpScoreMappings: {}
    };
  });

  // UI States
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const tabParam = urlParams.get('tab');
      if (tabParam) return tabParam;
      const hash = window.location.hash.replace('#', '');
      if (hash) return hash;
    } catch {}
    return 'dashboard';
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [positionFilter, setPositionFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'grid'

  // Global shared class & month filter for Grading & all Reports
  const KHMER_MONTHS_LIST = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];
  const [sharedClassId, setSharedClassId] = useState(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_shared_class_id`);
      if (saved) return saved;
    } catch {}
    return '';
  });
  const [sharedMonth, setSharedMonth] = useState(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_shared_month`);
      if (saved && KHMER_MONTHS_LIST.includes(saved)) return saved;
    } catch {}
    return KHMER_MONTHS_LIST[new Date().getMonth()] || 'មករា';
  });

  useEffect(() => {
    if (sharedClassId) {
      localStorage.setItem(`${STORAGE_KEY}_shared_class_id`, sharedClassId);
    }
  }, [sharedClassId]);

  useEffect(() => {
    if (sharedMonth) {
      localStorage.setItem(`${STORAGE_KEY}_shared_month`, sharedMonth);
    }
  }, [sharedMonth]);
  const [toasts, setToasts] = useState([]);
  const [activeReportType, setActiveReportType] = useState(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const repParam = urlParams.get('report');
      if (repParam) return repParam;
    } catch {}
    return 'honors';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Authentication state (persisted in localStorage)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_current_user`);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const loginWithCredentials = (usernameInput, passwordInput) => {
    const u = String(usernameInput || '').trim();
    const p = String(passwordInput || '');
    if (!u || !p) {
      return { success: false, error: 'សូមបញ្ចូលឈ្មោះគណនី និងពាក្យសម្ងាត់!' };
    }

    // 1. Check staff accounts created in StaffManagement
    const matchedStaff = (staffList || []).find(
      (st) =>
        st.username &&
        st.username.trim().toLowerCase() === u.toLowerCase() &&
        st.password === p
    );

    if (matchedStaff) {
      if (matchedStaff.status === 'inactive') {
        return { success: false, error: 'គណនីនេះត្រូវបានផ្អាកដំណើរការ!' };
      }
      const userObj = {
        id: matchedStaff.id,
        name: matchedStaff.nameKh,
        role: matchedStaff.position || 'គ្រូបង្រៀន',
        assignedClass: matchedStaff.assignedClass || '',
        username: matchedStaff.username,
        isAdmin:
          matchedStaff.position?.includes('នាយក') ||
          matchedStaff.position?.includes('អ្នកគ្រប់គ្រង')
      };
      setCurrentUser(userObj);
      setActiveTab('dashboard');
      localStorage.setItem(`${STORAGE_KEY}_current_user`, JSON.stringify(userObj));
      showToast(`សូមស្វាគមន៍ ${userObj.name}!`, 'success');
      return { success: true, user: userObj };
    }

    // 2. Built-in default Principal/Admin fallback
    if (u.toLowerCase() === 'admin' && p === 'admin123') {
      const adminObj = {
        id: 'ADMIN-001',
        name: schoolInfo?.principal || 'នាយកសាលា',
        role: schoolInfo?.principalTitle || 'នាយិកាសាលា',
        assignedClass: 'គ្រប់ថ្នាក់',
        username: 'admin',
        isAdmin: true
      };
      setCurrentUser(adminObj);
      setActiveTab('dashboard');
      localStorage.setItem(`${STORAGE_KEY}_current_user`, JSON.stringify(adminObj));
      showToast(`សូមស្វាគមន៍ ${adminObj.name}!`, 'success');
      return { success: true, user: adminObj };
    }

    return { success: false, error: 'ឈ្មោះគណនី ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ!' };
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem(`${STORAGE_KEY}_current_user`);
    showToast('បានចាកចេញពីប្រព័ន្ធ!', 'info');
  };

  const canUserAccessTab = (user, tabId) => {
    if (!user) return false;
    if (
      user.id === 'ADMIN-001' ||
      user.role === 'នាយកសាលា' ||
      user.role === 'នាយិកាសាលា'
    ) {
      return true;
    }
    const allowed = rolePermissions[user.role] || DEFAULT_ROLE_PERMISSIONS[user.role] || ['dashboard'];
    return allowed.includes(tabId);
  };

  const toggleRolePermission = (role, tabId) => {
    setRolePermissions((prev) => {
      const current = prev[role] || DEFAULT_ROLE_PERMISSIONS[role] || ['dashboard'];
      const exists = current.includes(tabId);
      const next = exists ? current.filter((id) => id !== tabId) : [...current, tabId];
      return { ...prev, [role]: next };
    });
  };

  const resetRolePermissions = () => {
    setRolePermissions(DEFAULT_ROLE_PERMISSIONS);
    showToast('បានកំណត់សិទ្ធិប្រើប្រាស់ដើមឡើងវិញ!', 'success');
  };

  const toggleMobileMenu = () => setMobileMenuOpen((prev) => !prev);
  const closeMobileMenu = () => setMobileMenuOpen(false);

  // System Theme State
  const [currentTheme, setCurrentTheme] = useState(() => {
    return localStorage.getItem(`${STORAGE_KEY}_theme`) || 'maroon';
  });

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_theme`, currentTheme);
    document.documentElement.setAttribute('data-theme', currentTheme);
  }, [currentTheme]);

  const isHydratingSupabaseRef = useRef(false);
  const supabaseReadyRef = useRef(false);
  const supabaseSyncTimersRef = useRef({});
  const pendingSyncValuesRef = useRef({});

  const flushSupabaseSync = useCallback(() => {
    if (!isSupabaseConfigured() || !supabaseReadyRef.current || isHydratingSupabaseRef.current) {
      return;
    }
    const pendingEntries = Object.entries(pendingSyncValuesRef.current);
    if (pendingEntries.length === 0) return;
    pendingSyncValuesRef.current = {};
    Object.keys(supabaseSyncTimersRef.current).forEach((k) => {
      clearTimeout(supabaseSyncTimersRef.current[k]);
      delete supabaseSyncTimersRef.current[k];
    });
    pendingEntries.forEach(([k, v]) => {
      saveAppDataKeyToSupabase(k, v);
    });
  }, []);

  useEffect(() => {
    const handleVisibilityOrHide = () => {
      if (document.visibilityState === 'hidden') {
        flushSupabaseSync();
      }
    };
    window.addEventListener('pagehide', flushSupabaseSync);
    document.addEventListener('visibilitychange', handleVisibilityOrHide);
    return () => {
      window.removeEventListener('pagehide', flushSupabaseSync);
      document.removeEventListener('visibilitychange', handleVisibilityOrHide);
    };
  }, [flushSupabaseSync]);

  const syncToSupabase = (key, value) => {
    if (!isSupabaseConfigured() || !supabaseReadyRef.current || isHydratingSupabaseRef.current) {
      return;
    }
    pendingSyncValuesRef.current[key] = value;
    if (supabaseSyncTimersRef.current[key]) {
      clearTimeout(supabaseSyncTimersRef.current[key]);
    }
    supabaseSyncTimersRef.current[key] = setTimeout(async () => {
      delete supabaseSyncTimersRef.current[key];
      const latestVal = pendingSyncValuesRef.current[key];
      delete pendingSyncValuesRef.current[key];
      const { error } = await saveAppDataKeyToSupabase(key, latestVal !== undefined ? latestVal : value);
      if (error) {
        showToast(`រក្សាទុកទិន្នន័យទៅ Database មិនបានសម្រេច (${error.message})`, 'error');
      }
    }, 250);
  };

  // Hydrate state from Supabase on mount (or seed Supabase if table is empty)
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let cancelled = false;

    const initSupabase = async () => {
      const remoteData = await fetchAppDataFromSupabase();
      if (cancelled || !remoteData) {
        supabaseReadyRef.current = true;
        return;
      }

      const remoteKeys = Object.keys(remoteData);
      if (remoteKeys.length > 0) {
        isHydratingSupabaseRef.current = true;
        if (remoteData.cleared === true) {
          localStorage.setItem(`${STORAGE_KEY}_cleared`, 'true');
        } else if (remoteData.cleared === false) {
          localStorage.removeItem(`${STORAGE_KEY}_cleared`);
        }
        if (remoteData.info) setSchoolInfo(remoteData.info);
        if (Array.isArray(remoteData.staff)) setStaffList(remoteData.staff);
        if (Array.isArray(remoteData.classes)) {
          setClassList(
            remoteData.classes.map((c) =>
              Array.isArray(c?.subjects)
                ? { ...c, subjects: ensureCalligraphySubject(c.subjects) }
                : c
            )
          );
        }
        if (Array.isArray(remoteData.students)) setStudentList(remoteData.students);
        if (Array.isArray(remoteData.announcements)) setAnnouncements(remoteData.announcements);
        if (remoteData.attendance) setAttendanceRecords(remoteData.attendance);
        if (remoteData.timetable) setTimetable(remoteData.timetable);
        if (Array.isArray(remoteData.meetings)) setMeetings(remoteData.meetings);
        if (Array.isArray(remoteData.school_committee)) setSchoolCommittee(remoteData.school_committee);
        if (Array.isArray(remoteData.fundraising)) setFundraisingProjects(remoteData.fundraising);
        if (Array.isArray(remoteData.leave_requests)) setLeaveRequests(remoteData.leave_requests);
        if (Array.isArray(remoteData.scheduled_announcements)) {
          setScheduledAnnouncements(remoteData.scheduled_announcements);
        }
        if (remoteData.role_permissions && typeof remoteData.role_permissions === 'object') {
          setRolePermissions(mergeRolePermissionsWithDefaults(remoteData.role_permissions, 'remote'));
        }
        if (remoteData.templates) setTemplates(remoteData.templates);
        if (remoteData.subjectConfig) {
          setSubjectConfig(ensureCalligraphyInConfig(remoteData.subjectConfig));
        }
        if (typeof remoteData.theme === 'string') setCurrentTheme(remoteData.theme);
        setTimeout(() => {
          isHydratingSupabaseRef.current = false;
          supabaseReadyRef.current = true;
        }, 100);
      } else {
        // First-time setup: seed Supabase with current local data
        supabaseReadyRef.current = true;
        const initialEntries = [
          ['info', schoolInfo],
          ['staff', staffList],
          ['classes', classList],
          ['students', studentList],
          ['announcements', announcements],
          ['attendance', attendanceRecords],
          ['timetable', timetable],
          ['meetings', meetings],
          ['school_committee', schoolCommittee],
          ['fundraising', fundraisingProjects],
          ['leave_requests', leaveRequests],
          ['scheduled_announcements', scheduledAnnouncements],
          ['role_permissions', rolePermissions],
          ['templates', templates],
          ['subjectConfig', subjectConfig],
          ['theme', currentTheme]
        ];
        await Promise.all(initialEntries.map(([k, v]) => saveAppDataKeyToSupabase(k, v)));
      }
    };

    initSupabase();
    return () => {
      cancelled = true;
    };
  }, []);

  const changeTheme = (themeId) => {
    setCurrentTheme(themeId);
    localStorage.setItem(`${STORAGE_KEY}_theme`, themeId);
    syncToSupabase('theme', themeId);
    document.documentElement.setAttribute('data-theme', themeId);
    const themeObj = SYSTEM_THEMES.find((t) => t.id === themeId);
    showToast(`បានប្តូរពណ៌ Theme ទៅជា «${themeObj?.nameKh || themeId}» ដោយជោគជ័យ!`, 'success');
  };

  // Save to localStorage & Supabase on change
  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_info`, JSON.stringify(schoolInfo));
    syncToSupabase('info', schoolInfo);
  }, [schoolInfo]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_staff`, JSON.stringify(staffList));
    syncToSupabase('staff', staffList);
  }, [staffList]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_classes`, JSON.stringify(classList));
    syncToSupabase('classes', classList);
  }, [classList]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_students`, JSON.stringify(studentList));
    syncToSupabase('students', studentList);
  }, [studentList]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_announcements`, JSON.stringify(announcements));
    syncToSupabase('announcements', announcements);
  }, [announcements]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_scheduled_announcements`, JSON.stringify(scheduledAnnouncements));
    syncToSupabase('scheduled_announcements', scheduledAnnouncements);
  }, [scheduledAnnouncements]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_attendance`, JSON.stringify(attendanceRecords));
    syncToSupabase('attendance', attendanceRecords);
  }, [attendanceRecords]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_timetable`, JSON.stringify(timetable));
    syncToSupabase('timetable', timetable);
  }, [timetable]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_meetings`, JSON.stringify(meetings));
    syncToSupabase('meetings', meetings);
  }, [meetings]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_school_committee`, JSON.stringify(schoolCommittee));
    syncToSupabase('school_committee', schoolCommittee);
  }, [schoolCommittee]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_fundraising`, JSON.stringify(fundraisingProjects));
    syncToSupabase('fundraising', fundraisingProjects);
  }, [fundraisingProjects]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_leave_requests`, JSON.stringify(leaveRequests));
    syncToSupabase('leave_requests', leaveRequests);
  }, [leaveRequests]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_role_permissions`, JSON.stringify(rolePermissions));
    syncToSupabase('role_permissions', rolePermissions);
  }, [rolePermissions]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_templates`, JSON.stringify(templates));
    syncToSupabase('templates', templates);
  }, [templates]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_subjectConfig`, JSON.stringify(subjectConfig));
    syncToSupabase('subjectConfig', subjectConfig);
  }, [subjectConfig]);

  // Auto-sync outdated classes and subject config to the 20 new subjects on mount
  useEffect(() => {
    const hasOutdatedClasses = classList.some((c) => c.subjects && !c.subjects.some((s) => s.name === 'ពិជគណិត'));
    const hasOutdatedCustom = Object.values(subjectConfig.classCustomizations || {}).some(
      (custom) => custom.templates && !custom.templates.some((s) => s.name === 'ពិជគណិត')
    );
    const hasOutdatedTemplates = !subjectConfig.templates || !subjectConfig.templates.some((s) => s.name === 'ពិជគណិត');

    if (hasOutdatedClasses || hasOutdatedCustom || hasOutdatedTemplates) {
      const updatedClasses = classList.map((cls) => ({
        ...cls,
        subjects: initialSubjectTemplates.map((s) => ({ ...s }))
      }));
      setClassList(updatedClasses);
      localStorage.setItem(`${STORAGE_KEY}_classes`, JSON.stringify(updatedClasses));

      const nextCustom = {};
      updatedClasses.forEach((cls) => {
        nextCustom[cls.id] = {
          templates: initialSubjectTemplates.map((s) => ({ ...s })),
          additionalSubjects: initialAdditionalSubjects.map((s) => ({ ...s })),
          updatedAt: new Date().toISOString()
        };
      });

      const newConfig = {
        ...subjectConfig,
        templates: initialSubjectTemplates.map((s) => ({ ...s })),
        classCustomizations: nextCustom
      };
      setSubjectConfig(newConfig);
      localStorage.setItem(`${STORAGE_KEY}_subjectConfig`, JSON.stringify(newConfig));
    }
  }, []);

  // Subject Configuration Handlers
  const updateSubjectConfig = (newConfig) => {
    setSubjectConfig((prev) => ({
      ...prev,
      ...newConfig
    }));
    showToast('បានរក្សាទុកការកំណត់មុខវិជ្ជាដោយជោគជ័យ!', 'success');
  };

  const toggleSubjectTemplate = (subjectId, classId = null) => {
    setSubjectConfig((prev) => {
      if (classId) {
        const custom = prev.classCustomizations[classId] || {};
        const classTemplates = custom.templates || prev.templates;
        const updated = classTemplates.map((s) => (s.id === subjectId ? { ...s, isSelected: !s.isSelected } : s));
        return {
          ...prev,
          classCustomizations: {
            ...prev.classCustomizations,
            [classId]: {
              ...custom,
              templates: updated
            }
          }
        };
      }
      return {
        ...prev,
        templates: prev.templates.map((s) => (s.id === subjectId ? { ...s, isSelected: !s.isSelected } : s))
      };
    });
  };

  const updateSubjectTemplate = (subjectId, updatedFields, classId = null) => {
    setSubjectConfig((prev) => {
      if (classId) {
        const custom = prev.classCustomizations[classId] || {};
        const classTemplates = custom.templates || prev.templates;
        const updated = classTemplates.map((s) => (s.id === subjectId ? { ...s, ...updatedFields } : s));
        return {
          ...prev,
          classCustomizations: {
            ...prev.classCustomizations,
            [classId]: {
              ...custom,
              templates: updated
            }
          }
        };
      }
      return {
        ...prev,
        templates: prev.templates.map((s) => (s.id === subjectId ? { ...s, ...updatedFields } : s))
      };
    });
  };

  const setAllSubjectTemplatesSelected = (isSelected, classId = null) => {
    setSubjectConfig((prev) => {
      if (classId) {
        const custom = prev.classCustomizations[classId] || {};
        const classTemplates = custom.templates || prev.templates;
        const updated = classTemplates.map((s) => ({ ...s, isSelected }));
        return {
          ...prev,
          classCustomizations: {
            ...prev.classCustomizations,
            [classId]: {
              ...custom,
              templates: updated
            }
          }
        };
      }
      return {
        ...prev,
        templates: prev.templates.map((s) => ({ ...s, isSelected }))
      };
    });
  };

  const addAdditionalSubject = (newSubject) => {
    const item = {
      ...newSubject,
      id: newSubject.id || `add-subj-${Date.now()}`
    };
    setSubjectConfig((prev) => ({
      ...prev,
      additionalSubjects: [...prev.additionalSubjects, item]
    }));
    showToast(`បានបន្ថែមមុខវិជ្ជា «${item.name}» ដោយជោគជ័យ!`, 'success');
  };

  const updateAdditionalSubject = (subjectId, updatedFields) => {
    setSubjectConfig((prev) => ({
      ...prev,
      additionalSubjects: prev.additionalSubjects.map((s) => (s.id === subjectId ? { ...s, ...updatedFields } : s))
    }));
    showToast('បានកែប្រែព័ត៌មានមុខវិជ្ជាបន្ថែមជោគជ័យ!', 'success');
  };

  const deleteAdditionalSubject = (subjectId) => {
    setSubjectConfig((prev) => ({
      ...prev,
      additionalSubjects: prev.additionalSubjects.filter((s) => s.id !== subjectId)
    }));
    showToast('បានលុបមុខវិជ្ជាបន្ថែម!', 'info');
  };

  const toggleAdditionalSubject = (subjectId) => {
    setSubjectConfig((prev) => ({
      ...prev,
      additionalSubjects: prev.additionalSubjects.map((s) => (s.id === subjectId ? { ...s, isSelected: !s.isSelected } : s))
    }));
  };

  const updateRubricTable = (newRubricTable) => {
    setSubjectConfig((prev) => ({
      ...prev,
      rubricTable: newRubricTable
    }));
    showToast('បានរក្សាទុកតារាងសន្ទស្សន៍ពិន្ទុដោយជោគជ័យ!', 'success');
  };

  const resetSubjectConfigToDefault = (classId = null) => {
    if (classId) {
      setSubjectConfig((prev) => {
        const nextCustom = { ...prev.classCustomizations };
        delete nextCustom[classId];
        return {
          ...prev,
          classCustomizations: nextCustom
        };
      });
      showToast('បានកំណត់មុខវិជ្ជាថ្នាក់នេះមកតាមពុម្ពដើមវិញ!', 'info');
    } else {
      setSubjectConfig({
        templates: initialSubjectTemplates,
        additionalSubjects: initialAdditionalSubjects,
        rubricTable: initialRubricTable,
        classCustomizations: {},
        plpScoreMappings: {}
      });
      showToast('បានកំណត់ពុម្ពមុខវិជ្ជា និងសន្ទស្សន៍ដើមឡើងវិញ!', 'info');
    }
  };

  const savePlpScoreMapping = (classId, mappingEntries = {}) => {
    const profileKey = classId || 'default';
    setSubjectConfig((prev) => {
      const existingAll =
        prev?.plpScoreMappings && typeof prev.plpScoreMappings === 'object'
          ? prev.plpScoreMappings
          : {};
      return {
        ...prev,
        plpScoreMappings: {
          ...existingAll,
          [profileKey]: {
            ...(existingAll[profileKey] || {}),
            ...mappingEntries
          }
        }
      };
    });
  };

  const resetPlpScoreMapping = (classId = null) => {
    setSubjectConfig((prev) => {
      const existingAll =
        prev?.plpScoreMappings && typeof prev.plpScoreMappings === 'object'
          ? { ...prev.plpScoreMappings }
          : {};
      if (classId) {
        delete existingAll[classId];
      } else {
        Object.keys(existingAll).forEach((k) => delete existingAll[k]);
      }
      return {
        ...prev,
        plpScoreMappings: existingAll
      };
    });
    showToast('បានលុបគំរូផ្គូផ្គងមុខវិជ្ជា PLP ចាស់រួចរាល់!', 'info');
  };

  const syncAllClassesToDefaultSubjects = () => {
    // 1. Update classList so every class has the 20 new subjects
    const updatedClasses = classList.map((cls) => ({
      ...cls,
      subjects: initialSubjectTemplates.map((s) => ({ ...s }))
    }));
    setClassList(updatedClasses);
    localStorage.setItem(`${STORAGE_KEY}_classes`, JSON.stringify(updatedClasses));

    // 2. Update subjectConfig classCustomizations for all classes
    const nextCustom = {};
    updatedClasses.forEach((cls) => {
      nextCustom[cls.id] = {
        templates: initialSubjectTemplates.map((s) => ({ ...s })),
        additionalSubjects: initialAdditionalSubjects.map((s) => ({ ...s })),
        updatedAt: new Date().toISOString()
      };
    });

    const newConfig = {
      ...subjectConfig,
      templates: initialSubjectTemplates.map((s) => ({ ...s })),
      classCustomizations: nextCustom
    };
    setSubjectConfig(newConfig);
    localStorage.setItem(`${STORAGE_KEY}_subjectConfig`, JSON.stringify(newConfig));

    showToast('បានកំណត់មុខវិជ្ជាស្តង់ដារថ្មីទាំង ២០ មុខ ទៅគ្រប់ថ្នាក់ទាំងអស់ដោយជោគជ័យ!', 'success');
  };

  // Template handler
  const saveTemplate = (type, data) => {
    setTemplates((prev) => ({
      ...prev,
      [type]: {
        ...(prev[type] || {}),
        ...data
      }
    }));
    showToast('បានរក្សាទុកទម្រង់គំរូដោយជោគជ័យ! ទម្រង់នេះនឹងត្រូវយកទៅប្រើជាមួយទិន្នន័យសិស្សពិតៗ!', 'success');
  };

  // Toast notification helper
  const showToast = (message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Staff handlers
  const addStaff = (staffMember) => {
    const newStaff = {
      ...staffMember,
      id: staffMember.id || `DEMO-STF${String(staffList.length + 1).padStart(3, '0')}`,
      statusLabel: staffMember.status === 'active' ? 'កំពុងបម្រើការងារ' : 'ឈប់បម្រើការងារ'
    };
    setStaffList((prev) => [newStaff, ...prev]);
    showToast(`បានបញ្ចូលបុគ្គលិក "${newStaff.nameKh}" ដោយជោគជ័យ!`);
  };

  const updateStaff = (id, updatedFields) => {
    setStaffList((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              ...updatedFields,
              statusLabel:
                (updatedFields.status || s.status) === 'active'
                  ? 'កំពុងបម្រើការងារ'
                  : 'ឈប់បម្រើការងារ'
            }
          : s
      )
    );
    showToast('បានកែប្រែព័ត៌មានបុគ្គលិករួចរាល់!');
  };

  const deleteStaff = (id) => {
    const target = staffList.find((s) => s.id === id);
    setStaffList((prev) => prev.filter((s) => s.id !== id));
    showToast(`បានលុប "${target?.nameKh || id}" ចេញពីប្រព័ន្ធ!`, 'warning');
  };

  // Student handlers
  const addStudent = (student) => {
    const targetClass = classList.find((c) => c.id === student.classId);
    const newStudent = {
      ...student,
      id: student.id || `BT-2026-${String(studentList.length + 1).padStart(3, '0')}`,
      className: targetClass ? targetClass.name : student.className || 'មិនទាន់ចាត់ថ្នាក់',
      scores: student.scores || {}
    };
    setStudentList((prev) => [newStudent, ...prev]);
    showToast(`បានបញ្ចូលសិស្ស "${newStudent.nameKh}" ចូលក្នុងបញ្ជី!`);
  };

  const updateStudent = (id, updatedFields) => {
    setStudentList((prev) => {
      const target = prev.find((s) => s.id === id);
      const targetName = target?.nameKh?.trim();
      return prev.map((st) => {
        if (st.id === id) {
          const className = updatedFields.classId
            ? classList.find((c) => c.id === updatedFields.classId)?.name || st.className
            : st.className;
          return { ...st, ...updatedFields, className };
        }
        if (
          updatedFields.guardianPhone &&
          targetName &&
          st.nameKh &&
          st.nameKh.trim() === targetName
        ) {
          return { ...st, guardianPhone: updatedFields.guardianPhone, phone: updatedFields.guardianPhone };
        }
        return st;
      });
    });
    showToast('បានកែប្រែព័ត៌មានសិស្សដោយជោគជ័យ!');
  };

  const deleteStudent = (id) => {
    const target = studentList.find((st) => st.id === id);
    setStudentList((prev) => prev.filter((st) => st.id !== id));
    showToast(`បានលុបសិស្ស "${target?.nameKh || id}" ចេញ!`, 'warning');
  };

  const updateStudentScores = (id, newScores, periodOptions = {}) => {
    const { month, semester, year } = periodOptions || {};
    setStudentList((prev) =>
      prev.map((st) => {
        if (st.id !== id) return st;
        const nextMonthlyScores = month
          ? { ...(st.monthlyScores || {}), [month]: { ...(st.monthlyScores?.[month] || {}), ...newScores } }
          : st.monthlyScores;
        const nextSemesterScores = semester
          ? { ...(st.semesterScores || {}), [semester]: { ...(st.semesterScores?.[semester] || {}), ...newScores } }
          : st.semesterScores;
        const nextAnnualScores = year
          ? { ...(st.annualScores || {}), [year]: { ...(st.annualScores?.[year] || {}), ...newScores } }
          : st.annualScores;
        const hasPeriodScope = Boolean(month || semester || year);
        return {
          ...st,
          ...(!hasPeriodScope ? { scores: { ...st.scores, ...newScores } } : {}),
          ...(nextMonthlyScores ? { monthlyScores: nextMonthlyScores } : {}),
          ...(nextSemesterScores ? { semesterScores: nextSemesterScores } : {}),
          ...(nextAnnualScores ? { annualScores: nextAnnualScores } : {})
        };
      })
    );
    showToast(month ? `បានកត់ត្រាពិន្ទុប្រចាំខែ${month} ដោយជោគជ័យ!` : 'បានកត់ត្រាពិន្ទុដោយជោគជ័យ!');
  };

  const updateStudentScoresBatch = (scorePatchesByStudentId = {}, periodOptions = {}) => {
    const { month, semester, year, replaceMonth = false } = periodOptions || {};
    const targetIds = Object.keys(scorePatchesByStudentId || {});
    if (targetIds.length === 0) return 0;

    // Compute updated count synchronously so callers don't read 0 before React flushes the updater
    const updatedCount = studentList.reduce((acc, st) => {
      const patch = scorePatchesByStudentId[st.id];
      return patch && typeof patch === 'object' ? acc + 1 : acc;
    }, 0);

    setStudentList((prev) =>
      prev.map((st) => {
        const patch = scorePatchesByStudentId[st.id];
        if (!patch || typeof patch !== 'object') return st;
        const nextMonthlyScores = month
          ? {
              ...(st.monthlyScores || {}),
              [month]: replaceMonth
                ? { ...patch }
                : { ...(st.monthlyScores?.[month] || {}), ...patch }
            }
          : st.monthlyScores;
        const nextSemesterScores = semester
          ? {
              ...(st.semesterScores || {}),
              [semester]: replaceMonth
                ? { ...patch }
                : { ...(st.semesterScores?.[semester] || {}), ...patch }
            }
          : st.semesterScores;
        const nextAnnualScores = year
          ? {
              ...(st.annualScores || {}),
              [year]: replaceMonth
                ? { ...patch }
                : { ...(st.annualScores?.[year] || {}), ...patch }
            }
          : st.annualScores;
        const hasPeriodScope = Boolean(month || semester || year);
        return {
          ...st,
          ...(!hasPeriodScope ? { scores: { ...(st.scores || {}), ...patch } } : (replaceMonth ? { scores: {} } : {})),
          ...(nextMonthlyScores ? { monthlyScores: nextMonthlyScores } : {}),
          ...(nextSemesterScores ? { semesterScores: nextSemesterScores } : {}),
          ...(nextAnnualScores ? { annualScores: nextAnnualScores } : {})
        };
      })
    );
    return updatedCount;
  };

  const clearClassMonthScores = (targetClassId, month) => {
    if (!month) return 0;
    const targetCls = classList.find((c) => c.id === targetClassId);
    let clearedCount = 0;
    setStudentList((prev) =>
      prev.map((st) => {
        const matchesClass =
          !targetClassId ||
          targetClassId === 'all' ||
          st.classId === targetClassId ||
          (targetCls && st.className === targetCls.name);
        if (!matchesClass) return st;
        clearedCount += 1;
        const nextMonthlyScores = { ...(st.monthlyScores || {}), [month]: {} };
        return {
          ...st,
          scores: {},
          monthlyScores: nextMonthlyScores
        };
      })
    );
    showToast(`បានសម្អាតពិន្ទុចាស់ទាំងអស់ក្នុងខែ${month} រួចរាល់!`, 'success');
    return clearedCount;
  };

  const importStudentsBatch = (importedStudents, options = { mode: 'append', targetClassId: null }) => {
    if (!importedStudents || importedStudents.length === 0) return 0;

    const targetClass = classList.find((c) => c.id === options.targetClassId);
    const targetClassName = targetClass ? targetClass.name : (options.targetClassName || 'មិនទាន់ចាត់ថ្នាក់');

    // Duplicate check: Check Name, Gender, and DOB against ALL existing students in the school
    let finalStudentsToImport = importedStudents;
    if (options.mode !== 'replace_class') {
      const allSchoolStudents = studentList;
      const cleanText = (str) =>
        String(str || '')
          .replace(/[\u200B-\u200D\uFEFF]/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();
      const cleanGender = (g) => {
        const s = cleanText(g);
        if (s.includes('ស្រី') || s === 'f' || s === 'female') return 'ស្រី';
        if (s.includes('ប្រុស') || s === 'm' || s === 'male') return 'ប្រុស';
        return s;
      };
      const cleanDob = (d) => {
        if (!d) return '';
        const s = cleanText(d);
        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
        const parts = s.split(/[/.-]/);
        if (parts.length === 3) {
          if (parts[0].length === 4) return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
          if (parts[2].length === 4) return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
        return s;
      };

      finalStudentsToImport = importedStudents.filter((st) => {
        const isDup = allSchoolStudents.some((ex) => {
          return (
            cleanText(ex.nameKh) === cleanText(st.nameKh) &&
            cleanGender(ex.gender) === cleanGender(st.gender) &&
            cleanDob(ex.dob) === cleanDob(st.dob)
          );
        });
        return !isDup;
      });

      const skippedCount = importedStudents.length - finalStudentsToImport.length;
      if (finalStudentsToImport.length === 0) {
        showToast('សិស្សដែលបានជ្រើសរើសមានក្នុងសាលានេះរួចហើយ មិនអនុញ្ញាតឱ្យបញ្ចូលស្ទួនឡើយ!', 'warning');
        return 0;
      }
      if (skippedCount > 0) {
        showToast(`បានរំលងសិស្សស្ទួនចំនួន ${skippedCount} នាក់ (ឈ្មោះ ភេទ និងថ្ងៃកំណើតមានក្នុងសាលារួចហើយ)`, 'warning');
      }
    }

    let maxIdNum = 0;
    studentList.forEach((s) => {
      const match = s.id?.match(/BT-\d{4}-(\d+)/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxIdNum) maxIdNum = num;
      }
    });

    const newPreparedStudents = finalStudentsToImport.map((st, idx) => {
      const newNum = maxIdNum + idx + 1;
      const assignedClassId = options.targetClassId || st.classId || classList[0]?.id || 'CLS-G1A';
      const assignedClass = classList.find((c) => c.id === assignedClassId);

      return {
        id: st.id || `BT-2026-${String(newNum).padStart(3, '0')}`,
        nameKh: st.nameKh?.trim() || '',
        nameEn: st.nameEn?.trim() || '',
        gender: st.gender === 'ស្រី' ? 'ស្រី' : 'ប្រុស',
        dob: st.dob || '2019-01-01',
        pob: st.pob || '',
        classId: assignedClassId,
        className: assignedClass ? assignedClass.name : targetClassName,
        fatherName: st.fatherName || '',
        fatherJob: st.fatherJob || 'កសិករ',
        motherName: st.motherName || '',
        motherJob: st.motherJob || 'មេផ្ទះ',
        guardianPhone: st.guardianPhone || '',
        village: st.village || st.address || 'ភូមិបុស្សធំ',
        ethnicity: st.ethnicity || 'ខ្មែរ',
        disability: st.disability || 'មិនមានពិការភាព',
        notes: st.notes || '',
        status: 'active',
        scores: st.scores || {}
      };
    });

    if (options.mode === 'replace_class' && options.targetClassId) {
      setStudentList((prev) => {
        const kept = prev.filter((s) => s.classId !== options.targetClassId);
        return [...newPreparedStudents, ...kept];
      });
    } else {
      setStudentList((prev) => [...newPreparedStudents, ...prev]);
    }

    // Automatically synchronize studentCount & femaleCount for classes
    if (options.targetClassId) {
      setClassList((prev) =>
        prev.map((c) => {
          if (c.id === options.targetClassId) {
            const finalStudentsInClass =
              options.mode === 'replace_class'
                ? newPreparedStudents
                : [...studentList.filter((s) => s.classId === c.id), ...newPreparedStudents];
            const females = finalStudentsInClass.filter((s) => s.gender === 'ស្រី').length;
            return {
              ...c,
              studentCount: finalStudentsInClass.length,
              femaleCount: females
            };
          }
          return c;
        })
      );
    }

    showToast(`បាននាំចូលសិស្សចំនួន ${newPreparedStudents.length} នាក់ ទៅក្នុង${targetClassName} ដោយជោគជ័យ!`, 'success');
    return newPreparedStudents.length;
  };

  // Class handlers
  const addClass = (newClass) => {
    setClassList((prev) => [...prev, newClass]);
    showToast(`បានបង្កើត "${newClass.name}" ដោយជោគជ័យ!`);
  };

  const updateClass = (id, updatedFields) => {
    setClassList((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updatedFields } : c))
    );
    showToast('បានកែប្រែព័ត៌មានថ្នាក់រៀន!');
  };

  const deleteClass = (id) => {
    setClassList((prev) => prev.filter((c) => c.id !== id));
    showToast('បានលុបថ្នាក់រៀន!', 'warning');
  };

  // Attendance handlers
  const markAttendance = (dateStr, classId, studentId, status) => {
    const key = `${dateStr}_${classId}`;
    setAttendanceRecords((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || {}),
        [studentId]: status
      }
    }));
  };

  const markAllPresent = (dateStr, classId, studentIds) => {
    const key = `${dateStr}_${classId}`;
    const updated = { ...(attendanceRecords[key] || {}) };
    studentIds.forEach((id) => {
      updated[id] = 'present';
    });
    setAttendanceRecords((prev) => ({
      ...prev,
      [key]: updated
    }));
    showToast('បានកត់ត្រាវត្តមានសិស្សទាំងអស់!');
  };

  const importAttendanceBatch = (recordsPatch = {}) => {
    setAttendanceRecords((prev) => {
      const next = { ...prev };
      Object.entries(recordsPatch).forEach(([key, studentStatuses]) => {
        next[key] = {
          ...(next[key] || {}),
          ...studentStatuses
        };
      });
      return next;
    });
  };

  // Announcements handlers
  const addAnnouncement = async (item) => {
    const newItem = {
      ...item,
      id: `ANN-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      seenBy: []
    };
    setAnnouncements((prev) => [newItem, ...prev]);
    showToast('បានផ្សាយដំណឹងថ្មី!');

    const targetMode = item?.telegramTargetMode || 'group'; // 'group' | 'individual' | 'both' | 'selected' | 'none'
    if (
      targetMode !== 'none' &&
      schoolInfo?.telegramEnabled &&
      schoolInfo?.telegramBotToken
    ) {
      const messages = [];

      if ((targetMode === 'group' || targetMode === 'both') && schoolInfo?.telegramChatId) {
        const tgRes = await sendTelegramAnnouncement({
          botToken: schoolInfo.telegramBotToken,
          chatId: schoolInfo.telegramChatId,
          title: newItem.title,
          category: newItem.category,
          content: newItem.content,
          author: newItem.author,
          schoolName: schoolInfo.nameKh,
          date: newItem.date
        });
        if (tgRes.ok) {
          messages.push('Group Telegram សាលា');
        } else {
          showToast(`មិនអាចផ្ញើចូល Group Telegram បានទេ៖ ${tgRes.error}`, 'warning');
        }
      }

      if (targetMode === 'individual' || targetMode === 'both' || targetMode === 'selected') {
        const targetStaff =
          targetMode === 'selected' && Array.isArray(item?.selectedStaffIds)
            ? staffList.filter((s) => item.selectedStaffIds.includes(s.id))
            : staffList;

        const dmRes = await sendTelegramToStaffList({
          botToken: schoolInfo.telegramBotToken,
          staffList: targetStaff,
          title: newItem.title,
          category: newItem.category,
          content: newItem.content,
          author: newItem.author,
          schoolName: schoolInfo.nameKh,
          date: newItem.date
        });
        if (dmRes.sentCount > 0) {
          messages.push(`បុគ្គលិក ${dmRes.sentCount} នាក់`);
        } else if (dmRes.totalTargets === 0 && (targetMode === 'individual' || targetMode === 'selected')) {
          showToast('មិនទាន់មានបុគ្គលិកណាបញ្ចូល Telegram Chat ID នៅឡើយទេ!', 'warning');
        }
      }

      if (messages.length > 0) {
        showToast(`បានផ្ញើសេចក្តីជូនដំណឹងទៅ ${messages.join(' និង ')} រួចរាល់!`, 'success');
      }
    }
  };

  const deleteAnnouncement = (id) => {
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    showToast('បានលុបសេចក្តីជូនដំណឹង!', 'warning');
  };

  const markAnnouncementSeen = (announcementId) => {
    if (!currentUser) return;
    setAnnouncements((prev) =>
      prev.map((ann) => {
        if (ann.id !== announcementId) return ann;
        const seenList = Array.isArray(ann.seenBy) ? ann.seenBy : [];
        if (seenList.some((entry) => entry.userId === currentUser.id)) {
          return ann;
        }
        return {
          ...ann,
          seenBy: [
            ...seenList,
            {
              userId: currentUser.id,
              name: currentUser.name,
              role: currentUser.role,
              seenAt: new Date().toISOString()
            }
          ]
        };
      })
    );
    showToast('បានបញ្ជាក់ថា «បានឃើញ» សេចក្តីជូនដំណឹងរួចរាល់!', 'success');
  };

  const unreadAnnouncementsCount = currentUser
    ? announcements.filter(
        (ann) => !(Array.isArray(ann.seenBy) && ann.seenBy.some((e) => e.userId === currentUser.id))
      ).length
    : 0;

  const toMinutes = (hhmm) => {
    const [h, m] = String(hhmm || '00:00').split(':').map((n) => parseInt(n, 10));
    return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
  };

  const getLocalTodayStr = (d = new Date()) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  // Scheduled & Daily Recurring Announcements
  const addScheduledAnnouncement = (item) => {
    const now = new Date();
    const todayStr = getLocalTodayStr(now);
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const targetMinutes = toMinutes(item.sendTime);
    // If creating a daily schedule whose time for today has already passed,
    // mark today as already sent so it starts tomorrow at the exact scheduled time.
    const initialSentDates =
      item.scheduleType === 'daily' && nowMinutes > targetMinutes
        ? [todayStr]
        : [];

    const newItem = {
      ...item,
      id: `SCH-${Date.now()}`,
      enabled: true,
      status: 'pending',
      sentDates: initialSentDates,
      createdAt: new Date().toISOString()
    };
    setScheduledAnnouncements((prev) => [newItem, ...prev]);
    showToast(
      newItem.scheduleType === 'daily'
        ? `បានកំណត់សារជូនដំណឹងប្រចាំថ្ងៃម៉ោង ${newItem.sendTime} រួចរាល់!`
        : `បានកំណត់ពេលផ្ញើសារថ្ងៃ ${newItem.sendDate} ម៉ោង ${newItem.sendTime} រួចរាល់!`,
      'success'
    );
  };

  const updateScheduledAnnouncement = (id, updates) => {
    setScheduledAnnouncements((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
  };

  const deleteScheduledAnnouncement = (id) => {
    setScheduledAnnouncements((prev) => prev.filter((s) => s.id !== id));
    showToast('បានលុបកាលវិភាគផ្ញើសារ!', 'info');
  };

  // Auto-dispatch scheduled & daily announcements every 20 seconds
  const scheduledAnnouncementsRef = useRef(scheduledAnnouncements);
  scheduledAnnouncementsRef.current = scheduledAnnouncements;

  useEffect(() => {
    const checkAndDispatchSchedules = () => {
      if (isSupabaseConfigured() && !supabaseReadyRef.current) return;
      const list = scheduledAnnouncementsRef.current || [];
      if (list.length === 0) return;

      const now = new Date();
      const todayStr = getLocalTodayStr(now);
      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const dayOfWeek = now.getDay(); // 0 = Sunday

      const dueItems = [];
      const updatedList = list.map((item) => {
        if (item.enabled === false) return item;
        const targetMinutes = toMinutes(item.sendTime);
        const diffMinutes = nowMinutes - targetMinutes;
        const isWithinExactWindow = diffMinutes >= 0 && diffMinutes <= 2;
        const dedupKey = `${STORAGE_KEY}_sch_sent_${item.id}_${todayStr}`;

        if (item.scheduleType === 'once') {
          if (item.status === 'sent' || item.status === 'expired') return item;
          if (todayStr === item.sendDate && isWithinExactWindow) {
            if (localStorage.getItem(dedupKey) === '1') {
              return { ...item, status: 'sent', lastSentDate: todayStr };
            }
            localStorage.setItem(dedupKey, '1');
            dueItems.push(item);
            return { ...item, status: 'sent', lastSentDate: todayStr };
          }
          if (
            (item.sendDate && todayStr > item.sendDate) ||
            (todayStr === item.sendDate && diffMinutes > 2)
          ) {
            return { ...item, status: 'expired' };
          }
        } else if (item.scheduleType === 'daily') {
          if (item.weekdaysOnly && dayOfWeek === 0) return item;
          const sentDates = Array.isArray(item.sentDates) ? item.sentDates : [];
          if (sentDates.includes(todayStr)) return item;
          if (isWithinExactWindow) {
            if (localStorage.getItem(dedupKey) === '1') {
              return {
                ...item,
                sentDates: [...sentDates.slice(-13), todayStr],
                lastSentDate: todayStr
              };
            }
            localStorage.setItem(dedupKey, '1');
            dueItems.push(item);
            return {
              ...item,
              sentDates: [...sentDates.slice(-13), todayStr],
              lastSentDate: todayStr
            };
          }
        }
        return item;
      });

      if (dueItems.length > 0) {
        setScheduledAnnouncements(updatedList);
        dueItems.forEach((item) => {
          addAnnouncement({
            title: item.title,
            category: item.category || 'រំលឹកប្រចាំថ្ងៃ',
            content: item.content,
            author: item.author || schoolInfo?.principal || 'នាយិកាសាលា',
            pinned: Boolean(item.pinned),
            telegramTargetMode: item.telegramTargetMode || 'group',
            selectedStaffIds: item.selectedStaffIds || []
          });
        });
      }
    };

    const timer = setInterval(checkAndDispatchSchedules, 15000);
    return () => clearInterval(timer);
  }, [schoolInfo?.telegramEnabled, schoolInfo?.telegramBotToken, schoolInfo?.telegramChatId]);

  // Export / Import Backup Data
  const exportBackup = () => {
    const backupData = {
      schoolInfo,
      staffList,
      classList,
      studentList,
      announcements,
      attendanceRecords,
      timetable,
      subjectConfig,
      backupDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BosThom_Primary_SMS_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('បានទាញយកឯកសារបម្រុងទុក (Backup JSON) ដោយជោគជ័យ!');
  };

  const importBackup = (jsonData) => {
    try {
      const data = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
      if (data.schoolInfo) setSchoolInfo(data.schoolInfo);
      if (data.staffList) setStaffList(data.staffList);
      if (data.classList) setClassList(data.classList);
      if (data.studentList) setStudentList(data.studentList);
      if (data.announcements) setAnnouncements(data.announcements);
      if (data.attendanceRecords) setAttendanceRecords(data.attendanceRecords);
      if (data.timetable) setTimetable(data.timetable);
      if (data.subjectConfig) setSubjectConfig(ensureCalligraphyInConfig(data.subjectConfig));
      showToast('បានស្តារទិន្នន័យពីឯកសារបម្រុងទុកដោយជោគជ័យ!', 'success');
      return true;
    } catch (e) {
      showToast('ឯកសារមិនត្រឹមត្រូវ សូមពិនិត្យម្តងទៀត!', 'error');
      return false;
    }
  };

  const resetToDefault = () => {
    if (window.confirm('តើលោកនាយកពិតជាចង់កំណត់ទិន្នន័យគំរូដើមឡើងវិញមែនទេ?')) {
      localStorage.removeItem(`${STORAGE_KEY}_cleared`);
      if (isSupabaseConfigured()) {
        saveAppDataKeyToSupabase('cleared', false);
      }
      setSchoolInfo(initialSchoolInfo);
      setStaffList(initialStaffList);
      setClassList(initialClasses);
      setStudentList(initialStudents);
      setAnnouncements(initialAnnouncements);
      setAttendanceRecords({});
      setTimetable(initialTimetable);
      setSubjectConfig({
        templates: initialSubjectTemplates,
        additionalSubjects: initialAdditionalSubjects,
        rubricTable: initialRubricTable,
        classCustomizations: {}
      });
      showToast('បានកំណត់ទិន្នន័យដើមឡើងវិញរួចរាល់!');
    }
  };

  const clearAllDataForProduction = async () => {
    const confirmed = window.confirm(
      'តើលោកនាយកពិតជាចង់លុបទិន្នន័យចាស់ទាំងអស់ (សិស្ស គ្រូ ថ្នាក់រៀន វត្តមាន កិច្ចប្រជុំ សេចក្តីជូនដំណឹង) ដើម្បីចាប់ផ្តើមបង្កើតទិន្នន័យពិតមែនទេ?\n\nសកម្មភាពនេះមិនអាចត្រឡប់វិញបានទេ!'
    );
    if (!confirmed) return;

    localStorage.setItem(`${STORAGE_KEY}_cleared`, 'true');
    setStaffList([]);
    setClassList([]);
    setStudentList([]);
    setAttendanceRecords({});
    setAnnouncements([]);
    setMeetings([]);
    setSchoolCommittee([]);
    setFundraisingProjects([]);
    setLeaveRequests([]);
    setTimetable({});

    if (isSupabaseConfigured()) {
      await Promise.all([
        saveAppDataKeyToSupabase('cleared', true),
        saveAppDataKeyToSupabase('staff', []),
        saveAppDataKeyToSupabase('classes', []),
        saveAppDataKeyToSupabase('students', []),
        saveAppDataKeyToSupabase('attendance', {}),
        saveAppDataKeyToSupabase('announcements', []),
        saveAppDataKeyToSupabase('meetings', []),
        saveAppDataKeyToSupabase('school_committee', []),
        saveAppDataKeyToSupabase('fundraising', []),
        saveAppDataKeyToSupabase('leave_requests', []),
        saveAppDataKeyToSupabase('timetable', {})
      ]);
    }

    showToast('បានលុបទិន្នន័យចាស់ទាំងអស់រួចរាល់! លោកអ្នកអាចចាប់ផ្តើមបញ្ចូលទិន្នន័យពិតបានហើយ។', 'success');
  };

  // Restrict regular teachers (គ្រូបង្រៀន) to see ONLY their own class & students
  const normalizeClassKey = (str) =>
    String(str || '')
      .replace(/[\s()[\]"'«»\-_]+/g, '')
      .replace(/^ថ្នាក់ទី/, '')
      .replace(/1/g, '១')
      .replace(/2/g, '២')
      .replace(/3/g, '៣')
      .replace(/4/g, '៤')
      .replace(/5/g, '៥')
      .replace(/6/g, '៦')
      .toLowerCase();

  const normalizeTeacherName = (str) =>
    String(str || '')
      .replace(/^(លោកគ្រូ|អ្នកគ្រូ|លោកស្រី|លោក)\s*/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();

  const isTeacherScoped = Boolean(
    currentUser && !currentUser.isAdmin && currentUser.role === 'គ្រូបង្រៀន'
  );

  const scopedClassList = isTeacherScoped
    ? classList.filter((cls) => {
        const userNameNorm = normalizeTeacherName(currentUser.name);
        const homeroomNorm = normalizeTeacherName(cls.homeroomTeacher);
        const matchesTeacher = Boolean(userNameNorm && homeroomNorm && userNameNorm === homeroomNorm);
        const assignedNorm = normalizeClassKey(currentUser.assignedClass);
        const clsNameNorm = normalizeClassKey(cls.name);
        const matchesAssigned = Boolean(
          assignedNorm &&
            (cls.id === currentUser.assignedClass || (clsNameNorm && assignedNorm === clsNameNorm))
        );
        return matchesTeacher || matchesAssigned;
      })
    : classList;

  const scopedClassIds = new Set(scopedClassList.map((c) => c.id));
  const scopedClassNames = new Set(scopedClassList.map((c) => normalizeClassKey(c.name)));

  const scopedStudentList = isTeacherScoped
    ? studentList.filter(
        (st) => scopedClassIds.has(st.classId) || scopedClassNames.has(normalizeClassKey(st.className))
      )
    : studentList;

  return (
    <SchoolContext.Provider
      value={{
        schoolInfo,
        setSchoolInfo,
        staffList,
        addStaff,
        updateStaff,
        deleteStaff,
        classList: scopedClassList,
        isTeacherScoped,
        addClass,
        updateClass,
        deleteClass,
        studentList: scopedStudentList,
        addStudent,
        updateStudent,
        deleteStudent,
        importStudentsBatch,
        updateStudentScores,
        updateStudentScoresBatch,
        clearClassMonthScores,
        attendanceRecords,
        markAttendance,
        markAllPresent,
        importAttendanceBatch,
        announcements,
        addAnnouncement,
        deleteAnnouncement,
        markAnnouncementSeen,
        unreadAnnouncementsCount,
        scheduledAnnouncements,
        addScheduledAnnouncement,
        updateScheduledAnnouncement,
        deleteScheduledAnnouncement,
        timetable,
        setTimetable,
        activeTab,
        setActiveTab,
        activeReportType,
        setActiveReportType,
        searchTerm,
        setSearchTerm,
        statusFilter,
        setStatusFilter,
        positionFilter,
        setPositionFilter,
        classFilter,
        setClassFilter,
        sharedClassId,
        setSharedClassId,
        sharedMonth,
        setSharedMonth,
        viewMode,
        setViewMode,
        toasts,
        showToast,
        dismissToast,
        exportBackup,
        importBackup,
        resetToDefault,
        clearAllDataForProduction,
        templates,
        saveTemplate,
        meetings,
        setMeetings,
        addMeeting: (newMeeting) => {
          setMeetings((prev) => [newMeeting, ...prev]);
          showToast('បានបង្កើតកិច្ចប្រជុំថ្មីដោយជោគជ័យ!', 'success');
        },
        updateMeeting: (id, updates) => {
          setMeetings((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)));
          showToast('បានកែប្រែព័ត៌មានកិច្ចប្រជុំជោគជ័យ!', 'success');
        },
        deleteMeeting: (id) => {
          setMeetings((prev) => prev.filter((m) => m.id !== id));
          showToast('បានលុបកិច្ចប្រជុំ!', 'info');
        },
        schoolCommittee,
        addSchoolCommitteeMember: (member) => {
          setSchoolCommittee((prev) => [...prev, member]);
          showToast(`បានបន្ថែម «${member.name}» ទៅក្នុងគណៈកម្មការគ្រប់គ្រងសាលា!`, 'success');
        },
        updateSchoolCommitteeMember: (id, updates) => {
          setSchoolCommittee((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)));
          showToast('បានកែប្រែព័ត៌មានសមាជិកគណៈកម្មការ!', 'success');
        },
        deleteSchoolCommitteeMember: (id) => {
          setSchoolCommittee((prev) => prev.filter((m) => m.id !== id));
          showToast('បានលុបសមាជិកចេញពីគណៈកម្មការ!', 'info');
        },
        fundraisingProjects,
        addFundraisingProject: (project) => {
          const newProject = {
            ...project,
            id: project.id || `FUND-${Date.now()}`,
            createdAt: new Date().toISOString(),
            status: project.status || 'active',
            collections: project.collections || {}
          };
          setFundraisingProjects((prev) => [newProject, ...prev]);
          showToast(`បានបង្កើតគម្រោងប្រមូលថវិកា «${newProject.title}» ដោយជោគជ័យ!`, 'success');
        },
        updateFundraisingProject: (id, updates) => {
          setFundraisingProjects((prev) =>
            prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
          );
          showToast('បានធ្វើបច្ចុប្បន្នភាពគម្រោងប្រមូលថវិកា!', 'success');
        },
        deleteFundraisingProject: (id) => {
          setFundraisingProjects((prev) => prev.filter((p) => p.id !== id));
          showToast('បានលុបគម្រោងប្រមូលថវិកា!', 'info');
        },
        leaveRequests,
        addLeaveRequest: (req) => {
          const newReq = {
            ...req,
            id: req.id || `LVR-${Date.now()}`,
            createdAt: req.createdAt || new Date().toISOString(),
            status: req.status || 'pending'
          };
          setLeaveRequests((prev) => [newReq, ...prev]);
          showToast(`បានរក្សាទុកពាក្យសុំច្បាប់របស់ «${newReq.staffNameKh}» ដោយជោគជ័យ!`, 'success');
          return newReq;
        },
        updateLeaveRequest: (id, updates) => {
          setLeaveRequests((prev) =>
            prev.map((r) => (r.id === id ? { ...r, ...updates, updatedAt: new Date().toISOString() } : r))
          );
          showToast('បានធ្វើបច្ចុប្បន្នភាពពាក្យសុំច្បាប់!', 'success');
        },
        deleteLeaveRequest: (id) => {
          setLeaveRequests((prev) => prev.filter((r) => r.id !== id));
          showToast('បានលុបពាក្យសុំច្បាប់!', 'info');
        },
        recordStudentContribution: (projectId, studentId, entry) => {
          setFundraisingProjects((prev) =>
            prev.map((p) => {
              if (p.id !== projectId) return p;
              const prevCols = p.collections || {};
              const prevEntry = prevCols[studentId] || {};
              const nextPaid = entry.paid !== undefined ? entry.paid : Number(entry.amount || 0) > 0;
              const nextAmount = nextPaid ? Number(entry.amount ?? prevEntry.amount ?? p.targetAmountPerStudent ?? 0) : 0;
              const nextDate = entry.date || prevEntry.date || new Date().toISOString().split('T')[0];
              return {
                ...p,
                collections: {
                  ...prevCols,
                  [studentId]: {
                    ...prevEntry,
                    paid: nextPaid,
                    amount: nextAmount,
                    date: nextDate,
                    note: entry.note !== undefined ? entry.note : (prevEntry.note || '')
                  }
                }
              };
            })
          );
        },
        currentTheme,
        changeTheme,
        systemThemes: SYSTEM_THEMES,
        currentUser,
        loginWithCredentials,
        logout,
        rolePermissions,
        systemModules: SYSTEM_MODULES,
        canUserAccessTab,
        toggleRolePermission,
        resetRolePermissions,
        mobileMenuOpen,
        setMobileMenuOpen,
        toggleMobileMenu,
        closeMobileMenu,
        subjectConfig,
        setSubjectConfig,
        updateSubjectConfig,
        toggleSubjectTemplate,
        updateSubjectTemplate,
        setAllSubjectTemplatesSelected,
        addAdditionalSubject,
        updateAdditionalSubject,
        deleteAdditionalSubject,
        toggleAdditionalSubject,
        updateRubricTable,
        resetSubjectConfigToDefault,
        savePlpScoreMapping,
        resetPlpScoreMapping,
        syncAllClassesToDefaultSubjects
      }}
    >
      {children}
    </SchoolContext.Provider>
  );
};

export const useSchool = () => {
  const ctx = useContext(SchoolContext);
  if (!ctx) throw new Error('useSchool must be used within a SchoolProvider');
  return ctx;
};

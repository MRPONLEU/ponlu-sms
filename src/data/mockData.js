// Initial Mock Data for Bos Thom Primary School (សាលាបឋមសិក្សាបុស្សធំ)
import { ROYAL_CREST_SVG, GOVERNMENT_EMBLEM_SVG } from './templatePresets';

export const initialSchoolInfo = {
  nameKh: "សាលាបឋមសិក្សាបុស្សធំ",
  nameEn: "Bos Thom Primary School",
  principal: "វ៉ាន់ សាម៉ុន",
  principalPhone: "012 889 900",
  academicYear: "២០២៥-២០២៦",
  semester: "ឆមាសទី១",
  village: "បុស្សធំ",
  commune: "ឃុំបុស្សធំ",
  district: "ស្រុកសូទ្រនិគម",
  province: "ខេត្តសៀមរាប",
  phone: "042 967 888",
  email: "bosthom.primary@moeys.gov.kh",
  totalRooms: 12,
  motto: "វិន័យ គុណភាព សីលធម៌ សាមគ្គីភាព",
  principalTitle: "នាយិកាសាលា",
  principalApprovalText: "បានឃើញ និងឯកភាព",
  schoolStamp: "/school_stamp.svg",
  stampSize: 185
};

export const initialStaffList = [
  {
    id: "DEMO-STF001",
    nameKh: "សុខ ដារ៉ា",
    nameEn: "Sok Dara",
    gender: "ប្រុស",
    position: "គណនេយ្យករ",
    phone: "012 345 678",
    status: "active", // active, inactive, leave
    statusLabel: "កំពុងបម្រើការងារ",
    education: "បរិញ្ញាបត្រ គណនេយ្យ",
    assignedClass: "-",
    joinDate: "2020-10-01",
    avatarColor: "#e57373"
  },
  {
    id: "DEMO-STF002",
    nameKh: "ចាន់ មុនី",
    nameEn: "Chan Mony",
    gender: "ប្រុស",
    position: "អ្នកគ្រប់គ្រង / គ្រូបង្រៀន",
    phone: "015 678 901",
    status: "active",
    statusLabel: "កំពុងបម្រើការងារ",
    education: "គរុកោសល្យបឋម (12+2)",
    assignedClass: "ថ្នាក់ទី៦ក",
    joinDate: "2018-09-15",
    avatarColor: "#64b5f6"
  },
  {
    id: "DEMO-STF003",
    nameKh: "លី ស្រីនិច",
    nameEn: "Ly Sreynich",
    gender: "ស្រី",
    position: "គ្រូបង្រៀន",
    phone: "088 234 567",
    status: "active",
    statusLabel: "កំពុងបម្រើការងារ",
    education: "គរុកោសល្យបឋម (12+2)",
    assignedClass: "ថ្នាក់ទី១ក",
    joinDate: "2021-01-10",
    avatarColor: "#ba68c8"
  },
  {
    id: "DEMO-STF004",
    nameKh: "ប៉ែន វុទ្ធី",
    nameEn: "Pen Vuthy",
    gender: "ប្រុស",
    position: "គ្រូបង្រៀន",
    phone: "097 554 433",
    status: "active",
    statusLabel: "កំពុងបម្រើការងារ",
    education: "គរុកោសល្យបឋម (12+2)",
    assignedClass: "ថ្នាក់ទី២ខ",
    joinDate: "2019-11-20",
    avatarColor: "#ffb74d"
  },
  {
    id: "DEMO-STF005",
    nameKh: "ឃឹម សុវណ្ណ",
    nameEn: "Khim Sovann",
    gender: "ប្រុស",
    position: "នាយករងសាលា",
    phone: "011 889 977",
    status: "active",
    statusLabel: "កំពុងបម្រើការងារ",
    education: "បរិញ្ញាបត្រ អប់រំ",
    assignedClass: "គ្រប់គ្រងទូទៅ",
    joinDate: "2016-04-12",
    avatarColor: "#4db6ac"
  },
  {
    id: "DEMO-STF006",
    nameKh: "ជៀ រដ្ឋា",
    nameEn: "Chea Ratha",
    gender: "ប្រុស",
    position: "គ្រូបង្រៀន",
    phone: "070 334 455",
    status: "inactive",
    statusLabel: "ឈប់បម្រើការងារ",
    education: "គរុកោសល្យបឋម",
    assignedClass: "-",
    joinDate: "2022-02-01",
    avatarColor: "#90a4ae"
  },
  {
    id: "DEMO-STF007",
    nameKh: "ហ៊ន ដាវី",
    nameEn: "Horn Davy",
    gender: "ស្រី",
    position: "គ្រូបង្រៀន",
    phone: "085 778 899",
    status: "active",
    statusLabel: "កំពុងបម្រើការងារ",
    education: "គរុកោសល្យបឋម (12+2)",
    assignedClass: "ថ្នាក់ទី៤",
    joinDate: "2020-03-15",
    avatarColor: "#4fc3f7"
  },
  {
    id: "DEMO-STF008",
    nameKh: "ទូច សុជាតា",
    nameEn: "Touch Socheata",
    gender: "ស្រី",
    position: "គ្រូបង្រៀន",
    phone: "096 112 233",
    status: "active",
    statusLabel: "កំពុងបម្រើការងារ",
    education: "គរុកោសល្យបឋម (12+2)",
    assignedClass: "ថ្នាក់ទី៥",
    joinDate: "2019-08-01",
    avatarColor: "#81c784"
  },
  {
    id: "DEMO-STF009",
    nameKh: "នួន សុខហេង",
    nameEn: "Nuon Sokheng",
    gender: "ប្រុស",
    position: "គ្រូបង្រៀន",
    phone: "017 990 011",
    status: "active",
    statusLabel: "កំពុងបម្រើការងារ",
    education: "គរុកោសល្យបឋម (12+2)",
    assignedClass: "ថ្នាក់ទី១ខ",
    joinDate: "2021-12-01",
    avatarColor: "#aed581"
  },
  {
    id: "DEMO-STF010",
    nameKh: "ម៉ៅ ចាន់ត្រា",
    nameEn: "Mao Chantra",
    gender: "ស្រី",
    position: "បណ្ណារក្ស / រដ្ឋបាល",
    phone: "078 665 544",
    status: "active",
    statusLabel: "កំពុងបម្រើការងារ",
    education: "បរិញ្ញាបត្រ អក្សរសាស្ត្រ",
    assignedClass: "បណ្ណាល័យ",
    joinDate: "2022-07-15",
    avatarColor: "#dce775"
  },
  {
    id: "DEMO-STF011",
    nameKh: "សេង ស្រីពៅ",
    nameEn: "Seng Sreypov",
    gender: "ស្រី",
    position: "គ្រូបង្រៀន",
    phone: "089 443 322",
    status: "active",
    statusLabel: "កំពុងបម្រើការងារ",
    education: "គរុកោសល្យបឋម (12+2)",
    assignedClass: "ថ្នាក់ទី២ក",
    joinDate: "2020-05-18",
    avatarColor: "#f06292"
  },
  {
    id: "DEMO-STF012",
    nameKh: "កែវ វិសាល",
    nameEn: "Keo Visal",
    gender: "ប្រុស",
    position: "គ្រូបង្រៀន",
    phone: "092 221 100",
    status: "active",
    statusLabel: "កំពុងបម្រើការងារ",
    education: "គរុកោសល្យបឋម (12+2)",
    assignedClass: "ថ្នាក់ទី៦ខ",
    joinDate: "2017-10-10",
    avatarColor: "#ff8a65"
  }
];

export const initialClasses = [
  {
    id: "CLS-G0A",
    name: "ថ្នាក់មត្តេយ្យក",
    grade: 0,
    section: "ក",
    room: "បន្ទប់ ០០",
    shift: "វេនព្រឹក (07:00 - 11:00)",
    homeroomTeacher: "អ្នកគ្រូ លី ស្រីនិច",
    teacherPhone: "012 345 678",
    studentCount: 0,
    femaleCount: 0,
    color: "#e8f5e9"
  },
  {
    id: "CLS-G1A",
    name: "ថ្នាក់ទី១ក",
    grade: 1,
    section: "ក",
    room: "បន្ទប់ ០១",
    shift: "វេនព្រឹក (07:00 - 11:00)",
    homeroomTeacher: "ផាត សីម៉ា",
    teacherPhone: "088 234 567",
    studentCount: 32,
    femaleCount: 16,
    color: "#e3f2fd"
  },
  {
    id: "CLS-G1B",
    name: "ថ្នាក់ទី១ខ",
    grade: 1,
    section: "ខ",
    room: "បន្ទប់ ០២",
    shift: "វេនរសៀល (13:00 - 17:00)",
    homeroomTeacher: "លោកគ្រូ នួន សុខហេង",
    teacherPhone: "017 990 011",
    studentCount: 30,
    femaleCount: 15,
    color: "#f3e5f5"
  },
  {
    id: "CLS-G2A",
    name: "ថ្នាក់ទី២ក",
    grade: 2,
    section: "ក",
    room: "បន្ទប់ ០៣",
    shift: "វេនព្រឹក (07:00 - 11:00)",
    homeroomTeacher: "អ្នកគ្រូ សេង ស្រីពៅ",
    teacherPhone: "089 443 322",
    studentCount: 34,
    femaleCount: 18,
    color: "#e8f5e9"
  },
  {
    id: "CLS-G2B",
    name: "ថ្នាក់ទី២ខ",
    grade: 2,
    section: "ខ",
    room: "បន្ទប់ ០៤",
    shift: "វេនរសៀល (13:00 - 17:00)",
    homeroomTeacher: "លោកគ្រូ ប៉ែន វុទ្ធី",
    teacherPhone: "097 554 433",
    studentCount: 32,
    femaleCount: 16,
    color: "#fff3e0"
  },
  {
    id: "CLS-G3",
    name: "ថ្នាក់ទី៣",
    grade: 3,
    section: "ទូទៅ",
    room: "បន្ទប់ ០៥",
    shift: "វេនព្រឹក (07:00 - 11:00)",
    homeroomTeacher: "លោកគ្រូ ចាន់ មុនី",
    teacherPhone: "015 678 901",
    studentCount: 35,
    femaleCount: 17,
    color: "#fce4ec"
  },
  {
    id: "CLS-G4",
    name: "ថ្នាក់ទី៤",
    grade: 4,
    section: "ទូទៅ",
    room: "បន្ទប់ ០៦",
    shift: "វេនព្រឹក (07:00 - 11:00)",
    homeroomTeacher: "អ្នកគ្រូ ហ៊ន ដាវី",
    teacherPhone: "085 778 899",
    studentCount: 31,
    femaleCount: 15,
    color: "#e0f2f1"
  },
  {
    id: "CLS-G5",
    name: "ថ្នាក់ទី៥",
    grade: 5,
    section: "ទូទៅ",
    room: "បន្ទប់ ០៧",
    shift: "វេនព្រឹក (07:00 - 11:00)",
    homeroomTeacher: "អ្នកគ្រូ ទូច សុជាតា",
    teacherPhone: "096 112 233",
    studentCount: 33,
    femaleCount: 17,
    color: "#fffde7"
  },
  {
    id: "CLS-G6A",
    name: "ថ្នាក់ទី៦ក",
    grade: 6,
    section: "ក",
    room: "បន្ទប់ ០៨",
    shift: "វេនព្រឹក (07:00 - 11:00)",
    homeroomTeacher: "លោកគ្រូ ចាន់ មុនី",
    teacherPhone: "015 678 901",
    studentCount: 29,
    femaleCount: 14,
    color: "#ede7f6"
  },
  {
    id: "CLS-G6B",
    name: "ថ្នាក់ទី៦ខ",
    grade: 6,
    section: "ខ",
    room: "បន្ទប់ ០៩",
    shift: "វេនរសៀល (13:00 - 17:00)",
    homeroomTeacher: "លោកគ្រូ កែវ វិសាល",
    teacherPhone: "092 221 100",
    studentCount: 28,
    femaleCount: 13,
    color: "#efebe9"
  }
];

export const initialStudents = [
  {
    id: "BT-2026-001",
    nameKh: "សុខ វិបុល",
    nameEn: "Sok Vibol",
    gender: "ប្រុស",
    dob: "2014-04-12",
    classId: "CLS-G6A",
    className: "ថ្នាក់ទី៦ក",
    fatherName: "សុខ សុវណ្ណ",
    fatherJob: "កសិករ",
    motherName: "គង់ សារ៉េត",
    motherJob: "មេផ្ទះ",
    guardianPhone: "012 998 877",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 45, math: 48, science: 42, social: 44, peArts: 46 } // out of 50 each
  },
  {
    id: "BT-2026-002",
    nameKh: "ចាន់ សុវណ្ណារី",
    nameEn: "Chan Sovannary",
    gender: "ស្រី",
    dob: "2014-08-25",
    classId: "CLS-G6A",
    className: "ថ្នាក់ទី៦ក",
    fatherName: "ចាន់ ថន",
    fatherJob: "អាជីវករ",
    motherName: "មាស សុខា",
    motherJob: "អាជីវករ",
    guardianPhone: "097 889 900",
    village: "ភូមិត្រពាំងព្រៃ",
    status: "active",
    scores: { khmer: 49, math: 47, science: 46, social: 48, peArts: 49 }
  },
  {
    id: "BT-2026-003",
    nameKh: "លី គឹមហុង",
    nameEn: "Ly Kimhong",
    gender: "ប្រុស",
    dob: "2014-02-18",
    classId: "CLS-G6A",
    className: "ថ្នាក់ទី៦ក",
    fatherName: "លី សេង",
    fatherJob: "ជាងឈើ",
    motherName: "ស៊ុំ ម៉ាលី",
    motherJob: "កសិករ",
    guardianPhone: "088 776 655",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 42, math: 45, science: 40, social: 41, peArts: 44 }
  },
  {
    id: "BT-2026-004",
    nameKh: "ប៉ែន រចនា",
    nameEn: "Pen Rachana",
    gender: "ស្រី",
    dob: "2014-11-05",
    classId: "CLS-G6A",
    className: "ថ្នាក់ទី៦ក",
    fatherName: "ប៉ែន គឹមសាន",
    fatherJob: "កសិករ",
    motherName: "អ៊ុច ធារី",
    motherJob: "កសិករ",
    guardianPhone: "015 443 322",
    village: "ភូមិកោះថ្មី",
    status: "active",
    scores: { khmer: 48, math: 49, science: 47, social: 46, peArts: 48 }
  },
  {
    id: "BT-2026-005",
    nameKh: "ខៀវ រតនា",
    nameEn: "Khiev Rothana",
    gender: "ប្រុស",
    dob: "2014-06-30",
    classId: "CLS-G6A",
    className: "ថ្នាក់ទី៦ក",
    fatherName: "ខៀវ ម៉ៅ",
    fatherJob: "អ្នករត់តាក់ស៊ី",
    motherName: "ហេង ស្រីមុំ",
    motherJob: "កម្មករកាត់ដេរ",
    guardianPhone: "078 112 244",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 38, math: 35, science: 36, social: 39, peArts: 40 }
  },
  {
    id: "BT-2026-006",
    nameKh: "ជួប ពិសិដ្ឋ",
    nameEn: "Chuob Piseth",
    gender: "ប្រុស",
    dob: "2015-05-14",
    classId: "CLS-G5",
    className: "ថ្នាក់ទី៥",
    fatherName: "ជួប សំអាត",
    fatherJob: "កសិករ",
    motherName: "ស៊ូ ផល្លី",
    motherJob: "មេផ្ទះ",
    guardianPhone: "092 334 499",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 44, math: 46, science: 43, social: 45, peArts: 45 }
  },
  {
    id: "BT-2026-007",
    nameKh: "ឈរ សុជាតា",
    nameEn: "Chhor Socheata",
    gender: "ស្រី",
    dob: "2015-09-20",
    classId: "CLS-G5",
    className: "ថ្នាក់ទី៥",
    fatherName: "ឈរ ប៊ុនណា",
    fatherJob: "គ្រូបង្រៀន",
    motherName: "ឯក ស្រីលក្ខណ៍",
    motherJob: "អាជីវករ",
    guardianPhone: "010 556 677",
    village: "ភូមិវាលធំ",
    status: "active",
    scores: { khmer: 50, math: 48, science: 49, social: 48, peArts: 50 }
  },
  {
    id: "BT-2026-008",
    nameKh: "ញ៉ែម ពិសី",
    nameEn: "Nhem Pisei",
    gender: "ស្រី",
    dob: "2016-03-11",
    classId: "CLS-G4",
    className: "ថ្នាក់ទី៤",
    fatherName: "ញ៉ែម សុផាត",
    fatherJob: "កសិករ",
    motherName: "ឡុង ចិន្តា",
    motherJob: "កសិករ",
    guardianPhone: "089 667 788",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 46, math: 45, science: 42, social: 44, peArts: 47 }
  },
  {
    id: "BT-2026-009",
    nameKh: "ដួង បញ្ញា",
    nameEn: "Duong Panha",
    gender: "ប្រុស",
    dob: "2017-07-08",
    classId: "CLS-G3",
    className: "ថ្នាក់ទី៣",
    fatherName: "ដួង វិចិត្ត",
    fatherJob: "ជាងម៉ូតូ",
    motherName: "ព្រាប គន្ធា",
    motherJob: "មេផ្ទះ",
    guardianPhone: "071 889 911",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 40, math: 42, science: 39, social: 41, peArts: 43 }
  },
  {
    id: "BT-2026-010",
    nameKh: "តេង មុនីរ័ត្ន",
    nameEn: "Teng Monyneath",
    gender: "ស្រី",
    dob: "2018-01-15",
    classId: "CLS-G2A",
    className: "ថ្នាក់ទី២ក",
    fatherName: "តេង វិចិត្រ",
    fatherJob: "មន្ត្រីរាជការ",
    motherName: "ម៉ម សុវណ្ណា",
    motherJob: "គ្រូពេទ្យ",
    guardianPhone: "016 778 899",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 47, math: 48, science: 46, social: 47, peArts: 49 }
  },
  {
    id: "BT-2026-011",
    nameKh: "ថៃ សីហា",
    nameEn: "Thai Seyha",
    gender: "ប្រុស",
    dob: "2019-06-22",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "ថៃ សារ៉ាត់",
    fatherJob: "កសិករ",
    motherName: "ស៊ុន ធីតា",
    motherJob: "កសិករ",
    guardianPhone: "096 887 766",
    village: "ភូមិត្រពាំងព្រៃ",
    status: "active",
    scores: { khmer: 45, math: 44, science: 42, social: 43, peArts: 45 }
  },
  {
    id: "BT-2026-012",
    nameKh: "ទ្រី ស្រីលីន",
    nameEn: "Try Sreylin",
    gender: "ស្រី",
    dob: "2019-10-10",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "ទ្រី ភក្តី",
    fatherJob: "អាជីវករ",
    motherName: "អ៊ុង វណ្ណា",
    motherJob: "អាជីវករ",
    guardianPhone: "088 112 233",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 49, math: 46, science: 47, social: 48, peArts: 48 }
  },
  {
    id: "BT-2026-013",
    nameKh: "សែម សុខា",
    nameEn: "Sem Sokha",
    gender: "ប្រុស",
    dob: "2019-03-14",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "សែម វិបុល",
    fatherJob: "កសិករ",
    motherName: "ជា ស្រីពៅ",
    motherJob: "កសិករ",
    guardianPhone: "097 223 344",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 44, math: 45, science: 41, social: 43, peArts: 42 }
  },
  {
    id: "BT-2026-014",
    nameKh: "ឡុង ចិន្តា",
    nameEn: "Long Chenda",
    gender: "ស្រី",
    dob: "2019-07-25",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "ឡុង សុខឃីម",
    fatherJob: "អាជីវករ",
    motherName: "ប៉ុក ផល្លី",
    motherJob: "អាជីវករ",
    guardianPhone: "012 998 877",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 48, math: 47, science: 45, social: 46, peArts: 48 }
  },
  {
    id: "BT-2026-015",
    nameKh: "ប៉ែន រិទ្ធី",
    nameEn: "Pen Rithy",
    gender: "ប្រុស",
    dob: "2019-05-19",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "ប៉ែន សម្បត្តិ",
    fatherJob: "មន្ត្រីរាជការ",
    motherName: "ម៉ម សុគន្ធ",
    motherJob: "មេផ្ទះ",
    guardianPhone: "011 556 677",
    village: "ភូមិត្រពាំងព្រៃ",
    status: "active",
    scores: { khmer: 42, math: 40, science: 43, social: 41, peArts: 44 }
  },
  {
    id: "BT-2026-016",
    nameKh: "ហ៊ុល ស្រីម៉ៅ",
    nameEn: "Hul Sreymao",
    gender: "ស្រី",
    dob: "2019-11-03",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "ហ៊ុល សារិន",
    fatherJob: "កសិករ",
    motherName: "គឹម សុផល",
    motherJob: "កសិករ",
    guardianPhone: "088 776 655",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 46, math: 48, science: 44, social: 45, peArts: 47 }
  },
  {
    id: "BT-2026-017",
    nameKh: "ម៉ៅ វិសាល",
    nameEn: "Mao Visal",
    gender: "ប្រុស",
    dob: "2019-02-17",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "ម៉ៅ សុភ័ក្ត្រ",
    fatherJob: "កម្មករ",
    motherName: "ជួប សារឿន",
    motherJob: "កម្មការិនី",
    guardianPhone: "096 332 211",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 38, math: 36, science: 37, social: 39, peArts: 40 }
  },
  {
    id: "BT-2026-018",
    nameKh: "គង់ ធីតា",
    nameEn: "Kong Thida",
    gender: "ស្រី",
    dob: "2019-08-30",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "គង់ វណ្ណៈ",
    fatherJob: "អាជីវករ",
    motherName: "ម៉ៅ ស៊ីណាត",
    motherJob: "អាជីវករ",
    guardianPhone: "078 445 566",
    village: "ភូមិត្រពាំងព្រៃ",
    status: "active",
    scores: { khmer: 47, math: 49, science: 48, social: 47, peArts: 49 }
  },
  {
    id: "BT-2026-019",
    nameKh: "ជា ពិសិដ្ឋ",
    nameEn: "Chea Piseth",
    gender: "ប្រុស",
    dob: "2019-04-12",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "ជា រតនា",
    fatherJob: "គ្រូបង្រៀន",
    motherName: "កែវ សោភា",
    motherJob: "គ្រូបង្រៀន",
    guardianPhone: "015 889 900",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 49, math: 50, science: 49, social: 48, peArts: 50 }
  },
  {
    id: "BT-2026-020",
    nameKh: "វ៉ាន់ សុវណ្ណ",
    nameEn: "Van Sovann",
    gender: "ប្រុស",
    dob: "2019-09-09",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "វ៉ាន់ សម្ភស្ស",
    fatherJob: "កសិករ",
    motherName: "លឹម ស្រីនាង",
    motherJob: "កសិករ",
    guardianPhone: "097 889 922",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 41, math: 43, science: 40, social: 42, peArts: 41 }
  },
  {
    id: "BT-2026-021",
    nameKh: "ស៊ុយ ស្រីមុំ",
    nameEn: "Suy Sreymom",
    gender: "ស្រី",
    dob: "2019-12-01",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "ស៊ុយ វុទ្ធី",
    fatherJob: "មេជាង",
    motherName: "ពេជ្រ សុខន",
    motherJob: "មេផ្ទះ",
    guardianPhone: "017 334 455",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 45, math: 44, science: 46, social: 45, peArts: 47 }
  },
  {
    id: "BT-2026-022",
    nameKh: "អ៊ឹម កក្កដា",
    nameEn: "Im Kakkada",
    gender: "ប្រុស",
    dob: "2019-01-20",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "អ៊ឹម សំបូរ",
    fatherJob: "កសិករ",
    motherName: "សោម វណ្ណារី",
    motherJob: "កសិករ",
    guardianPhone: "086 554 433",
    village: "ភូមិត្រពាំងព្រៃ",
    status: "active",
    scores: { khmer: 43, math: 41, science: 42, social: 44, peArts: 43 }
  },
  {
    id: "BT-2026-023",
    nameKh: "ឈិន រចនា",
    nameEn: "Chhin Rachana",
    gender: "ស្រី",
    dob: "2019-06-05",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "ឈិន បូរ៉ា",
    fatherJob: "អាជីវករ",
    motherName: "ហេង ស្រីពៅ",
    motherJob: "អាជីវករ",
    guardianPhone: "092 112 244",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 46, math: 45, science: 47, social: 46, peArts: 48 }
  },
  {
    id: "BT-2026-024",
    nameKh: "ផន រ៉ាវី",
    nameEn: "Phorn Ravy",
    gender: "ប្រុស",
    dob: "2019-08-18",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "ផន សុខា",
    fatherJob: "កសិករ",
    motherName: "នុត សោភ័ណ",
    motherJob: "កសិករ",
    guardianPhone: "098 776 611",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 40, math: 39, science: 41, social: 40, peArts: 42 }
  },
  {
    id: "BT-2026-025",
    nameKh: "នុត ស្រីកា",
    nameEn: "Nut Sreyka",
    gender: "ស្រី",
    dob: "2019-03-29",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "នុត ចាន់ថន",
    fatherJob: "ជាងសំណង់",
    motherName: "ស៊ឹម ស្រីមុំ",
    motherJob: "មេផ្ទះ",
    guardianPhone: "077 665 544",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 44, math: 46, science: 45, social: 43, peArts: 45 }
  },
  {
    id: "BT-2026-026",
    nameKh: "ហេង វិបុល",
    nameEn: "Heng Vibul",
    gender: "ប្រុស",
    dob: "2019-05-14",
    classId: "CLS-G1A",
    className: "ថ្នាក់ទី១ក",
    fatherName: "ហេង សារ៉ន",
    fatherJob: "កសិករ",
    motherName: "គង់ សារ៉េត",
    motherJob: "កសិករ",
    guardianPhone: "096 778 822",
    village: "ភូមិត្រពាំងព្រៃ",
    status: "active",
    scores: { khmer: 42, math: 44, science: 43, social: 42, peArts: 44 }
  },
  {
    id: "BT-2026-027",
    nameKh: "គង់ ពិសិដ្ឋ",
    nameEn: "Kong Piseth",
    gender: "ប្រុស",
    dob: "2018-04-18",
    classId: "CLS-G2A",
    className: "ថ្នាក់ទី២ក",
    fatherName: "គង់ សាវ៉ាត",
    fatherJob: "កសិករ",
    motherName: "ម៉ម សុផល",
    motherJob: "មេផ្ទះ",
    guardianPhone: "012 334 556",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 46, math: 47, science: 45, social: 44, peArts: 48 }
  },
  {
    id: "BT-2026-028",
    nameKh: "សុខ សុជាតិ",
    nameEn: "Sok Socheat",
    gender: "ប្រុស",
    dob: "2018-09-22",
    classId: "CLS-G2A",
    className: "ថ្នាក់ទី២ក",
    fatherName: "សុខ វុទ្ធី",
    fatherJob: "មន្ត្រីរាជការ",
    motherName: "ស្រ៊ុន សុខា",
    motherJob: "អាជីវករ",
    guardianPhone: "097 889 912",
    village: "ភូមិត្រពាំងព្រៃ",
    status: "active",
    scores: { khmer: 48, math: 49, science: 46, social: 47, peArts: 49 }
  },
  {
    id: "BT-2026-029",
    nameKh: "ជា ស្រីណុច",
    nameEn: "Chea Sreynoch",
    gender: "ស្រី",
    dob: "2018-11-05",
    classId: "CLS-G2A",
    className: "ថ្នាក់ទី២ក",
    fatherName: "ជា វិបុល",
    fatherJob: "កសិករ",
    motherName: "សេង គឹមលាង",
    motherJob: "កសិករ",
    guardianPhone: "088 445 566",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 45, math: 43, science: 44, social: 46, peArts: 47 }
  },
  {
    id: "BT-2026-030",
    nameKh: "ម៉ម សម្បត្តិ",
    nameEn: "Morm Sambath",
    gender: "ប្រុស",
    dob: "2018-02-14",
    classId: "CLS-G2A",
    className: "ថ្នាក់ទី២ក",
    fatherName: "ម៉ម សុវណ្ណ",
    fatherJob: "អាជីវករ",
    motherName: "ហេង ស្រីម៉ៅ",
    motherJob: "អាជីវករ",
    guardianPhone: "011 223 344",
    village: "ភូមិត្រពាំងព្រៃ",
    status: "active",
    scores: { khmer: 43, math: 45, science: 42, social: 44, peArts: 45 }
  },
  {
    id: "BT-2026-031",
    nameKh: "ឈិន រតនា",
    nameEn: "Chhin Rothana",
    gender: "ស្រី",
    dob: "2018-07-30",
    classId: "CLS-G2A",
    className: "ថ្នាក់ទី២ក",
    fatherName: "ឈិន សារឿន",
    fatherJob: "កសិករ",
    motherName: "កែវ ធីតា",
    motherJob: "កសិករ",
    guardianPhone: "089 667 788",
    village: "ភូមិបុស្សធំ",
    status: "active",
    scores: { khmer: 47, math: 46, science: 47, social: 48, peArts: 48 }
  }
];

export const initialAnnouncements = [
  {
    id: "ANN-001",
    title: "សេចក្តីជូនដំណឹងស្តីពីកាលបរិច្ឆេទប្រឡងឆមាសទី១ ឆ្នាំសិក្សា ២០២៥-២០២៦",
    date: "2026-10-20",
    category: "ការប្រឡង",
    content: "សូមជម្រាបជូនលោកគ្រូ អ្នកគ្រូ និងមាតាបិតាអាណាព្យាបាលសិស្សទាំងអស់មេត្តាជ្រាបថា ការប្រឡងឆមាសទី១ នឹងប្រព្រឹត្តទៅចាប់ពីថ្ងៃទី០៣ ដល់ ថ្ងៃទី០៧ ខែវិច្ឆិកា ឆ្នាំ២០២៦។",
    author: "ការិយាល័យនាយកសាលា",
    pinned: true
  },
  {
    id: "ANN-002",
    title: "យុទ្ធនាការសាលារៀនស្អាត បៃតង និងគ្មានសំរាមប្លាស្ទិក",
    date: "2026-10-18",
    category: "បរិស្ថានសាលា",
    content: "សាលាបឋមសិក្សាបុស្សធំ សូមអំពាវនាវដល់សិស្សានុសិស្សគ្រប់កម្រិតថ្នាក់ទាំងអស់ ចូលរួមថែរក្សាអនាម័យបរិស្ថាន ដាំដើមឈើ និងកាត់បន្ថយការប្រើប្រាស់ថង់ប្លាស្ទិកក្នុងបរិវេណសាលា។",
    author: "គណៈកម្មការសាលារៀន",
    pinned: false
  },
  {
    id: "ANN-003",
    title: "កិច្ចប្រជុំមាតាបិតាសិស្សស្តីពីការតាមដានការសិក្សារបស់កូនៗ",
    date: "2026-10-15",
    category: "កិច្ចប្រជុំ",
    content: "សាលានឹងរៀបចំកិច្ចប្រជុំរួមជាមួយអាណាព្យាបាលសិស្សទាំងអស់នៅថ្ងៃសៅរ៍ ទី៣១ ខែតុលា ឆ្នាំ២០២៦ វេលាម៉ោង ៨:០០ ព្រឹក នៅសាលប្រជុំធំ។",
    author: "លោកនាយក សុខ ផល្លា",
    pinned: true
  }
];

export const initialTimetable = {
  "CLS-G6A": [
    { day: "ចន្ទ (Monday)", p1: "ភាសាខ្មែរ (តែងសេចក្តី)", p2: "ភាសាខ្មែរ (វេយ្យាករណ៍)", p3: "គណិតវិទ្យា (ប្រភាគ)", p4: "វិទ្យាសាស្ត្រ (ប្រព័ន្ធរំលាយអាហារ)" },
    { day: "អង្គារ (Tuesday)", p1: "គណិតវិទ្យា (ធរណីមាត្រ)", p2: "ភាសាខ្មែរ (អាន)", p3: "សិក្សាសង្គម (ប្រវត្តិវិទ្យា)", p4: "អប់រំកាយ និងកីឡា" },
    { day: "ពុធ (Wednesday)", p1: "ភាសាខ្មែរ (សរសេរតាមអាន)", p2: "គណិតវិទ្យា (ដោះស្រាយចំណោទ)", p3: "វិទ្យាសាស្ត្រ (បរិស្ថាន)", p4: "សិល្បៈ (គំនូរ)" },
    { day: "ព្រហស្បតិ៍ (Thursday)", p1: "សិក្សាសង្គម (ភូមិវិទ្យា)", p2: "ភាសាខ្មែរ (តែងសេចក្តី)", p3: "គណិតវិទ្យា", p4: "អប់រំសីលធម៌-ពលរដ្ឋ" },
    { day: "សុក្រ (Friday)", p1: "ភាសាខ្មែរ (កម្រងអនុវត្ត)", p2: "គណិតវិទ្យា (រង្វាស់រង្វាល់)", p3: "វិទ្យាសាស្ត្រ (ថាមពល)", p4: "តន្ត្រី និងចម្រៀង" },
    { day: "សៅរ៍ (Saturday)", p1: "ភាសាខ្មែរ (ពិនិត្យពាក្យ)", p2: "គណិតវិទ្យា (លំហាត់សរុប)", p3: "អនាម័យ និងសុខភាព", p4: "សកម្មភាពថ្នាក់ និងវាយតម្លៃ" }
  ]
};

export const initialTemplates = {
  honors: {
    titleText: 'តារាងកិត្តិយស',
    subtitleText: 'ចំណាត់ថ្នាក់ប្រចាំខែ',
    titleColor: '#6a1b9a',
    paperSize: 'a4',
    orientation: 'portrait',
    frameStyle: 'royal-gold',
    frameColor: '#d4af37',
    frameThickness: 4,
    showStamp: true,
    showWatermark: true,
    elements: [
      {
        id: 'school-header',
        type: 'text',
        x: 48,
        y: 52,
        width: 240,
        text: 'ការិយាល័យអប់រំ យុវជន និងកីឡា\nស្រុកសូទ្រនិគម\nសាលាបឋមសិក្សាបុស្សធំ',
        fontSize: 12,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: false,
        italic: false,
        underline: false,
        color: '#111827',
        align: 'left',
        bgColor: 'transparent'
      },
      {
        id: 'kingdom-header',
        type: 'text',
        x: 430,
        y: 36,
        width: 260,
        text: 'ព្រះរាជាណាចក្រកម្ពុជា\nជាតិ សាសនា ព្រះមហាក្សត្រ',
        fontSize: 13.5,
        fontFamily: "'Moul', serif",
        bold: false,
        italic: false,
        underline: false,
        color: '#111827',
        align: 'center',
        bgColor: 'transparent'
      },
      {
        id: 'main-title',
        type: 'text',
        x: 130,
        y: 110,
        width: 460,
        text: 'តារាងកិត្តិយស',
        fontSize: 32,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: true,
        italic: false,
        underline: false,
        color: '#6a1b9a',
        align: 'center',
        bgColor: 'transparent'
      },
      {
        id: 'subtitle-month',
        type: 'text',
        x: 130,
        y: 160,
        width: 460,
        text: 'ចំណាត់ថ្នាក់ប្រចាំខែ [ខែជាក់ស្តែង]',
        fontSize: 16.5,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: true,
        italic: false,
        underline: false,
        color: '#82101e',
        align: 'center',
        bgColor: 'transparent'
      },
      {
        id: 'class-title',
        type: 'text',
        x: 130,
        y: 195,
        width: 460,
        text: 'ថ្នាក់រៀន ៖ [ថ្នាក់រៀនជាក់ស្តែង]',
        fontSize: 12.5,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: true,
        italic: false,
        underline: false,
        color: '#4b5563',
        align: 'center',
        bgColor: 'transparent'
      },
      {
        id: 'student-1',
        type: 'student-slot',
        x: 347,
        y: 250,
        rank: '១',
        label: '[សិស្សឆ្នើមលេខ ១]',
        sampleKh: 'ណាត សុខនីត',
        sampleEn: 'NATH SOKNITH'
      },
      {
        id: 'student-2',
        type: 'student-slot',
        x: 187,
        y: 435,
        rank: '២',
        label: '[សិស្សឆ្នើមលេខ ២]',
        sampleKh: 'ជូ ស៊ាងម៉ី',
        sampleEn: 'CHOU SEANGMEY'
      },
      {
        id: 'student-3',
        type: 'student-slot',
        x: 507,
        y: 435,
        rank: '៣',
        label: '[សិស្សឆ្នើមលេខ ៣]',
        sampleKh: 'ស្រ៊ុន សុមាវត្តី',
        sampleEn: 'SROUN SOMAVATEY'
      },
      {
        id: 'student-4',
        type: 'student-slot',
        x: 187,
        y: 620,
        rank: '៤',
        label: '[សិស្សឆ្នើមលេខ ៤]',
        sampleKh: 'សុខ ពេជ្របញ្ញា',
        sampleEn: 'SOK PISHPANHA'
      },
      {
        id: 'student-5',
        type: 'student-slot',
        x: 507,
        y: 620,
        rank: '៥',
        label: '[សិស្សឆ្នើមលេខ ៥]',
        sampleKh: 'អ៊ូ ចន្ទ្រា',
        sampleEn: 'OUR CHANTHREA'
      },
      {
        id: 'principal-block',
        type: 'signature-principal',
        x: 75,
        y: 830,
        title: 'បានឃើញ និងឯកភាព\nនាយកសាលា',
        principalName: 'វ៉ាន់ សាម៉ុន',
        showStamp: true
      },
      {
        id: 'teacher-block',
        type: 'signature-teacher',
        x: 485,
        y: 830,
        title: 'កាលបរិច្ឆេទចេញប័ណ្ណ\nគ្រូទទួលបន្ទុកថ្នាក់',
        teacherName: '[ឈ្មោះគ្រូប្រចាំថ្នាក់]'
      }
    ]
  },
  certificate: {
    certTitle: 'ប័ណ្ណសរសើរ',
    certSubtitle: '',
    certColor: '#dc2626',
    borderColor: '#b78103',
    paperSize: 'a4',
    orientation: 'landscape',
    frameStyle: 'official',
    frameColor: '#b78103',
    frameThickness: 4,
    reasonTemplate: 'ដែលខិតខំប្រឹងសិក្សារហូតទទួលបានលទ្ធផល {និទ្ទេស} ក្នុងការសិក្សា នឹងទទួលបានចំណាត់ថ្នាក់លេខ {ចំណាត់ថ្នាក់} ក្នុងឆ្នាំសិក្សា {ឆ្នាំសិក្សា} ។',
    elements: [
      {
        id: 'cert-school',
        type: 'text',
        x: 135,
        y: 135,
        width: 400,
        text: 'ការិយាល័យអប់រំយុវជន និងកីឡា\nស្រុកសូទ្រនិគម\nសាលាបឋមសិក្សា បុស្សធំ',
        fontSize: 16,
        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
        bold: false,
        italic: false,
        underline: false,
        color: '#0f172a',
        align: 'left',
        lineHeight: 1.8,
        letterSpacing: 0.3,
        bgColor: 'transparent'
      },
      {
        id: 'cert-kingdom',
        type: 'text',
        x: 710,
        y: 135,
        width: 360,
        text: 'ព្រះរាជាណាចក្រកម្ពុជា\nជាតិ សាសនា ព្រះមហាក្សត្រ',
        fontSize: 16,
        fontFamily: "'Moul', serif",
        bold: false,
        italic: false,
        underline: false,
        color: '#111827',
        align: 'center',
        lineHeight: 1.8,
        bgColor: 'transparent'
      },
      {
        id: 'cert-main-title',
        type: 'text',
        x: 261,
        y: 238,
        width: 600,
        text: 'ប័ណ្ណសរសើរ',
        fontSize: 52,
        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
        bold: false,
        italic: false,
        underline: false,
        color: '#dc2626',
        align: 'center',
        letterSpacing: 1.2,
        bgColor: 'transparent'
      },
      {
        id: 'cert-reference',
        type: 'text',
        x: 101,
        y: 325,
        width: 920,
        text: 'យោង៖ សេចក្តីណែនាំរបស់ក្រសួងអប់រំ និងកីឡា លេខ ២៤៩១ អយក.បបទ. ថ្ងៃទី១៣ ខែកញ្ញា ឆ្នាំ១៩៩៧\nស្តីពីការវាយតម្លៃការសិក្សារបស់សិស្សនៅសាលាបឋមសិក្សា។',
        fontSize: 16,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: false,
        italic: false,
        underline: false,
        color: '#1e293b',
        align: 'center',
        lineHeight: 1.7,
        letterSpacing: 0.2,
        bgColor: 'transparent'
      },
      {
        id: 'cert-authority',
        type: 'text',
        x: 211,
        y: 385,
        width: 700,
        text: 'នាយិកាសាលាបឋមសិក្សាបុស្សធំ',
        fontSize: 21,
        fontFamily: "'Khmer OS Muol Light', 'Khmer OS Muol', 'Moul', serif",
        bold: false,
        italic: false,
        underline: false,
        color: '#003380',
        align: 'center',
        lineHeight: 1.7,
        letterSpacing: 0.3,
        bgColor: 'transparent'
      },
      {
        id: 'cert-praise-text',
        type: 'text',
        x: 101,
        y: 426,
        width: 920,
        text: 'សូមសរសើរសិស្សឈ្មោះ [ ឈ្មោះសិស្ស ] ភេទ [ ភេទ ] រៀននៅថ្នាក់ទី [ ថ្នាក់រៀន ] នៃ សាលាបឋមសិក្សា បុស្សធំ\nដែលខិតខំប្រឹងសិក្សារហូតទទួលបានលទ្ធផល [ និទ្ទេស ] ក្នុងការសិក្សា នឹងទទួលបានចំណាត់ថ្នាក់លេខ [ លេខ... ] ក្នុងឆ្នាំសិក្សា ២០២៥ - ២០២៦ ។',
        fontSize: 16,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: false,
        italic: false,
        underline: false,
        color: '#0f172a',
        align: 'center',
        lineHeight: 1.7,
        letterSpacing: 0.2,
        bgColor: 'transparent'
      },
      {
        id: 'cert-principal-block',
        type: 'signature-principal',
        x: 180,
        y: 535,
        width: 220,
        title: 'បានឃើញ និងឯកភាព\nនាយិកាសាលា',
        principalName: 'វ៉ាន់ សាម៉ុន',
        showStamp: true
      },
      {
        id: 'cert-student-slot',
        type: 'photo-slot',
        x: 505,
        y: 518,
        width: 112,
        height: 148,
        label: 'រូបថត\n4x6'
      },
      {
        id: 'cert-teacher-block',
        type: 'signature-teacher',
        x: 630,
        y: 525,
        width: 420,
        title: 'ថ្ងៃសៅរ៍ ៥រោច ខែអស្សុជ ឆ្នាំម្សាញ់ អដ្ឋស័ក ព.ស ២៥៧០\nបុស្សធំ,ថ្ងៃទី៣១ ខែតុលា ឆ្នាំ២០២៦\nគ្រូបន្ទុកថ្នាក់',
        teacherName: 'ផាត សីម៉ា'
      }
    ]
  },
  idCard: {
    cardTitle: 'ប័ណ្ណសម្គាល់ខ្លួនសិស្ស',
    cardSubtitle: 'STUDENT ID CARD',
    cardColor: '#82101e',
    paperSize: 'idcard',
    orientation: 'portrait',
    frameStyle: 'modern',
    frameColor: '#82101e',
    frameThickness: 2,
    showBarcode: true,
    showPhoto: true,
    elements: [
      {
        id: 'id-header',
        type: 'text',
        x: 10,
        y: 12,
        width: 300,
        text: 'ព្រះរាជាណាចក្រកម្ពុជា\nសាលាបឋមសិក្សាបុស្សធំ',
        fontSize: 11,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: true,
        italic: false,
        underline: false,
        color: '#ffffff',
        align: 'center',
        bgColor: '#82101e'
      },
      {
        id: 'id-title',
        type: 'text',
        x: 10,
        y: 58,
        width: 300,
        text: 'ប័ណ្ណសម្គាល់ខ្លួនសិស្ស • STUDENT ID',
        fontSize: 12,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: true,
        italic: false,
        underline: false,
        color: '#ffd54f',
        align: 'center',
        bgColor: '#82101e'
      },
      {
        id: 'id-photo-slot',
        type: 'photo-slot',
        x: 110,
        y: 115,
        width: 100,
        height: 115,
        label: '[ រូបថតសិស្ស ]'
      },
      {
        id: 'id-student-name',
        type: 'text',
        x: 15,
        y: 242,
        width: 290,
        text: '[ គោត្តនាម និងនាមសិស្ស ]',
        fontSize: 17,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: true,
        italic: false,
        underline: false,
        color: '#82101e',
        align: 'center',
        bgColor: 'transparent'
      },
      {
        id: 'id-student-latin',
        type: 'text',
        x: 15,
        y: 272,
        width: 290,
        text: '[ Student Latin Name ]',
        fontSize: 11.5,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: true,
        italic: false,
        underline: false,
        color: '#6b7280',
        align: 'center',
        bgColor: 'transparent'
      },
      {
        id: 'id-details',
        type: 'text',
        x: 25,
        y: 305,
        width: 270,
        text: 'អត្តលេខ ៖ [អត្តលេខ]\nថ្នាក់រៀន ៖ [ថ្នាក់]\nថ្ងៃកំណើត ៖ [ថ្ងៃខែឆ្នាំកំណើត]\nអាណាព្យាបាល ៖ [ទូរស័ព្ទ]',
        fontSize: 12,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: false,
        italic: false,
        underline: false,
        color: '#374151',
        align: 'left',
        bgColor: '#f9fafb'
      },
      {
        id: 'id-barcode',
        type: 'text',
        x: 15,
        y: 395,
        width: 290,
        text: '||||| ||| |||| || |||||',
        fontSize: 16,
        fontFamily: 'monospace',
        bold: true,
        italic: false,
        underline: false,
        color: '#111827',
        align: 'center',
        bgColor: 'transparent'
      },
      {
        id: 'id-footer-principal',
        type: 'text',
        x: 15,
        y: 430,
        width: 290,
        text: 'នាយកសាលាបឋមសិក្សាបុស្សធំ ៖ សុខ ផល្លា',
        fontSize: 10.5,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: true,
        italic: false,
        underline: false,
        color: '#82101e',
        align: 'center',
        bgColor: 'transparent'
      }
    ]
  },
  invitation: {
    letterTitle: 'លិខិតអញ្ជើញ',
    letterNo: '...................... ប.ប.ធ',
    issuerDept: 'ក្រសួងមុខងារសាធារណៈ\nមន្ទីរមុខងារសាធារណៈខេត្តសៀមរាប',
    paperSize: 'a4',
    orientation: 'portrait',
    frameStyle: 'none',
    frameColor: '#2b579a',
    frameThickness: 0,
    elements: [
      {
        id: 'inv-crest',
        type: 'image',
        src: GOVERNMENT_EMBLEM_SVG,
        x: 60,
        y: 28,
        width: 80,
        height: 95,
        opacity: 1
      },
      {
        id: 'inv-kingdom-header',
        type: 'text',
        x: 235,
        y: 20,
        width: 270,
        text: 'ព្រះរាជាណាចក្រកម្ពុជា\nជាតិ សាសនា ព្រះមហាក្សត្រ',
        fontSize: 13,
        fontFamily: "'Moul', serif",
        bold: true,
        italic: false,
        underline: false,
        color: '#1e3a8a',
        align: 'center',
        bgColor: 'transparent'
      },
      {
        id: 'inv-kingdom-ornament',
        type: 'text',
        x: 320,
        y: 68,
        width: 100,
        text: '~~~~ 🪷 ~~~~',
        fontSize: 10,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: false,
        italic: false,
        underline: false,
        color: '#1e3a8a',
        align: 'center',
        bgColor: 'transparent'
      },
      {
        id: 'inv-school-header',
        type: 'text',
        x: 20,
        y: 130,
        width: 215,
        text: 'ក្រសួងមុខងារសាធារណៈ\nមន្ទីរមុខងារសាធារណៈខេត្តសៀមរាប\nលេខ: .....[លេខលិខិត].....',
        fontSize: 11.5,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: true,
        italic: false,
        underline: false,
        color: '#1e3a8a',
        align: 'center',
        bgColor: 'transparent'
      },
      {
        id: 'inv-date-stamp',
        type: 'text',
        x: 390,
        y: 150,
        width: 320,
        text: '[កាលបរិច្ឆេទលិខិត]',
        fontSize: 12,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: false,
        italic: false,
        underline: false,
        color: '#111827',
        align: 'right',
        bgColor: 'transparent'
      },
      {
        id: 'inv-title-main',
        type: 'text',
        x: 160,
        y: 220,
        width: 420,
        text: 'លិខិតអញ្ជើញ',
        fontSize: 23,
        fontFamily: "'Moul', serif",
        bold: true,
        italic: false,
        underline: false,
        color: '#111827',
        align: 'center',
        bgColor: 'transparent'
      },
      {
        id: 'inv-subtitle-school',
        type: 'text',
        x: 160,
        y: 260,
        width: 420,
        text: '[ស្ថាប័នចេញលិខិត]',
        fontSize: 15,
        fontFamily: "'Moul', serif",
        bold: true,
        italic: false,
        underline: false,
        color: '#111827',
        align: 'center',
        bgColor: 'transparent'
      },
      {
        id: 'inv-fields-block',
        type: 'text',
        x: 50,
        y: 315,
        width: 640,
        text:
`គោរពជូន        :  [គោរពជូន]

ចាត់អញ្ជើញ   :  [ចាត់អញ្ជើញ]

ដើម្បីចូលរួម    :  [ដើម្បីចូលរួម]

កាលបរិច្ឆេទ    :  [កាលបរិច្ឆេទ]
                     [ម៉ោងប្រជុំ]

ទីកន្លែង            :  [ទីកន្លែង]`,
        fontSize: 13,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: false,
        italic: false,
        underline: false,
        color: '#111827',
        align: 'left',
        bgColor: 'transparent'
      },
      {
        id: 'inv-concluding-text',
        type: 'text',
        x: 50,
        y: 520,
        width: 640,
        text:
`         អាស្រ័យហេតុនេះ សូម [គោរពជូន] មេត្តាចាត់អញ្ជើញសមាសភាពខាងលើចូលរួមតាមការគួរ។

         សូម [គោរពជូន] មេត្តាទទួលនូវការគោរពរាប់អានដ៏ជ្រាលជ្រៅអំពីខ្ញុំ។`,
        fontSize: 13,
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif",
        bold: false,
        italic: false,
        underline: false,
        color: '#111827',
        align: 'left',
        bgColor: 'transparent'
      },
      {
        id: 'inv-principal-block',
        type: 'signature-principal',
        x: 470,
        y: 640,
        width: 220,
        title: 'ប្រធានមន្ទីរ',
        principalName: 'ឌួន សុខុម',
        showStamp: true
      }
    ]
  }
};

export const initialMeetings = [
  {
    id: "MTG-2026-OFFICIAL",
    meetingNo: "...................... ប.ប.ធ",
    title: "កិច្ចប្រជុំ ស្តីពីការត្រួតពិនិត្យគ្រូបង្រៀនជាប់កិច្ចសន្យា ឆ្នាំសិក្សា២០២៦-២០២៧ និងរបបម៉ោងបន្ថែម",
    category: "ប្រជុំអន្តរស្ថាប័ន & រដ្ឋបាល",
    issuerDept: "ក្រសួងមុខងារសាធារណៈ\nមន្ទីរមុខងារសាធារណៈខេត្តសៀមរាប",
    issuerSub: "មន្ទីរមុខងារសាធារណៈខេត្តសៀមរាប",
    respectTo: "លោក អភិបាល នៃគណៈអភិបាលក្រុង-ស្រុក",
    delegateTo: "លោកប្រធានការិយាល័យអប់រំ យុវជន និងកីឡា ក្រុង-ស្រុក",
    purpose: "កិច្ចប្រជុំ ស្តីពីការត្រួតពិនិត្យគ្រូបង្រៀនជាប់កិច្ចសន្យា ឆ្នាំសិក្សា២០២៦-២០២៧ និងរបបម៉ោងបន្ថែម។",
    lunarDate: "ថ្ងៃពុធ ១០កើត ខែអស្សុជ ឆ្នាំមមែ អដ្ឋស័ក ព.ស.២៥៧០",
    solarDate: "ត្រូវនឹងថ្ងៃទី២១ ខែតុលា ឆ្នាំ២០២៦",
    date: "2026-10-21",
    time: "វេលាម៉ោង: ៨:៣០នាទីព្រឹក។",
    location: "នៅសាលប្រជុំអង្គរជុំ នៃមន្ទីរមុខងារសាធារណៈខេត្តសៀមរាប។",
    letterDate: "ថ្ងៃសុក្រ ៥កើត ខែអស្សុជ ឆ្នាំមមែ អដ្ឋស័ក ព.ស.២៥៧០\nសៀមរាប ថ្ងៃទី ១៦ ខែ តុលា ឆ្នាំ២០២៦",
    signatoryRole: "ប្រធានមន្ទីរ",
    signatoryName: "ឌួន សុខុម",
    status: "upcoming",
    attendees: [
      { id: "ATT-001", name: "ឌួន សុខុម", gender: "ប្រុស", role: "ប្រធានមន្ទីរមុខងារសាធារណៈ", status: "present", note: "" },
      { id: "ATT-002", name: "លោក អភិបាលក្រុងសៀមរាប", gender: "ប្រុស", role: "គណៈអភិបាលក្រុង", status: "present", note: "" },
      { id: "ATT-003", name: "លោក អភិបាលស្រុកប្រាសាទបាគង", gender: "ប្រុស", role: "គណៈអភិបាលស្រុក", status: "present", note: "" },
      { id: "ATT-004", name: "លោកប្រធានការិយាល័យអប់រំ ក្រុងសៀមរាប", gender: "ប្រុស", role: "ប្រធានការិយាល័យអប់រំ", status: "present", note: "" },
      { id: "ATT-005", name: "លោកប្រធានការិយាល័យអប់រំ ស្រុកបន្ទាយស្រី", gender: "ប្រុស", role: "ប្រធានការិយាល័យអប់រំ", status: "present", note: "" },
      { id: "ATT-006", name: "លោកប្រធានការិយាល័យអប់រំ ស្រុកពួក", gender: "ប្រុស", role: "ប្រធានការិយាល័យអប់រំ", status: "present", note: "" }
    ],
    agenda: [
      "១. មតិស្វាគមន៍ និងបើកកិច្ចប្រជុំដោយលោកប្រធានមន្ទីរមុខងារសាធារណៈ",
      "២. របាយការណ៍បច្ចុប្បន្នភាពគ្រូបង្រៀនជាប់កិច្ចសន្យា ឆ្នាំសិក្សា២០២៦-២០២៧",
      "៣. ការពិនិត្យ និងវាយតម្លៃលើរបបម៉ោងបង្រៀនបន្ថែម",
      "៤. ការពិភាក្សា និងដំណោះស្រាយបញ្ហាប្រឈមតាមក្រុង-ស្រុកនីមួយៗ",
      "៥. មតិបូកសរុប និងទិសដៅអនុវត្តបន្ត"
    ]
  },
  {
    id: "MTG-2026-001",
    meetingNo: "០១/២៦ ល.អ.ប",
    title: "កិច្ចប្រជុំបូកសរុបការងារបង្រៀនប្រចាំខែតុលា និងលើកទិសដៅខែវិច្ឆិកា",
    category: "ប្រជុំបុគ្គលិក-គ្រូបង្រៀន",
    issuerDept: "ក្រសួងអប់រំ យុវជន និងកីឡា\nសាលាបឋមសិក្សាបុស្សធំ",
    issuerSub: "សាលាបឋមសិក្សាបុស្សធំ",
    respectTo: "លោកគ្រូ-អ្នកគ្រូ និងបុគ្គលិកអប់រំទាំងអស់",
    delegateTo: "លោកគ្រូ-អ្នកគ្រូគ្រប់កម្រិតថ្នាក់",
    purpose: "កិច្ចប្រជុំបូកសរុបការងារបង្រៀនប្រចាំខែតុលា និងលើកទិសដៅខែវិច្ឆិកា ឆ្នាំសិក្សា២០២៥-២០២៦។",
    lunarDate: "ថ្ងៃសុក្រ ៥កើត ខែអស្សុជ ឆ្នាំមមែ អដ្ឋស័ក ព.ស.២៥៧០",
    solarDate: "ត្រូវនឹងថ្ងៃទី៣០ ខែតុលា ឆ្នាំ២០២៦",
    date: "2026-10-30",
    time: "វេលាម៉ោង: ០៨:០០ ព្រឹក - ១១:៣០ ព្រឹក។",
    location: "នៅសាលប្រជុំធំ សាលាបឋមសិក្សាបុស្សធំ។",
    letterDate: "ថ្ងៃសុក្រ ៥កើត ខែអស្សុជ ឆ្នាំមមែ អដ្ឋស័ក ព.ស.២៥៧០\nកំពង់ចាម ថ្ងៃទី ២៥ ខែ តុលា ឆ្នាំ២០២៦",
    signatoryRole: "នាយកសាលា",
    signatoryName: "សុខ ផល្លា",
    chairperson: "លោកនាយក សុខ ផល្លា",
    recipient: "លោកគ្រូ-អ្នកគ្រូ និងបុគ្គលិកអប់រំទាំងអស់នៃសាលាបឋមសិក្សាបុស្សធំ",
    status: "upcoming",
    purpose: "ត្រួតពិនិត្យលទ្ធផលបង្រៀន កាលវិភាគប្រឡងឆមាសទី១ និងពង្រឹងវិន័យសិស្ស",
    attendees: [
      { id: "STF-001", name: "សុខ ផល្លា", gender: "ប្រុស", role: "នាយកសាលា", status: "present", note: "" },
      { id: "STF-002", name: "ឃុន សុខជា", gender: "ប្រុស", role: "នាយករង", status: "present", note: "" },
      { id: "STF-003", name: "លី ស្រីនិច", gender: "ស្រី", role: "គ្រូបង្រៀនថ្នាក់ទី១", status: "present", note: "" },
      { id: "STF-004", name: "ចាន់ សុផល", gender: "ប្រុស", role: "គ្រូបង្រៀនថ្នាក់ទី២", status: "present", note: "" },
      { id: "STF-005", name: "ស៊្រុន ធារ៉ា", gender: "ប្រុស", role: "គ្រូបង្រៀនថ្នាក់ទី៣", status: "excused", note: "សុំច្បាប់ឈឺ" },
      { id: "STF-006", name: "ម៉ៅ សុខា", gender: "ស្រី", role: "គ្រូបង្រៀនថ្នាក់ទី៤", status: "present", note: "" },
      { id: "STF-007", name: "គង់ សុជាតិ", gender: "ប្រុស", role: "គ្រូបង្រៀនថ្នាក់ទី៥", status: "present", note: "" },
      { id: "STF-008", name: "ហេង វិសាល", gender: "ប្រុស", role: "គ្រូបង្រៀនថ្នាក់ទី៦", status: "present", note: "" },
      { id: "STF-009", name: "ប៉ែន រស្មី", gender: "ស្រី", role: "បណ្ណារក្ស", status: "absent", note: "អវត្តមានឥតច្បាប់" },
      { id: "STF-010", name: "ឌុក ណារិទ្ធ", gender: "ប្រុស", role: "គណនេយ្យ/រដ្ឋបាល", status: "present", note: "" }
    ],
    agenda: [
      "១. មតិបើកអង្គប្រជុំរបស់លោកនាយកសាលា",
      "២. របាយការណ៍បូកសរុបលទ្ធផលបង្រៀន និងរៀនខែតុលា តាមកម្រិតថ្នាក់នីមួយៗ",
      "៣. ការរៀបចំកាលវិភាគ និងវិញ្ញាសាប្រឡងឆមាសទី១ ឆ្នាំសិក្សា ២០២៥-២០២៦",
      "៤. ការពង្រឹងអនាម័យ សណ្តាប់ធ្នាប់ និងការចូលរួមក្នុងយុទ្ធនាការសាលាស្អាត",
      "៥. មតិពិភាក្សា សំណូមពរ និងមតិបូកសរុបបិទអង្គប្រជុំ"
    ]
  },
  {
    id: "MTG-2026-002",
    meetingNo: "០២/២៦ ល.អ.ប",
    title: "កិច្ចប្រជុំគណៈកម្មការទ្រទ្រង់សាលា និងតំណាងមាតាបិតាសិស្ស",
    category: "ប្រជុំគណៈកម្មការ & មាតាបិតា",
    date: "2026-11-05",
    time: "០២:០០ រសៀល - ០៥:០០ ល្ងាច",
    location: "បន្ទប់បណ្ណាល័យ សាលាបឋមសិក្សាបុស្សធំ",
    chairperson: "លោកនាយក សុខ ផល្លា និងប្រធានគណៈកម្មការទ្រទ្រង់សាលា",
    recipient: "សមាជិកគណៈកម្មការទ្រទ្រង់សាលា និងតំណាងមាតាបិតាសិស្សគ្រប់កម្រិតថ្នាក់",
    status: "upcoming",
    purpose: "ពិភាក្សាអំពីការកែលម្អហេដ្ឋារចនាសម្ព័ន្ធសាលា និងការលើកទឹកចិត្តសិស្សក្រីក្រ",
    attendees: [
      { id: "STF-001", name: "សុខ ផល្លា", gender: "ប្រុស", role: "នាយកសាលា", status: "present", note: "" },
      { id: "STF-002", name: "ឃុន សុខជា", gender: "ប្រុស", role: "នាយករង", status: "present", note: "" },
      { id: "COM-001", name: "លោកតា អ៊ុំ សឿន", gender: "ប្រុស", role: "ប្រធានគណៈកម្មការទ្រទ្រង់", status: "present", note: "" },
      { id: "COM-002", name: "លោកស្រី មុំ វ៉ានី", gender: "ស្រី", role: "អនុប្រធានគណៈកម្មការ", status: "present", note: "" },
      { id: "PAR-001", name: "លោក ថៃ សារ៉ាត់", gender: "ប្រុស", role: "តំណាងមាតាបិតាថ្នាក់ទី១", status: "present", note: "" },
      { id: "PAR-002", name: "លោក តេង វិចិត្រ", gender: "ប្រុស", role: "តំណាងមាតាបិតាថ្នាក់ទី២", status: "present", note: "" },
      { id: "PAR-003", name: "លោកស្រី ព្រាប គន្ធា", gender: "ស្រី", role: "តំណាងមាតាបិតាថ្នាក់ទី៣", status: "present", note: "" },
      { id: "PAR-004", name: "លោក ឈូ វណ្ណា", gender: "ប្រុស", role: "តំណាងមាតាបិតាថ្នាក់ទី៤", status: "excused", note: "សុំច្បាប់ជាប់ធុរៈគ្រួសារ" },
      { id: "PAR-005", name: "លោកស្រី ស្រ៊ុន សុខុម", gender: "ស្រី", role: "តំណាងមាតាបិតាថ្នាក់ទី៥", status: "present", note: "" }
    ],
    agenda: [
      "១. ពិនិត្យវឌ្ឍនភាពនៃការសាងសង់របង និងសួនផ្កាបៃតងក្នុងសាលា",
      "២. គម្រោងផ្គត់ផ្គង់ទឹកស្អាត និងកន្លែងលាងដៃអនាម័យសម្រាប់កូនៗសិស្សានុសិស្ស",
      "៣. ការគាំទ្រសម្ភារសិក្សាដល់សិស្សមានជីវភាពខ្វះខាត និងអាហារូបករណ៍",
      "៤. មតិយោបល់របស់មាតាបិតាសិស្ស និងការសម្រេចរបស់អង្គប្រជុំ"
    ]
  },
  {
    id: "MTG-2026-003",
    meetingNo: "០៣/២៦ ល.អ.ប",
    title: "កិច្ចប្រជុំបច្ចេកទេសវិធីសាស្ត្របង្រៀនគណិតវិទ្យា និងភាសាខ្មែរថ្នាក់ដំបូង",
    category: "ប្រជុំបច្ចេកទេសគរុកោសល្យ",
    date: "2026-10-14",
    time: "០១:៣០ រសៀល - ០៤:៣០ ល្ងាច",
    location: "បន្ទប់កុំព្យូទ័រ និងបច្ចេកវិទ្យា",
    chairperson: "លោកគ្រូ ឃុន សុខជា (នាយករងទទួលបន្ទុកបច្ចេកទេស)",
    recipient: "លោកគ្រូ-អ្នកគ្រូបង្រៀនកម្រិតថ្នាក់ដំបូង (ថ្នាក់ទី១, ទី២ និង ទី៣)",
    status: "completed",
    purpose: "ចែករំលែកបទពិសោធន៍បង្រៀនអំណាន និងការគិតលេខរហ័សសម្រាប់ថ្នាក់ទី១ ដល់ទី៣",
    attendees: [
      { id: "STF-002", name: "ឃុន សុខជា", gender: "ប្រុស", role: "នាយករង", status: "present", note: "" },
      { id: "STF-003", name: "លី ស្រីនិច", gender: "ស្រី", role: "គ្រូបង្រៀនថ្នាក់ទី១", status: "present", note: "" },
      { id: "STF-004", name: "ចាន់ សុផល", gender: "ប្រុស", role: "គ្រូបង្រៀនថ្នាក់ទី២", status: "present", note: "" },
      { id: "STF-005", name: "ស៊្រុន ធារ៉ា", gender: "ប្រុស", role: "គ្រូបង្រៀនថ្នាក់ទី៣", status: "present", note: "" }
    ],
    agenda: [
      "១. ការអនុវត្តសៀវភៅជំនួយស្មារតីអំណានថ្នាក់ដំបូង",
      "២. គន្លឹះបង្កើតល្បែងសិក្សាគណិតវិទ្យាដើម្បីទាក់ទាញចំណាប់អារម្មណ៍សិស្ស",
      "៣. ការតាមដាន និងជួយសិស្សរៀនយឺត"
    ]
  }
];

// Initial Daily Attendance Records for Primary School Classes (ស្រង់វត្តមានប្រចាំថ្ងៃ)
export const generateInitialAttendanceRecords = () => {
  const records = {};
  
  // CLS-G1A student IDs (ថ្នាក់ទី១ "ក" - គ្រូ សុខ ផារ៉ា)
  const g1aStudents = [
    "BT-2026-011", "BT-2026-012", "BT-2026-013", "BT-2026-014", "BT-2026-015",
    "BT-2026-016", "BT-2026-017", "BT-2026-018", "BT-2026-019", "BT-2026-020",
    "BT-2026-021", "BT-2026-022", "BT-2026-023", "BT-2026-024", "BT-2026-025",
    "BT-2026-026", "BT-2026-027", "BT-2026-028", "BT-2026-029", "BT-2026-030"
  ];

  // Specific absence events for June 2026 (Realistic primary school pattern in Cambodia)
  const juneAbsences = {
    "2026-06-01": { "BT-2026-020": "excused" },
    "2026-06-02": { "BT-2026-016": "absent" },
    "2026-06-05": { "BT-2026-019": "excused" },
    "2026-06-08": { "BT-2026-011": "absent" },
    "2026-06-11": { "BT-2026-011": "excused" },
    "2026-06-12": { "BT-2026-012": "excused", "BT-2026-016": "absent" },
    "2026-06-15": { "BT-2026-019": "excused" },
    "2026-06-17": { "BT-2026-020": "excused" },
    "2026-06-23": { "BT-2026-014": "excused" },
    "2026-06-25": { "BT-2026-013": "absent" }
  };

  // June 2026 (1-30) for CLS-G1A
  for (let d = 1; d <= 30; d++) {
    const dt = new Date(2026, 5, d);
    if (dt.getDay() === 0) continue; // Skip Sunday
    const dateStr = `2026-06-${String(d).padStart(2, '0')}`;
    const key = `${dateStr}_CLS-G1A`;
    records[key] = {};
    const specific = juneAbsences[dateStr] || {};
    g1aStudents.forEach((stId) => {
      records[key][stId] = specific[stId] || "present";
    });
  }

  // June 2026 for CLS-G2A (ថ្នាក់ទី២ក)
  const g2aStudents = ["BT-2026-010", "BT-2026-027", "BT-2026-028", "BT-2026-029", "BT-2026-030", "BT-2026-031"];
  for (let d = 1; d <= 30; d++) {
    const dt = new Date(2026, 5, d);
    if (dt.getDay() === 0) continue;
    const dateStr = `2026-06-${String(d).padStart(2, '0')}`;
    const key = `${dateStr}_CLS-G2A`;
    records[key] = {};
    g2aStudents.forEach((stId) => {
      if (d === 3 && stId === "BT-2026-029") records[key][stId] = "excused";
      else if (d === 16 && stId === "BT-2026-030") records[key][stId] = "absent";
      else records[key][stId] = "present";
    });
  }

  // May 2026 (1-31)
  for (let d = 1; d <= 31; d++) {
    const dt = new Date(2026, 4, d);
    if (dt.getDay() === 0) continue; // Skip Sunday
    const dateStr = `2026-05-${String(d).padStart(2, '0')}`;
    const key = `${dateStr}_CLS-G1A`;
    records[key] = {};
    g1aStudents.forEach((stId) => {
      if (d === 8 && stId === "BT-2026-015") records[key][stId] = "excused";
      else if (d === 19 && stId === "BT-2026-018") records[key][stId] = "absent";
      else records[key][stId] = "present";
    });
  }

  // October 2025 (Beginning of school year)
  for (let d = 1; d <= 31; d++) {
    const dt = new Date(2025, 9, d);
    if (dt.getDay() === 0) continue;
    const dateStr = `2025-10-${String(d).padStart(2, '0')}`;
    const key = `${dateStr}_CLS-G1A`;
    records[key] = {};
    g1aStudents.forEach((stId) => {
      if (d === 6 && stId === "BT-2026-011") records[key][stId] = "excused";
      else records[key][stId] = "present";
    });
  }

  // Today's records for real-time dashboard & instant call
  const todayStr = new Date().toISOString().split('T')[0];
  const todayKeyG1A = `${todayStr}_CLS-G1A`;
  records[todayKeyG1A] = {};
  g1aStudents.forEach((stId) => {
    if (stId === "BT-2026-013") records[todayKeyG1A][stId] = "absent";
    else if (stId === "BT-2026-016") records[todayKeyG1A][stId] = "excused";
    else if (stId === "BT-2026-020") records[todayKeyG1A][stId] = "absent";
    else records[todayKeyG1A][stId] = "present";
  });

  return records;
};

export const initialAttendanceRecords = generateInitialAttendanceRecords();


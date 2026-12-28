// Subject configuration presets and initial data according to MoEYS standards and user requirements

export const SUBJECT_GROUPS = [
  { id: 'all', name: 'ទាំងអស់', color: '#4b5563', bg: '#f3f4f6' },
  { id: 'khmer', name: 'ភាសាខ្មែរ', color: '#1e40af', bg: '#dbeafe' },
  { id: 'math', name: 'គណិតវិទ្យា', color: '#b45309', bg: '#fef3c7' },
  { id: 'science', name: 'វិទ្យាសាស្ត្រ', color: '#047857', bg: '#d1fae5' },
  { id: 'social', name: 'សិក្សាសង្គម', color: '#6d28d9', bg: '#ede9fe' },
  { id: 'pe', name: 'អប់រំកាយ និងកីឡា', color: '#b91c1c', bg: '#fee2e2' },
  { id: 'art', name: 'អប់រំសិល្បៈ', color: '#be185d', bg: '#fce7f3' },
  { id: 'life-skills', name: 'បំណិនជីវិត', color: '#0e7490', bg: '#cffafe' },
  { id: 'foreign-lang', name: 'ភាសាបរទេស', color: '#0369a1', bg: '#e0f2fe' },
  { id: 'ict', name: 'ព័ត៌មានវិទ្យា', color: '#374151', bg: '#e5e7eb' }
];

// 20 Standard Subject Templates for Primary School matching user's exact specification
export const initialSubjectTemplates = [
  // 1-5: ភាសាខ្មែរ (Khmer Language - 5 skills)
  {
    id: 'subj-kh-01',
    name: 'សមត្ថភាពស្តាប់',
    group: 'ភាសាខ្មែរ',
    groupId: 'khmer',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ការស្តាប់យល់ ការចាប់អត្ថន័យ និងការឆ្លើយសំណួរតាមការស្តាប់'
  },
  {
    id: 'subj-kh-02',
    name: 'សមត្ថភាពសរសេរ',
    group: 'ភាសាខ្មែរ',
    groupId: 'khmer',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ការសរសេរតាមអាន ការតែងសេចក្តី និងអក្ខរាវិរុទ្ធ'
  },
  {
    id: 'subj-kh-03',
    name: 'សមត្ថភាពអាន',
    group: 'ភាសាខ្មែរ',
    groupId: 'khmer',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ការអានអត្ថបទ ការយល់ន័យពាក្យ និងការបញ្ចេញសំឡេង'
  },
  {
    id: 'subj-kh-04',
    name: 'សមត្ថភាពនិយាយ',
    group: 'ភាសាខ្មែរ',
    groupId: 'khmer',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ការសន្ទនា ការឆ្លើយសំណួរមាត់ទទេ និងការរៀបរាប់ឡើងវិញ'
  },
  {
    id: 'subj-kh-05',
    name: 'មេសូត្រ',
    group: 'ភាសាខ្មែរ',
    groupId: 'khmer',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ការទន្ទេញចាំមាត់ កំណាព្យ និងបទសូត្រគំរូ'
  },
  {
    id: 'subj-kh-06',
    name: 'អក្សរផ្ចង់',
    group: 'ភាសាខ្មែរ',
    groupId: 'khmer',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ការសរសេរអក្សរផ្ចង់ ទម្រង់អក្សរខ្មែរស្អាត និងរបៀបសរសេរត្រឹមត្រូវ'
  },

  // 6-11: គណិតវិទ្យា (Mathematics - 6 skills)
  {
    id: 'subj-math-01',
    name: 'ចំនួន',
    group: 'គណិតវិទ្យា',
    groupId: 'math',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ការរាប់ ការប្រៀបធៀប និងប្រមាណវិធីលើចំនួន'
  },
  {
    id: 'subj-math-02',
    name: 'រង្វាស់រង្វាល់',
    group: 'គណិតវិទ្យា',
    groupId: 'math',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ប្រវែង ទម្ងន់ ចំណុះ ពេលវេលា និងរូបិយវត្ថុ'
  },
  {
    id: 'subj-math-03',
    name: 'ធរណីមាត្រ',
    group: 'គណិតវិទ្យា',
    groupId: 'math',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'បន្ទាត់ មុំ រូបធរណីមាត្រប្លង់ និងមាឌ'
  },
  {
    id: 'subj-math-04',
    name: 'ពិជគណិត',
    group: 'គណិតវិទ្យា',
    groupId: 'math',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'លំនាំគំរូ សមីការងាយៗ និងទំនាក់ទំនងលេខ'
  },
  {
    id: 'subj-math-05',
    name: 'ស្តិតិ',
    group: 'គណិតវិទ្យា',
    groupId: 'math',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ការប្រមូលទិន្នន័យ តារាងទិន្នន័យ និងក្រាបទិន្នន័យ'
  },
  {
    id: 'subj-math-06',
    name: 'នព្វន្ធ',
    group: 'គណិតវិទ្យា',
    groupId: 'math',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ការដោះស្រាយលំហាត់លេខនព្វន្ធ និងចំណោទជាក់ស្តែង'
  },

  // 12: វិទ្យាសាស្ត្រ (Science - 1 skill)
  {
    id: 'subj-sci-01',
    name: 'វិទ្យាសាស្រ្ត',
    group: 'វិទ្យាសាស្ត្រ',
    groupId: 'science',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'រូបធាតុ ថាមពល កម្លាំង និងបាតុភូតធម្មជាតិ'
  },

  // 13-15: សិក្សាសង្គម (Social Studies - 3 skills)
  {
    id: 'subj-soc-01',
    name: 'សីលធម៌-ពលរដ្ឋវិជ្ជា',
    group: 'សិក្សាសង្គម',
    groupId: 'social',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ការគោរពវិន័យ សីលធម៌រស់នៅ និងតួនាទីពលរដ្ឋល្អ'
  },
  {
    id: 'subj-soc-02',
    name: 'ភូមិវិទ្យា',
    group: 'សិក្សាសង្គម',
    groupId: 'social',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ទីតាំងភូមិសាស្ត្រ ផែនទី និងអាកាសធាតុ'
  },
  {
    id: 'subj-soc-03',
    name: 'ប្រវត្តិវិទ្យា',
    group: 'សិក្សាសង្គម',
    groupId: 'social',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ប្រវត្តិសាស្ត្រខ្មែរ បេតិកភណ្ឌវប្បធម៌ និងបុព្វបុរស'
  },

  // 16-20: មុខវិជ្ជាផ្សេងៗ/ឯករាជ្យ
  {
    id: 'subj-art-01',
    name: 'គេហវិទ្យា-អប់រំសិល្ប',
    group: 'អប់រំសិល្បៈ',
    groupId: 'art',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ការរៀបចំគេហដ្ឋាន ការគូររូប ចម្រៀង និងសិល្បៈ'
  },
  {
    id: 'subj-pe-01',
    name: 'អប់រំកាយ-កីឡា',
    group: 'អប់រំកាយ និងកីឡា',
    groupId: 'pe',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'កាយវប្បកម្ម ល្បែងប្រជាប្រិយ និងបច្ចេកទេសកីឡាមូលដ្ឋាន'
  },
  {
    id: 'subj-health-01',
    name: 'សុខភាព-អនាម័យ',
    group: 'សុខភាព និងអនាម័យ',
    groupId: 'health',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'អនាម័យផ្ទាល់ខ្លួន សុវត្ថិភាពចំណីអាហារ និងការថែទាំសុខភាព'
  },
  {
    id: 'subj-foreign-01',
    name: 'ភាសាបរទេស',
    group: 'ភាសាបរទេស',
    groupId: 'foreign-lang',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ការសិក្សាភាសាអង់គ្លេស និងការប្រាស្រ័យទាក់ទងមូលដ្ឋាន'
  },
  {
    id: 'subj-life-01',
    name: 'អប់រំបំណិនជីវិត',
    group: 'បំណិនជីវិត',
    groupId: 'life-skills',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ការងារផ្ទះ ថែទាំសួន ការសន្សំសំចៃ និងទំនាក់ទំនងសង្គម'
  }
];

// Additional / Elective Subjects
export const initialAdditionalSubjects = [
  {
    id: 'add-subj-01',
    name: 'ភាសាអង់គ្លេស',
    group: 'ភាសាបរទេស',
    groupId: 'foreign-lang',
    maxScore: 10,
    deductionScore: '',
    isSelected: true,
    grades: [4, 5, 6],
    description: 'ភាសាអង់គ្លេសបឋម (Listening & Basic Speaking)'
  },
  {
    id: 'add-subj-02',
    name: 'កុំព្យូទ័រ និងបច្ចេកវិទ្យា (ICT)',
    group: 'ព័ត៌មានវិទ្យា',
    groupId: 'ict',
    maxScore: 10,
    deductionScore: '',
    isSelected: false,
    grades: [4, 5, 6],
    description: 'ចំណេះដឹងកុំព្យូទ័រមូលដ្ឋាន និងការវាយអត្ថបទ'
  },
  {
    id: 'add-subj-03',
    name: 'របាំប្រពៃណីខ្មែរ',
    group: 'អប់រំសិល្បៈ',
    groupId: 'art',
    maxScore: 10,
    deductionScore: '',
    isSelected: false,
    grades: [1, 2, 3, 4, 5, 6],
    description: 'ក្បាច់របាំជូនពរ និងរបាំប្រពៃណីកុមារ'
  },
  {
    id: 'add-subj-04',
    name: 'កាយរឹទ្ធិ និងយុវជនកាកបាទក្រហម',
    group: 'សកម្មភាពសង្គម',
    groupId: 'social',
    maxScore: 10,
    deductionScore: '',
    isSelected: false,
    grades: [3, 4, 5, 6],
    description: 'ការជួយសង្គ្រោះបឋម និងស្មារតីសាមគ្គីភាព'
  }
];

// MoEYS Index & Grading Rubric Table
export const initialRubricTable = [
  {
    grade: 'A',
    evaluation: 'ល្អប្រសើរ',
    minPercent: 90,
    maxPercent: 100,
    color: '#166534',
    bgColor: '#dcfce7',
    badgeBorder: '#86efac',
    description: 'ទទួលបានលទ្ធផលឆ្នើម និងពូកែគ្រប់សមត្ថភាព',
    status: 'ជាប់'
  },
  {
    grade: 'B',
    evaluation: 'ល្អណាស់',
    minPercent: 80,
    maxPercent: 89.99,
    color: '#15803d',
    bgColor: '#f0fdf4',
    badgeBorder: '#bbf7d0',
    description: 'មានការយល់ដឹង និងសមត្ថភាពខ្ពស់',
    status: 'ជាប់'
  },
  {
    grade: 'C',
    evaluation: 'ល្អ',
    minPercent: 65,
    maxPercent: 79.99,
    color: '#1d4ed8',
    bgColor: '#eff6ff',
    badgeBorder: '#bfdbfe',
    description: 'ឆ្លើយតបបានតាមស្តង់ដារសមត្ថភាពកំណត់',
    status: 'ជាប់'
  },
  {
    grade: 'D',
    evaluation: 'មធ្យម',
    minPercent: 50,
    maxPercent: 64.99,
    color: '#b45309',
    bgColor: '#fffbeb',
    badgeBorder: '#fde68a',
    description: 'កម្រិតមធ្យម ឆ្លងផុតលក្ខខណ្ឌអប្បបរមា',
    status: 'ជាប់'
  },
  {
    grade: 'E',
    evaluation: 'ខ្សោយ (មូលដ្ឋាន)',
    minPercent: 40,
    maxPercent: 49.99,
    color: '#c2410c',
    bgColor: '#fff7ed',
    badgeBorder: '#fed7aa',
    description: 'ត្រូវការជំនួយបន្ថែម និងការបំប៉នពិសេស',
    status: 'សម្រេចតាមលក្ខខណ្ឌ'
  },
  {
    grade: 'F',
    evaluation: 'ខ្សោយខ្លាំង',
    minPercent: 0,
    maxPercent: 39.99,
    color: '#b91c1c',
    bgColor: '#fef2f2',
    badgeBorder: '#fecaca',
    description: 'មិនទាន់ឆ្លើយតបបានតាមស្តង់ដារសមត្ថភាព',
    status: 'ធ្លាក់'
  }
];


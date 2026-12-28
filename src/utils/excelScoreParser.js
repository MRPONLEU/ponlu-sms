import * as XLSX from 'xlsx';
import {
  cleanKhmerText,
  khmerToArabicNums,
  matchClassFromKhmerString
} from './excelStudentParser.js';

export const KHMER_MONTHS = [
  'មករា',
  'កុម្ភៈ',
  'មីនា',
  'មេសា',
  'ឧសភា',
  'មិថុនា',
  'កក្កដា',
  'សីហា',
  'កញ្ញា',
  'តុលា',
  'វិច្ឆិកា',
  'ធ្នូ'
];

/**
 * Normalize a Khmer/English string for fuzzy comparison (headers or student names).
 * Removes zero-width characters, punctuation, spaces, and unifies common Khmer spelling variants.
 */
export function normalizeMatchKey(str) {
  return khmerToArabicNums(cleanKhmerText(str))
    .toLowerCase()
    // Normalize common Khmer subscript ordering / variant spellings
    .replace(/្ដ/g, '្ត')
    .replace(/សាស្រ្ត/g, 'សាស្ត្រ')
    .replace(/សិល្ប៍/g, 'សិល្ប')
    .replace(/សិល្បៈ/g, 'សិល្ប')
    .replace(/សិល្បះ/g, 'សិល្ប')
    .replace(/ស្ថិតិ/g, 'ស្តិតិ')
    .replace(/នព្វន្ត/g, 'នព្វន្ធ')
    .replace(/(\d+)\s*(?:ពិន្ទុ|pts?|points?)?/g, '$1')
    .replace(/[\s\-_–—/\\()[\]{}:.,;!?'"`«»•·]+/g, '')
    .trim();
}

/**
 * Clean header label for saving mapping keys (keeps Khmer words, strips only zero-width chars,
 * extra spaces, and trailing score hints like "(10)" or "/50").
 */
export function normalizeColumnKey(str) {
  return khmerToArabicNums(cleanKhmerText(str))
    .replace(/[\s]*[([]?\s*(?:\/\s*)?(?:ពិន្ទុពេញ\s*[:=]?\s*)?(?:100|50|40|30|25|20|15|10|5)\s*(?:ពិន្ទុ|pts?)?\s*[)\]]?$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/សាស្រ្ត/g, 'សាស្ត្រ')
    .trim()
    .toLowerCase();
}

/**
 * Normalized student name key (independent of spaces and invisible chars).
 */
export function normalizeStudentNameKey(str) {
  return cleanKhmerText(str)
    .replace(/^(?:កុមារា|កុមារី|សិស្ស|ឈ្មោះ)\s*/g, '')
    .replace(/[\s\-_–—.·]+/g, '')
    .replace(/្ដ/g, '្ត')
    .toLowerCase();
}

/**
 * Levenshtein distance for small Khmer strings (student names / headers).
 */
function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = new Array(b.length + 1);
  const curr = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function stringSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  return maxLen === 0 ? 1 : (maxLen - levenshtein(a, b)) / maxLen;
}

/**
 * Extract numeric score from a cell (supports Khmer digits, comma decimals, blanks).
 */
export function parseNumericScore(val) {
  if (val === null || val === undefined) return { value: null, isBlank: true, isInvalid: false };
  if (typeof val === 'number') {
    if (Number.isNaN(val) || !Number.isFinite(val)) {
      return { value: null, isBlank: true, isInvalid: true };
    }
    return { value: val, isBlank: false, isInvalid: false };
  }
  const cleaned = khmerToArabicNums(cleanKhmerText(val)).replace(',', '.');
  if (cleaned === '' || cleaned === '-' || cleaned === '—' || cleaned === '–') {
    return { value: null, isBlank: true, isInvalid: false };
  }
  // Ignore common absent markers in score sheets (treat as blank or invalid?)
  if (/^(?:អ|ច|ច្ប|n\/a|na|abs|absent)$/i.test(cleaned)) {
    return { value: null, isBlank: true, isInvalid: false, marker: cleaned };
  }
  const match = cleaned.match(/^-?\d+(?:\.\d+)?$/);
  if (!match) {
    return { value: null, isBlank: false, isInvalid: true, raw: cleaned };
  }
  return { value: parseFloat(match[0]), isBlank: false, isInvalid: false };
}

/**
 * Try to extract maxScore hint from a column header label like "សរសេរ (50)" or "អាន / 10".
 */
export function detectMaxScoreFromHeader(headerLabel) {
  const s = khmerToArabicNums(cleanKhmerText(headerLabel));
  const m =
    s.match(/(?:\/|ពេញ\s*[:=]?\s*|\(\s*|\[|\s)\s*(5|10|15|20|25|30|40|50|60|70|80|90|100)\s*(?:ពិន្ទុ|pts?|points?)?\s*[)\]]?\s*$/i) ||
    s.match(/(\d+(?:\.\d+)?)\s*(?:ពិន្ទុ|pts?)/i);
  if (m) {
    const n = parseFloat(m[1]);
    if (n > 0 && n <= 200) return n;
  }
  return null;
}

/**
 * Common metadata / summary column patterns that should be skipped by default.
 */
const IGNORE_COL_PATTERNS = [
  /^ល\.?\s*រ\.?$/i,
  /^no\.?$/i,
  /^#$/,
  /អត្តលេខ/,
  /លេខកូដ/,
  /student\s*id/i,
  /^id$/i,
  /គោត្តនាម/,
  /នាមត្រកូល/,
  /ឈ្មោះ/,
  /name/i,
  /ភេទ/,
  /gender/i,
  /sex/i,
  /ថ្ងៃខែឆ្នាំកំណើត/,
  /កំណើត/,
  /dob/i,
  /birth/i,
  /អាយុ/,
  /age/i,
  /សរុប/,
  /total/i,
  /sum/i,
  /មធ្យម/,
  /average/i,
  /avg/i,
  /ភាគរយ/,
  /%/,
  /percent/i,
  /gpa/i,
  /ចំណាត់ថ្នាក់/,
  /rank/i,
  /និទ្ទេស/,
  /grade\s*letter/i,
  /វាយតម្លៃ/,
  /លទ្ធផល/,
  /result/i,
  /អវត្តមាន/,
  /វត្តមាន/,
  /ច្បាប់/,
  /ការរស់នៅ/,
  /ពលកម្ម/,
  /absent/i,
  /ផ្សេង\s*ៗ/,
  /កំណត់សម្គាល់/,
  /remark/i,
  /note/i,
  /ទូរស័ព្ទ|ទូរសព្ទ|phone/i,
  /អាសយដ្ឋាន|address/i
];

function isIgnoredMetaColumn(headerText) {
  const clean = cleanKhmerText(headerText);
  if (!clean) return true;
  return IGNORE_COL_PATTERNS.some((re) => re.test(clean));
}

function isNameHeader(cellText) {
  const c = cleanKhmerText(cellText).toLowerCase();
  if (!c) return false;
  return (
    c.includes('គោត្តនាម') ||
    c.includes('នាមត្រកូល') ||
    c.includes('ឈ្មោះសិស្ស') ||
    c.includes('ឈ្មោះ') ||
    c === 'នាម' ||
    c.includes('student name') ||
    c === 'name' ||
    c.includes('full name')
  );
}

/**
 * Built-in alias dictionary mapping common PLP/MoEYS variations to SMS subject IDs or normalized keywords.
 */
const SUBJECT_ALIASES = [
  { id: 'subj-kh-01', keywords: ['សមត្ថភាពស្តាប់', 'ស្តាប់', 'listening', 'ការស្តាប់'] },
  { id: 'subj-kh-02', keywords: ['សមត្ថភាពសរសេរ', 'សរសេរ', 'សរសេរតាមអាន', 'តែងសេចក្តី', 'អក្ខរាវិរុទ្ធ', 'writing'] },
  { id: 'subj-kh-03', keywords: ['សមត្ថភាពអាន', 'អាន', 'អានយល់', 'reading', 'ការអាន'] },
  { id: 'subj-kh-04', keywords: ['សមត្ថភាពនិយាយ', 'និយាយ', 'speaking', 'ការនិយាយ'] },
  { id: 'subj-kh-05', keywords: ['មេសូត្រ', 'សូត្រ', 'ទន្ទេញ', 'កំណាព្យ', 'recitation'] },
  { id: 'subj-kh-06', keywords: ['អក្សរផ្ចង់', 'សរសេរផ្ចង់', 'ផ្ចង់', 'calligraphy', 'penmanship'] },
  { id: 'subj-math-01', keywords: ['ចំនួន', 'number', 'numbers'] },
  { id: 'subj-math-02', keywords: ['រង្វាស់រង្វាល់', 'រង្វាស់', 'រង្វាល់', 'measurement'] },
  { id: 'subj-math-03', keywords: ['ធរណីមាត្រ', 'ធរណី', 'geometry'] },
  { id: 'subj-math-04', keywords: ['ពិជគណិត', 'algebra'] },
  { id: 'subj-math-05', keywords: ['ស្តិតិ', 'ស្ថិតិ', 'statistics', 'stat'] },
  { id: 'subj-math-06', keywords: ['នព្វន្ធ', 'នព្វន្ត', 'ចំណោទ', 'arithmetic'] },
  { id: 'subj-sci-01', keywords: ['វិទ្យាសាស្ត្រ', 'វិទ្យាសាស្រ្ត', 'science'] },
  { id: 'subj-soc-01', keywords: ['សីលធម៌ពលរដ្ឋវិជ្ជា', 'សីលធម៌ពលរដ្ឋវិទ្យា', 'សីលធម៌ពលរដ្ឋ', 'សីលធម៌', 'ពលរដ្ឋវិជ្ជា', 'ពលរដ្ឋ', 'civics', 'moral'] },
  { id: 'subj-soc-02', keywords: ['ភូមិវិទ្យា', 'ភូមិ', 'geography'] },
  { id: 'subj-soc-03', keywords: ['ប្រវត្តិវិទ្យា', 'ប្រវត្តិ', 'history'] },
  { id: 'subj-art-01', keywords: ['គេហវិទ្យាអប់រំសិល្ប', 'គេហវិទ្យាអប់រំសិល្បៈ', 'គេហវិទ្យា', 'អប់រំសិល្បៈ', 'អប់រំសិល្ប', 'សិល្បៈគំនូរ', 'សិល្បះគំនូរ', 'សិល្បៈ', 'សិល្បះ', 'គំនូរ', 'homeeconomics', 'art'] },
  { id: 'subj-pe-01', keywords: ['អប់រំកាយកីឡា', 'អប់រំកាយនិងកីឡា', 'អប់រំកាយ', 'កីឡា', 'physicaleducation', 'pe', 'sport'] },
  { id: 'subj-health-01', keywords: ['សុខភាពអនាម័យ', 'សុខភាព', 'អនាម័យ', 'health', 'hygiene'] },
  { id: 'subj-foreign-01', keywords: ['ភាសាបរទេស', 'foreignlanguage'] },
  { id: 'add-subj-01', keywords: ['ភាសាអង់គ្លេស', 'អង់គ្លេស', 'english'] },
  { id: 'subj-life-01', keywords: ['អប់រំបំណិនជីវិត', 'បំណិនជីវិត', 'បំណិន', 'lifeskills'] },
  { id: 'add-subj-02', keywords: ['កុំព្យូទ័រ', 'ព័ត៌មានវិទ្យា', 'ict', 'computer'] },
  { id: 'add-subj-03', keywords: ['របាំប្រពៃណីខ្មែរ', 'របាំ'] },
  { id: 'add-subj-04', keywords: ['កាយរឹទ្ធិ', 'កាកបាទក្រហម'] }
];

/**
 * Normalize worksheet !ref and expand merged cell values into a 2D array
 * (only for top header rows so we never blow up memory on huge merged footers).
 */
function sheetToRowsWithMerges(sheet, maxMergeExpandRow = 45) {
  const cellKeys = Object.keys(sheet).filter((k) => !k.startsWith('!'));
  if (cellKeys.length > 0) {
    let maxR = 0;
    let maxC = 0;
    for (const key of cellKeys) {
      const decoded = XLSX.utils.decode_cell(key);
      if (decoded.r > maxR) maxR = decoded.r;
      if (decoded.c > maxC) maxC = decoded.c;
    }
    sheet['!ref'] = XLSX.utils.encode_range({
      s: { r: 0, c: 0 },
      e: { r: maxR, c: maxC }
    });
  }

  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  const merges = sheet['!merges'] || [];
  merges.forEach((m) => {
    if (m.s.r > maxMergeExpandRow) return;
    const topLeftVal = rows[m.s.r]?.[m.s.c];
    if (topLeftVal === undefined || topLeftVal === '') return;
    const endR = Math.min(m.e.r, maxMergeExpandRow, rows.length - 1);
    for (let r = m.s.r; r <= endR; r++) {
      if (!rows[r]) rows[r] = [];
      for (let c = m.s.c; c <= m.e.c; c++) {
        if (rows[r][c] === undefined || rows[r][c] === '') {
          rows[r][c] = topLeftVal;
        }
      }
    }
  });
  return rows;
}

/**
 * Inspect workbook and list sheets so the user can switch sheets if needed.
 */
export async function readScoreWorkbook(fileOrArrayBuffer, fileName = '') {
  let arrayBuffer;
  if (fileOrArrayBuffer instanceof ArrayBuffer) {
    arrayBuffer = fileOrArrayBuffer;
  } else if (fileOrArrayBuffer && typeof fileOrArrayBuffer.arrayBuffer === 'function') {
    arrayBuffer = await fileOrArrayBuffer.arrayBuffer();
    if (!fileName && fileOrArrayBuffer.name) fileName = fileOrArrayBuffer.name;
  } else {
    throw new Error('ទិន្នន័យឯកសារមិនត្រឹមត្រូវ');
  }
  const workbook = XLSX.read(arrayBuffer, { type: 'array', cellDates: false });
  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('មិនមានសន្លឹកកិច្ចការ (Worksheet) ក្នុងឯកសារនេះឡើយ');
  }
  return { workbook, sheetNames: workbook.SheetNames, fileName };
}

/**
 * Find the best sheet automatically (prefers sheets mentioning ពិន្ទុ / score / grade).
 */
export function pickDefaultScoreSheet(sheetNames = []) {
  const scoreSheet = sheetNames.find(
    (n) => /ពិន្ទុ|score|grade|result|តារាង/i.test(n)
  );
  return scoreSheet || sheetNames[0] || '';
}

/**
 * Match a single student row from Excel against existing studentList (strictly ORDER-INDEPENDENT).
 * Layers:
 *  1) Exact ID match (អត្តលេខ)
 *  2) Exact normalized Khmer name match (prefers same class; flags duplicates as ambiguous)
 *  3) Fuzzy Khmer name similarity (>= 0.78)
 *  4) Unmatched (user can pick manually, skip, or auto-create)
 */
export function matchStudentRecord({ excelId, nameKh, gender }, classStudents = [], allStudents = []) {
  const cleanId = cleanKhmerText(excelId);
  const nameKey = normalizeStudentNameKey(nameKh);

  // Layer 1: Exact student ID
  if (cleanId) {
    const byId =
      classStudents.find((s) => cleanKhmerText(s.id).toLowerCase() === cleanId.toLowerCase()) ||
      allStudents.find((s) => cleanKhmerText(s.id).toLowerCase() === cleanId.toLowerCase());
    if (byId) {
      return {
        matchedStudent: byId,
        matchedStudentId: byId.id,
        matchType: 'id',
        confidence: 1,
        candidates: [byId]
      };
    }
  }

  // Layer 2: Exact normalized Khmer name (same class first)
  if (nameKey) {
    const exactInClass = classStudents.filter((s) => normalizeStudentNameKey(s.nameKh) === nameKey);
    if (exactInClass.length === 1) {
      return {
        matchedStudent: exactInClass[0],
        matchedStudentId: exactInClass[0].id,
        matchType: 'name',
        confidence: 1,
        candidates: exactInClass
      };
    }
    if (exactInClass.length > 1) {
      // Narrow by gender if possible
      const byGender = exactInClass.filter((s) => s.gender === gender);
      if (byGender.length === 1) {
        return {
          matchedStudent: byGender[0],
          matchedStudentId: byGender[0].id,
          matchType: 'name',
          confidence: 0.98,
          candidates: exactInClass
        };
      }
      return {
        matchedStudent: exactInClass[0],
        matchedStudentId: '',
        matchType: 'ambiguous',
        confidence: 0.9,
        candidates: exactInClass
      };
    }

    const exactGlobal = allStudents.filter((s) => normalizeStudentNameKey(s.nameKh) === nameKey);
    if (exactGlobal.length === 1) {
      return {
        matchedStudent: exactGlobal[0],
        matchedStudentId: exactGlobal[0].id,
        matchType: 'name_other_class',
        confidence: 0.95,
        candidates: exactGlobal
      };
    }
    if (exactGlobal.length > 1) {
      return {
        matchedStudent: null,
        matchedStudentId: '',
        matchType: 'ambiguous',
        confidence: 0.85,
        candidates: exactGlobal
      };
    }

    // Layer 3: Fuzzy name match within the class (handles minor typos / missing vowel / swapped space)
    const pool = classStudents.length > 0 ? classStudents : allStudents;
    const scored = pool
      .map((s) => ({
        student: s,
        score: stringSimilarity(nameKey, normalizeStudentNameKey(s.nameKh))
      }))
      .filter((item) => item.score >= 0.72)
      .sort((a, b) => b.score - a.score);

    if (scored.length > 0 && scored[0].score >= 0.78) {
      return {
        matchedStudent: scored[0].student,
        matchedStudentId: scored[0].student.id,
        matchType: 'fuzzy',
        confidence: Number(scored[0].score.toFixed(2)),
        candidates: scored.slice(0, 3).map((x) => x.student)
      };
    }
    if (scored.length > 0) {
      return {
        matchedStudent: null,
        matchedStudentId: '',
        matchType: 'unmatched',
        confidence: Number(scored[0].score.toFixed(2)),
        candidates: scored.slice(0, 3).map((x) => x.student)
      };
    }
  }

  // Layer 4: Unmatched
  return {
    matchedStudent: null,
    matchedStudentId: '',
    matchType: 'unmatched',
    confidence: 0,
    candidates: []
  };
}

/**
 * Re-run student matching when user switches target class in Step 1.
 */
export function rematchStudentsForClass(parsedStudents = [], targetClassId = '', classList = [], studentList = []) {
  const targetClass = classList.find((c) => c.id === targetClassId);
  const classStudents = studentList.filter(
    (s) => !targetClassId || s.classId === targetClassId || (targetClass && s.className === targetClass.name)
  );
  return parsedStudents.map((row) => {
    const match = matchStudentRecord(row, classStudents, studentList);
    return {
      ...row,
      matchedStudent: match.matchedStudent,
      matchedStudentId: match.matchedStudentId,
      matchType: match.matchType,
      matchConfidence: match.confidence,
      matchCandidates: match.candidates
    };
  });
}

/**
 * Parse a specific sheet of a PLP Excel score file.
 */
export function parseScoreSheet(workbook, sheetName, classList = [], studentList = [], fileName = '') {
  try {
    const sheet = workbook?.Sheets?.[sheetName];
    if (!sheet) {
      throw new Error(`រកមិនឃើញ Sheet "${sheetName}"`);
    }

    const rawRows = sheetToRowsWithMerges(sheet, 45);
    if (!rawRows || rawRows.length === 0) {
      throw new Error('សន្លឹកកិច្ចការ (Sheet) នេះទទេ');
    }

    let detectedClassStr = '';
    let detectedMonth = new Date().getMonth() + 1;
    let detectedYear = new Date().getFullYear();
    let headerRowIndex = -1;

    // Detect metadata & header row
    for (let i = 0; i < Math.min(rawRows.length, 40); i++) {
      const row = rawRows[i];
      if (!Array.isArray(row)) continue;
      const rowCombined = row.map(cleanKhmerText).filter(Boolean).join(' ');

      if (!detectedClassStr && rowCombined.includes('ថ្នាក់')) {
        const classMatch = rowCombined.match(/ថ្នាក់(?:\s*ទី)?[:\s]*([0-9\u17E0-\u17E9]+[\s\-_]*[ក-អA-Za-z]?)/);
        detectedClassStr = classMatch ? classMatch[1] : rowCombined;
      }

      if (rowCombined.includes('ប្រចាំខែ') || rowCombined.includes('ខែ')) {
        const foundMonthIdx = KHMER_MONTHS.findIndex((m) => rowCombined.includes(m));
        if (foundMonthIdx !== -1) detectedMonth = foundMonthIdx + 1;
        const arabicRow = khmerToArabicNums(rowCombined);
        const yearMatch = arabicRow.match(/20\d{2}/);
        if (yearMatch) detectedYear = parseInt(yearMatch[0], 10);
      }

      const nameIdx = row.findIndex((cell) => isNameHeader(cell));
      if (nameIdx !== -1) {
        // Check this row or next row has at least 2 non-empty headers to the right (subject columns)
        const nonEmptyCount = row.filter((cell) => cleanKhmerText(cell) !== '').length;
        const nextRow = rawRows[i + 1] || [];
        const nextNonEmpty = nextRow.filter((cell) => cleanKhmerText(cell) !== '').length;
        if (nonEmptyCount >= 4 || nextNonEmpty >= 4) {
          headerRowIndex = i;
          break;
        }
      }
    }

    // Fallback month/year from filename
    if (fileName) {
      const fnArabic = khmerToArabicNums(fileName);
      const fnMonthIdx = KHMER_MONTHS.findIndex((m) => fileName.includes(m));
      if (fnMonthIdx !== -1) detectedMonth = fnMonthIdx + 1;
      const fnMatch = fnArabic.match(/(\d{1,2})[-_](\d{4})/);
      if (fnMatch) {
        const m = parseInt(fnMatch[1], 10);
        const y = parseInt(fnMatch[2], 10);
        if (m >= 1 && m <= 12) detectedMonth = m;
        if (y >= 2000 && y <= 2100) detectedYear = y;
      }
      if (!detectedClassStr) {
        const fnCls = fnArabic.match(/([1-6])[\s\-_]*([ក-អA-Za-z])/);
        if (fnCls) detectedClassStr = `${fnCls[1]}-${fnCls[2]}`;
      }
    }

    if (headerRowIndex === -1) {
      throw new Error('រកមិនឃើញក្បាលតារាងពិន្ទុ (ជួរ "គោត្តនាម និងនាម" និងមុខវិជ្ជា) ឡើយ។ សូមពិនិត្យ Sheet ឬទម្រង់ឯកសារ!');
    }

    // Detect whether the row directly below headerRowIndex is a sub-header row (e.g., ភាសាខ្មែរ -> ស្តាប់ | សរសេរ | អាន)
    const primaryHeaderRow = rawRows[headerRowIndex] || [];
    const nextRow = rawRows[headerRowIndex + 1] || [];
    const nameCol = primaryHeaderRow.findIndex((cell) => isNameHeader(cell));

    let hasTwoRowHeader = false;
    if (rawRows.length > headerRowIndex + 2) {
      const nextNameCell = cleanKhmerText(nextRow[nameCol]);
      const nextSubHeaders = nextRow.slice(nameCol + 1).filter((c) => {
        const t = cleanKhmerText(c);
        if (!t) return false;
        const parsed = parseNumericScore(t);
        return parsed.isInvalid; // text header, not numeric score
      }).length;
      const sameNameOrEmpty = !nextNameCell || isNameHeader(nextNameCell);
      if (sameNameOrEmpty && nextSubHeaders >= 2) {
        hasTwoRowHeader = true;
      }
    }

    // Optional third row check for pure max-score hints row (e.g., blank name & numbers like 10, 10, 10)
    let startDataRow = headerRowIndex + (hasTwoRowHeader ? 2 : 1);
    let maxScoreHintRow = null;
    if (rawRows.length > startDataRow) {
      const probeRow = rawRows[startDataRow] || [];
      const probeName = cleanKhmerText(probeRow[nameCol]);
      const probeJoined = probeRow.map(cleanKhmerText).join(' ');
      const probeNums = probeRow.slice(nameCol + 1).filter((c) => {
        const p = parseNumericScore(c);
        return !p.isBlank && !p.isInvalid && p.value > 0 && p.value <= 100;
      }).length;
      if ((!probeName || /ពិន្ទុពេញ|max|ពេញ/.test(probeJoined.toLowerCase())) && probeNums >= 2) {
        maxScoreHintRow = probeRow;
        startDataRow += 1;
      }
    }

    const totalCols = Math.max(
      primaryHeaderRow.length,
      hasTwoRowHeader ? nextRow.length : 0,
      ...rawRows.slice(startDataRow, startDataRow + 5).map((r) => (Array.isArray(r) ? r.length : 0))
    );

    // Build combined column headers
    const rawColMeta = [];
    for (let c = 0; c < totalCols; c++) {
      const h1 = cleanKhmerText(primaryHeaderRow[c]);
      const h2 = hasTwoRowHeader ? cleanKhmerText(nextRow[c]) : '';
      let label = '';
      let subLabel = h2 || h1;
      let groupLabel = hasTwoRowHeader && h1 && h2 && h1 !== h2 ? h1 : '';
      if (hasTwoRowHeader) {
        if (h2 && h1 && h2 !== h1) {
          label = `${h1} - ${h2}`;
        } else {
          label = h2 || h1;
        }
      } else {
        label = h1;
      }
      const keySource = label || subLabel;
      const hintFromRow = maxScoreHintRow ? parseNumericScore(maxScoreHintRow[c]).value : null;
      const hintFromHeader = detectMaxScoreFromHeader(subLabel) || detectMaxScoreFromHeader(label);
      rawColMeta.push({
        colIdx: c,
        label,
        subLabel,
        groupLabel,
        columnKey: normalizeColumnKey(keySource),
        isIgnoredMeta: isIgnoredMetaColumn(subLabel) || isIgnoredMetaColumn(label),
        detectedMaxScore: hintFromRow || hintFromHeader || null
      });
    }

    // Locate metadata columns (ID, name, gender)
    const idCol = rawColMeta.findIndex((m) => /អត្តលេខ|លេខកូដ|student\s*id|^id$/i.test(m.subLabel || m.label));
    const genderCol = rawColMeta.findIndex((m) => /ភេទ|gender|sex/i.test(m.subLabel || m.label));
    const noCol = rawColMeta.findIndex((m) => /^ល\.?\s*រ\.?$|^no\.?$|^#$/i.test(m.subLabel || m.label));

    // Handle split Last Name + First Name columns (e.g. "នាមត្រកូល" + "នាមខ្លួន")
    const firstNameCol = rawColMeta.findIndex(
      (m, idx) => idx !== nameCol && /នាមខ្លួន|first\s*name/i.test(m.subLabel || m.label)
    );

    const matchedClass = matchClassFromKhmerString(detectedClassStr, classList);
    const targetClassId = matchedClass?.id || classList[0]?.id || '';
    const classStudents = studentList.filter(
      (s) => !targetClassId || s.classId === targetClassId || (matchedClass && s.className === matchedClass.name)
    );

    // Parse student rows
    const students = [];
    for (let r = startDataRow; r < rawRows.length; r++) {
      const row = rawRows[r];
      if (!Array.isArray(row) || row.length === 0) continue;

      let nameKh = cleanKhmerText(row[nameCol]);
      if (firstNameCol !== -1) {
        const fn = cleanKhmerText(row[firstNameCol]);
        if (fn && !nameKh.includes(fn)) {
          nameKh = `${nameKh} ${fn}`.trim();
        }
      }
      if (!nameKh) continue;

      const combined = row.map(cleanKhmerText).join(' ');
      if (
        nameKh.includes('សរុប') ||
        nameKh.includes('មធ្យម') ||
        nameKh.includes('ធ្វើនៅ') ||
        nameKh.includes('បានឃើញ') ||
        nameKh.includes('នាយក') ||
        nameKh.includes('គ្រូបន្ទុក') ||
        combined.includes('បានឃើញនិងឯកភាព')
      ) {
        break;
      }

      const excelNo = noCol !== -1 ? cleanKhmerText(row[noCol]) : String(students.length + 1);
      const excelId = idCol !== -1 ? cleanKhmerText(row[idCol]) : '';
      const rawGender = genderCol !== -1 ? cleanKhmerText(row[genderCol]) : 'ប្រុស';
      const gender = /ស្រី|^f$/i.test(rawGender) ? 'ស្រី' : 'ប្រុស';

      const valuesByCol = {};
      rawColMeta.forEach((col) => {
        if (col.colIdx === nameCol || col.colIdx === firstNameCol || col.colIdx === idCol || col.colIdx === genderCol || col.colIdx === noCol) {
          return;
        }
        if (!col.label) return;
        valuesByCol[col.colIdx] = row[col.colIdx];
      });

      const match = matchStudentRecord({ excelId, nameKh, gender }, classStudents, studentList);

      students.push({
        rowIndex: r + 1,
        no: students.length + 1,
        excelNo,
        excelId,
        nameKh,
        gender,
        matchedStudent: match.matchedStudent,
        matchedStudentId: match.matchedStudentId,
        matchType: match.matchType,
        matchConfidence: match.confidence,
        matchCandidates: match.candidates,
        valuesByCol
      });
    }

    if (students.length === 0) {
      throw new Error('រកមិនឃើញបញ្ជីឈ្មោះសិស្សនៅក្នុងតារាងពិន្ទុនេះឡើយ។');
    }

    // Exclude "ពិន្ទុសរុប" (Total Score) and EVERY column to its right
    // (មធ្យមភាគ, និទ្ទេស, អវត្តមាន/ច្បាប់/សរុប, ការរស់នៅ សីលធម៌/សុខភាព/ពលកម្ម, ...)
    const totalCutoffMeta = rawColMeta.find(
      (col) =>
        col.colIdx > nameCol &&
        /ពិន្ទុសរុប|^សរុប$|total\s*score|^total$/i.test(cleanKhmerText(col.subLabel || col.label))
    );
    const totalCutoffColIdx = totalCutoffMeta ? totalCutoffMeta.colIdx : -1;

    // Build candidate score columns (exclude ID/Name/Gender/No and everything at/after "ពិន្ទុសរុប")
    const columns = rawColMeta
      .filter((col) => {
        if (!col.label) return false;
        if (totalCutoffColIdx !== -1 && col.colIdx >= totalCutoffColIdx) return false;
        if (
          col.colIdx === nameCol ||
          col.colIdx === firstNameCol ||
          col.colIdx === idCol ||
          col.colIdx === genderCol ||
          col.colIdx === noCol
        ) {
          return false;
        }
        return true;
      })
      .map((col) => {
        const samples = [];
        let maxObserved = 0;
        let numericCount = 0;
        let nonBlankCount = 0;

        students.forEach((st) => {
          const parsed = parseNumericScore(st.valuesByCol[col.colIdx]);
          if (!parsed.isBlank) {
            nonBlankCount += 1;
            if (!parsed.isInvalid && parsed.value !== null) {
              numericCount += 1;
              if (parsed.value > maxObserved) maxObserved = parsed.value;
              if (samples.length < 3) samples.push(parsed.value);
            }
          }
        });

        // Guess sourceMaxScore from header hint or observed values
        let guessedSourceMax = col.detectedMaxScore;
        if (!guessedSourceMax) {
          if (maxObserved > 50) guessedSourceMax = 100;
          else if (maxObserved > 20) guessedSourceMax = 50;
          else if (maxObserved > 10) guessedSourceMax = 20;
          else guessedSourceMax = 10;
        }

        return {
          ...col,
          samples,
          maxObserved: Number(maxObserved.toFixed(2)),
          numericCount,
          nonBlankCount,
          guessedSourceMax
        };
      })
      .filter((col) => !col.isIgnoredMeta || col.numericCount > 0);

    return {
      success: true,
      sheetName,
      detectedClassStr: detectedClassStr || '',
      matchedClassId: targetClassId,
      matchedClassName: matchedClass?.name || detectedClassStr || '',
      month: detectedMonth,
      monthName: KHMER_MONTHS[detectedMonth - 1] || '',
      year: detectedYear,
      hasTwoRowHeader,
      totalCutoffColIdx,
      columns,
      students
    };
  } catch (err) {
    return {
      success: false,
      error: err.message || 'មានបញ្ហាក្នុងការអាន File Excel ពិន្ទុ PLP'
    };
  }
}

/**
 * Convenience wrapper to read workbook and parse default sheet in one call.
 */
export async function parseScoreExcel(fileOrArrayBuffer, classList = [], studentList = [], fileName = '') {
  try {
    const { workbook, sheetNames, fileName: resolvedName } = await readScoreWorkbook(fileOrArrayBuffer, fileName);
    const defaultSheet = pickDefaultScoreSheet(sheetNames);
    const result = parseScoreSheet(workbook, defaultSheet, classList, studentList, resolvedName);
    return {
      ...result,
      sheetNames,
      workbook
    };
  } catch (err) {
    return {
      success: false,
      error: err.message || 'មានបញ្ហាក្នុងការអាន File Excel ពិន្ទុ PLP'
    };
  }
}

/**
 * 3-layer dynamic column auto-mapping:
 *  1) Saved mapping profile (class-specific -> global default)
 *  2) Exact normalized subject name match
 *  3) Built-in MoEYS/PLP alias dictionary & fuzzy match
 */
export function autoMapScoreColumns(columns = [], activeSubjects = [], savedMappings = {}, classId = '') {
  const classProfile = (classId && savedMappings?.[classId]) || {};
  const defaultProfile = savedMappings?.default || {};
  const activeById = new Map(activeSubjects.map((s) => [s.id, s]));
  const activeByNorm = new Map(activeSubjects.map((s) => [normalizeMatchKey(s.name), s]));

  const usedSubjectIds = new Set();
  const mappings = {};

  columns.forEach((col) => {
    const base = {
      targetSubjectId: '', // '' = skip / ignore
      sourceMaxScore: col.guessedSourceMax || 10,
      scaleMode: 'keep', // 'keep' | 'scale'
      matchSource: 'none' // 'saved' | 'exact' | 'alias' | 'fuzzy' | 'ignored' | 'none'
    };

    if (col.isIgnoredMeta) {
      mappings[col.colIdx] = { ...base, matchSource: 'ignored' };
      return;
    }

    // Layer 1: Saved mapping rule (explicitly saved by user — can also be 'skip'!)
    const savedRule = classProfile[col.columnKey] ?? defaultProfile[col.columnKey];
    if (savedRule !== undefined) {
      if (savedRule === 'skip' || savedRule?.targetSubjectId === '') {
        mappings[col.colIdx] = {
          targetSubjectId: '',
          sourceMaxScore: savedRule?.sourceMaxScore || col.guessedSourceMax || 10,
          scaleMode: savedRule?.scaleMode || 'keep',
          matchSource: 'saved'
        };
        return;
      }
      const savedTargetId = typeof savedRule === 'string' ? savedRule : savedRule.targetSubjectId;
      if (savedTargetId && activeById.has(savedTargetId)) {
        const targetSub = activeById.get(savedTargetId);
        const targetMax = Number(targetSub.maxScore) || 10;
        const srcMax = Number(savedRule?.sourceMaxScore) || col.guessedSourceMax || targetMax;
        usedSubjectIds.add(savedTargetId);
        mappings[col.colIdx] = {
          targetSubjectId: savedTargetId,
          sourceMaxScore: srcMax,
          scaleMode: savedRule?.scaleMode || (col.maxObserved > targetMax ? 'scale' : 'keep'),
          matchSource: 'saved'
        };
        return;
      }
    }

    const subNorm = normalizeMatchKey(col.subLabel);
    const fullNorm = normalizeMatchKey(col.label);

    // Layer 2: Exact normalized match with active subject name
    const exactSub = activeByNorm.get(subNorm) || activeByNorm.get(fullNorm);
    if (exactSub && !usedSubjectIds.has(exactSub.id)) {
      const targetMax = Number(exactSub.maxScore) || 10;
      usedSubjectIds.add(exactSub.id);
      mappings[col.colIdx] = {
        targetSubjectId: exactSub.id,
        sourceMaxScore: col.guessedSourceMax || targetMax,
        scaleMode: col.maxObserved > targetMax ? 'scale' : 'keep',
        matchSource: 'exact'
      };
      return;
    }

    // Layer 3a: Built-in MoEYS/PLP alias dictionary
    for (const alias of SUBJECT_ALIASES) {
      if (!activeById.has(alias.id) || usedSubjectIds.has(alias.id)) continue;
      const hit = alias.keywords.some((kw) => {
        const kwNorm = normalizeMatchKey(kw);
        return (
          subNorm === kwNorm ||
          fullNorm === kwNorm ||
          (kwNorm.length >= 4 && (subNorm.includes(kwNorm) || fullNorm.includes(kwNorm)))
        );
      });
      if (hit) {
        const targetSub = activeById.get(alias.id);
        const targetMax = Number(targetSub.maxScore) || 10;
        usedSubjectIds.add(alias.id);
        mappings[col.colIdx] = {
          targetSubjectId: alias.id,
          sourceMaxScore: col.guessedSourceMax || targetMax,
          scaleMode: col.maxObserved > targetMax ? 'scale' : 'keep',
          matchSource: 'alias'
        };
        return;
      }
    }

    // Layer 3b: Strict fuzzy match against active subject names (>= 0.85 to avoid false matches)
    let best = null;
    activeSubjects.forEach((sub) => {
      if (usedSubjectIds.has(sub.id)) return;
      const sNorm = normalizeMatchKey(sub.name);
      const sim = Math.max(stringSimilarity(subNorm, sNorm), stringSimilarity(fullNorm, sNorm));
      if (sim >= 0.85 && (!best || sim > best.sim)) {
        best = { sub, sim };
      }
    });
    if (best) {
      const targetMax = Number(best.sub.maxScore) || 10;
      usedSubjectIds.add(best.sub.id);
      mappings[col.colIdx] = {
        targetSubjectId: best.sub.id,
        sourceMaxScore: col.guessedSourceMax || targetMax,
        scaleMode: col.maxObserved > targetMax ? 'scale' : 'keep',
        matchSource: 'fuzzy'
      };
      return;
    }

    mappings[col.colIdx] = base;
  });

  return mappings;
}

/**
 * Compute final score patches keyed by resolved studentId.
 * Supports:
 *  - Scale conversion (sourceMaxScore -> subject.maxScore)
 *  - Multiple Excel columns mapped to the same SMS subject ('replace' | 'sum' | 'average')
 *  - skipBlank (keeps previous score instead of overwriting with 0)
 */
export function buildScorePatches({
  students = [],
  studentOverrides = {},
  columns = [],
  columnMappings = {},
  activeSubjects = [],
  combineMode = 'sum', // 'replace' | 'sum' | 'average'
  skipBlank = true
}) {
  const subjectById = new Map(activeSubjects.map((s) => [s.id, s]));
  const mappedCols = columns.filter((col) => {
    const m = columnMappings[col.colIdx];
    return m && m.targetSubjectId && subjectById.has(m.targetSubjectId);
  });

  const patchesByStudentId = {};
  const previewRows = [];
  let clampedCount = 0;
  let invalidCount = 0;

  students.forEach((row) => {
    const override = studentOverrides[row.rowIndex];
    const resolvedStudentId = override !== undefined ? override : row.matchedStudentId;
    const isSkipped = !resolvedStudentId || resolvedStudentId === '__skip__';

    const buckets = {};
    const rowWarnings = [];

    mappedCols.forEach((col) => {
      const m = columnMappings[col.colIdx];
      const sub = subjectById.get(m.targetSubjectId);
      const targetMax = Number(sub.maxScore) || 10;
      const sourceMax = Number(m.sourceMaxScore) || targetMax;

      const parsed = parseNumericScore(row.valuesByCol[col.colIdx]);
      if (parsed.isInvalid) {
        invalidCount += 1;
        rowWarnings.push(`${sub.name}: "${parsed.raw}"`);
        return;
      }
      if (parsed.isBlank) return;

      let score = parsed.value;
      if (m.scaleMode === 'scale' && sourceMax > 0) {
        score = (score / sourceMax) * targetMax;
      }

      if (!buckets[sub.id]) buckets[sub.id] = [];
      buckets[sub.id].push(score);
    });

    const scores = {};
    Object.keys(buckets).forEach((subId) => {
      const vals = buckets[subId];
      if (!vals || vals.length === 0) return;
      const sub = subjectById.get(subId);
      const targetMax = Number(sub.maxScore) || 10;

      let combined;
      if (combineMode === 'replace') {
        combined = vals[vals.length - 1];
      } else if (combineMode === 'average') {
        combined = vals.reduce((a, b) => a + b, 0) / vals.length;
      } else {
        combined = vals.reduce((a, b) => a + b, 0);
      }

      const rounded = Number(combined.toFixed(2));
      let clamped = rounded;
      if (rounded > targetMax) {
        clamped = targetMax;
        clampedCount += 1;
        rowWarnings.push(`${sub.name}: ${rounded}→${targetMax}`);
      } else if (rounded < 0) {
        clamped = 0;
        clampedCount += 1;
      }
      scores[subId] = clamped;
    });

    if (!skipBlank) {
      mappedCols.forEach((col) => {
        const subId = columnMappings[col.colIdx].targetSubjectId;
        if (scores[subId] === undefined) scores[subId] = 0;
      });
    }

    if (!isSkipped && resolvedStudentId !== '__new__' && Object.keys(scores).length > 0) {
      patchesByStudentId[resolvedStudentId] = {
        ...(patchesByStudentId[resolvedStudentId] || {}),
        ...scores
      };
    }

    previewRows.push({
      row,
      resolvedStudentId,
      isSkipped,
      isCreateNew: resolvedStudentId === '__new__',
      scores,
      scoreCount: Object.keys(scores).length,
      warnings: rowWarnings
    });
  });

  return {
    patchesByStudentId,
    previewRows,
    mappedCols,
    clampedCount,
    invalidCount
  };
}

/**
 * Serialize user column mappings into a compact saveable object keyed by normalized columnKey.
 */
export function serializeColumnMappings(columns = [], columnMappings = {}) {
  const saved = {};
  columns.forEach((col) => {
    if (!col.columnKey || col.isIgnoredMeta) return;
    const m = columnMappings[col.colIdx];
    if (!m) return;
    if (m.targetSubjectId) {
      saved[col.columnKey] = {
        targetSubjectId: m.targetSubjectId,
        sourceMaxScore: m.sourceMaxScore || 10,
        scaleMode: m.scaleMode || 'keep'
      };
    } else {
      saved[col.columnKey] = 'skip';
    }
  });
  return saved;
}

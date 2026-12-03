import * as XLSX from 'xlsx';
import {
  cleanKhmerText,
  khmerToArabicNums,
  matchClassFromKhmerString
} from './excelStudentParser.js';

const KHMER_MONTHS = [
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

const normalizeNameKey = (str) =>
  cleanKhmerText(str)
    .replace(/\s+/g, '')
    .toLowerCase();

const extractDayNumber = (cellVal) => {
  const arabic = khmerToArabicNums(cleanKhmerText(cellVal));
  const m = arabic.match(/^(?:ថ្ងៃទី|ទី)?\s*0*([1-9]|[12][0-9]|3[01])$/);
  return m ? parseInt(m[1], 10) : null;
};

/**
 * Parse a monthly attendance Excel file (e.g. "បញ្ជីវត្តមានសិស្សប្រចាំ 11-2026-5-ក.xlsx").
 */
export async function parseAttendanceExcel(fileOrArrayBuffer, classList = [], studentList = [], fileName = '') {
  try {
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

    const orderedSheetNames = [
      ...workbook.SheetNames.filter((n) => n.includes('វត្តមាន')),
      ...workbook.SheetNames.filter((n) => !n.includes('វត្តមាន'))
    ];

    let targetSheetName = orderedSheetNames[0];
    let rawRows = [];
    let detectedClassStr = '';
    let detectedMonth = new Date().getMonth() + 1;
    let detectedYear = new Date().getFullYear();
    let headerRowIndex = -1;

    for (const sName of orderedSheetNames) {
      const sheet = workbook.Sheets[sName];
      if (!sheet) continue;

      // Fix truncated !ref (e.g. "I1:AL29" instead of "A1:AL29")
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
      if (!rows || rows.length === 0) continue;

      let foundHeaderIdx = -1;
      let clsStr = '';
      let mNum = detectedMonth;
      let yNum = detectedYear;

      for (let i = 0; i < Math.min(rows.length, 40); i++) {
        const row = rows[i];
        if (!Array.isArray(row)) continue;
        const rowCombined = row.map(cleanKhmerText).filter(Boolean).join(' ');

        if (!clsStr && rowCombined.includes('ថ្នាក់')) {
          const classMatch = rowCombined.match(/ថ្នាក់[:\s]+([0-9\u17E0-\u17E9]+[\s\-_]*[ក-អA-Za-z]+)/);
          clsStr = classMatch ? classMatch[1] : rowCombined;
        }

        if (rowCombined.includes('ប្រចាំខែ') || rowCombined.includes('ខែ')) {
          const foundMonthIdx = KHMER_MONTHS.findIndex((m) => rowCombined.includes(m));
          if (foundMonthIdx !== -1) mNum = foundMonthIdx + 1;
          const arabicRow = khmerToArabicNums(rowCombined);
          const yearMatch = arabicRow.match(/20\d{2}/);
          if (yearMatch) yNum = parseInt(yearMatch[0], 10);
        }

        const hasNameCol = row.some((cell) => {
          const c = cleanKhmerText(cell);
          return (
            c.includes('គោត្តនាម') ||
            c.includes('នាមត្រកូល') ||
            c.includes('ឈ្មោះ') ||
            c.includes('នាម') ||
            c.toLowerCase().includes('name')
          );
        });
        const dayColCount = row.filter((cell) => extractDayNumber(cell) !== null).length;

        if (hasNameCol && dayColCount >= 5) {
          foundHeaderIdx = i;
          break;
        }
      }

      if (foundHeaderIdx !== -1) {
        targetSheetName = sName;
        rawRows = rows;
        headerRowIndex = foundHeaderIdx;
        detectedClassStr = clsStr;
        detectedMonth = mNum;
        detectedYear = yNum;
        break;
      }
    }

    // Fallback month/year from filename like "11-2026"
    if (fileName) {
      const fnMatch = khmerToArabicNums(fileName).match(/(\d{1,2})[-_](\d{4})/);
      if (fnMatch) {
        const m = parseInt(fnMatch[1], 10);
        const y = parseInt(fnMatch[2], 10);
        if (m >= 1 && m <= 12) detectedMonth = m;
        if (y >= 2000 && y <= 2100) detectedYear = y;
      }
    }

    if (headerRowIndex === -1) {
      const looksLikeStudentRoster = orderedSheetNames.some((sName) => {
        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sName], { header: 1, defval: '' }) || [];
        return rows.slice(0, 25).some((r) => {
          const text = (r || []).map(cleanKhmerText).join(' ');
          return text.includes('ថ្ងៃខែឆ្នាំកំណើត') && (text.includes('នាមត្រកូល') || text.includes('គោត្តនាម'));
        });
      });
      if (looksLikeStudentRoster) {
        throw new Error(
          'ឯកសារនេះជា "បញ្ជីសិស្ស" (គ្មានជួរឈរថ្ងៃទី ១–៣១ ទេ)។ សូមជ្រើសរើសឯកសារ "បញ្ជីវត្តមានសិស្សប្រចាំ..." ជំនួសវិញ!'
        );
      }
      throw new Error('រកមិនឃើញក្បាលតារាងវត្តមាន (ជួរ "គោត្តនាម និងនាម" និងថ្ងៃទី ១–៣១) ឡើយ។');
    }

    const headerRow = rawRows[headerRowIndex].map((h) => cleanKhmerText(h));
    const idCol = headerRow.findIndex((h) => h.includes('អត្តលេខ') || h.toLowerCase() === 'id');
    const nameCol = headerRow.findIndex(
      (h) =>
        h.includes('គោត្តនាម') ||
        h.includes('នាមត្រកូល') ||
        h.includes('ឈ្មោះ') ||
        h.includes('នាម') ||
        h.toLowerCase().includes('name')
    );
    const genderCol = headerRow.findIndex((h) => h.includes('ភេទ') || h.toLowerCase() === 'gender' || h.toLowerCase() === 'sex');

    // Collect day columns (day 1..31 -> column index)
    const dayColumns = [];
    headerRow.forEach((h, idx) => {
      const day = extractDayNumber(h);
      if (day !== null) {
        dayColumns.push({ day, colIdx: idx });
      }
    });

    const matchedClass = matchClassFromKhmerString(detectedClassStr, classList);
    const targetClassId = matchedClass?.id || classList[0]?.id || '';
    const classStudents = studentList.filter(
      (s) => !targetClassId || s.classId === targetClassId || s.className === matchedClass?.name
    );

    // Check if row below header is a sub-header (e.g. "អ", "ច", "សរុប")
    let startRow = headerRowIndex + 1;
    if (startRow < rawRows.length) {
      const nextRowText = rawRows[startRow].map(cleanKhmerText).join(' ');
      if (nextRowText.includes('សរុប') && !rawRows[startRow][nameCol]) {
        startRow += 1;
      }
    }

    const students = [];
    for (let r = startRow; r < rawRows.length; r++) {
      const row = rawRows[r];
      if (!Array.isArray(row) || row.length === 0) continue;

      const nameKh = cleanKhmerText(row[nameCol]);
      if (!nameKh) continue;

      const combined = row.map(cleanKhmerText).join(' ');
      if (
        nameKh.includes('សរុប') ||
        nameKh.includes('ថ្ងៃចន្ទ') ||
        nameKh.includes('ថ្ងៃអង្គារ') ||
        nameKh.includes('ថ្ងៃពុធ') ||
        nameKh.includes('ថ្ងៃព្រហស្បតិ៍') ||
        nameKh.includes('ថ្ងៃសុក្រ') ||
        nameKh.includes('ថ្ងៃសៅរ៍') ||
        nameKh.includes('ថ្ងៃអាទិត្យ') ||
        nameKh.includes('ធ្វើនៅ') ||
        nameKh.includes('បានឃើញ') ||
        nameKh.includes('នាយក') ||
        combined.includes('បានឃើញនិងឯកភាព')
      ) {
        break;
      }

      const rawId = idCol !== -1 ? cleanKhmerText(row[idCol]) : '';
      const rawGender = genderCol !== -1 ? cleanKhmerText(row[genderCol]) : 'ប្រុស';
      const gender = rawGender.includes('ស្រី') ? 'ស្រី' : 'ប្រុស';

      // Match against existing studentList
      const nameKey = normalizeNameKey(nameKh);
      const matchedStudent =
        (rawId && studentList.find((s) => cleanKhmerText(s.id) === rawId)) ||
        classStudents.find((s) => normalizeNameKey(s.nameKh) === nameKey) ||
        studentList.find((s) => normalizeNameKey(s.nameKh) === nameKey) ||
        null;

      const dayStatuses = {};
      let excusedCount = 0;
      let absentCount = 0;

      dayColumns.forEach(({ day, colIdx }) => {
        const cellVal = cleanKhmerText(row[colIdx]).toLowerCase();
        if (!cellVal) return;

        if (cellVal === 'អ' || cellVal === 'អច្ប' || cellVal === 'a' || cellVal === 'absent') {
          dayStatuses[day] = 'absent';
          absentCount += 1;
        } else if (cellVal === 'ច' || cellVal === 'ច្ប' || cellVal === 'p' || cellVal === 'e' || cellVal === 'excused') {
          dayStatuses[day] = 'excused';
          excusedCount += 1;
        }
      });

      students.push({
        no: students.length + 1,
        excelId: rawId,
        nameKh,
        gender,
        matchedStudent,
        matchedStudentId: matchedStudent?.id || null,
        dayStatuses,
        excusedCount,
        absentCount
      });
    }

    if (students.length === 0) {
      throw new Error('មិនអាចទាញទិន្នន័យសិស្សណាមួយពីតារាងវត្តមាននេះបានឡើយ។');
    }

    return {
      success: true,
      sheetName: targetSheetName,
      detectedClassStr: detectedClassStr || '5-ក',
      matchedClassId: targetClassId,
      matchedClassName: matchedClass?.name || detectedClassStr || '',
      month: detectedMonth,
      monthName: KHMER_MONTHS[detectedMonth - 1] || '',
      year: detectedYear,
      dayCount: dayColumns.length,
      dayNumbers: dayColumns.map((d) => d.day),
      students,
      matchedCount: students.filter((s) => s.matchedStudentId).length,
      unmatchedCount: students.filter((s) => !s.matchedStudentId).length
    };
  } catch (err) {
    return {
      success: false,
      error: err.message || 'មានបញ្ហាក្នុងការអាន File Excel វត្តមាន'
    };
  }
}

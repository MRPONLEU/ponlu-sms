import * as XLSX from 'xlsx';

/**
 * Clean invisible zero-width characters and spaces
 */
export function cleanKhmerText(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();
}

/**
 * Convert Khmer numerals (០-៩) to Arabic numerals (0-9)
 */
export function khmerToArabicNums(str) {
  if (!str) return '';
  const khmerDigits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
  let res = String(str);
  khmerDigits.forEach((k, idx) => {
    res = res.split(k).join(String(idx));
  });
  return res;
}

/**
 * Convert Arabic numerals (0-9) to Khmer numerals (០-៩)
 */
export function arabicToKhmerNums(num) {
  if (num === null || num === undefined) return '';
  const khmerDigits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
  return String(num).replace(/[0-9]/g, (d) => khmerDigits[parseInt(d, 10)]);
}

/**
 * Safely parse Date from Excel cell value (serial, DD/MM/YYYY, YYYY-MM-DD, etc.)
 */
export function parseKhmerDate(val) {
  if (!val) return '';

  // Case 1: Excel numeric serial date (e.g. 43554)
  if (typeof val === 'number') {
    try {
      // Excel epoch starts Dec 30 1899
      const utcDays = Math.floor(val - 25569);
      const utcValue = utcDays * 86400;
      const dateInfo = new Date(utcValue * 1000);
      const yyyy = dateInfo.getUTCFullYear();
      const mm = String(dateInfo.getUTCMonth() + 1).padStart(2, '0');
      const dd = String(dateInfo.getUTCDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    } catch {
      return '';
    }
  }

  const cleanStr = khmerToArabicNums(cleanKhmerText(val));

  // Case 2: String with separators / - .
  const parts = cleanStr.split(/[/.-]/);
  if (parts.length === 3) {
    const p0 = parts[0].trim();
    const p1 = parts[1].trim();
    const p2 = parts[2].trim();

    if (p0.length === 4) {
      // YYYY-MM-DD
      return `${p0}-${p1.padStart(2, '0')}-${p2.padStart(2, '0')}`;
    } else if (p2.length === 4) {
      // DD/MM/YYYY
      return `${p2}-${p1.padStart(2, '0')}-${p0.padStart(2, '0')}`;
    }
  }

  return cleanStr;
}

/**
 * Match a class string (e.g. "ថ្នាក់: 1-ក", "1-ក", "ថ្នាក់ទី១ក", "1A") to classList
 */
export function matchClassFromKhmerString(classStr, classList = []) {
  if (!classStr || !Array.isArray(classList) || classList.length === 0) return null;

  const rawClean = cleanKhmerText(classStr);
  const arabicText = khmerToArabicNums(rawClean);

  // Direct match by ID or exact Name
  const directMatch = classList.find(
    (c) =>
      c.id.toLowerCase() === rawClean.toLowerCase() ||
      c.name.toLowerCase() === rawClean.toLowerCase() ||
      c.name.includes(rawClean) ||
      rawClean.includes(c.name)
  );
  if (directMatch) return directMatch;

  // Pattern like "1-ក" or "1ក" or "ថ្នាក់ 1-ក" or "ថ្នាក់ទី 1 ក"
  const patternMatch = arabicText.match(/([1-6])[\s\-_:]*([ក-អa-zA-Z])/);
  if (patternMatch) {
    const gradeNum = parseInt(patternMatch[1], 10);
    const sectionLetter = patternMatch[2].toLowerCase();

    // Map section letter
    let mappedSection = patternMatch[2];
    if (sectionLetter === 'a') mappedSection = 'ក';
    if (sectionLetter === 'b') mappedSection = 'ខ';
    if (sectionLetter === 'c') mappedSection = 'គ';

    const found = classList.find(
      (c) =>
        c.grade === gradeNum &&
        (c.section === mappedSection || c.name.includes(mappedSection) || c.id.toLowerCase().endsWith(sectionLetter))
    );
    if (found) return found;

    // Fallback: match by grade only
    const gradeOnly = classList.find((c) => c.grade === gradeNum);
    if (gradeOnly) return gradeOnly;
  }

  return classList[0] || null;
}

/**
 * Parse an Excel file (.xlsx, .xls, .csv) containing MoEYS / PLP standard student list
 */
export async function parseStudentExcel(fileOrArrayBuffer, classList = []) {
  try {
    let arrayBuffer;
    if (fileOrArrayBuffer instanceof ArrayBuffer) {
      arrayBuffer = fileOrArrayBuffer;
    } else if (fileOrArrayBuffer && typeof fileOrArrayBuffer.arrayBuffer === 'function') {
      arrayBuffer = await fileOrArrayBuffer.arrayBuffer();
    } else {
      throw new Error('ទិន្នន័យឯកសារមិនត្រឹមត្រូវ');
    }

    const workbook = XLSX.read(arrayBuffer, { type: 'array', cellDates: false });
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('មិនមានសន្លឹកកិច្ចការ (Worksheet) ក្នុងឯកសារនេះឡើយ');
    }

    // Try finding "បញ្ជីសិស្ស" or use first sheet
    let targetSheetName = workbook.SheetNames.find((name) => name.includes('បញ្ជីសិស្ស')) || workbook.SheetNames[0];
    const sheet = workbook.Sheets[targetSheetName];

    // Some MoEYS/PLP Excel exports have a truncated !ref (e.g. "K1:M32" instead of "A1:M32").
    // Recompute !ref from all actual cell keys so columns A..J are never skipped.
    if (sheet) {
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
    }

    // Read rows as array of arrays
    const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    if (!rawRows || rawRows.length === 0) {
      throw new Error('ឯកសារទទេ មិនមានទិន្នន័យឡើយ');
    }

    let detectedSchoolName = '';
    let detectedClassStr = '';
    let headerRowIndex = -1;

    // Scan top rows for metadata (School name, Class name, and table header)
    for (let i = 0; i < Math.min(rawRows.length, 25); i++) {
      const row = rawRows[i];
      if (!Array.isArray(row)) continue;
      const rowCombined = row.map(cleanKhmerText).join(' ');

      // School name detection
      if (!detectedSchoolName && (rowCombined.includes('សាលា') || rowCombined.includes('បឋមសិក្សា'))) {
        detectedSchoolName = rowCombined;
      }

      // Class name detection (e.g. "ថ្នាក់: 1-ក" or "ថ្នាក់ទី១ក")
      if (!detectedClassStr && rowCombined.includes('ថ្នាក់')) {
        const classMatch = rowCombined.match(/ថ្នាក់[:\s]+([0-9\u17E0-\u17E9]+[\s\-_]*[ក-អA-Za-z]+)/);
        if (classMatch) {
          detectedClassStr = classMatch[1];
        } else {
          detectedClassStr = rowCombined;
        }
      }

      // Header row detection
      const hasNameHeader = row.some((cell) => {
        const c = cleanKhmerText(cell);
        return c.includes('នាមត្រកូល') || c.includes('ឈ្មោះ') || c.toLowerCase().includes('name');
      });
      const hasGenderOrDob = row.some((cell) => {
        const c = cleanKhmerText(cell);
        return c.includes('ភេទ') || c.includes('កំណើត') || c.includes('ល.រ');
      });

      if (hasNameHeader && hasGenderOrDob) {
        headerRowIndex = i;
        break;
      }
    }

    if (headerRowIndex === -1) {
      throw new Error('រកមិនឃើញក្បាលតារាង (Header Row) នៃបញ្ជីសិស្សឡើយ។ សូមប្រាកដថាឯកសារមានជួរ "នាមត្រកូល និងនាម", "ភេទ", "ថ្ងៃខែឆ្នាំកំណើត"។');
    }

    // Map column indices dynamically
    const headerRow = rawRows[headerRowIndex].map((h) => cleanKhmerText(h));
    const colMap = {
      no: headerRow.findIndex((h) => h.includes('ល.រ') || h.includes('no') || h.includes('#')),
      name: headerRow.findIndex((h) => h.includes('នាមត្រកូល') || h.includes('ឈ្មោះ') || h.toLowerCase().includes('name')),
      gender: headerRow.findIndex((h) => h.includes('ភេទ') || h.toLowerCase().includes('gender') || h.toLowerCase().includes('sex')),
      dob: headerRow.findIndex((h) => h.includes('កំណើត') || h.includes('ថ្ងៃខែឆ្នាំ') || h.toLowerCase().includes('dob') || h.toLowerCase().includes('birth')),
      pob: headerRow.findIndex((h) => h.includes('ទីកន្លែងកំណើត') || h.includes('កន្លែងកំណើត') || h.toLowerCase().includes('pob')),
      fatherName: headerRow.findIndex((h) => h.includes('ឈ្មោះឪពុក') || h.includes('ឪពុក') || h.toLowerCase().includes('father')),
      fatherJob: -1,
      motherName: headerRow.findIndex((h) => h.includes('ឈ្មោះម្តាយ') || h.includes('ម្ដាយ') || h.includes('ម្តាយ') || h.toLowerCase().includes('mother')),
      motherJob: -1,
      address: headerRow.findIndex((h) => h.includes('លំនៅដ្ឋាន') || h.includes('អាសយដ្ឋាន') || h.includes('ភូមិ') || h.toLowerCase().includes('address')),
      ethnicity: headerRow.findIndex((h) => h.includes('ជនជាតិ') || h.includes('សញ្ជាតិ')),
      disability: headerRow.findIndex((h) => h.includes('ពិការ') || h.toLowerCase().includes('disability')),
      notes: headerRow.findIndex((h) => h.includes('ផ្សេងៗ') || h.includes('សម្គាល់') || h.toLowerCase().includes('note'))
    };

    // Find occupation columns (father job usually right after father name, mother job after mother name)
    headerRow.forEach((h, idx) => {
      if (h.includes('មុខរបរ') || h.toLowerCase().includes('occupation') || h.toLowerCase().includes('job')) {
        if (colMap.fatherName !== -1 && idx > colMap.fatherName && (colMap.motherName === -1 || idx < colMap.motherName)) {
          colMap.fatherJob = idx;
        } else if (colMap.motherName !== -1 && idx > colMap.motherName) {
          colMap.motherJob = idx;
        }
      }
    });

    // Match detected class with classList
    const matchedClass = matchClassFromKhmerString(detectedClassStr, classList);

    // Extract student rows
    const students = [];
    for (let i = headerRowIndex + 1; i < rawRows.length; i++) {
      const row = rawRows[i];
      if (!Array.isArray(row) || row.length === 0) continue;

      const rawName = colMap.name !== -1 ? row[colMap.name] : row[1];
      const nameKh = cleanKhmerText(rawName);

      // Stop condition: empty name or footer text (dates, approval stamps)
      if (!nameKh) continue;
      const combinedRow = row.map(cleanKhmerText).join(' ');
      if (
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
        combinedRow.includes('បានឃើញនិងឯកភាព')
      ) {
        break;
      }

      // Gender
      const rawGender = colMap.gender !== -1 ? cleanKhmerText(row[colMap.gender]) : 'ប្រុស';
      const gender = rawGender.includes('ស្រី') || rawGender.toLowerCase() === 'f' || rawGender.toLowerCase() === 'female' ? 'ស្រី' : 'ប្រុស';

      // Date of birth
      const rawDob = colMap.dob !== -1 ? row[colMap.dob] : '';
      const dobIso = parseKhmerDate(rawDob) || '2019-01-01';

      // Place of birth
      const pob = colMap.pob !== -1 ? cleanKhmerText(row[colMap.pob]) : '';

      // Parents
      const fatherName = colMap.fatherName !== -1 ? cleanKhmerText(row[colMap.fatherName]) : '';
      const fatherJob = colMap.fatherJob !== -1 ? cleanKhmerText(row[colMap.fatherJob]) : 'កសិករ';
      const motherName = colMap.motherName !== -1 ? cleanKhmerText(row[colMap.motherName]) : '';
      const motherJob = colMap.motherJob !== -1 ? cleanKhmerText(row[colMap.motherJob]) : 'មេផ្ទះ';

      // Address / Village
      const address = colMap.address !== -1 ? cleanKhmerText(row[colMap.address]) : 'បុស្សធំ, ខ្នារពោធិ៍, សូទ្រនិគម, ខេត្តសៀមរាប';

      // Ethnicity & Disability
      const ethnicity = colMap.ethnicity !== -1 ? cleanKhmerText(row[colMap.ethnicity]) || 'ខ្មែរ' : 'ខ្មែរ';
      const disability = colMap.disability !== -1 ? cleanKhmerText(row[colMap.disability]) || 'មិនមានពិការភាព' : 'មិនមានពិការភាព';
      const notes = colMap.notes !== -1 ? cleanKhmerText(row[colMap.notes]) : '';

      students.push({
        tempId: `import-${Date.now()}-${students.length + 1}`,
        no: students.length + 1,
        nameKh,
        nameEn: '',
        gender,
        dob: dobIso,
        dobDisplay: cleanKhmerText(rawDob),
        pob,
        fatherName,
        fatherJob,
        motherName,
        motherJob,
        address,
        village: address.split(',')[0] ? address.split(',')[0].trim() : address,
        ethnicity,
        disability,
        notes,
        selected: true
      });
    }

    if (students.length === 0) {
      throw new Error('មិនអាចទាញទិន្នន័យសិស្សណាមួយពីឯកសារនេះបានឡើយ។ សូមពិនិត្យទម្រង់តារាងឡើងវិញ។');
    }

    const femaleCount = students.filter((s) => s.gender === 'ស្រី').length;
    const maleCount = students.length - femaleCount;

    return {
      success: true,
      sheetName: targetSheetName,
      detectedSchoolName: detectedSchoolName || 'សាលាបឋមសិក្សាបុស្សធំ',
      detectedClassStr: detectedClassStr || '1-ក',
      matchedClassId: matchedClass?.id || (classList[0]?.id || 'CLS-G1A'),
      matchedClassName: matchedClass?.name || (classList[0]?.name || 'ថ្នាក់ទី១ក'),
      totalInFile: students.length,
      femaleCount,
      maleCount,
      students
    };
  } catch (err) {
    return {
      success: false,
      error: err.message || 'មានបញ្ហាក្នុងការអាន File Excel'
    };
  }
}

/**
 * Generate and trigger download of a standard MoEYS / PLP Excel Template (.xlsx)
 */
export function downloadStudentExcelTemplate(schoolName = 'សាលាបឋមសិក្សាបុស្សធំ', targetClassName = '1-ក') {
  const wb = XLSX.utils.book_new();

  const data = [
    ['ព្រះរាជាណាចក្រកម្ពុជា'],
    ['ជាតិ   សាសនា   ព្រះមហាក្សត្រ'],
    ['មន្ទីរអប់រំ យុវជន និងកីឡា រាជធានី/ខេត្ត ខេត្តសៀមរាប'],
    ['ការិយាល័យអប់រំ យុវជន និងកីឡារដ្ឋបាលក្រុង/ស្រុក/ខណ្ឌ សូទ្រនិគម'],
    [schoolName || 'សាលាបឋមសិក្សាបុស្សធំ'],
    ['បញ្ជីសិស្ស'],
    [`ថ្នាក់: ${targetClassName || '1-ក'}`],
    ['សិស្សសរុប: ៤ នាក់', null, null, null, null, null, null, 'ស្រី: ១ នាក់'],
    [
      'ល.រ',
      'នាមត្រកូល និងនាម',
      'ភេទ',
      'ថ្ងៃខែឆ្នាំកំណើត',
      'ទីកន្លែងកំណើត',
      'ឈ្មោះឪពុក',
      'មុខរបរ',
      'ឈ្មោះម្តាយ',
      'មុខរបរ',
      'លំនៅដ្ឋាន',
      'ក្រុមជនជាតិ',
      'ពិការភាព',
      'សេចក្តីផ្សេងៗ'
    ],
    [
      1,
      'កក្ដដា បារាំង',
      'ប្រុស',
      '30/03/2019',
      'បុស្សធំ, ខ្នារពោធិ៍, សូទ្រនិគម, ខេត្តសៀមរាប',
      'បារាំង រិន',
      'លក់ទំនិញ',
      'ស្រីពៅ ជា',
      'កសិករ',
      'បុស្សធំ, ខ្នារពោធិ៍, សូទ្រនិគម, ខេត្តសៀមរាប',
      'ខ្មែរ',
      'មិនមានពិការភាព',
      ''
    ],
    [
      2,
      'គំនិត កេង',
      'ប្រុស',
      '17/02/2020',
      'បុស្សធំ, ខ្នារពោធិ៍, សូទ្រនិគម, ខេត្តសៀមរាប',
      'កេង កិត',
      'កសិករ',
      'ស្រស់ រិន',
      'កសិករ',
      'បុស្សធំ, ខ្នារពោធិ៍, សូទ្រនិគម, ខេត្តសៀមរាប',
      'ខ្មែរ',
      'មិនមានពិការភាព',
      ''
    ],
    [
      3,
      'គីមសូល លក្ខណា',
      'ស្រី',
      '03/06/2020',
      'បុស្សធំ, ខ្នារពោធិ៍, សូទ្រនិគម, ខេត្តសៀមរាប',
      'គឹមសូល សឿម',
      'កសិករ',
      'យុត ធី',
      'កសិករ',
      'បុស្សធំ, ខ្នារពោធិ៍, សូទ្រនិគម, ខេត្តសៀមរាប',
      'ខ្មែរ',
      'មិនមាន',
      ''
    ],
    [
      4,
      'ម៉េង មីងហួរ',
      'ប្រុស',
      '31/10/2019',
      'បុស្សធំ, ខ្នារពោធិ៍, សូទ្រនិគម, ខេត្តសៀមរាប',
      'ម៉ឹង លី',
      'កសិករ',
      'គង់លី ឈង់',
      'កសិករ',
      'បុស្សធំ, ខ្នារពោធិ៍, សូទ្រនិគម, ខេត្តសៀមរាប',
      'ខ្មែរ',
      'មិនមានពិការភាព',
      ''
    ]
  ];

  const ws = XLSX.utils.aoa_to_sheet(data);

  // Set column widths for beautiful presentation in Excel
  ws['!cols'] = [
    { wch: 6 },  // No
    { wch: 22 }, // Name
    { wch: 8 },  // Gender
    { wch: 15 }, // DOB
    { wch: 35 }, // POB
    { wch: 18 }, // Father
    { wch: 14 }, // Father Job
    { wch: 18 }, // Mother
    { wch: 14 }, // Mother Job
    { wch: 35 }, // Address
    { wch: 12 }, // Ethnicity
    { wch: 18 }, // Disability
    { wch: 15 }  // Notes
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'បញ្ជីសិស្ស');

  const fileName = `គំរូនាំចូលបញ្ជីសិស្ស-${targetClassName || 'ថ្នាក់១'}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

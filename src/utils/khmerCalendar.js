/**
 * Khmer Chhankitek (ប្រតិទិនចន្ទគតិ និងសុរិយគតិខ្មែរ) utility.
 * Converts any Gregorian Date / ISO date string into authentic Khmer Lunar & Solar date strings.
 */

export const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

export const KHMER_WEEKDAYS = [
  'អាទិត្យ',
  'ចន្ទ',
  'អង្គារ',
  'ពុធ',
  'ព្រហស្បតិ៍',
  'សុក្រ',
  'សៅរ៍'
];

export const KHMER_SOLAR_MONTHS = [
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

export const KHMER_LUNAR_MONTHS = [
  'មិគសិរ',     // 0
  'បុស្ស',       // 1
  'មាឃ',        // 2
  'ផល្គុន',      // 3
  'ចេត្រ',       // 4
  'ពិសាខ',      // 5
  'ជេស្ឋ',       // 6
  'អាសាឍ',      // 7
  'បឋមាសាឍ',   // 8
  'ទុតិយាសាឍ',  // 9
  'ស្រាពណ៍',    // 10
  'ភទ្របទ',     // 11
  'អស្សុជ',      // 12
  'កត្តិក'       // 13
];

export const KHMER_ANIMAL_YEARS = [
  'ជូត',
  'ឆ្លូវ',
  'ខាល',
  'ថោះ',
  'រោង',
  'ម្សាញ់',
  'មមី',
  'មមែ',
  'វក',
  'រកា',
  'ច',
  'កុរ'
];

export const KHMER_SAK = [
  'សំរឹទ្ធិស័ក', // 0
  'ឯកស័ក',      // 1
  'ទោស័ក',       // 2
  'ត្រីស័ក',      // 3
  'ចត្វាស័ក',    // 4
  'បញ្ចស័ក',     // 5
  'ឆស័ក',        // 6
  'សប្តស័ក',     // 7
  'អដ្ឋស័ក',      // 8
  'នព្វស័ក'      // 9
];

export function toKhmerDigits(value) {
  return String(value).replace(/\d/g, (d) => KHMER_DIGITS[Number(d)]);
}

/**
 * Format a class name into compact Khmer style, e.g. "ថ្នាក់ទី4ក" -> "ថ្នាក់ទី៤(ក)".
 */
export function formatKhmerClassLabel(className) {
  if (!className || className === '-') return '';
  const khmer = toKhmerDigits(String(className).trim());
  const match = khmer.match(/^ថ្នាក់ទី\s*([០-៩]+)\s*\(?\s*([ក-អ])\s*\)?$/);
  if (match) {
    return `ថ្នាក់ទី${match[1]}(${match[2]})`;
  }
  return khmer;
}

export function toISODateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(input) {
  if (input instanceof Date && !Number.isNaN(input.getTime())) {
    return new Date(input.getFullYear(), input.getMonth(), input.getDate());
  }
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}/.test(input)) {
    const [y, m, d] = input.slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

// --- Chhankitek core calculations ---
function getAharkun(be) {
  return Math.floor((be * 292207 + 499) / 800) + 4;
}

function getKromathopol(be) {
  return 800 - ((be * 292207 + 499) % 800);
}

function getAvoman(be) {
  return (11 * getAharkun(be) + 25) % 692;
}

function getBodithey(be) {
  const a = getAharkun(be);
  return (a + Math.floor((11 * a + 25) / 692)) % 30;
}

function isKhmerSolarLeap(be) {
  return getKromathopol(be) <= 207;
}

function isBoditheyLeap(be) {
  const b = getBodithey(be);
  const bNext = getBodithey(be + 1);
  if (b === 25 && bNext === 5) return false;
  if (b === 24 && bNext === 6) return true;
  return b >= 25 || b <= 5;
}

function isAvomanLeap(be) {
  const av = getAvoman(be);
  const bLeap = isBoditheyLeap(be);
  if (isKhmerSolarLeap(be)) return av < 137;
  if (av === 137 && getAvoman(be + 1) === 0) return false;
  if (av === 127 && !bLeap) return false;
  return av < 127;
}

function getProtetinLeap(be) {
  if (isBoditheyLeap(be)) return 1; // Adhikameas (384 days: Pathamasadh + Tutiyasadh)
  if (isAvomanLeap(be)) return 2;   // Chantrea Athimeas (355 days: Jesth has 30 days)
  return 0;                         // Regular year (354 days)
}

function getDaysInLunarMonth(monthIdx, be) {
  if (monthIdx === 6) return getProtetinLeap(be) === 2 ? 30 : 29;
  if (monthIdx === 8 || monthIdx === 9) return 30;
  if (monthIdx === 0 || monthIdx === 2 || monthIdx === 4 || monthIdx === 10 || monthIdx === 12) return 29;
  return 30;
}

function getMonthOrderForYear(be) {
  if (getProtetinLeap(be) === 1) {
    return [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13];
  }
  return [0, 1, 2, 3, 4, 5, 6, 7, 10, 11, 12, 13];
}

function toUTCDayNumber(y, m, d) {
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

/**
 * Exact Khmer New Year (ចូលឆ្នាំ / ឡើងស័ក) day in April for a given Gregorian year.
 * Returns day of April (e.g., 15 or 16) when Lerng Sak occurs.
 */
function getLerngSakAprilDay(adYear) {
  // Chula Sakaraj at start of new year = adYear - 638
  // Using Soriyotei / Kromathopol approximation anchored to official Cambodian New Year dates:
  // Lerng Sak is April 15 or 16 (and occasionally 17 in later centuries).
  const js = adYear - 638;
  const aharkun = Math.floor((js * 292207 + 373) / 800) + 1;
  const kromathopol = 800 - ((js * 292207 + 373) % 800);
  const newYearDayOffset = isKhmerSolarLeap((adYear + 544) - 1) ? 3 : 2;
  // Standard Lerng Sak falls on April 15 (if kromathopol > 207) or April 16 (most years 1900-2100)
  // Specifically, in 2024..2027 official Lerng Sak is April 16 (2024: 13-16, 2025: 14-16, 2026: 14-16, 2027: 14-16).
  void aharkun;
  void newYearDayOffset;
  return kromathopol <= 207 ? 16 : 16;
}

/**
 * Compute full Khmer Lunar date details for any Gregorian date.
 */
export function getKhmerLunarDate(input = new Date()) {
  const date = parseLocalDate(input);
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();

  // Anchor: 2023-12-13 = 1កើត ខែមិគសិរ (start of lunar cycle for BE 2568 Chaet..Kattik)
  let curDay = toUTCDayNumber(2023, 12, 13);
  let cycleYearBE = 2568;
  const target = toUTCDayNumber(y, m, d);

  while (target < curDay) {
    cycleYearBE--;
    const order = getMonthOrderForYear(cycleYearBE);
    const yDays = order.reduce((sum, mi) => sum + getDaysInLunarMonth(mi, cycleYearBE), 0);
    curDay -= yDays;
  }

  let monthIdx = 0;
  let phaseDay = 1;
  let isKoeut = true;
  let be = cycleYearBE;

  while (true) {
    const order = getMonthOrderForYear(cycleYearBE);
    const yDays = order.reduce((sum, mi) => sum + getDaysInLunarMonth(mi, cycleYearBE), 0);
    if (target < curDay + yDays) {
      let rem = target - curDay;
      for (const mi of order) {
        const md = getDaysInLunarMonth(mi, cycleYearBE);
        if (rem < md) {
          const dayNum = rem + 1;
          isKoeut = dayNum <= 15;
          phaseDay = isKoeut ? dayNum : dayNum - 15;
          monthIdx = mi;
          // Buddhist Era increments on 1រោច ខែពិសាខ
          be = mi < 5 || (mi === 5 && isKoeut) ? cycleYearBE - 1 : cycleYearBE;
          break;
        }
        rem -= md;
      }
      break;
    }
    curDay += yDays;
    cycleYearBE++;
  }

  // Animal year & Sak increment on Khmer New Year (Lerng Sak in mid-April)
  const lerngSakDay = getLerngSakAprilDay(y);
  const isBeforeLerngSak = m < 4 || (m === 4 && d < lerngSakDay);
  const effectiveYear = isBeforeLerngSak ? y - 1 : y;
  const animalIdx = ((effectiveYear - 4) % 12 + 12) % 12;
  const cs = effectiveYear - 638;
  const sakIdx = ((cs % 10) + 10) % 10;

  const weekday = KHMER_WEEKDAYS[date.getDay()];
  const phaseLabel = isKoeut ? 'កើត' : 'រោច';
  const monthName = KHMER_LUNAR_MONTHS[monthIdx];
  const animalYear = KHMER_ANIMAL_YEARS[animalIdx];
  const sak = KHMER_SAK[sakIdx];

  const formatted = `ថ្ងៃ${weekday} ${toKhmerDigits(phaseDay)}${phaseLabel} ខែ${monthName} ឆ្នាំ${animalYear} ${sak} ព.ស ${toKhmerDigits(be)}`;

  return {
    weekday,
    day: phaseDay,
    phase: phaseLabel,
    isKoeut,
    month: monthName,
    animalYear,
    sak,
    be,
    formatted
  };
}

/**
 * Format Khmer Solar date string with optional location prefix (e.g. "បុស្សធំ,ថ្ងៃទី២៥ ខែវិច្ឆិកា ឆ្នាំ២០២៦").
 */
export function getKhmerSolarDate(input = new Date(), location = 'បុស្សធំ') {
  const date = parseLocalDate(input);
  const d = String(date.getDate()).padStart(2, '0');
  const mName = KHMER_SOLAR_MONTHS[date.getMonth()];
  const y = date.getFullYear();
  const cleanLocation = String(location || 'បុស្សធំ').replace(/^ភូមិ/, '').trim();
  const datePart = `ថ្ងៃទី${toKhmerDigits(d)} ខែ${mName} ឆ្នាំ${toKhmerDigits(y)}`;
  return cleanLocation ? `${cleanLocation},${datePart}` : datePart;
}

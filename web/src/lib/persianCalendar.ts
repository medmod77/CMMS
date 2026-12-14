// Persian (Solar Hijri / Jalali) & Gregorian Calendar Utilities for CMMS Scheduling

export const JALALI_MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
];

export const GREGORIAN_MONTH_NAMES_FA = [
  'ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن',
  'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'
];

export const PERSIAN_WEEK_DAYS = [
  { key: 'sat', name: 'شنبه', short: 'ش', index: 0 },
  { key: 'sun', name: 'یکشنبه', short: 'ی', index: 1 },
  { key: 'mon', name: 'دوشنبه', short: 'د', index: 2 },
  { key: 'tue', name: 'سه‌شنبه', short: 'س', index: 3 },
  { key: 'wed', name: 'چهارشنبه', short: 'چ', index: 4 },
  { key: 'thu', name: 'پنجشنبه', short: 'پ', index: 5 },
  { key: 'fri', name: 'جمعه', short: 'ج', index: 6, isWeekend: true },
];

export function toPersianDigits(val: string | number): string {
  const str = String(val);
  return str.replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
}

export function toEnglishDigits(str: string): string {
  return String(str).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d).toString());
}

/**
 * Check if Jalali year is leap year
 */
export function isJalaliLeapYear(jy: number): boolean {
  const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  const bl = breaks.length;
  let jp = breaks[0];
  if (jy < jp || jy >= breaks[bl - 1]) return false;
  let jm = breaks[0];
  let jump = 0;
  for (let i = 1; i < bl; i += 1) {
    jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    jp = jm;
  }
  let n = jy - jp;
  if (jump - n < 6) n = n - jump + Math.floor((jump + 4) / 33) * 33;
  let leap = (((n + 1) % 33) - 1) % 4;
  if (leap === -1) leap = 4;
  return leap === 0;
}

/**
 * Number of days in a given Jalali month (1 to 12)
 */
export function getJalaliMonthLength(jy: number, jm: number): number {
  if (jm >= 1 && jm <= 6) return 31;
  if (jm >= 7 && jm <= 11) return 30;
  if (jm === 12) return isJalaliLeapYear(jy) ? 30 : 29;
  return 30;
}

/**
 * Convert Gregorian date to Jalali
 */
export function gregorianToJalali(date: Date): { jy: number; jm: number; jd: number } {
  try {
    const fmt = new Intl.DateTimeFormat('en-US-u-ca-persian', {
      timeZone: 'UTC',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric'
    });
    const parts = fmt.formatToParts(date);
    const jy = parseInt(parts.find(p => p.type === 'year')?.value || '1405');
    const jm = parseInt(parts.find(p => p.type === 'month')?.value || '7');
    const jd = parseInt(parts.find(p => p.type === 'day')?.value || '1');
    return { jy, jm, jd };
  } catch {
    return { jy: 1405, jm: 7, jd: 1 };
  }
}

/**
 * Convert Jalali (jy, jm, jd) to Gregorian Date
 */
export function jalaliToGregorian(jy: number, jm: number, jd: number): Date {
  let date = new Date(Date.UTC(jy + 621, 2, 21, 12, 0, 0));
  let dayOffset = 0;
  if (jm <= 6) {
    dayOffset = (jm - 1) * 31 + (jd - 1);
  } else {
    dayOffset = 6 * 31 + (jm - 7) * 30 + (jd - 1);
  }
  date.setUTCDate(date.getUTCDate() + dayOffset);

  try {
    const fmt = new Intl.DateTimeFormat('en-US-u-ca-persian', {
      timeZone: 'UTC',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric'
    });
    for (let attempt = 0; attempt < 5; attempt++) {
      const parts = fmt.formatToParts(date);
      const pYear = parseInt(parts.find(p => p.type === 'year')?.value || '0');
      const pMonth = parseInt(parts.find(p => p.type === 'month')?.value || '0');
      const pDay = parseInt(parts.find(p => p.type === 'day')?.value || '0');

      if (pYear === jy && pMonth === jm && pDay === jd) {
        return date;
      }
      const diff = (pYear - jy) * 365 + (pMonth - jm) * 30 + (pDay - jd);
      date.setUTCDate(date.getUTCDate() - diff);
    }
  } catch {}
  return date;
}

export interface CalendarDayItem {
  id: string; // unique key, e.g. "1405-07-15" or "2026-09-23"
  jy: number;
  jm: number;
  jd: number;
  gy: number;
  gm: number;
  gd: number;
  isoDate: string; // YYYY-MM-DD
  jalaliFormatted: string; // YYYY/MM/DD
  persianDayOfWeek: number; // 0=شنبه ... 6=جمعه
  isCurrentMonth: boolean;
  isToday: boolean;
  isFriday: boolean;
}

/**
 * Parse any date string from a work order into standard comparable formats
 */
export function parseWorkOrderDate(rawDate?: string): {
  iso: string; // YYYY-MM-DD
  jalaliKey: string; // YYYY/MM/DD
  displayFa: string;
} | null {
  if (!rawDate) return null;
  const clean = toEnglishDigits(rawDate.trim().split(' ')[0]);
  if (!clean) return null;

  // Case 1: Gregorian format YYYY-MM-DD
  if (clean.includes('-')) {
    const parts = clean.split('-').map(Number);
    if (parts.length === 3 && parts[0] > 1900) {
      const [gy, gm, gd] = parts;
      const d = new Date(Date.UTC(gy, gm - 1, gd, 12, 0, 0));
      const j = gregorianToJalali(d);
      const iso = `${gy}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
      const jalaliKey = `${j.jy}/${String(j.jm).padStart(2, '0')}/${String(j.jd).padStart(2, '0')}`;
      return {
        iso,
        jalaliKey,
        displayFa: `${toPersianDigits(j.jd)} ${JALALI_MONTH_NAMES[j.jm - 1]} ${toPersianDigits(j.jy)}`
      };
    }
  }

  // Case 2: Jalali format YYYY/MM/DD (e.g. 1403/07/02 or 1405/07/01)
  if (clean.includes('/')) {
    const parts = clean.split('/').map(Number);
    if (parts.length === 3) {
      let [y, m, d] = parts;
      if (y < 1600) {
        // Jalali year
        const gDate = jalaliToGregorian(y, m, d);
        const gy = gDate.getUTCFullYear();
        const gm = gDate.getUTCMonth() + 1;
        const gd = gDate.getUTCDate();
        const iso = `${gy}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
        const jalaliKey = `${y}/${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`;
        return {
          iso,
          jalaliKey,
          displayFa: `${toPersianDigits(d)} ${JALALI_MONTH_NAMES[m - 1]} ${toPersianDigits(y)}`
        };
      } else {
        // Gregorian with slashes
        const [gy, gm, gd] = [y, m, d];
        const gDate = new Date(Date.UTC(gy, gm - 1, gd, 12, 0, 0));
        const j = gregorianToJalali(gDate);
        const iso = `${gy}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
        const jalaliKey = `${j.jy}/${String(j.jm).padStart(2, '0')}/${String(j.jd).padStart(2, '0')}`;
        return {
          iso,
          jalaliKey,
          displayFa: `${toPersianDigits(j.jd)} ${JALALI_MONTH_NAMES[j.jm - 1]} ${toPersianDigits(j.jy)}`
        };
      }
    }
  }

  return null;
}

/**
 * Generate full 35 or 42 grid cells for a given Jalali month (starts on Saturday)
 */
export function buildJalaliMonthGrid(jy: number, jm: number): CalendarDayItem[] {
  const daysInMonth = getJalaliMonthLength(jy, jm);
  
  // 1st day of this month
  const firstDayGregorian = jalaliToGregorian(jy, jm, 1);
  // In JS: 0=Sun, 1=Mon, ..., 6=Sat
  // In Persian: 0=Sat, 1=Sun, 2=Mon, 3=Tue, 4=Wed, 5=Thu, 6=Fri
  const gregorianDay = firstDayGregorian.getUTCDay();
  const firstPersianDayOfWeek = (gregorianDay + 1) % 7;

  // Previous month info
  let prevJy = jy;
  let prevJm = jm - 1;
  if (prevJm < 1) {
    prevJm = 12;
    prevJy = jy - 1;
  }
  const prevMonthLength = getJalaliMonthLength(prevJy, prevJm);

  // Today comparison
  const now = new Date();
  const todayJalali = gregorianToJalali(now);

  const grid: CalendarDayItem[] = [];

  // 1. Leading days from previous month
  for (let i = firstPersianDayOfWeek - 1; i >= 0; i--) {
    const jd = prevMonthLength - i;
    const gDate = jalaliToGregorian(prevJy, prevJm, jd);
    const gy = gDate.getUTCFullYear();
    const gm = gDate.getUTCMonth() + 1;
    const gd = gDate.getUTCDate();
    const isoDate = `${gy}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
    const jalaliFormatted = `${prevJy}/${String(prevJm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`;
    const persianDayOfWeek = (gDate.getUTCDay() + 1) % 7;

    grid.push({
      id: jalaliFormatted,
      jy: prevJy,
      jm: prevJm,
      jd,
      gy,
      gm,
      gd,
      isoDate,
      jalaliFormatted,
      persianDayOfWeek,
      isCurrentMonth: false,
      isToday: false,
      isFriday: persianDayOfWeek === 6
    });
  }

  // 2. Current month days
  for (let jd = 1; jd <= daysInMonth; jd++) {
    const gDate = jalaliToGregorian(jy, jm, jd);
    const gy = gDate.getUTCFullYear();
    const gm = gDate.getUTCMonth() + 1;
    const gd = gDate.getUTCDate();
    const isoDate = `${gy}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
    const jalaliFormatted = `${jy}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`;
    const persianDayOfWeek = (gDate.getUTCDay() + 1) % 7;
    const isToday = (todayJalali.jy === jy && todayJalali.jm === jm && todayJalali.jd === jd);

    grid.push({
      id: jalaliFormatted,
      jy,
      jm,
      jd,
      gy,
      gm,
      gd,
      isoDate,
      jalaliFormatted,
      persianDayOfWeek,
      isCurrentMonth: true,
      isToday,
      isFriday: persianDayOfWeek === 6
    });
  }

  // 3. Trailing days to fill the rest of the 7-column grid (up to 35 or 42 cells)
  let nextJy = jy;
  let nextJm = jm + 1;
  if (nextJm > 12) {
    nextJm = 1;
    nextJy = jy + 1;
  }
  
  const remainingCells = (7 - (grid.length % 7)) % 7;
  // If month view has 35 cells or less, we can pad to 35, or if 36, pad to 42
  const targetTotal = grid.length + remainingCells < 35 ? 35 : grid.length + remainingCells;
  const trailingCount = targetTotal - grid.length;

  for (let jd = 1; jd <= trailingCount; jd++) {
    const gDate = jalaliToGregorian(nextJy, nextJm, jd);
    const gy = gDate.getUTCFullYear();
    const gm = gDate.getUTCMonth() + 1;
    const gd = gDate.getUTCDate();
    const isoDate = `${gy}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
    const jalaliFormatted = `${nextJy}/${String(nextJm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`;
    const persianDayOfWeek = (gDate.getUTCDay() + 1) % 7;

    grid.push({
      id: jalaliFormatted,
      jy: nextJy,
      jm: nextJm,
      jd,
      gy,
      gm,
      gd,
      isoDate,
      jalaliFormatted,
      persianDayOfWeek,
      isCurrentMonth: false,
      isToday: false,
      isFriday: persianDayOfWeek === 6
    });
  }

  return grid;
}

import { getLanguage } from './i18n.js';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MONTH_NAMES_HI = [
  'जनवरी',
  'फ़रवरी',
  'मार्च',
  'अप्रैल',
  'मई',
  'जून',
  'जुलाई',
  'अगस्त',
  'सितंबर',
  'अक्टूबर',
  'नवंबर',
  'दिसंबर',
];

export const WEEKDAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
export const WEEKDAY_LABELS_HI = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];

export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const WEEKDAY_NAMES_HI = [
  'रविवार',
  'सोमवार',
  'मंगलवार',
  'बुधवार',
  'गुरुवार',
  'शुक्रवार',
  'शनिवार',
];

export function getWeekdayLabels(language = getLanguage()) {
  return language === 'hi' ? WEEKDAY_LABELS_HI : WEEKDAY_LABELS;
}

export function getWeekdayNames(language = getLanguage()) {
  return language === 'hi' ? WEEKDAY_NAMES_HI : WEEKDAY_NAMES;
}

export function startOfDay(date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

export function todayStart() {
  return startOfDay(new Date());
}

export function parseDateOnly(value) {
  if (value instanceof Date) return startOfDay(value);
  if (typeof value === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (match) {
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
  }
  return startOfDay(new Date(value));
}

export function toDateOnlyString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dateKey(date) {
  return toDateOnlyString(date);
}

export function isSameDay(left, right) {
  if (!left || !right) return false;
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

export function isBeforeDay(left, right) {
  return startOfDay(left).getTime() < startOfDay(right).getTime();
}

export function isTodayOrBefore(date) {
  return startOfDay(date).getTime() <= todayStart().getTime();
}

export function addMonths(date, amount) {
  const result = new Date(date.getFullYear(), date.getMonth() + amount, 1);
  return result;
}

export function formatPPP(date, language = getLanguage()) {
  if (!date) return '';
  const day = date.getDate();
  const year = date.getFullYear();
  if (language === 'hi') {
    return `${day} ${MONTH_NAMES_HI[date.getMonth()]} ${year}`;
  }
  const remainder = day % 100;
  const suffix =
    remainder >= 11 && remainder <= 13
      ? 'th'
      : { 1: 'st', 2: 'nd', 3: 'rd' }[day % 10] || 'th';
  return `${MONTH_NAMES[date.getMonth()]} ${day}${suffix}, ${year}`;
}

export function formatMonthYear(date, language = getLanguage()) {
  const months = language === 'hi' ? MONTH_NAMES_HI : MONTH_NAMES;
  return `${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatListDate(value, language = getLanguage()) {
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
  return new Date(value).toLocaleDateString(locale);
}

export function formatListDateHi(value) {
  return formatListDate(value, 'hi');
}

export function formatTime(date = new Date(), language = getLanguage()) {
  if (language === 'hi') {
    return date.toLocaleTimeString('hi-IN', {
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
      dayPeriod: 'short',
    });
  }
  return date.toLocaleTimeString('en-IN');
}

export function formatTimeHi(date = new Date()) {
  return formatTime(date, 'hi');
}

export function formatTimeHHMM(date) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function monthGrid(year, month) {
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = firstOfMonth.getDay();
  const gridStart = new Date(year, month, 1 - startOffset);
  const lastOfMonth = new Date(year, month + 1, 0);
  const endOffset = 6 - lastOfMonth.getDay();
  const totalDays = lastOfMonth.getDate() + startOffset + endOffset;
  const weeks = [];

  for (let index = 0; index < totalDays; index += 1) {
    const date = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + index
    );
    if (index % 7 === 0) weeks.push([]);
    weeks[weeks.length - 1].push(date);
  }

  return weeks;
}

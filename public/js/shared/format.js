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

export const WEEKDAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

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

export function formatPPP(date) {
  if (!date) return '';
  const day = date.getDate();
  const remainder = day % 100;
  const suffix =
    remainder >= 11 && remainder <= 13
      ? 'th'
      : { 1: 'st', 2: 'nd', 3: 'rd' }[day % 10] || 'th';
  return `${MONTH_NAMES[date.getMonth()]} ${day}${suffix}, ${date.getFullYear()}`;
}

export function formatMonthYear(date) {
  return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatListDate(value) {
  return new Date(value).toLocaleDateString();
}

export function formatListDateHi(value) {
  return new Date(value).toLocaleDateString('hi-IN');
}

export function formatTimeHi(date = new Date()) {
  return date.toLocaleTimeString('hi-IN');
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

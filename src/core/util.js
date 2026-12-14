export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

// Day 1 of the game is 3 May 1721.
const EPOCH = { day: 3, month: 4, year: 1721 };

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function dateParts(dayOffset) {
  let day = EPOCH.day + Math.max(0, dayOffset - 1);
  let month = EPOCH.month;
  let year = EPOCH.year;
  while (day > DAYS_IN_MONTH[month]) {
    day -= DAYS_IN_MONTH[month];
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }
  return { day, month, year };
}

export function formatDate(dayOffset) {
  const { day, month, year } = dateParts(dayOffset);
  return `${day} ${MONTHS[month]} ${year}`;
}

export function shortDate(dayOffset) {
  const { day, month } = dateParts(dayOffset);
  return `${day} ${MONTHS[month].slice(0, 3)}`;
}

export function formatMoney(n) {
  const v = Math.round(n);
  const sign = v < 0 ? '−' : '';
  return `${sign}${Math.abs(v).toLocaleString('en-US')}`;
}

export function formatCrowns(n) {
  return `${formatMoney(n)} cr`;
}

export function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

export function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function sum(arr, fn = (x) => x) {
  return arr.reduce((s, x) => s + fn(x), 0);
}

export function plural(n, one, many = `${one}s`) {
  return `${formatMoney(n)} ${n === 1 ? one : many}`;
}

export function roman(n) {
  const map = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, s] of map) {
    while (n >= v) {
      out += s;
      n -= v;
    }
  }
  return out;
}

export function titleCase(s) {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function pct(n) {
  return `${Math.round(n * 100)}%`;
}

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function deepClone(obj) {
  if (typeof structuredClone === 'function') return structuredClone(obj);
  return JSON.parse(JSON.stringify(obj));
}

export function pickIndexBy(arr, pred) {
  return arr.findIndex(pred);
}

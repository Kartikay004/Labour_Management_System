/**
 * Date normalization and utility functions.
 * Enforces calendar date-only consistency (YYYY-MM-DD) across all timezones.
 */

export const normalizeDate = (input) => {
  if (!input) return null;
  if (typeof input === 'string') {
    // If input is like 2026-10-17T... or 2026-10-17
    const match = input.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return `${match[1]}-${match[2]}-${match[3]}`;
    }
  }
  const d = new Date(input);
  if (isNaN(d.getTime())) return null;
  
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const isValidDateString = (str) => {
  if (!str || typeof str !== 'string') return false;
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(str)) return false;
  const [year, month, day] = str.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
};

export const formatToDDMMYYYY = (dateStr) => {
  const normalized = normalizeDate(dateStr);
  if (!normalized) return '-';
  const [year, month, day] = normalized.split('-');
  return `${day}-${month}-${year}`;
};

export const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getDateRangePresets = () => {
  const today = getTodayDateString();
  const now = new Date();

  // This Week (Monday to Sunday)
  const dayOfWeek = now.getDay(); // 0 is Sunday, 1 is Monday
  const distanceToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const monday = new Date(now);
  monday.setDate(now.getDate() - distanceToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const formatLocal = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // This Month
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  return {
    today: { start: today, end: today },
    thisWeek: { start: formatLocal(monday), end: formatLocal(sunday) },
    thisMonth: { start: formatLocal(firstDayOfMonth), end: formatLocal(lastDayOfMonth) }
  };
};

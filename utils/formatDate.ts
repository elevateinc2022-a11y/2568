// Dates are stored as plain "YYYY-MM-DD" strings. `new Date("2025-03-01")` treats
// that as midnight UTC, which in Canadian time zones is the evening of Feb 28 —
// so dates would display one day early. These helpers read them as local dates.

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

export const parseDate = (value: string): Date => {
  const m = DATE_ONLY.exec(value?.trim() ?? '');
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return new Date(value); // full timestamps (with time/zone) are already correct
};

export const formatDate = (
  value: string,
  locale?: string,
  options?: Intl.DateTimeFormatOptions
): string => {
  if (!value) return '';
  const d = parseDate(value);
  return isNaN(d.getTime()) ? value : d.toLocaleDateString(locale, options);
};

// Today's date as "YYYY-MM-DD" in the visitor's own time zone.
export const todayLocal = (): string => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

type PolicyLike = {
  status?: string | null;
  expirationDate?: string | null;
  endDate?: string | null;
  fim_vigencia?: string | null;
  expiration_date?: string | null;
};

const ACTIVE_STATUSES = new Set(['vigente', 'ativa', 'ativo', 'active', 'vencendo', 'expiring']);

const normalizeStatus = (status?: string | null) =>
  (status || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '_')
    .trim();

const isLeapYear = (year: number) =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

const daysInMonth = (year: number, month: number) => {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
};

const isValidDateParts = (year: number, month: number, day: number) => {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < 1900 || year > 2100 || month < 1 || month > 12) return false;
  return day >= 1 && day <= daysInMonth(year, month);
};

const pad2 = (value: number) => String(value).padStart(2, '0');

export const getTodayISODate = () => {
  const today = new Date();
  return `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;
};

export const normalizeDateOnly = (value?: unknown): string | undefined => {
  if (value == null) return undefined;

  const raw = String(value).trim();
  if (!raw || raw === 'null' || raw === 'undefined') return undefined;

  const isoMatch = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const year = Number(y);
    const month = Number(m);
    const day = Number(d);
    if (isValidDateParts(year, month, day)) return `${year}-${pad2(month)}-${pad2(day)}`;
  }

  const brMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (brMatch) {
    const [, d, m, y] = brMatch;
    const year = Number(y);
    const month = Number(m);
    const day = Number(d);
    if (isValidDateParts(year, month, day)) return `${year}-${pad2(month)}-${pad2(day)}`;
  }

  return undefined;
};

export const addDaysToISODate = (isoDate: string, days: number) => {
  const normalized = normalizeDateOnly(isoDate) || getTodayISODate();
  let [year, month, day] = normalized.split('-').map(Number);

  for (let i = 0; i < days; i += 1) {
    day += 1;
    if (day > daysInMonth(year, month)) {
      day = 1;
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    }
  }

  return `${year}-${pad2(month)}-${pad2(day)}`;
};

export const getPolicyExpirationDate = (policy: PolicyLike) =>
  normalizeDateOnly(policy.expirationDate ?? policy.endDate ?? policy.expiration_date ?? policy.fim_vigencia);

export const hasActivePolicyStatus = (status?: string | null) => ACTIVE_STATUSES.has(normalizeStatus(status));

export const isPolicyCurrentlyVigente = (policy: PolicyLike, todayISO = getTodayISODate()) => {
  if (!hasActivePolicyStatus(policy.status)) return false;

  const expirationDate = getPolicyExpirationDate(policy);
  if (!expirationDate) return true;

  return expirationDate >= todayISO;
};

export const isPolicyExpiringWithinDays = (policy: PolicyLike, days: number, todayISO = getTodayISODate()) => {
  if (!isPolicyCurrentlyVigente(policy, todayISO)) return false;

  const expirationDate = getPolicyExpirationDate(policy);
  if (!expirationDate) return false;

  return expirationDate >= todayISO && expirationDate <= addDaysToISODate(todayISO, days);
};
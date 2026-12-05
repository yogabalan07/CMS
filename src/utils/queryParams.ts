import {
  AppointmentFilterParams,
  DoctorFilterParams,
  PatientFilterParams,
  UserRole,
} from '../types';

type QueryValue = string | number | boolean;
type QueryRecord = Record<string, QueryValue>;

const DEFAULT_ROLE_ROUTES: Record<UserRole, string> = {
  ADMIN: '/admin/dashboard',
  DOCTOR: '/doctor/dashboard',
  RECEPTIONIST: '/receptionist/dashboard',
};

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function getDefaultRouteForRole(role: UserRole): string {
  return DEFAULT_ROLE_ROUTES[role] ?? '/login';
}

export function hasRoleAccess(role: UserRole, allowedRoles?: UserRole[]): boolean {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  return allowedRoles.includes(role);
}

export function getPaginationRange(
  currentPage: number,
  pageSize: number,
  totalElements: number
): { start: number; end: number } {
  if (totalElements <= 0) return { start: 0, end: 0 };
  const safePageSize = pageSize > 0 ? pageSize : 10;
  const safePage = Math.max(0, currentPage);
  const start = safePage * safePageSize + 1;
  const end = Math.min(start + safePageSize - 1, totalElements);
  return { start, end };
}

export function formatCurrency(amount: number): string {
  if (!Number.isFinite(amount)) return currencyFormatter.format(0);
  return currencyFormatter.format(amount);
}

function isEmptyFilter(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    value === 'ALL'
  );
}

function compact(params: Record<string, unknown>): QueryRecord {
  const result: QueryRecord = {};
  Object.entries(params).forEach(([key, value]) => {
    if (isEmptyFilter(value)) return;
    result[key] = value as QueryValue;
  });
  return result;
}

export function buildAppointmentQueryParams(params: AppointmentFilterParams): QueryRecord {
  return compact({
    page: params.page,
    size: params.size,
    sort: params.sort,
    search: params.search?.trim(),
    status: params.status,
    doctorId: params.doctorId,
    patientId: params.patientId,
    department: params.department,
    fromDate: params.fromDate,
    toDate: params.toDate,
  });
}

export function buildDoctorQueryParams(params: DoctorFilterParams): QueryRecord {
  return compact({
    page: params.page,
    size: params.size,
    sort: params.sort,
    search: params.search?.trim(),
    department: params.department,
    status: params.status,
  });
}

export function buildPatientQueryParams(params: PatientFilterParams): QueryRecord {
  return compact({
    page: params.page,
    size: params.size,
    sort: params.sort,
    search: params.search?.trim(),
    gender: params.gender,
    bloodGroup: params.bloodGroup,
    status: params.status,
  });
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  const raw = String(value);
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function buildCsvString(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): string {
  const lines = [headers.map(escapeCsvCell).join(',')];
  rows.forEach((row) => {
    lines.push(row.map(escapeCsvCell).join(','));
  });
  return lines.join('\r\n');
}

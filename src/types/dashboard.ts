import { Appointment } from './appointment';

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number; // 0-indexed page number from Spring Data Page
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface NormalizedApiError {
  status: number;
  message: string;
  code?: string;
  fieldErrors?: Record<string, string>;
  isNetworkError: boolean;
  timestamp?: string;
}

export interface DailyAppointmentTrend {
  date: string;
  label: string;
  scheduled: number;
  completed: number;
  cancelled: number;
}

export interface DepartmentBreakdown {
  department: string;
  appointments: number;
  completionRate: number;
  revenue: number;
}

export interface AdminDashboardStats {
  totalPatients: number;
  activeDoctors: number;
  todayAppointments: number;
  completionRate: number;
  monthlyRevenue: number;
  noShowRate: number;
  pendingConfirmations: number;
  appointmentTrends: DailyAppointmentTrend[];
  departmentBreakdown: DepartmentBreakdown[];
  recentAppointments: Appointment[];
}

export interface DoctorDashboardStats {
  doctorId: number;
  doctorName: string;
  department: string;
  todayTotal: number;
  completedToday: number;
  waitingPatients: number;
  upcomingWeekCount: number;
  averageConsultMinutes: number;
  todayQueue: Appointment[];
  weeklyVolume: DailyAppointmentTrend[];
}

export interface ReceptionistDashboardStats {
  todayTotal: number;
  checkedInCount: number;
  awaitingArrivalCount: number;
  availableDoctorsCount: number;
  cancelledTodayCount: number;
  todaySchedule: Appointment[];
  availableRooms: number;
}

export interface ReportFilterParams {
  fromDate: string;
  toDate: string;
  department?: string;
}

export interface ReportSummary {
  totalAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  noShowAppointments: number;
  completionRate: number;
  totalRevenue: number;
  averageDailyVisits: number;
  trends: DailyAppointmentTrend[];
  byDepartment: DepartmentBreakdown[];
  byStatus: Array<{ status: string; count: number }>;
}

export interface ClinicSettings {
  clinicName: string;
  clinicPhone: string;
  clinicEmail: string;
  address: string;
  timezone: string;
  defaultSlotMinutes: number;
  openingTime: string;
  closingTime: string;
  allowOnlineBooking: boolean;
  requireAppointmentConfirmation: boolean;
  smsRemindersEnabled: boolean;
  emailRemindersEnabled: boolean;
  reminderLeadHours: number;
}

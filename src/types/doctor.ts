export type DoctorStatus = 'AVAILABLE' | 'ON_LEAVE' | 'IN_SURGERY' | 'INACTIVE';

export type DayOfWeek =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export interface AvailabilitySlot {
  id?: number;
  dayOfWeek: DayOfWeek;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  slotDurationMinutes: number;
  enabled: boolean;
}

export interface Doctor {
  id: number;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string;
  specialization: string;
  department: string;
  licenseNumber: string;
  qualification: string;
  yearsOfExperience: number;
  consultationFee: number;
  roomNumber: string;
  status: DoctorStatus;
  bio?: string;
  weeklySchedule: AvailabilitySlot[];
  upcomingAppointmentsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DoctorCreateRequest {
  fullName: string;
  email: string;
  phone: string;
  specialization: string;
  department: string;
  licenseNumber: string;
  qualification: string;
  yearsOfExperience: number;
  consultationFee: number;
  roomNumber: string;
  bio?: string;
}

export interface DoctorUpdateRequest extends Partial<DoctorCreateRequest> {
  status?: DoctorStatus;
}

export interface TimeSlotAvailability {
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  available: boolean;
  reason?: string;
  existingAppointmentId?: number;
}

export interface DoctorFilterParams {
  page?: number;
  size?: number;
  sort?: string;
  search?: string;
  department?: string;
  status?: DoctorStatus | 'ALL';
}

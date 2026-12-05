export type AppointmentStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type AppointmentType =
  | 'CONSULTATION'
  | 'FOLLOW_UP'
  | 'ROUTINE_CHECKUP'
  | 'DIAGNOSTIC'
  | 'URGENT';

export interface Appointment {
  id: number;
  appointmentCode: string;
  patientId: number;
  patientName: string;
  patientMrn: string;
  patientPhone: string;
  doctorId: number;
  doctorName: string;
  department: string;
  roomNumber: string;
  appointmentDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  type: AppointmentType;
  status: AppointmentStatus;
  reason: string;
  clinicalNotes?: string;
  cancellationReason?: string;
  fee: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentCreateRequest {
  patientId: number;
  doctorId: number;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  type: AppointmentType;
  reason: string;
  clinicalNotes?: string;
}

export interface AppointmentUpdateRequest {
  appointmentDate?: string;
  startTime?: string;
  endTime?: string;
  type?: AppointmentType;
  reason?: string;
  clinicalNotes?: string;
}

export interface AppointmentStatusUpdateRequest {
  status: AppointmentStatus;
  notes?: string;
  cancellationReason?: string;
}

export interface AppointmentFilterParams {
  page?: number;
  size?: number;
  sort?: string;
  search?: string;
  status?: AppointmentStatus | 'ALL';
  doctorId?: number | 'ALL';
  patientId?: number;
  department?: string;
  fromDate?: string;
  toDate?: string;
}

import {
  Appointment,
  AppointmentStatus,
  AvailabilitySlot,
  DayOfWeek,
  TimeSlotAvailability,
} from '../types';

const DAY_OF_WEEK_BY_INDEX: DayOfWeek[] = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  SCHEDULED: 'Scheduled',
  CONFIRMED: 'Confirmed',
  CHECKED_IN: 'Checked In',
  IN_PROGRESS: 'In Consult',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  NO_SHOW: 'No Show',
};

const ALLOWED_STATUS_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  SCHEDULED: ['CONFIRMED', 'CANCELLED', 'NO_SHOW'],
  CONFIRMED: ['CHECKED_IN', 'CANCELLED', 'NO_SHOW'],
  CHECKED_IN: ['IN_PROGRESS', 'CANCELLED', 'NO_SHOW'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function timeToMinutes(time: string): number {
  if (!time) return 0;
  const [hours, minutes] = time.split(':').map(Number);
  if (Number.isNaN(hours)) return 0;
  return hours * 60 + (Number.isNaN(minutes) ? 0 : minutes);
}

export function minutesToTime(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60) % 24;
  const minutes = safe % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function formatTime12h(time: string): string {
  if (!time) return '';
  const [hoursRaw, minutesRaw] = time.split(':');
  const hours = Number(hoursRaw);
  if (Number.isNaN(hours)) return time;
  const minutes = Number(minutesRaw ?? 0);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(Number.isNaN(minutes) ? 0 : minutes).padStart(2, '0')} ${period}`;
}

export function getStatusLabel(status: AppointmentStatus): string {
  return STATUS_LABELS[status] ?? status;
}

export function getAllowedNextStatuses(status: AppointmentStatus): AppointmentStatus[] {
  return ALLOWED_STATUS_TRANSITIONS[status] ?? [];
}

export function getWeekDates(anchorDate: string): string[] {
  const [year, month, day] = anchorDate.split('-').map(Number);
  const anchor = new Date(Date.UTC(year, month - 1, day));
  const mondayOffset = (anchor.getUTCDay() + 6) % 7;
  const monday = new Date(anchor);
  monday.setUTCDate(anchor.getUTCDate() - mondayOffset);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setUTCDate(monday.getUTCDate() + index);
    return date.toISOString().slice(0, 10);
  });
}

export function computeDoctorSlotsForDate(
  weeklySchedule: AvailabilitySlot[],
  appointments: Appointment[],
  doctorId: number,
  date: string
): TimeSlotAvailability[] {
  if (!date) return [];

  const [year, month, day] = date.split('-').map(Number);
  const dayOfWeek = DAY_OF_WEEK_BY_INDEX[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];

  const schedule = weeklySchedule.find(
    (slot) => slot.dayOfWeek === dayOfWeek && slot.enabled
  );
  if (!schedule) return [];

  const startMinutes = timeToMinutes(schedule.startTime);
  const endMinutes = timeToMinutes(schedule.endTime);
  const duration = schedule.slotDurationMinutes > 0 ? schedule.slotDurationMinutes : 30;
  if (endMinutes <= startMinutes) return [];

  const dayAppointments = appointments.filter(
    (appt) => appt.doctorId === doctorId && appt.appointmentDate === date && appt.status !== 'CANCELLED'
  );

  const slots: TimeSlotAvailability[] = [];
  for (let cursor = startMinutes; cursor + duration <= endMinutes; cursor += duration) {
    const slotStart = cursor;
    const slotEnd = cursor + duration;
    const conflict = dayAppointments.find((appt) => {
      const apptStart = timeToMinutes(appt.startTime);
      const apptEnd = timeToMinutes(appt.endTime);
      return apptStart < slotEnd && apptEnd > slotStart;
    });

    slots.push({
      startTime: minutesToTime(slotStart),
      endTime: minutesToTime(slotEnd),
      available: !conflict,
      reason: conflict ? conflict.patientName || 'Booked' : undefined,
      existingAppointmentId: conflict?.id,
    });
  }

  return slots;
}

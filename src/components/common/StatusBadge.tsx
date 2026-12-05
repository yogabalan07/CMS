import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Stethoscope,
  UserCheck,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { AppointmentStatus, DoctorStatus, PatientStatus } from '../../types';

interface StatusBadgeProps {
  status: AppointmentStatus | DoctorStatus | PatientStatus;
}

const STATUS_STYLE_MAP: Record<
  AppointmentStatus | DoctorStatus | PatientStatus,
  { label: string; textClass: string; bgClass: string; Icon: typeof CheckCircle2 }
> = {
  SCHEDULED: {
    label: 'Scheduled',
    textClass: 'text-slate-700',
    bgClass: 'bg-slate-100 border-slate-200',
    Icon: CalendarClock,
  },
  CONFIRMED: {
    label: 'Confirmed',
    textClass: 'text-teal-800',
    bgClass: 'bg-teal-50 border-teal-200',
    Icon: CheckCircle2,
  },
  CHECKED_IN: {
    label: 'Checked In',
    textClass: 'text-amber-800',
    bgClass: 'bg-amber-50 border-amber-200',
    Icon: UserCheck,
  },
  IN_PROGRESS: {
    label: 'In Consult',
    textClass: 'text-teal-900',
    bgClass: 'bg-teal-100/70 border-teal-300',
    Icon: Stethoscope,
  },
  COMPLETED: {
    label: 'Completed',
    textClass: 'text-emerald-800',
    bgClass: 'bg-emerald-50 border-emerald-200',
    Icon: CheckCircle2,
  },
  CANCELLED: {
    label: 'Cancelled',
    textClass: 'text-red-700',
    bgClass: 'bg-red-50 border-red-200',
    Icon: XCircle,
  },
  NO_SHOW: {
    label: 'No Show',
    textClass: 'text-red-700',
    bgClass: 'bg-red-50 border-red-200',
    Icon: AlertTriangle,
  },
  AVAILABLE: {
    label: 'Available',
    textClass: 'text-emerald-800',
    bgClass: 'bg-emerald-50 border-emerald-200',
    Icon: CheckCircle2,
  },
  ON_LEAVE: {
    label: 'On Leave',
    textClass: 'text-amber-800',
    bgClass: 'bg-amber-50 border-amber-200',
    Icon: Clock,
  },
  IN_SURGERY: {
    label: 'In Procedure',
    textClass: 'text-teal-800',
    bgClass: 'bg-teal-50 border-teal-200',
    Icon: Stethoscope,
  },
  ACTIVE: {
    label: 'Active',
    textClass: 'text-emerald-800',
    bgClass: 'bg-emerald-50 border-emerald-200',
    Icon: CheckCircle2,
  },
  INACTIVE: {
    label: 'Inactive',
    textClass: 'text-slate-600',
    bgClass: 'bg-slate-100 border-slate-200',
    Icon: XCircle,
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_STYLE_MAP[status];
  const Icon = config.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${config.bgClass} ${config.textClass}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}

import { useEffect, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { useClinicApi } from '../../hooks/useClinicApi';
import { AvailabilitySlot, DayOfWeek, Doctor, NormalizedApiError } from '../../types';
import { timeToMinutes } from '../../utils/appointmentUtils';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

interface DoctorAvailabilityModalProps {
  open: boolean;
  onClose: () => void;
  doctor: Doctor | null;
  onSaved: () => void;
}

const ORDERED_DAYS: DayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

const DAY_LABELS: Record<DayOfWeek, string> = {
  MONDAY: 'Monday',
  TUESDAY: 'Tuesday',
  WEDNESDAY: 'Wednesday',
  THURSDAY: 'Thursday',
  FRIDAY: 'Friday',
  SATURDAY: 'Saturday',
  SUNDAY: 'Sunday',
};

export function DoctorAvailabilityModal({
  open,
  onClose,
  doctor,
  onSaved,
}: DoctorAvailabilityModalProps) {
  const { updateDoctorAvailability } = useClinicApi();
  const { showToast } = useToast();
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !doctor) return;
    const byDay = new Map(doctor.weeklySchedule.map((s) => [s.dayOfWeek, s]));
    const normalized: AvailabilitySlot[] = ORDERED_DAYS.map((day) => {
      const existing = byDay.get(day);
      return (
        existing ?? {
          dayOfWeek: day,
          startTime: '09:00',
          endTime: '17:00',
          slotDurationMinutes: 30,
          enabled: false,
        }
      );
    });
    setSlots(normalized);
    setValidationError(null);
  }, [open, doctor]);

  const updateDay = (day: DayOfWeek, patch: Partial<AvailabilitySlot>) => {
    setSlots((prev) => prev.map((s) => (s.dayOfWeek === day ? { ...s, ...patch } : s)));
  };

  const handleSave = async () => {
    if (!doctor) return;
    for (const slot of slots) {
      if (slot.enabled && timeToMinutes(slot.endTime) <= timeToMinutes(slot.startTime)) {
        setValidationError(
          `${DAY_LABELS[slot.dayOfWeek]}: End time must be later than start time.`
        );
        return;
      }
    }
    setValidationError(null);
    setSaving(true);
    try {
      await updateDoctorAvailability(doctor.id, slots);
      showToast('success', 'Schedule updated', `${doctor.fullName} availability saved.`);
      onSaved();
      onClose();
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      showToast('error', 'Failed to update schedule', apiErr.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Weekly Availability Schedule"
      subtitle={doctor ? `${doctor.fullName} · ${doctor.department}` : undefined}
      size="lg"
    >
      <div className="space-y-3">
        {validationError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {validationError}
          </div>
        )}

        <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
          {slots.map((slot) => (
            <div
              key={slot.dayOfWeek}
              className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-900 sm:w-36">
                <input
                  type="checkbox"
                  checked={slot.enabled}
                  onChange={(e) => updateDay(slot.dayOfWeek, { enabled: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <span>{DAY_LABELS[slot.dayOfWeek]}</span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="time"
                  aria-label={`${DAY_LABELS[slot.dayOfWeek]} start time`}
                  disabled={!slot.enabled}
                  value={slot.startTime}
                  onChange={(e) => updateDay(slot.dayOfWeek, { startTime: e.target.value })}
                  className="h-9 rounded-md border border-slate-200 px-2.5 text-xs text-slate-800 tabular-nums disabled:bg-slate-50 disabled:text-slate-400"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="time"
                  aria-label={`${DAY_LABELS[slot.dayOfWeek]} end time`}
                  disabled={!slot.enabled}
                  value={slot.endTime}
                  onChange={(e) => updateDay(slot.dayOfWeek, { endTime: e.target.value })}
                  className="h-9 rounded-md border border-slate-200 px-2.5 text-xs text-slate-800 tabular-nums disabled:bg-slate-50 disabled:text-slate-400"
                />
                <select
                  aria-label={`${DAY_LABELS[slot.dayOfWeek]} slot duration`}
                  disabled={!slot.enabled}
                  value={slot.slotDurationMinutes}
                  onChange={(e) =>
                    updateDay(slot.dayOfWeek, { slotDurationMinutes: Number(e.target.value) })
                  }
                  className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-800 disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value={15}>15 min</option>
                  <option value={20}>20 min</option>
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>60 min</option>
                </select>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-3 pt-3">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} loading={saving}>
            Save Availability
          </Button>
        </div>
      </div>
    </Modal>
  );
}

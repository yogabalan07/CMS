import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Clock, Loader2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useClinicApi } from '../../hooks/useClinicApi';
import { Doctor, NormalizedApiError, Patient, TimeSlotAvailability } from '../../types';
import { formatTime12h, getTodayIsoDate } from '../../utils/appointmentUtils';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

const bookingSchema = z.object({
  patientId: z.number().min(1, 'Please select a patient'),
  doctorId: z.number().min(1, 'Please select a physician'),
  appointmentDate: z.string().min(1, 'Appointment date is required'),
  startTime: z.string().min(1, 'Please select an available time slot'),
  endTime: z.string().min(1, 'End time is required'),
  type: z.enum(['CONSULTATION', 'FOLLOW_UP', 'ROUTINE_CHECKUP', 'DIAGNOSTIC', 'URGENT']),
  reason: z.string().trim().min(4, 'Visit reason is required (min 4 characters)'),
  clinicalNotes: z.string().optional(),
});

type BookingFormValues = z.infer<typeof bookingSchema>;

interface BookAppointmentModalProps {
  open: boolean;
  onClose: () => void;
  onBooked: () => void;
  initialDoctorId?: number;
  initialPatientId?: number;
  initialDate?: string;
  initialStartTime?: string;
  initialEndTime?: string;
}

export function BookAppointmentModal({
  open,
  onClose,
  onBooked,
  initialDoctorId,
  initialPatientId,
  initialDate,
  initialStartTime,
  initialEndTime,
}: BookAppointmentModalProps) {
  const { fetchPatients, fetchDoctors, checkDoctorSlots, bookAppointment } = useClinicApi();
  const { showToast } = useToast();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [optionsError, setOptionsError] = useState<string | null>(null);

  const [slots, setSlots] = useState<TimeSlotAvailability[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      patientId: initialPatientId ?? 0,
      doctorId: initialDoctorId ?? 0,
      appointmentDate: initialDate ?? getTodayIsoDate(),
      startTime: initialStartTime ?? '',
      endTime: initialEndTime ?? '',
      type: 'CONSULTATION',
      reason: '',
      clinicalNotes: '',
    },
  });

  const selectedDoctorId = watch('doctorId');
  const selectedDate = watch('appointmentDate');
  const selectedStartTime = watch('startTime');

  useEffect(() => {
    if (!open) return;
    reset({
      patientId: initialPatientId ?? 0,
      doctorId: initialDoctorId ?? 0,
      appointmentDate: initialDate ?? getTodayIsoDate(),
      startTime: initialStartTime ?? '',
      endTime: initialEndTime ?? '',
      type: 'CONSULTATION',
      reason: '',
      clinicalNotes: '',
    });

    const loadDropdowns = async () => {
      setLoadingOptions(true);
      setOptionsError(null);
      try {
        const [patPage, docPage] = await Promise.all([
          fetchPatients({ page: 0, size: 100, status: 'ACTIVE' }),
          fetchDoctors({ page: 0, size: 100 }),
        ]);
        setPatients(patPage.content);
        setDoctors(docPage.content);
        if (!initialDoctorId && docPage.content.length > 0) {
          const firstAvailable =
            docPage.content.find((d) => d.status === 'AVAILABLE') ?? docPage.content[0];
          setValue('doctorId', firstAvailable.id);
        }
      } catch (err) {
        const apiErr = err as NormalizedApiError;
        setOptionsError(apiErr.message);
      } finally {
        setLoadingOptions(false);
      }
    };
    void loadDropdowns();
  }, [
    open,
    initialDoctorId,
    initialPatientId,
    initialDate,
    initialStartTime,
    initialEndTime,
    fetchPatients,
    fetchDoctors,
    reset,
    setValue,
  ]);

  useEffect(() => {
    if (!open || !selectedDoctorId || !selectedDate) {
      setSlots([]);
      return;
    }
    const loadSlots = async () => {
      setSlotsLoading(true);
      setSlotsError(null);
      try {
        const available = await checkDoctorSlots(Number(selectedDoctorId), selectedDate);
        setSlots(available);
      } catch (err) {
        const apiErr = err as NormalizedApiError;
        setSlotsError(apiErr.message);
        setSlots([]);
      } finally {
        setSlotsLoading(false);
      }
    };
    void loadSlots();
  }, [open, selectedDoctorId, selectedDate, checkDoctorSlots]);

  const onSubmit = async (values: BookingFormValues) => {
    try {
      const created = await bookAppointment({
        patientId: Number(values.patientId),
        doctorId: Number(values.doctorId),
        appointmentDate: values.appointmentDate,
        startTime: values.startTime,
        endTime: values.endTime,
        type: values.type,
        reason: values.reason,
        clinicalNotes: values.clinicalNotes,
      });
      showToast(
        'success',
        'Appointment booked',
        `${created.appointmentCode} scheduled for ${formatTime12h(created.startTime)}.`
      );
      onBooked();
      onClose();
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      if (apiErr.fieldErrors) {
        Object.entries(apiErr.fieldErrors).forEach(([field, msg]) => {
          setError(field as keyof BookingFormValues, { message: msg });
        });
      }
      showToast('error', 'Booking failed', apiErr.message);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Book Clinical Appointment"
      subtitle="Select patient, physician, and an open availability slot"
      size="lg"
    >
      {optionsError ? (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {optionsError}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="book-patient" className="block text-xs font-medium text-slate-700">
                Patient *
              </label>
              <select
                id="book-patient"
                disabled={loadingOptions}
                {...register('patientId', { valueAsNumber: true })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                <option value={0}>Select patient...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName} ({p.medicalRecordNumber})
                  </option>
                ))}
              </select>
              {errors.patientId && (
                <p className="mt-1 text-xs text-red-600">{errors.patientId.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="book-doctor" className="block text-xs font-medium text-slate-700">
                Physician *
              </label>
              <select
                id="book-doctor"
                disabled={loadingOptions}
                {...register('doctorId', {
                  valueAsNumber: true,
                  onChange: () => {
                    setValue('startTime', '');
                    setValue('endTime', '');
                  },
                })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                <option value={0}>Select physician...</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName} — {d.department}
                  </option>
                ))}
              </select>
              {errors.doctorId && (
                <p className="mt-1 text-xs text-red-600">{errors.doctorId.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="book-date" className="block text-xs font-medium text-slate-700">
                Appointment Date *
              </label>
              <input
                id="book-date"
                type="date"
                min={getTodayIsoDate()}
                {...register('appointmentDate', {
                  onChange: () => {
                    setValue('startTime', '');
                    setValue('endTime', '');
                  },
                })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
              />
              {errors.appointmentDate && (
                <p className="mt-1 text-xs text-red-600">{errors.appointmentDate.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="book-type" className="block text-xs font-medium text-slate-700">
                Appointment Type *
              </label>
              <select
                id="book-type"
                {...register('type')}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                <option value="CONSULTATION">Consultation</option>
                <option value="FOLLOW_UP">Follow-Up</option>
                <option value="ROUTINE_CHECKUP">Routine Checkup</option>
                <option value="DIAGNOSTIC">Diagnostic</option>
                <option value="URGENT">Urgent Care</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">
                Available Time Slots *
              </span>
              {slotsLoading && (
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-700" aria-hidden="true" />
                  Checking availability...
                </span>
              )}
            </div>

            {slotsError ? (
              <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {slotsError}
              </p>
            ) : !slotsLoading && slots.length === 0 ? (
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-600">
                <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span>
                  No clinic hours configured or physician is unavailable on {selectedDate}.
                </span>
              </div>
            ) : (
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                {slots.map((slot) => {
                  const isSelected = selectedStartTime === slot.startTime;
                  return (
                    <button
                      key={slot.startTime}
                      type="button"
                      disabled={!slot.available}
                      title={slot.reason || `Book ${formatTime12h(slot.startTime)}`}
                      onClick={() => {
                        setValue('startTime', slot.startTime, { shouldValidate: true });
                        setValue('endTime', slot.endTime, { shouldValidate: true });
                      }}
                      className={`h-9 rounded-lg border px-2 text-xs font-medium tabular-nums transition-colors ${
                        !slot.available
                          ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through'
                          : isSelected
                            ? 'border-teal-700 bg-teal-700 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-teal-700 hover:text-teal-800'
                      }`}
                    >
                      {formatTime12h(slot.startTime)}
                    </button>
                  );
                })}
              </div>
            )}
            {errors.startTime && (
              <p className="mt-1 text-xs text-red-600">{errors.startTime.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="book-reason" className="block text-xs font-medium text-slate-700">
              Reason for Visit *
            </label>
            <input
              id="book-reason"
              type="text"
              placeholder="e.g., Persistent chest tightness, annual checkup"
              {...register('reason')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
            {errors.reason && (
              <p className="mt-1 text-xs text-red-600">{errors.reason.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="book-notes" className="block text-xs font-medium text-slate-700">
              Intake Notes (Optional)
            </label>
            <textarea
              id="book-notes"
              rows={2}
              {...register('clinicalNotes')}
              className="mt-1 w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Confirm Booking
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Drawer } from '../../components/common/Drawer';
import { ErrorBanner } from '../../components/common/FeedbackStates';
import { StatusBadge } from '../../components/common/StatusBadge';
import { BookAppointmentModal } from '../../components/forms/BookAppointmentModal';
import { useToast } from '../../context/ToastContext';
import { useClinicApi } from '../../hooks/useClinicApi';
import {
  Appointment,
  AppointmentStatus,
  Doctor,
  NormalizedApiError,
  TimeSlotAvailability,
} from '../../types';
import {
  formatTime12h,
  getAllowedNextStatuses,
  getStatusLabel,
  getTodayIsoDate,
  getWeekDates,
} from '../../utils/appointmentUtils';

function shiftDate(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function formatDayHeading(isoDate: string): { weekday: string; dayNum: string } {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return {
    weekday: dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
    dayNum: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
  };
}

export function CalendarPage() {
  const {
    fetchDoctors,
    fetchCalendarAppointments,
    checkDoctorSlots,
    updateAppointmentStatus,
  } = useClinicApi();
  const { showToast } = useToast();

  const [anchorDate, setAnchorDate] = useState(getTodayIsoDate);
  const [selectedDoctorFilter, setSelectedDoctorFilter] = useState<number | 'ALL'>('ALL');
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Availability checker sidebar state
  const [checkerDoctorId, setCheckerDoctorId] = useState<number>(0);
  const [checkerDate, setCheckerDate] = useState(getTodayIsoDate);
  const [checkerSlots, setCheckerSlots] = useState<TimeSlotAvailability[]>([]);
  const [checkerLoading, setCheckerLoading] = useState(false);

  // Selected appointment & booking modal state
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);
  const [bookingPrefill, setBookingPrefill] = useState<{
    doctorId: number;
    date: string;
    startTime: string;
    endTime: string;
  } | null>(null);

  const weekDates = useMemo(() => getWeekDates(anchorDate), [anchorDate]);
  const todayIso = getTodayIsoDate();

  const loadCalendar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [docsPage, appts] = await Promise.all([
        fetchDoctors({ page: 0, size: 100 }),
        fetchCalendarAppointments(
          weekDates[0],
          weekDates[6],
          selectedDoctorFilter === 'ALL' ? undefined : selectedDoctorFilter
        ),
      ]);
      setDoctors(docsPage.content);
      setAppointments(appts);
      if (checkerDoctorId === 0 && docsPage.content.length > 0) {
        setCheckerDoctorId(docsPage.content[0].id);
      }
    } catch (err) {
      setError((err as NormalizedApiError).message);
    } finally {
      setLoading(false);
    }
  }, [fetchDoctors, fetchCalendarAppointments, weekDates, selectedDoctorFilter, checkerDoctorId]);

  useEffect(() => {
    void loadCalendar();
  }, [loadCalendar]);

  useEffect(() => {
    const onUpdate = () => void loadCalendar();
    window.addEventListener('aegis:data-updated', onUpdate);
    return () => window.removeEventListener('aegis:data-updated', onUpdate);
  }, [loadCalendar]);

  const loadAvailability = useCallback(async () => {
    if (!checkerDoctorId || !checkerDate) {
      setCheckerSlots([]);
      return;
    }
    setCheckerLoading(true);
    try {
      const slots = await checkDoctorSlots(checkerDoctorId, checkerDate);
      setCheckerSlots(slots);
    } catch {
      setCheckerSlots([]);
    } finally {
      setCheckerLoading(false);
    }
  }, [checkerDoctorId, checkerDate, checkDoctorSlots]);

  useEffect(() => {
    void loadAvailability();
  }, [loadAvailability]);

  const handleStatusUpdate = async (id: number, status: AppointmentStatus) => {
    try {
      const updated = await updateAppointmentStatus(id, { status });
      showToast('success', 'Status updated', `${updated.appointmentCode} updated.`);
      setSelectedAppt(updated);
      await loadCalendar();
      await loadAvailability();
    } catch (err) {
      showToast('error', 'Update failed', (err as NormalizedApiError).message);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Main Weekly Schedule Grid */}
      <section className="space-y-4 xl:col-span-8">
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAnchorDate((d) => shiftDate(d, -7))}
              aria-label="Previous week"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <Button variant="outline" size="sm" onClick={() => setAnchorDate(getTodayIsoDate())}>
              Today
            </Button>
            <button
              type="button"
              onClick={() => setAnchorDate((d) => shiftDate(d, 7))}
              aria-label="Next week"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="ml-2 text-sm font-semibold text-slate-900 tabular-nums">
              {weekDates[0]} to {weekDates[6]}
            </span>
          </div>

          <select
            aria-label="Filter calendar by physician"
            value={selectedDoctorFilter}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedDoctorFilter(val === 'ALL' ? 'ALL' : Number(val));
            }}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
          >
            <option value="ALL">All Physicians</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.fullName}
              </option>
            ))}
          </select>
        </div>

        {error ? (
          <ErrorBanner message={error} onRetry={loadCalendar} />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7">
            {weekDates.map((dateStr) => {
              const { weekday, dayNum } = formatDayHeading(dateStr);
              const dayAppts = appointments
                .filter((a) => a.appointmentDate === dateStr)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));
              const isToday = dateStr === todayIso;

              return (
                <div
                  key={dateStr}
                  className={`flex min-h-[240px] flex-col rounded-xl border bg-white ${
                    isToday ? 'border-teal-600' : 'border-slate-200'
                  }`}
                >
                  <div
                    className={`border-b px-3 py-2.5 ${
                      isToday ? 'border-teal-200 bg-teal-50/70' : 'border-slate-100 bg-slate-50/70'
                    }`}
                  >
                    <p
                      className={`text-xs font-semibold ${
                        isToday ? 'text-teal-800' : 'text-slate-700'
                      }`}
                    >
                      {weekday}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">{dayNum}</p>
                  </div>

                  <div className="flex-1 space-y-2 p-2">
                    {loading ? (
                      <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
                    ) : dayAppts.length === 0 ? (
                      <p className="py-6 text-center text-[11px] text-slate-400">Open day</p>
                    ) : (
                      dayAppts.map((appt) => (
                        <button
                          key={appt.id}
                          type="button"
                          onClick={() => setSelectedAppt(appt)}
                          className={`w-full rounded-lg border p-2 text-left transition-colors ${
                            appt.status === 'CANCELLED'
                              ? 'border-red-200 bg-red-50/60 text-red-900'
                              : appt.status === 'COMPLETED'
                                ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950'
                                : 'border-slate-200 bg-slate-50 hover:border-teal-600 hover:bg-teal-50/50'
                          }`}
                        >
                          <div className="font-mono text-[11px] font-semibold text-teal-800 tabular-nums">
                            {formatTime12h(appt.startTime)}
                          </div>
                          <div className="mt-0.5 truncate text-xs font-medium text-slate-900">
                            {appt.patientName}
                          </div>
                          <div className="truncate text-[11px] text-slate-500">{appt.doctorName}</div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Availability Checker Sidebar */}
      <aside className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-4">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-teal-700" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">Availability Checker</h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Inspect open clinical slots and click any available time to book immediately.
        </p>

        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="avail-doctor" className="block text-xs font-medium text-slate-700">
              Physician
            </label>
            <select
              id="avail-doctor"
              value={checkerDoctorId}
              onChange={(e) => setCheckerDoctorId(Number(e.target.value))}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.fullName} ({d.department})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="avail-date" className="block text-xs font-medium text-slate-700">
              Target Date
            </label>
            <input
              id="avail-date"
              type="date"
              value={checkerDate}
              onChange={(e) => setCheckerDate(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Slots on {checkerDate}</span>
            <span className="tabular-nums">
              {checkerSlots.filter((s) => s.available).length} open
            </span>
          </div>

          {checkerLoading ? (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-9 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : checkerSlots.length === 0 ? (
            <div className="mt-3 rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
              <CalendarIcon className="mx-auto mb-1.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              No bookable slots available on this date.
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {checkerSlots.map((slot) => (
                <button
                  key={slot.startTime}
                  type="button"
                  disabled={!slot.available}
                  onClick={() =>
                    setBookingPrefill({
                      doctorId: checkerDoctorId,
                      date: checkerDate,
                      startTime: slot.startTime,
                      endTime: slot.endTime,
                    })
                  }
                  className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors ${
                    slot.available
                      ? 'border-slate-200 bg-white hover:border-teal-700 hover:bg-teal-50/50'
                      : 'cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400'
                  }`}
                >
                  <span className="font-mono text-xs font-semibold tabular-nums">
                    {formatTime12h(slot.startTime)}
                  </span>
                  <span className="text-[11px] truncate w-full">
                    {slot.available ? 'Available' : slot.reason || 'Booked'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>

      <Drawer
        open={Boolean(selectedAppt)}
        onClose={() => setSelectedAppt(null)}
        title={selectedAppt ? `Visit ${selectedAppt.appointmentCode}` : 'Appointment'}
        subtitle={
          selectedAppt
            ? `${selectedAppt.appointmentDate} · ${formatTime12h(selectedAppt.startTime)}`
            : undefined
        }
      >
        {selectedAppt && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
              <StatusBadge status={selectedAppt.status} />
              <div className="flex flex-wrap gap-2">
                {getAllowedNextStatuses(selectedAppt.status).map((ns) => (
                  <Button
                    key={ns}
                    size="sm"
                    variant={ns === 'CANCELLED' || ns === 'NO_SHOW' ? 'outline' : 'primary'}
                    onClick={() => void handleStatusUpdate(selectedAppt.id, ns)}
                  >
                    {getStatusLabel(ns)}
                  </Button>
                ))}
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-slate-500">Patient</dt>
                <dd className="mt-1 font-medium text-slate-900">{selectedAppt.patientName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Physician</dt>
                <dd className="mt-1 font-medium text-slate-900">{selectedAppt.doctorName}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">Reason</dt>
                <dd className="mt-1 text-slate-800">{selectedAppt.reason}</dd>
              </div>
            </dl>
          </div>
        )}
      </Drawer>

      <BookAppointmentModal
        open={Boolean(bookingPrefill)}
        onClose={() => setBookingPrefill(null)}
        initialDoctorId={bookingPrefill?.doctorId}
        initialDate={bookingPrefill?.date}
        initialStartTime={bookingPrefill?.startTime}
        initialEndTime={bookingPrefill?.endTime}
        onBooked={() => {
          setBookingPrefill(null);
          void loadCalendar();
          void loadAvailability();
        }}
      />
    </div>
  );
}

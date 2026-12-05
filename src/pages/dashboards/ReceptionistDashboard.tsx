import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, DoorOpen, Search, Stethoscope, UserCheck } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { EmptyState, ErrorBanner } from '../../components/common/FeedbackStates';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { useClinicApi } from '../../hooks/useClinicApi';
import { AppointmentStatus, NormalizedApiError, ReceptionistDashboardStats } from '../../types';
import { formatTime12h } from '../../utils/appointmentUtils';

type DeskFilter = 'ALL' | 'ARRIVAL' | 'CHECKED_IN' | 'COMPLETED';

export function ReceptionistDashboard() {
  const { fetchReceptionistDashboard, updateAppointmentStatus } = useClinicApi();
  const { showToast } = useToast();
  const [data, setData] = useState<ReceptionistDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<DeskFilter>('ALL');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchReceptionistDashboard();
      setData(res);
    } catch (err) {
      setError((err as NormalizedApiError).message);
    } finally {
      setLoading(false);
    }
  }, [fetchReceptionistDashboard]);

  useEffect(() => {
    void load();
    const onUpdate = () => void load();
    window.addEventListener('aegis:data-updated', onUpdate);
    return () => window.removeEventListener('aegis:data-updated', onUpdate);
  }, [load]);

  const handleAction = async (id: number, status: AppointmentStatus) => {
    setUpdatingId(id);
    try {
      await updateAppointmentStatus(id, { status });
      showToast('success', 'Desk status updated', `Patient updated to ${status.replace('_', ' ').toLowerCase()}.`);
      await load();
    } catch (err) {
      showToast('error', 'Update failed', (err as NormalizedApiError).message);
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredSchedule = useMemo(() => {
    if (!data) return [];
    return data.todaySchedule.filter((item) => {
      if (filter === 'ARRIVAL' && item.status !== 'SCHEDULED' && item.status !== 'CONFIRMED') {
        return false;
      }
      if (filter === 'CHECKED_IN' && item.status !== 'CHECKED_IN' && item.status !== 'IN_PROGRESS') {
        return false;
      }
      if (filter === 'COMPLETED' && item.status !== 'COMPLETED') {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${item.patientName} ${item.patientMrn} ${item.doctorName} ${item.appointmentCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, filter, search]);

  if (error) {
    return <ErrorBanner title="Failed to load front desk queue" message={error} onRetry={load} />;
  }

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Scheduled Today"
          value={data.todayTotal}
          detail={`${data.cancelledTodayCount} cancelled`}
          icon={<CalendarClock className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Awaiting Arrival"
          value={data.awaitingArrivalCount}
          detail="Ready for front-desk check-in"
          icon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Checked In / In Room"
          value={data.checkedInCount}
          detail="Active clinic intake"
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Available Physicians"
          value={data.availableDoctorsCount}
          detail={`${data.availableRooms} consultation suites`}
          icon={<Stethoscope className="h-4 w-4" aria-hidden="true" />}
        />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-4 border-b border-slate-200 px-5 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Today&apos;s Check-In Desk</h2>
            <p className="text-xs text-slate-500">
              Confirm arrivals, check in patients, and coordinate room flow
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search today's check-in list"
                placeholder="Search patient or doctor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-900 focus:border-teal-700 focus:outline-none sm:w-56"
              />
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'ALL', label: 'All' },
                  { id: 'ARRIVAL', label: 'Awaiting' },
                  { id: 'CHECKED_IN', label: 'Checked In' },
                  { id: 'COMPLETED', label: 'Done' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    filter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredSchedule.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<DoorOpen className="h-5 w-5" aria-hidden="true" />}
              title="No matching arrivals"
              description="No appointments match the current desk filter for today."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Time</th>
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-5 py-3">Physician & Suite</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Desk Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSchedule.map((appt) => (
                  <tr key={appt.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs font-medium text-slate-800 tabular-nums whitespace-nowrap">
                      {formatTime12h(appt.startTime)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{appt.patientName}</div>
                      <div className="text-xs text-slate-500">
                        {appt.patientMrn} · {appt.patientPhone}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="text-slate-900">{appt.doctorName}</div>
                      <div className="text-xs text-slate-500">
                        {appt.department} · {appt.roomNumber}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={appt.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {appt.status === 'SCHEDULED' && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={updatingId === appt.id}
                            onClick={() => handleAction(appt.id, 'CONFIRMED')}
                          >
                            Confirm
                          </Button>
                        )}
                        {(appt.status === 'SCHEDULED' || appt.status === 'CONFIRMED') && (
                          <Button
                            size="sm"
                            loading={updatingId === appt.id}
                            onClick={() => handleAction(appt.id, 'CHECKED_IN')}
                          >
                            Check In
                          </Button>
                        )}
                        {appt.status !== 'COMPLETED' &&
                          appt.status !== 'CANCELLED' &&
                          appt.status !== 'NO_SHOW' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={updatingId === appt.id}
                              onClick={() => handleAction(appt.id, 'CANCELLED')}
                            >
                              Cancel
                            </Button>
                          )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

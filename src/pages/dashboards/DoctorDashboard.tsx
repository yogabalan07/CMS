import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, CheckCircle2, Clock, Stethoscope, Users } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { EmptyState, ErrorBanner } from '../../components/common/FeedbackStates';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { useClinicApi } from '../../hooks/useClinicApi';
import { AppointmentStatus, DoctorDashboardStats, NormalizedApiError } from '../../types';
import { formatTime12h } from '../../utils/appointmentUtils';

export function DoctorDashboard() {
  const { fetchDoctorDashboard, updateAppointmentStatus } = useClinicApi();
  const { showToast } = useToast();
  const [data, setData] = useState<DoctorDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchDoctorDashboard();
      setData(res);
    } catch (err) {
      setError((err as NormalizedApiError).message);
    } finally {
      setLoading(false);
    }
  }, [fetchDoctorDashboard]);

  useEffect(() => {
    void load();
    const onUpdate = () => void load();
    window.addEventListener('aegis:data-updated', onUpdate);
    return () => window.removeEventListener('aegis:data-updated', onUpdate);
  }, [load]);

  const handleStatusChange = async (id: number, status: AppointmentStatus) => {
    setUpdatingId(id);
    try {
      await updateAppointmentStatus(id, { status });
      showToast('success', 'Consultation updated', `Appointment marked as ${status.replace('_', ' ').toLowerCase()}.`);
      await load();
    } catch (err) {
      showToast('error', 'Unable to update status', (err as NormalizedApiError).message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (error) {
    return <ErrorBanner title="Failed to load physician workspace" message={error} onRetry={load} />;
  }

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">{data.doctorName}</h2>
          <p className="text-sm text-slate-500">
            {data.department} · Average consult {data.averageConsultMinutes} min
          </p>
        </div>
        <Link
          to="/calendar"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Calendar className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
          <span>Open Weekly Calendar</span>
        </Link>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Today's Appointments"
          value={data.todayTotal}
          detail="Assigned visits today"
          icon={<Stethoscope className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Waiting / Ready"
          value={data.waitingPatients}
          detail="Checked in or confirmed"
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Completed Today"
          value={data.completedToday}
          detail="Finished consultations"
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Upcoming 7 Days"
          value={data.upcomingWeekCount}
          detail="Confirmed & scheduled slots"
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Today's Consultation Queue */}
        <section className="rounded-xl border border-slate-200 bg-white lg:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Today&apos;s Patient Queue</h3>
              <p className="text-xs text-slate-500">Manage active consultations and check-outs</p>
            </div>
            <Link to="/appointments" className="text-xs font-medium text-teal-700 hover:underline">
              All Visits
            </Link>
          </div>

          {data.todayQueue.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No appointments scheduled today"
                description="Your clinical queue for today is currently open."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.todayQueue.map((appt) => (
                <div
                  key={appt.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold text-teal-800 tabular-nums">
                        {formatTime12h(appt.startTime)} – {formatTime12h(appt.endTime)}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-medium text-slate-900">{appt.patientName}</span>
                      <span className="text-xs text-slate-500">{appt.patientMrn}</span>
                    </div>
                    <p className="text-xs text-slate-600">{appt.reason}</p>
                    <div className="pt-0.5">
                      <StatusBadge status={appt.status} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(appt.status === 'CONFIRMED' || appt.status === 'CHECKED_IN' || appt.status === 'SCHEDULED') && (
                      <Button
                        size="sm"
                        loading={updatingId === appt.id}
                        onClick={() => handleStatusChange(appt.id, 'IN_PROGRESS')}
                      >
                        Start Consult
                      </Button>
                    )}
                    {appt.status === 'IN_PROGRESS' && (
                      <Button
                        size="sm"
                        loading={updatingId === appt.id}
                        onClick={() => handleStatusChange(appt.id, 'COMPLETED')}
                      >
                        Complete Visit
                      </Button>
                    )}
                    {appt.status !== 'COMPLETED' &&
                      appt.status !== 'CANCELLED' &&
                      appt.status !== 'NO_SHOW' && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={updatingId === appt.id}
                          onClick={() => handleStatusChange(appt.id, 'NO_SHOW')}
                        >
                          No Show
                        </Button>
                      )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Weekly Load Chart */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4">
          <h3 className="text-base font-semibold text-slate-900">Weekly Consultation Load</h3>
          <p className="mt-0.5 text-xs text-slate-500">Scheduled vs completed visits</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.weeklyVolume} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="scheduled" name="Scheduled" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#0F766E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}

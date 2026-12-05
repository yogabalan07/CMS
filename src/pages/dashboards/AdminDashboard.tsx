import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarCheck, DollarSign, Stethoscope, Users } from 'lucide-react';
import { ErrorBanner, EmptyState } from '../../components/common/FeedbackStates';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useClinicApi } from '../../hooks/useClinicApi';
import { AdminDashboardStats, NormalizedApiError } from '../../types';
import { formatTime12h } from '../../utils/appointmentUtils';
import { formatCurrency } from '../../utils/queryParams';

export function AdminDashboard() {
  const { fetchAdminDashboard } = useClinicApi();
  const [data, setData] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminDashboard();
      setData(res);
    } catch (err) {
      setError((err as NormalizedApiError).message);
    } finally {
      setLoading(false);
    }
  }, [fetchAdminDashboard]);

  useEffect(() => {
    void load();
    const onUpdate = () => void load();
    window.addEventListener('aegis:data-updated', onUpdate);
    return () => window.removeEventListener('aegis:data-updated', onUpdate);
  }, [load]);

  if (error) {
    return <ErrorBanner title="Failed to load administration dashboard" message={error} onRetry={load} />;
  }

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section aria-label="Clinic summary metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registered Patients"
          value={data.totalPatients}
          detail="Active outpatient profiles"
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Available Physicians"
          value={data.activeDoctors}
          detail="Active clinical staff on duty"
          icon={<Stethoscope className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Today's Appointments"
          value={data.todayAppointments}
          detail={`${data.pendingConfirmations} awaiting confirmation · ${data.completionRate}% completion`}
          icon={<CalendarCheck className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Projected Revenue"
          value={formatCurrency(data.monthlyRevenue)}
          detail={`No-show rate ${data.noShowRate}%`}
          icon={<DollarSign className="h-4 w-4" aria-hidden="true" />}
        />
      </section>

      {/* Analytics Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Appointment Volume Trend</h2>
              <p className="text-xs text-slate-500">Scheduled vs completed consultations</p>
            </div>
            <Link to="/reports" className="text-xs font-medium text-teal-700 hover:underline">
              Full Report
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.appointmentTrends} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="scheduled"
                  name="Scheduled"
                  stroke="#94A3B8"
                  fill="#F1F5F9"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#0F766E"
                  fill="#CCFBF1"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Department Load</h2>
              <p className="text-xs text-slate-500">Appointments across clinical departments</p>
            </div>
            <Link to="/doctors" className="text-xs font-medium text-teal-700 hover:underline">
              Manage Roster
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.departmentBreakdown} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="department" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="appointments" name="Appointments" fill="#0F766E" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Recent Appointments */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent Clinic Activity</h2>
            <p className="text-xs text-slate-500">Latest scheduled and active visits</p>
          </div>
          <Link to="/appointments" className="text-xs font-medium text-teal-700 hover:underline">
            View All Appointments
          </Link>
        </div>

        {data.recentAppointments.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No recent appointments"
              description="Booked clinic visits will appear here once scheduled."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-5 py-3">Physician</th>
                  <th className="px-5 py-3">Schedule</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentAppointments.map((appt) => (
                  <tr key={appt.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs text-slate-600 tabular-nums">
                      {appt.appointmentCode}
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{appt.patientName}</div>
                      <div className="text-xs text-slate-500">{appt.patientMrn}</div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="text-slate-900">{appt.doctorName}</div>
                      <div className="text-xs text-slate-500">
                        {appt.department} · {appt.roomNumber}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600 tabular-nums">
                      <div>{appt.appointmentDate}</div>
                      <div>{formatTime12h(appt.startTime)}</div>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={appt.status} />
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

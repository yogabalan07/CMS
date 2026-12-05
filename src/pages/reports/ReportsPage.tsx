import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileSpreadsheet } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { ErrorBanner } from '../../components/common/FeedbackStates';
import { StatCard } from '../../components/common/StatCard';
import { useToast } from '../../context/ToastContext';
import { useClinicApi } from '../../hooks/useClinicApi';
import { NormalizedApiError, ReportSummary } from '../../types';
import { getTodayIsoDate } from '../../utils/appointmentUtils';
import { formatCurrency } from '../../utils/queryParams';

const STATUS_COLORS: Record<string, string> = {
  COMPLETED: '#0F766E',
  CONFIRMED: '#14B8A6',
  CHECKED_IN: '#F59E0B',
  IN_PROGRESS: '#0284C7',
  SCHEDULED: '#64748B',
  CANCELLED: '#DC2626',
  NO_SHOW: '#EF4444',
};

export function ReportsPage() {
  const { fetchReports, exportReportsCsv } = useClinicApi();
  const { showToast } = useToast();

  const today = getTodayIsoDate();
  const [fromDate, setFromDate] = useState(`${today.slice(0, 7)}-01`);
  const [toDate, setToDate] = useState(today);
  const [department, setDepartment] = useState('ALL');
  const [report, setReport] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchReports({
        fromDate,
        toDate,
        department: department === 'ALL' ? undefined : department,
      });
      setReport(data);
    } catch (err) {
      setError((err as NormalizedApiError).message);
    } finally {
      setLoading(false);
    }
  }, [fetchReports, fromDate, toDate, department]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await exportReportsCsv({
        fromDate,
        toDate,
        department: department === 'ALL' ? undefined : department,
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `aegis-clinic-report-${fromDate}-to-${toDate}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      showToast('success', 'Report exported', 'CSV summary downloaded.');
    } catch (err) {
      showToast('error', 'Export failed', (err as NormalizedApiError).message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter Controls */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="rep-from" className="block text-xs font-medium text-slate-700">
              From Date
            </label>
            <input
              id="rep-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="mt-1 h-10 rounded-lg border border-slate-200 px-3 text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="rep-to" className="block text-xs font-medium text-slate-700">
              To Date
            </label>
            <input
              id="rep-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="mt-1 h-10 rounded-lg border border-slate-200 px-3 text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="rep-dept" className="block text-xs font-medium text-slate-700">
              Department
            </label>
            <select
              id="rep-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="mt-1 h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
            >
              <option value="ALL">All Departments</option>
              <option value="Cardiology">Cardiology</option>
              <option value="General Medicine">General Medicine</option>
              <option value="Orthopedics">Orthopedics</option>
              <option value="Dermatology">Dermatology</option>
            </select>
          </div>
        </div>

        <Button
          variant="outline"
          loading={exporting}
          onClick={handleExport}
          icon={<Download className="h-4 w-4" aria-hidden="true" />}
        >
          Export CSV
        </Button>
      </div>

      {error ? (
        <ErrorBanner title="Unable to load clinical reports" message={error} onRetry={load} />
      ) : loading || !report ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Visits"
              value={report.totalAppointments}
              detail={`${report.averageDailyVisits} avg visits/day`}
            />
            <StatCard
              label="Completion Rate"
              value={`${report.completionRate}%`}
              detail={`${report.completedAppointments} completed`}
            />
            <StatCard
              label="Cancellations & No-Shows"
              value={report.cancelledAppointments + report.noShowAppointments}
              detail={`${report.cancelledAppointments} cancelled · ${report.noShowAppointments} no-show`}
            />
            <StatCard
              label="Gross Consultation Revenue"
              value={formatCurrency(report.totalRevenue)}
              detail="Non-cancelled appointments"
            />
          </section>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
              <h2 className="text-base font-semibold text-slate-900">Volume vs Completion</h2>
              <p className="text-xs text-slate-500">Weekly scheduled and completed consultations</p>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.trends} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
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
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="scheduled" name="Scheduled" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="completed" name="Completed" fill="#0F766E" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <h2 className="text-base font-semibold text-slate-900">Outcome Distribution</h2>
              <p className="text-xs text-slate-500">Appointments grouped by status</p>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={report.byStatus}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="45%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {report.byStatus.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLORS[entry.status] ?? '#94A3B8'}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
              <FileSpreadsheet className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">Department Performance</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="px-5 py-3">Department</th>
                    <th className="px-5 py-3 text-right">Appointments</th>
                    <th className="px-5 py-3 text-right">Completion Rate</th>
                    <th className="px-5 py-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.byDepartment.map((dept) => (
                    <tr key={dept.department} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-medium text-slate-900">{dept.department}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{dept.appointments}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{dept.completionRate}%</td>
                      <td className="px-5 py-3 text-right font-medium text-slate-900 tabular-nums">
                        {formatCurrency(dept.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

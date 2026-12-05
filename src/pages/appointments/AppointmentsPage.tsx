import { useCallback, useEffect, useState } from 'react';
import { CalendarPlus, Eye, Search } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { ColumnDef, DataTable } from '../../components/common/DataTable';
import { Drawer } from '../../components/common/Drawer';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { BookAppointmentModal } from '../../components/forms/BookAppointmentModal';
import { useToast } from '../../context/ToastContext';
import { useClinicApi } from '../../hooks/useClinicApi';
import {
  Appointment,
  AppointmentStatus,
  Doctor,
  NormalizedApiError,
  PageResponse,
} from '../../types';
import {
  formatTime12h,
  getAllowedNextStatuses,
  getStatusLabel,
} from '../../utils/appointmentUtils';
import { formatCurrency } from '../../utils/queryParams';

const STATUS_TABS: Array<{ value: AppointmentStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'CHECKED_IN', label: 'Checked In' },
  { value: 'IN_PROGRESS', label: 'In Consult' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export function AppointmentsPage() {
  const { fetchAppointments, fetchDoctors, updateAppointmentStatus } = useClinicApi();
  const { showToast } = useToast();

  const [pageData, setPageData] = useState<PageResponse<Appointment> | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sort, setSort] = useState('appointmentDate,desc');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<AppointmentStatus | 'ALL'>('ALL');
  const [doctorId, setDoctorId] = useState<number | 'ALL'>('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [bookOpen, setBookOpen] = useState(false);
  const [detailAppt, setDetailAppt] = useState<Appointment | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [appts, docs] = await Promise.all([
        fetchAppointments({
          page,
          size,
          sort,
          search,
          status,
          doctorId,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        }),
        fetchDoctors({ page: 0, size: 100 }),
      ]);
      setPageData(appts);
      setDoctors(docs.content);
    } catch (err) {
      setError((err as NormalizedApiError).message);
    } finally {
      setLoading(false);
    }
  }, [fetchAppointments, fetchDoctors, page, size, sort, search, status, doctorId, fromDate, toDate]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onUpdate = () => void load();
    window.addEventListener('aegis:data-updated', onUpdate);
    return () => window.removeEventListener('aegis:data-updated', onUpdate);
  }, [load]);

  const handleStatusTransition = async (appt: Appointment, nextStatus: AppointmentStatus) => {
    if (nextStatus === 'CANCELLED') {
      setCancelTarget(appt);
      setCancelReason('');
      return;
    }

    setUpdatingId(appt.id);
    try {
      const updated = await updateAppointmentStatus(appt.id, { status: nextStatus });
      showToast(
        'success',
        'Status updated',
        `${updated.appointmentCode} marked as ${getStatusLabel(nextStatus)}.`
      );
      if (detailAppt?.id === appt.id) setDetailAppt(updated);
      await load();
    } catch (err) {
      showToast('error', 'Failed to update status', (err as NormalizedApiError).message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setUpdatingId(cancelTarget.id);
    try {
      const updated = await updateAppointmentStatus(cancelTarget.id, {
        status: 'CANCELLED',
        cancellationReason: cancelReason.trim() || 'Cancelled by clinic staff',
      });
      showToast('success', 'Appointment cancelled', `${updated.appointmentCode} cancelled.`);
      setCancelTarget(null);
      if (detailAppt?.id === updated.id) setDetailAppt(updated);
      await load();
    } catch (err) {
      showToast('error', 'Cancellation failed', (err as NormalizedApiError).message);
    } finally {
      setUpdatingId(null);
    }
  };

  const columns: ColumnDef<Appointment>[] = [
    {
      key: 'code',
      header: 'Visit ID',
      sortKey: 'appointmentCode',
      render: (a) => (
        <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
          {a.appointmentCode}
        </span>
      ),
    },
    {
      key: 'schedule',
      header: 'Date & Time',
      sortKey: 'appointmentDate',
      render: (a) => (
        <div className="text-xs tabular-nums">
          <div className="font-medium text-slate-900">{a.appointmentDate}</div>
          <div className="font-mono text-slate-500">
            {formatTime12h(a.startTime)} – {formatTime12h(a.endTime)}
          </div>
        </div>
      ),
    },
    {
      key: 'patient',
      header: 'Patient',
      sortKey: 'patientName',
      render: (a) => (
        <div>
          <div className="font-medium text-slate-900">{a.patientName}</div>
          <div className="text-xs text-slate-500">{a.patientMrn}</div>
        </div>
      ),
    },
    {
      key: 'doctor',
      header: 'Physician',
      sortKey: 'doctorName',
      render: (a) => (
        <div>
          <div className="text-slate-900">{a.doctorName}</div>
          <div className="text-xs text-slate-500">
            {a.department} · {a.roomNumber}
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (a) => (
        <span className="text-xs text-slate-600 capitalize">
          {a.type.replace('_', ' ').toLowerCase()}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (a) => <StatusBadge status={a.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (a) => {
        const nextStatuses = getAllowedNextStatuses(a.status);
        return (
          <div
            className="inline-flex items-center justify-end gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            {nextStatuses.length > 0 && (
              <select
                aria-label={`Update status for ${a.appointmentCode}`}
                disabled={updatingId === a.id}
                value=""
                onChange={(e) => {
                  const val = e.target.value as AppointmentStatus;
                  if (val) void handleStatusTransition(a, val);
                }}
                className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
              >
                <option value="">Update...</option>
                {nextStatuses.map((ns) => (
                  <option key={ns} value={ns}>
                    {getStatusLabel(ns)}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setDetailAppt(a)}
              aria-label={`Inspect ${a.appointmentCode}`}
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      {/* Status Tabs + Primary CTA */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setStatus(tab.value);
                setPage(0);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                status === tab.value
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Button
          onClick={() => setBookOpen(true)}
          icon={<CalendarPlus className="h-4 w-4" aria-hidden="true" />}
        >
          Book Appointment
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search appointments"
            placeholder="Search patient, code, doctor..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by physician"
          value={doctorId}
          onChange={(e) => {
            const val = e.target.value;
            setDoctorId(val === 'ALL' ? 'ALL' : Number(val));
            setPage(0);
          }}
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
        >
          <option value="ALL">All Physicians</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.fullName}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <label htmlFor="appt-from" className="text-xs text-slate-500">
            From
          </label>
          <input
            id="appt-from"
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(0);
            }}
            className="h-10 rounded-lg border border-slate-200 px-2.5 text-xs text-slate-700 tabular-nums focus:border-teal-700 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="appt-to" className="text-xs text-slate-500">
            To
          </label>
          <input
            id="appt-to"
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(0);
            }}
            className="h-10 rounded-lg border border-slate-200 px-2.5 text-xs text-slate-700 tabular-nums focus:border-teal-700 focus:outline-none"
          />
        </div>

        {(search || status !== 'ALL' || doctorId !== 'ALL' || fromDate || toDate) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch('');
              setStatus('ALL');
              setDoctorId('ALL');
              setFromDate('');
              setToDate('');
              setPage(0);
            }}
          >
            Reset Filters
          </Button>
        )}
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        pageData={pageData}
        loading={loading}
        error={error}
        onRetry={load}
        sort={sort}
        onSortChange={setSort}
        onPageChange={setPage}
        onPageSizeChange={(next) => {
          setSize(next);
          setPage(0);
        }}
        getRowKey={(a) => a.id}
        onRowClick={(a) => setDetailAppt(a)}
        emptyTitle="No appointments found"
        emptyDescription="No visits match the selected status or date window."
        emptyActionLabel="Book Appointment"
        onEmptyAction={() => setBookOpen(true)}
      />

      <BookAppointmentModal
        open={bookOpen}
        onClose={() => setBookOpen(false)}
        onBooked={() => void load()}
      />

      {/* Detail Drawer */}
      <Drawer
        open={Boolean(detailAppt)}
        onClose={() => setDetailAppt(null)}
        title={detailAppt ? `Visit ${detailAppt.appointmentCode}` : 'Appointment Details'}
        subtitle={
          detailAppt
            ? `${detailAppt.appointmentDate} · ${formatTime12h(detailAppt.startTime)} – ${formatTime12h(detailAppt.endTime)}`
            : undefined
        }
      >
        {detailAppt && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <StatusBadge status={detailAppt.status} />
              <div className="flex flex-wrap gap-2">
                {getAllowedNextStatuses(detailAppt.status).map((ns) => (
                  <Button
                    key={ns}
                    size="sm"
                    variant={ns === 'CANCELLED' || ns === 'NO_SHOW' ? 'outline' : 'primary'}
                    loading={updatingId === detailAppt.id}
                    onClick={() => void handleStatusTransition(detailAppt, ns)}
                  >
                    {getStatusLabel(ns)}
                  </Button>
                ))}
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-slate-500">Patient</dt>
                <dd className="mt-1 font-medium text-slate-900">{detailAppt.patientName}</dd>
                <dd className="text-slate-500">{detailAppt.patientMrn}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Physician</dt>
                <dd className="mt-1 font-medium text-slate-900">{detailAppt.doctorName}</dd>
                <dd className="text-slate-500">
                  {detailAppt.department} · {detailAppt.roomNumber}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Visit Type</dt>
                <dd className="mt-1 font-medium text-slate-900 capitalize">
                  {detailAppt.type.replace('_', ' ').toLowerCase()}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Consultation Fee</dt>
                <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                  {formatCurrency(detailAppt.fee)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">Reason for Visit</dt>
                <dd className="mt-1 text-slate-800">{detailAppt.reason}</dd>
              </div>
              {detailAppt.clinicalNotes && (
                <div className="col-span-2">
                  <dt className="text-slate-500">Clinical Notes</dt>
                  <dd className="mt-1 rounded-lg bg-slate-50 p-3 text-slate-700">
                    {detailAppt.clinicalNotes}
                  </dd>
                </div>
              )}
              {detailAppt.cancellationReason && (
                <div className="col-span-2">
                  <dt className="text-red-600">Cancellation Reason</dt>
                  <dd className="mt-1 rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
                    {detailAppt.cancellationReason}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </Drawer>

      {/* Cancel Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Appointment"
        subtitle={
          cancelTarget
            ? `${cancelTarget.appointmentCode} · ${cancelTarget.patientName}`
            : undefined
        }
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="cancel-reason" className="block text-xs font-medium text-slate-700">
              Cancellation Reason
            </label>
            <textarea
              id="cancel-reason"
              rows={3}
              placeholder="Patient requested reschedule, physician unavailable, etc."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-3">
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Keep Appointment
            </Button>
            <Button
              variant="danger"
              loading={updatingId === cancelTarget?.id}
              onClick={handleConfirmCancel}
            >
              Confirm Cancellation
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

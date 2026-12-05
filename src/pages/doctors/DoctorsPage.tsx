import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Edit3, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ColumnDef, DataTable } from '../../components/common/DataTable';
import { Drawer } from '../../components/common/Drawer';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DoctorAvailabilityModal } from '../../components/forms/DoctorAvailabilityModal';
import { DoctorFormModal } from '../../components/forms/DoctorFormModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useClinicApi } from '../../hooks/useClinicApi';
import { Doctor, DoctorStatus, NormalizedApiError, PageResponse } from '../../types';
import { formatTime12h } from '../../utils/appointmentUtils';
import { formatCurrency } from '../../utils/queryParams';

const DEPARTMENTS = [
  'Cardiology',
  'General Medicine',
  'Orthopedics',
  'Dermatology',
  'Pediatrics',
  'Neurology',
  'ENT',
];

export function DoctorsPage() {
  const { user } = useAuth();
  const { fetchDoctors, deleteDoctor } = useClinicApi();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'ADMIN';

  const [pageData, setPageData] = useState<PageResponse<Doctor> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sort, setSort] = useState('fullName,asc');
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('ALL');
  const [status, setStatus] = useState<DoctorStatus | 'ALL'>('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [scheduleDoctor, setScheduleDoctor] = useState<Doctor | null>(null);
  const [detailDoctor, setDetailDoctor] = useState<Doctor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Doctor | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchDoctors({
        page,
        size,
        sort,
        search,
        department,
        status,
      });
      setPageData(res);
    } catch (err) {
      setError((err as NormalizedApiError).message);
    } finally {
      setLoading(false);
    }
  }, [fetchDoctors, page, size, sort, search, department, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDoctor(deleteTarget.id);
      showToast('success', 'Physician removed', `${deleteTarget.fullName} removed from roster.`);
      setDeleteTarget(null);
      if (detailDoctor?.id === deleteTarget.id) setDetailDoctor(null);
      await load();
    } catch (err) {
      showToast('error', 'Delete failed', (err as NormalizedApiError).message);
    } finally {
      setDeleting(false);
    }
  };

  const columns: ColumnDef<Doctor>[] = [
    {
      key: 'code',
      header: 'Code',
      sortKey: 'employeeCode',
      render: (d) => (
        <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
          {d.employeeCode}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Physician',
      sortKey: 'fullName',
      render: (d) => (
        <div>
          <div className="font-medium text-slate-900">{d.fullName}</div>
          <div className="text-xs text-slate-500">
            {d.qualification} · {d.specialization}
          </div>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department & Suite',
      sortKey: 'department',
      render: (d) => (
        <div className="text-xs">
          <div className="font-medium text-slate-800">{d.department}</div>
          <div className="text-slate-500">{d.roomNumber}</div>
        </div>
      ),
    },
    {
      key: 'experience',
      header: 'Experience',
      sortKey: 'yearsOfExperience',
      align: 'right',
      render: (d) => <span className="tabular-nums text-xs">{d.yearsOfExperience} yrs</span>,
    },
    {
      key: 'fee',
      header: 'Consult Fee',
      sortKey: 'consultationFee',
      align: 'right',
      render: (d) => (
        <span className="font-medium text-slate-900 tabular-nums">
          {formatCurrency(d.consultationFee)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Availability',
      render: (d) => <StatusBadge status={d.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (d) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setDetailDoctor(d)}
            aria-label={`View ${d.fullName}`}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setScheduleDoctor(d)}
            aria-label={`Manage schedule for ${d.fullName}`}
            title="Manage weekly schedule"
            className="rounded-md p-1.5 text-slate-500 hover:bg-teal-50 hover:text-teal-700"
          >
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditingDoctor(d);
                  setFormOpen(true);
                }}
                aria-label={`Edit ${d.fullName}`}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-teal-700"
              >
                <Edit3 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(d)}
                aria-label={`Delete ${d.fullName}`}
                className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search physicians"
              placeholder="Search physician, specialty, code..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by department"
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value);
              setPage(0);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
          >
            <option value="ALL">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by availability status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as DoctorStatus | 'ALL');
              setPage(0);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
          >
            <option value="ALL">All Availability</option>
            <option value="AVAILABLE">Available</option>
            <option value="ON_LEAVE">On Leave</option>
            <option value="IN_SURGERY">In Procedure</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        {isAdmin && (
          <Button
            onClick={() => {
              setEditingDoctor(null);
              setFormOpen(true);
            }}
            icon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            Add Physician
          </Button>
        )}
      </div>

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
        getRowKey={(d) => d.id}
        onRowClick={(d) => setDetailDoctor(d)}
        emptyTitle="No physicians found"
        emptyDescription="No clinical providers match your search and department filters."
        emptyActionLabel={isAdmin ? 'Add Physician' : undefined}
        onEmptyAction={
          isAdmin
            ? () => {
                setEditingDoctor(null);
                setFormOpen(true);
              }
            : undefined
        }
      />

      <DoctorFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        doctor={editingDoctor}
        onSaved={() => void load()}
      />

      <DoctorAvailabilityModal
        open={Boolean(scheduleDoctor)}
        onClose={() => setScheduleDoctor(null)}
        doctor={scheduleDoctor}
        onSaved={() => void load()}
      />

      <Drawer
        open={Boolean(detailDoctor)}
        onClose={() => setDetailDoctor(null)}
        title={detailDoctor?.fullName ?? 'Physician Profile'}
        subtitle={
          detailDoctor ? `${detailDoctor.employeeCode} · ${detailDoctor.department}` : undefined
        }
      >
        {detailDoctor && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <StatusBadge status={detailDoctor.status} />
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setScheduleDoctor(detailDoctor)}
                >
                  Edit Schedule
                </Button>
                {isAdmin && (
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingDoctor(detailDoctor);
                      setFormOpen(true);
                    }}
                  >
                    Edit Profile
                  </Button>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-slate-500">Specialization</dt>
                <dd className="mt-1 font-medium text-slate-900">{detailDoctor.specialization}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Qualification</dt>
                <dd className="mt-1 font-medium text-slate-900">{detailDoctor.qualification}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Medical License</dt>
                <dd className="mt-1 font-mono font-medium text-slate-900">
                  {detailDoctor.licenseNumber}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Consultation Suite</dt>
                <dd className="mt-1 font-medium text-slate-900">{detailDoctor.roomNumber}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Email</dt>
                <dd className="mt-1 font-medium text-slate-900">{detailDoctor.email}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Phone</dt>
                <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                  {detailDoctor.phone}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">Clinical Bio</dt>
                <dd className="mt-1 text-slate-700 leading-relaxed">
                  {detailDoctor.bio || 'No bio summary recorded.'}
                </dd>
              </div>
            </dl>

            <div className="border-t border-slate-200 pt-5">
              <h3 className="text-sm font-semibold text-slate-900">Weekly Clinic Schedule</h3>
              <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {detailDoctor.weeklySchedule.map((slot) => (
                  <div
                    key={slot.dayOfWeek}
                    className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-medium text-slate-800 capitalize">
                      {slot.dayOfWeek.toLowerCase()}
                    </span>
                    {slot.enabled ? (
                      <span className="font-mono text-slate-700 tabular-nums">
                        {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)} (
                        {slot.slotDurationMinutes}m)
                      </span>
                    ) : (
                      <span className="text-slate-400">Off duty</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        loading={deleting}
        title="Remove Physician"
        description={
          deleteTarget
            ? `Are you sure you want to remove ${deleteTarget.fullName} (${deleteTarget.employeeCode}) from the active clinical roster?`
            : ''
        }
        confirmLabel="Remove Physician"
      />
    </div>
  );
}

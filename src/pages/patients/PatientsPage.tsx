import { useCallback, useEffect, useState } from 'react';
import { CalendarPlus, Edit3, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ColumnDef, DataTable } from '../../components/common/DataTable';
import { Drawer } from '../../components/common/Drawer';
import { StatusBadge } from '../../components/common/StatusBadge';
import { BookAppointmentModal } from '../../components/forms/BookAppointmentModal';
import { PatientFormModal } from '../../components/forms/PatientFormModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useClinicApi } from '../../hooks/useClinicApi';
import {
  Appointment,
  BloodGroup,
  Gender,
  NormalizedApiError,
  PageResponse,
  Patient,
  PatientStatus,
} from '../../types';
import { formatTime12h } from '../../utils/appointmentUtils';

export function PatientsPage() {
  const { user } = useAuth();
  const { fetchPatients, deletePatient, fetchPatientAppointments } = useClinicApi();
  const { showToast } = useToast();

  const [pageData, setPageData] = useState<PageResponse<Patient> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sort, setSort] = useState('lastName,asc');
  const [search, setSearch] = useState('');
  const [gender, setGender] = useState<Gender | 'ALL'>('ALL');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup | 'ALL'>('ALL');
  const [status, setStatus] = useState<PatientStatus | 'ALL'>('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientHistory, setPatientHistory] = useState<Appointment[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Patient | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [bookForPatient, setBookForPatient] = useState<Patient | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPatients({
        page,
        size,
        sort,
        search,
        gender,
        bloodGroup,
        status,
      });
      setPageData(res);
    } catch (err) {
      setError((err as NormalizedApiError).message);
    } finally {
      setLoading(false);
    }
  }, [fetchPatients, page, size, sort, search, gender, bloodGroup, status]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onUpdate = () => void load();
    window.addEventListener('aegis:data-updated', onUpdate);
    return () => window.removeEventListener('aegis:data-updated', onUpdate);
  }, [load]);

  const openDetailDrawer = async (patient: Patient) => {
    setSelectedPatient(patient);
    setHistoryLoading(true);
    try {
      const visits = await fetchPatientAppointments(patient.id);
      setPatientHistory(visits);
    } catch {
      setPatientHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deletePatient(deleteTarget.id);
      showToast(
        'success',
        'Patient removed',
        `${deleteTarget.firstName} ${deleteTarget.lastName} deleted.`
      );
      setDeleteTarget(null);
      if (selectedPatient?.id === deleteTarget.id) {
        setSelectedPatient(null);
      }
      await load();
    } catch (err) {
      showToast('error', 'Delete failed', (err as NormalizedApiError).message);
    } finally {
      setDeleting(false);
    }
  };

  const columns: ColumnDef<Patient>[] = [
    {
      key: 'mrn',
      header: 'MRN',
      sortKey: 'medicalRecordNumber',
      render: (p) => (
        <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
          {p.medicalRecordNumber}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Patient Name',
      sortKey: 'lastName',
      render: (p) => (
        <div>
          <div className="font-medium text-slate-900">
            {p.firstName} {p.lastName}
          </div>
          <div className="text-xs text-slate-500">
            {p.gender} · DOB {p.dateOfBirth}
          </div>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (p) => (
        <div className="text-xs">
          <div className="text-slate-800 tabular-nums">{p.phone}</div>
          <div className="text-slate-500">{p.email}</div>
        </div>
      ),
    },
    {
      key: 'bloodGroup',
      header: 'Blood Group',
      render: (p) => <span className="font-mono text-xs font-semibold text-slate-700">{p.bloodGroup}</span>,
    },
    {
      key: 'visits',
      header: 'Visits',
      sortKey: 'totalVisits',
      align: 'right',
      render: (p) => <span className="tabular-nums font-medium">{p.totalVisits}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (p) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => void openDetailDrawer(p)}
            aria-label={`View ${p.firstName} ${p.lastName}`}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingPatient(p);
              setFormOpen(true);
            }}
            aria-label={`Edit ${p.firstName} ${p.lastName}`}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-teal-700"
          >
            <Edit3 className="h-4 w-4" aria-hidden="true" />
          </button>
          {user?.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => setDeleteTarget(p)}
              aria-label={`Delete ${p.firstName} ${p.lastName}`}
              className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search patients"
              placeholder="Search name, MRN, email, phone..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by gender"
            value={gender}
            onChange={(e) => {
              setGender(e.target.value as Gender | 'ALL');
              setPage(0);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
          >
            <option value="ALL">All Genders</option>
            <option value="FEMALE">Female</option>
            <option value="MALE">Male</option>
            <option value="OTHER">Other</option>
          </select>

          <select
            aria-label="Filter by blood group"
            value={bloodGroup}
            onChange={(e) => {
              setBloodGroup(e.target.value as BloodGroup | 'ALL');
              setPage(0);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
          >
            <option value="ALL">All Blood Groups</option>
            {(['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'] as const).map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by patient status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as PatientStatus | 'ALL');
              setPage(0);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        <Button
          onClick={() => {
            setEditingPatient(null);
            setFormOpen(true);
          }}
          icon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          Register Patient
        </Button>
      </div>

      {/* Table */}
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
        getRowKey={(p) => p.id}
        onRowClick={(p) => void openDetailDrawer(p)}
        emptyTitle="No matching patients"
        emptyDescription="No outpatient records match your current search and filter criteria."
        emptyActionLabel="Register Patient"
        onEmptyAction={() => {
          setEditingPatient(null);
          setFormOpen(true);
        }}
      />

      {/* Create / Edit Modal */}
      <PatientFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        patient={editingPatient}
        onSaved={() => void load()}
      />

      {/* Patient Detail Drawer */}
      <Drawer
        open={Boolean(selectedPatient)}
        onClose={() => setSelectedPatient(null)}
        title={
          selectedPatient
            ? `${selectedPatient.firstName} ${selectedPatient.lastName}`
            : 'Patient Profile'
        }
        subtitle={selectedPatient?.medicalRecordNumber}
      >
        {selectedPatient && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <StatusBadge status={selectedPatient.status} />
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingPatient(selectedPatient);
                    setFormOpen(true);
                  }}
                >
                  Edit Profile
                </Button>
                <Button
                  size="sm"
                  icon={<CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() => setBookForPatient(selectedPatient)}
                >
                  Book Visit
                </Button>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-slate-500">Date of Birth</dt>
                <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                  {selectedPatient.dateOfBirth}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Blood Group · Gender</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {selectedPatient.bloodGroup} · {selectedPatient.gender}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Phone</dt>
                <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                  {selectedPatient.phone}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Email</dt>
                <dd className="mt-1 font-medium text-slate-900">{selectedPatient.email}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">Address</dt>
                <dd className="mt-1 font-medium text-slate-900">{selectedPatient.address}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Allergies</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {selectedPatient.allergies || 'None documented'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Chronic Conditions</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {selectedPatient.chronicConditions || 'None documented'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Emergency Contact</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {selectedPatient.emergencyContactName} ({selectedPatient.emergencyContactPhone})
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Insurance</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {selectedPatient.insuranceProvider
                    ? `${selectedPatient.insuranceProvider} (${selectedPatient.insurancePolicyNumber ?? 'N/A'})`
                    : 'Self-pay'}
                </dd>
              </div>
            </dl>

            <div className="border-t border-slate-200 pt-5">
              <h3 className="text-sm font-semibold text-slate-900">Appointment History</h3>
              {historyLoading ? (
                <div className="mt-3 space-y-2">
                  <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
                  <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
                </div>
              ) : patientHistory.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No appointments recorded for this patient.</p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {patientHistory.map((visit) => (
                    <div key={visit.id} className="flex items-center justify-between gap-3 p-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900">
                          {visit.doctorName} · {visit.department}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">{visit.reason}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                          {visit.appointmentDate} · {formatTime12h(visit.startTime)}
                        </p>
                      </div>
                      <StatusBadge status={visit.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        loading={deleting}
        title="Delete Patient Record"
        description={
          deleteTarget
            ? `Are you sure you want to remove ${deleteTarget.firstName} ${deleteTarget.lastName} (${deleteTarget.medicalRecordNumber})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Patient"
      />

      <BookAppointmentModal
        open={Boolean(bookForPatient)}
        onClose={() => setBookForPatient(null)}
        initialPatientId={bookForPatient?.id}
        onBooked={() => {
          setBookForPatient(null);
          if (selectedPatient) {
            void openDetailDrawer(selectedPatient);
          }
          void load();
        }}
      />
    </div>
  );
}

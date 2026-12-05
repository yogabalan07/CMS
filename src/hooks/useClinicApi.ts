import { useCallback } from 'react';
import { normalizeApiError } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { usePreviewStore } from '../context/PreviewStoreContext';
import { appointmentService } from '../services/appointmentService';
import { dashboardService } from '../services/dashboardService';
import { doctorService } from '../services/doctorService';
import { patientService } from '../services/patientService';
import {
  AdminDashboardStats,
  Appointment,
  AppointmentCreateRequest,
  AppointmentFilterParams,
  AppointmentStatusUpdateRequest,
  AppointmentUpdateRequest,
  AvailabilitySlot,
  ClinicSettings,
  Doctor,
  DoctorCreateRequest,
  DoctorDashboardStats,
  DoctorFilterParams,
  DoctorUpdateRequest,
  PageResponse,
  Patient,
  PatientCreateRequest,
  PatientFilterParams,
  PatientUpdateRequest,
  ReceptionistDashboardStats,
  ReportFilterParams,
  ReportSummary,
  TimeSlotAvailability,
} from '../types';
import { computeDoctorSlotsForDate, getTodayIsoDate } from '../utils/appointmentUtils';
import { buildCsvString } from '../utils/queryParams';

function paginateAndSort<T>(
  items: T[],
  page = 0,
  size = 10,
  sort?: string
): PageResponse<T> {
  const sorted = [...items];
  if (sort) {
    const [field, dir] = sort.split(',');
    const mult = dir?.toLowerCase() === 'desc' ? -1 : 1;
    sorted.sort((a, b) => {
      const av = (a as Record<string, unknown>)[field];
      const bv = (b as Record<string, unknown>)[field];
      if (av === bv) return 0;
      if (av === undefined || av === null) return 1;
      if (bv === undefined || bv === null) return -1;
      return String(av).localeCompare(String(bv), undefined, { numeric: true }) * mult;
    });
  }
  const totalElements = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / size));
  const safePage = Math.min(Math.max(0, page), totalPages - 1);
  const content = sorted.slice(safePage * size, (safePage + 1) * size);
  return {
    content,
    totalElements,
    totalPages,
    size,
    number: safePage,
    first: safePage === 0,
    last: safePage >= totalPages - 1,
    empty: content.length === 0,
  };
}

export function useClinicApi() {
  const { isPreviewMode, user } = useAuth();
  const preview = usePreviewStore();

  const fetchPatients = useCallback(
    async (params: PatientFilterParams): Promise<PageResponse<Patient>> => {
      if (!isPreviewMode) {
        try {
          return await patientService.getPatients(params);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }

      const filtered = preview.patients.filter((p) => {
        if (params.gender && params.gender !== 'ALL' && p.gender !== params.gender) return false;
        if (params.bloodGroup && params.bloodGroup !== 'ALL' && p.bloodGroup !== params.bloodGroup)
          return false;
        if (params.status && params.status !== 'ALL' && p.status !== params.status) return false;
        if (params.search && params.search.trim()) {
          const q = params.search.trim().toLowerCase();
          const full = `${p.firstName} ${p.lastName} ${p.medicalRecordNumber} ${p.email} ${p.phone}`.toLowerCase();
          if (!full.includes(q)) return false;
        }
        return true;
      });
      return paginateAndSort(filtered, params.page, params.size, params.sort);
    },
    [isPreviewMode, preview.patients]
  );

  const createPatient = useCallback(
    async (payload: PatientCreateRequest): Promise<Patient> => {
      if (!isPreviewMode) {
        try {
          return await patientService.createPatient(payload);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      return preview.addPatient(payload);
    },
    [isPreviewMode, preview]
  );

  const updatePatient = useCallback(
    async (id: number, payload: PatientUpdateRequest): Promise<Patient> => {
      if (!isPreviewMode) {
        try {
          return await patientService.updatePatient(id, payload);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      return preview.editPatient(id, payload);
    },
    [isPreviewMode, preview]
  );

  const deletePatient = useCallback(
    async (id: number): Promise<void> => {
      if (!isPreviewMode) {
        try {
          await patientService.deletePatient(id);
          return;
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      preview.removePatient(id);
    },
    [isPreviewMode, preview]
  );

  const fetchPatientAppointments = useCallback(
    async (patientId: number): Promise<Appointment[]> => {
      if (!isPreviewMode) {
        try {
          return await patientService.getPatientAppointments(patientId);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      return preview.appointments
        .filter((a) => a.patientId === patientId)
        .sort((a, b) => b.appointmentDate.localeCompare(a.appointmentDate));
    },
    [isPreviewMode, preview.appointments]
  );

  const fetchDoctors = useCallback(
    async (params: DoctorFilterParams): Promise<PageResponse<Doctor>> => {
      if (!isPreviewMode) {
        try {
          return await doctorService.getDoctors(params);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }

      const filtered = preview.doctors.filter((d) => {
        if (params.department && params.department !== 'ALL' && d.department !== params.department)
          return false;
        if (params.status && params.status !== 'ALL' && d.status !== params.status) return false;
        if (params.search && params.search.trim()) {
          const q = params.search.trim().toLowerCase();
          const full = `${d.fullName} ${d.specialization} ${d.department} ${d.employeeCode}`.toLowerCase();
          if (!full.includes(q)) return false;
        }
        return true;
      });
      return paginateAndSort(filtered, params.page, params.size, params.sort);
    },
    [isPreviewMode, preview.doctors]
  );

  const createDoctor = useCallback(
    async (payload: DoctorCreateRequest): Promise<Doctor> => {
      if (!isPreviewMode) {
        try {
          return await doctorService.createDoctor(payload);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      return preview.addDoctor(payload);
    },
    [isPreviewMode, preview]
  );

  const updateDoctor = useCallback(
    async (id: number, payload: DoctorUpdateRequest): Promise<Doctor> => {
      if (!isPreviewMode) {
        try {
          return await doctorService.updateDoctor(id, payload);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      return preview.editDoctor(id, payload);
    },
    [isPreviewMode, preview]
  );

  const deleteDoctor = useCallback(
    async (id: number): Promise<void> => {
      if (!isPreviewMode) {
        try {
          await doctorService.deleteDoctor(id);
          return;
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      preview.removeDoctor(id);
    },
    [isPreviewMode, preview]
  );

  const updateDoctorAvailability = useCallback(
    async (doctorId: number, slots: AvailabilitySlot[]): Promise<AvailabilitySlot[]> => {
      if (!isPreviewMode) {
        try {
          return await doctorService.updateDoctorAvailability(doctorId, slots);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      return preview.setDoctorSchedule(doctorId, slots);
    },
    [isPreviewMode, preview]
  );

  const checkDoctorSlots = useCallback(
    async (doctorId: number, date: string): Promise<TimeSlotAvailability[]> => {
      if (!isPreviewMode) {
        try {
          return await doctorService.checkAvailableSlots(doctorId, date);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      const doc = preview.doctors.find((d) => d.id === doctorId);
      if (!doc || doc.status === 'ON_LEAVE' || doc.status === 'INACTIVE') {
        return [];
      }
      return computeDoctorSlotsForDate(doc.weeklySchedule, preview.appointments, doctorId, date);
    },
    [isPreviewMode, preview.doctors, preview.appointments]
  );

  const fetchAppointments = useCallback(
    async (params: AppointmentFilterParams): Promise<PageResponse<Appointment>> => {
      if (!isPreviewMode) {
        try {
          return await appointmentService.getAppointments(params);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }

      const filtered = preview.appointments.filter((a) => {
        if (params.status && params.status !== 'ALL' && a.status !== params.status) return false;
        if (params.doctorId && params.doctorId !== 'ALL' && a.doctorId !== params.doctorId)
          return false;
        if (params.patientId && a.patientId !== params.patientId) return false;
        if (params.department && params.department !== 'ALL' && a.department !== params.department)
          return false;
        if (params.fromDate && a.appointmentDate < params.fromDate) return false;
        if (params.toDate && a.appointmentDate > params.toDate) return false;
        if (params.search && params.search.trim()) {
          const q = params.search.trim().toLowerCase();
          const full = `${a.appointmentCode} ${a.patientName} ${a.doctorName} ${a.reason} ${a.patientMrn}`.toLowerCase();
          if (!full.includes(q)) return false;
        }
        return true;
      });
      return paginateAndSort(filtered, params.page, params.size, params.sort);
    },
    [isPreviewMode, preview.appointments]
  );

  const fetchCalendarAppointments = useCallback(
    async (fromDate: string, toDate: string, doctorId?: number): Promise<Appointment[]> => {
      if (!isPreviewMode) {
        try {
          return await appointmentService.getCalendarAppointments(fromDate, toDate, doctorId);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      return preview.appointments.filter(
        (a) =>
          a.appointmentDate >= fromDate &&
          a.appointmentDate <= toDate &&
          (!doctorId || a.doctorId === doctorId)
      );
    },
    [isPreviewMode, preview.appointments]
  );

  const bookAppointment = useCallback(
    async (payload: AppointmentCreateRequest): Promise<Appointment> => {
      if (!isPreviewMode) {
        try {
          return await appointmentService.bookAppointment(payload);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      return preview.addAppointment(payload);
    },
    [isPreviewMode, preview]
  );

  const updateAppointment = useCallback(
    async (id: number, payload: AppointmentUpdateRequest): Promise<Appointment> => {
      if (!isPreviewMode) {
        try {
          return await appointmentService.updateAppointment(id, payload);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      return preview.editAppointment(id, payload);
    },
    [isPreviewMode, preview]
  );

  const updateAppointmentStatus = useCallback(
    async (id: number, payload: AppointmentStatusUpdateRequest): Promise<Appointment> => {
      if (!isPreviewMode) {
        try {
          return await appointmentService.updateAppointmentStatus(id, payload);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      return preview.changeAppointmentStatus(id, payload);
    },
    [isPreviewMode, preview]
  );

  const fetchAdminDashboard = useCallback(async (): Promise<AdminDashboardStats> => {
    if (!isPreviewMode) {
      try {
        return await dashboardService.getAdminDashboard();
      } catch (err) {
        throw normalizeApiError(err);
      }
    }
    const today = getTodayIsoDate();
    const todayAppts = preview.appointments.filter((a) => a.appointmentDate === today);
    const completed = preview.appointments.filter((a) => a.status === 'COMPLETED').length;
    const noShow = preview.appointments.filter((a) => a.status === 'NO_SHOW').length;
    const total = preview.appointments.length || 1;
    const deptMap = new Map<string, { appointments: number; completed: number; revenue: number }>();
    preview.appointments.forEach((a) => {
      const curr = deptMap.get(a.department) ?? { appointments: 0, completed: 0, revenue: 0 };
      curr.appointments += 1;
      if (a.status === 'COMPLETED') {
        curr.completed += 1;
        curr.revenue += a.fee;
      } else if (a.status !== 'CANCELLED') {
        curr.revenue += a.fee;
      }
      deptMap.set(a.department, curr);
    });
    return {
      totalPatients: preview.patients.length,
      activeDoctors: preview.doctors.filter((d) => d.status === 'AVAILABLE').length,
      todayAppointments: todayAppts.length,
      completionRate: Math.round((completed / total) * 100),
      monthlyRevenue: preview.appointments
        .filter((a) => a.status !== 'CANCELLED')
        .reduce((acc, a) => acc + a.fee, 0),
      noShowRate: Math.round((noShow / total) * 100),
      pendingConfirmations: preview.appointments.filter((a) => a.status === 'SCHEDULED').length,
      appointmentTrends: [
        { date: 'Mon', label: 'Mon', scheduled: 18, completed: 16, cancelled: 2 },
        { date: 'Tue', label: 'Tue', scheduled: 22, completed: 20, cancelled: 1 },
        { date: 'Wed', label: 'Wed', scheduled: 19, completed: 17, cancelled: 2 },
        { date: 'Thu', label: 'Thu', scheduled: 25, completed: 23, cancelled: 1 },
        { date: 'Fri', label: 'Fri', scheduled: 21, completed: 19, cancelled: 2 },
        { date: 'Sat', label: 'Sat', scheduled: 11, completed: 10, cancelled: 1 },
      ],
      departmentBreakdown: Array.from(deptMap.entries()).map(([department, val]) => ({
        department,
        appointments: val.appointments,
        completionRate: val.appointments
          ? Math.round((val.completed / val.appointments) * 100)
          : 0,
        revenue: val.revenue,
      })),
      recentAppointments: [...preview.appointments].slice(0, 6),
    };
  }, [isPreviewMode, preview.appointments, preview.doctors, preview.patients.length]);

  const fetchDoctorDashboard = useCallback(async (): Promise<DoctorDashboardStats> => {
    if (!isPreviewMode) {
      try {
        return await dashboardService.getDoctorDashboard(user?.doctorId);
      } catch (err) {
        throw normalizeApiError(err);
      }
    }
    const docId = user?.doctorId ?? 1;
    const doctor = preview.doctors.find((d) => d.id === docId) ?? preview.doctors[0];
    const today = getTodayIsoDate();
    const docAppts = preview.appointments.filter((a) => a.doctorId === doctor.id);
    const todayQueue = docAppts
      .filter((a) => a.appointmentDate === today)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    return {
      doctorId: doctor.id,
      doctorName: doctor.fullName,
      department: doctor.department,
      todayTotal: todayQueue.length,
      completedToday: todayQueue.filter((a) => a.status === 'COMPLETED').length,
      waitingPatients: todayQueue.filter(
        (a) => a.status === 'CHECKED_IN' || a.status === 'CONFIRMED' || a.status === 'SCHEDULED'
      ).length,
      upcomingWeekCount: docAppts.filter(
        (a) => a.appointmentDate >= today && a.status !== 'CANCELLED'
      ).length,
      averageConsultMinutes: 26,
      todayQueue,
      weeklyVolume: [
        { date: 'Mon', label: 'Mon', scheduled: 8, completed: 7, cancelled: 1 },
        { date: 'Tue', label: 'Tue', scheduled: 9, completed: 9, cancelled: 0 },
        { date: 'Wed', label: 'Wed', scheduled: 7, completed: 6, cancelled: 1 },
        { date: 'Thu', label: 'Thu', scheduled: 10, completed: 9, cancelled: 1 },
        { date: 'Fri', label: 'Fri', scheduled: 6, completed: 6, cancelled: 0 },
      ],
    };
  }, [isPreviewMode, preview.appointments, preview.doctors, user?.doctorId]);

  const fetchReceptionistDashboard = useCallback(async (): Promise<ReceptionistDashboardStats> => {
    if (!isPreviewMode) {
      try {
        return await dashboardService.getReceptionistDashboard();
      } catch (err) {
        throw normalizeApiError(err);
      }
    }
    const today = getTodayIsoDate();
    const todaySchedule = preview.appointments
      .filter((a) => a.appointmentDate === today)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    return {
      todayTotal: todaySchedule.length,
      checkedInCount: todaySchedule.filter(
        (a) => a.status === 'CHECKED_IN' || a.status === 'IN_PROGRESS'
      ).length,
      awaitingArrivalCount: todaySchedule.filter(
        (a) => a.status === 'SCHEDULED' || a.status === 'CONFIRMED'
      ).length,
      availableDoctorsCount: preview.doctors.filter((d) => d.status === 'AVAILABLE').length,
      cancelledTodayCount: todaySchedule.filter((a) => a.status === 'CANCELLED').length,
      todaySchedule,
      availableRooms: 6,
    };
  }, [isPreviewMode, preview.appointments, preview.doctors]);

  const fetchReports = useCallback(
    async (params: ReportFilterParams): Promise<ReportSummary> => {
      if (!isPreviewMode) {
        try {
          return await dashboardService.getReports(params);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }

      const scoped = preview.appointments.filter((a) => {
        if (params.department && params.department !== 'ALL' && a.department !== params.department) {
          return false;
        }
        return true;
      });
      const completed = scoped.filter((a) => a.status === 'COMPLETED').length;
      const cancelled = scoped.filter((a) => a.status === 'CANCELLED').length;
      const noShow = scoped.filter((a) => a.status === 'NO_SHOW').length;
      const total = scoped.length;
      const deptMap = new Map<string, { appointments: number; completed: number; revenue: number }>();
      const statusMap = new Map<string, number>();

      scoped.forEach((a) => {
        statusMap.set(a.status, (statusMap.get(a.status) ?? 0) + 1);
        const curr = deptMap.get(a.department) ?? { appointments: 0, completed: 0, revenue: 0 };
        curr.appointments += 1;
        if (a.status === 'COMPLETED') curr.completed += 1;
        if (a.status !== 'CANCELLED') curr.revenue += a.fee;
        deptMap.set(a.department, curr);
      });

      return {
        totalAppointments: total,
        completedAppointments: completed,
        cancelledAppointments: cancelled,
        noShowAppointments: noShow,
        completionRate: total ? Math.round((completed / total) * 100) : 0,
        totalRevenue: scoped
          .filter((a) => a.status !== 'CANCELLED')
          .reduce((sum, a) => sum + a.fee, 0),
        averageDailyVisits: Math.max(1, Math.round(total / 3)),
        trends: [
          { date: 'W1', label: 'Week 1', scheduled: 42, completed: 38, cancelled: 4 },
          { date: 'W2', label: 'Week 2', scheduled: 48, completed: 45, cancelled: 3 },
          { date: 'W3', label: 'Week 3', scheduled: 53, completed: 49, cancelled: 4 },
          { date: 'W4', label: 'Week 4', scheduled: 58, completed: 54, cancelled: 4 },
        ],
        byDepartment: Array.from(deptMap.entries()).map(([department, val]) => ({
          department,
          appointments: val.appointments,
          completionRate: val.appointments
            ? Math.round((val.completed / val.appointments) * 100)
            : 0,
          revenue: val.revenue,
        })),
        byStatus: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
      };
    },
    [isPreviewMode, preview.appointments]
  );

  const exportReportsCsv = useCallback(
    async (params: ReportFilterParams): Promise<Blob> => {
      if (!isPreviewMode) {
        try {
          return await dashboardService.exportReportCsv(params);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      const summary = await fetchReports(params);
      const csv = buildCsvString(
        ['Department', 'Appointments', 'Completion Rate (%)', 'Revenue (USD)'],
        summary.byDepartment.map((d) => [d.department, d.appointments, d.completionRate, d.revenue])
      );
      return new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    },
    [isPreviewMode, fetchReports]
  );

  const fetchSettings = useCallback(async (): Promise<ClinicSettings> => {
    if (!isPreviewMode) {
      try {
        return await dashboardService.getClinicSettings();
      } catch (err) {
        throw normalizeApiError(err);
      }
    }
    return preview.settings;
  }, [isPreviewMode, preview.settings]);

  const updateSettings = useCallback(
    async (payload: ClinicSettings): Promise<ClinicSettings> => {
      if (!isPreviewMode) {
        try {
          return await dashboardService.updateClinicSettings(payload);
        } catch (err) {
          throw normalizeApiError(err);
        }
      }
      return preview.saveSettings(payload);
    },
    [isPreviewMode, preview]
  );

  return {
    isPreviewMode,
    fetchPatients,
    createPatient,
    updatePatient,
    deletePatient,
    fetchPatientAppointments,
    fetchDoctors,
    createDoctor,
    updateDoctor,
    deleteDoctor,
    updateDoctorAvailability,
    checkDoctorSlots,
    fetchAppointments,
    fetchCalendarAppointments,
    bookAppointment,
    updateAppointment,
    updateAppointmentStatus,
    fetchAdminDashboard,
    fetchDoctorDashboard,
    fetchReceptionistDashboard,
    fetchReports,
    exportReportsCsv,
    fetchSettings,
    updateSettings,
  };
}

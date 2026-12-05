import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  createInitialPreviewAppointments,
  createInitialPreviewDoctors,
  createInitialPreviewPatients,
  INITIAL_CLINIC_SETTINGS,
} from '../data/previewSessionData';
import {
  Appointment,
  AppointmentCreateRequest,
  AppointmentStatusUpdateRequest,
  AppointmentUpdateRequest,
  AvailabilitySlot,
  ClinicSettings,
  Doctor,
  DoctorCreateRequest,
  DoctorUpdateRequest,
  Patient,
  PatientCreateRequest,
  PatientUpdateRequest,
} from '../types';

interface PreviewStoreValue {
  patients: Patient[];
  doctors: Doctor[];
  appointments: Appointment[];
  settings: ClinicSettings;
  addPatient: (payload: PatientCreateRequest) => Patient;
  editPatient: (id: number, payload: PatientUpdateRequest) => Patient;
  removePatient: (id: number) => void;
  addDoctor: (payload: DoctorCreateRequest) => Doctor;
  editDoctor: (id: number, payload: DoctorUpdateRequest) => Doctor;
  removeDoctor: (id: number) => void;
  setDoctorSchedule: (doctorId: number, slots: AvailabilitySlot[]) => AvailabilitySlot[];
  addAppointment: (payload: AppointmentCreateRequest) => Appointment;
  editAppointment: (id: number, payload: AppointmentUpdateRequest) => Appointment;
  changeAppointmentStatus: (id: number, payload: AppointmentStatusUpdateRequest) => Appointment;
  saveSettings: (next: ClinicSettings) => ClinicSettings;
}

const PreviewStoreContext = createContext<PreviewStoreValue | undefined>(undefined);

export function PreviewStoreProvider({ children }: { children: React.ReactNode }) {
  const [patients, setPatients] = useState<Patient[]>(() => createInitialPreviewPatients());
  const [doctors, setDoctors] = useState<Doctor[]>(() => createInitialPreviewDoctors());
  const [appointments, setAppointments] = useState<Appointment[]>(() =>
    createInitialPreviewAppointments()
  );
  const [settings, setSettings] = useState<ClinicSettings>(INITIAL_CLINIC_SETTINGS);

  const addPatient = useCallback((payload: PatientCreateRequest): Patient => {
    const now = new Date().toISOString();
    const id = Math.floor(1000 + Math.random() * 9000);
    const created: Patient = {
      id,
      medicalRecordNumber: `MRN-${id}`,
      ...payload,
      status: 'ACTIVE',
      totalVisits: 0,
      createdAt: now,
      updatedAt: now,
    };
    setPatients((prev) => [created, ...prev]);
    return created;
  }, []);

  const editPatient = useCallback(
    (id: number, payload: PatientUpdateRequest): Patient => {
      let updatedRecord: Patient | undefined;
      setPatients((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          updatedRecord = { ...p, ...payload, updatedAt: new Date().toISOString() };
          return updatedRecord;
        })
      );
      if (!updatedRecord) {
        throw new Error('Patient record not found.');
      }
      return updatedRecord;
    },
    []
  );

  const removePatient = useCallback((id: number) => {
    setPatients((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const addDoctor = useCallback((payload: DoctorCreateRequest): Doctor => {
    const now = new Date().toISOString();
    const id = Math.floor(100 + Math.random() * 900);
    const created: Doctor = {
      id,
      employeeCode: `DOC-${id}`,
      ...payload,
      status: 'AVAILABLE',
      weeklySchedule: [
        { dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '17:00', slotDurationMinutes: 30, enabled: true },
        { dayOfWeek: 'TUESDAY', startTime: '09:00', endTime: '17:00', slotDurationMinutes: 30, enabled: true },
        { dayOfWeek: 'WEDNESDAY', startTime: '09:00', endTime: '17:00', slotDurationMinutes: 30, enabled: true },
        { dayOfWeek: 'THURSDAY', startTime: '09:00', endTime: '17:00', slotDurationMinutes: 30, enabled: true },
        { dayOfWeek: 'FRIDAY', startTime: '09:00', endTime: '15:00', slotDurationMinutes: 30, enabled: true },
        { dayOfWeek: 'SATURDAY', startTime: '09:00', endTime: '12:00', slotDurationMinutes: 30, enabled: false },
        { dayOfWeek: 'SUNDAY', startTime: '09:00', endTime: '12:00', slotDurationMinutes: 30, enabled: false },
      ],
      upcomingAppointmentsCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    setDoctors((prev) => [created, ...prev]);
    return created;
  }, []);

  const editDoctor = useCallback((id: number, payload: DoctorUpdateRequest): Doctor => {
    let updated: Doctor | undefined;
    setDoctors((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        updated = { ...d, ...payload, updatedAt: new Date().toISOString() };
        return updated;
      })
    );
    if (!updated) throw new Error('Doctor record not found.');
    return updated;
  }, []);

  const removeDoctor = useCallback((id: number) => {
    setDoctors((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const setDoctorSchedule = useCallback((doctorId: number, slots: AvailabilitySlot[]) => {
    setDoctors((prev) =>
      prev.map((d) =>
        d.id === doctorId
          ? { ...d, weeklySchedule: slots, updatedAt: new Date().toISOString() }
          : d
      )
    );
    return slots;
  }, []);

  const addAppointment = useCallback(
    (payload: AppointmentCreateRequest): Appointment => {
      const patient = patients.find((p) => p.id === payload.patientId);
      const doctor = doctors.find((d) => d.id === payload.doctorId);
      if (!patient || !doctor) {
        throw new Error('Selected patient or doctor could not be found.');
      }
      const now = new Date().toISOString();
      const id = Math.floor(5000 + Math.random() * 4000);
      const created: Appointment = {
        id,
        appointmentCode: `APT-${id}`,
        patientId: patient.id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        patientMrn: patient.medicalRecordNumber,
        patientPhone: patient.phone,
        doctorId: doctor.id,
        doctorName: doctor.fullName,
        department: doctor.department,
        roomNumber: doctor.roomNumber,
        appointmentDate: payload.appointmentDate,
        startTime: payload.startTime,
        endTime: payload.endTime,
        type: payload.type,
        status: 'SCHEDULED',
        reason: payload.reason,
        clinicalNotes: payload.clinicalNotes,
        fee: doctor.consultationFee,
        createdAt: now,
        updatedAt: now,
      };
      setAppointments((prev) => [created, ...prev]);
      return created;
    },
    [patients, doctors]
  );

  const editAppointment = useCallback(
    (id: number, payload: AppointmentUpdateRequest): Appointment => {
      let updated: Appointment | undefined;
      setAppointments((prev) =>
        prev.map((a) => {
          if (a.id !== id) return a;
          updated = { ...a, ...payload, updatedAt: new Date().toISOString() };
          return updated;
        })
      );
      if (!updated) throw new Error('Appointment not found.');
      return updated;
    },
    []
  );

  const changeAppointmentStatus = useCallback(
    (id: number, payload: AppointmentStatusUpdateRequest): Appointment => {
      let updated: Appointment | undefined;
      setAppointments((prev) =>
        prev.map((a) => {
          if (a.id !== id) return a;
          updated = {
            ...a,
            status: payload.status,
            clinicalNotes: payload.notes ?? a.clinicalNotes,
            cancellationReason: payload.cancellationReason ?? a.cancellationReason,
            updatedAt: new Date().toISOString(),
          };
          return updated;
        })
      );
      if (!updated) throw new Error('Appointment not found.');
      return updated;
    },
    []
  );

  const saveSettings = useCallback((next: ClinicSettings): ClinicSettings => {
    setSettings(next);
    return next;
  }, []);

  return (
    <PreviewStoreContext.Provider
      value={{
        patients,
        doctors,
        appointments,
        settings,
        addPatient,
        editPatient,
        removePatient,
        addDoctor,
        editDoctor,
        removeDoctor,
        setDoctorSchedule,
        addAppointment,
        editAppointment,
        changeAppointmentStatus,
        saveSettings,
      }}
    >
      {children}
    </PreviewStoreContext.Provider>
  );
}

export function usePreviewStore(): PreviewStoreValue {
  const ctx = useContext(PreviewStoreContext);
  if (!ctx) {
    throw new Error('usePreviewStore must be used within PreviewStoreProvider');
  }
  return ctx;
}

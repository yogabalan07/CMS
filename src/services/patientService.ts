import { axiosClient } from '../api/axiosClient';
import {
  Appointment,
  PageResponse,
  Patient,
  PatientCreateRequest,
  PatientFilterParams,
  PatientUpdateRequest,
} from '../types';
import { buildPatientQueryParams } from '../utils/queryParams';

export const patientService = {
  async getPatients(params: PatientFilterParams): Promise<PageResponse<Patient>> {
    const { data } = await axiosClient.get<PageResponse<Patient>>('/patients', {
      params: buildPatientQueryParams(params),
    });
    return data;
  },

  async getPatientById(id: number): Promise<Patient> {
    const { data } = await axiosClient.get<Patient>(`/patients/${id}`);
    return data;
  },

  async createPatient(payload: PatientCreateRequest): Promise<Patient> {
    const { data } = await axiosClient.post<Patient>('/patients', payload);
    return data;
  },

  async updatePatient(id: number, payload: PatientUpdateRequest): Promise<Patient> {
    const { data } = await axiosClient.put<Patient>(`/patients/${id}`, payload);
    return data;
  },

  async deletePatient(id: number): Promise<void> {
    await axiosClient.delete(`/patients/${id}`);
  },

  async getPatientAppointments(id: number): Promise<Appointment[]> {
    const { data } = await axiosClient.get<Appointment[]>(`/patients/${id}/appointments`);
    return data;
  },
};

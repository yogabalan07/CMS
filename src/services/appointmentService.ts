import { axiosClient } from '../api/axiosClient';
import {
  Appointment,
  AppointmentCreateRequest,
  AppointmentFilterParams,
  AppointmentStatusUpdateRequest,
  AppointmentUpdateRequest,
  PageResponse,
} from '../types';
import { buildAppointmentQueryParams } from '../utils/queryParams';

export const appointmentService = {
  async getAppointments(params: AppointmentFilterParams): Promise<PageResponse<Appointment>> {
    const { data } = await axiosClient.get<PageResponse<Appointment>>('/appointments', {
      params: buildAppointmentQueryParams(params),
    });
    return data;
  },

  async getCalendarAppointments(fromDate: string, toDate: string, doctorId?: number): Promise<Appointment[]> {
    const { data } = await axiosClient.get<Appointment[]>('/appointments/calendar', {
      params: {
        fromDate,
        toDate,
        ...(doctorId ? { doctorId } : {}),
      },
    });
    return data;
  },

  async getAppointmentById(id: number): Promise<Appointment> {
    const { data } = await axiosClient.get<Appointment>(`/appointments/${id}`);
    return data;
  },

  async bookAppointment(payload: AppointmentCreateRequest): Promise<Appointment> {
    const { data } = await axiosClient.post<Appointment>('/appointments', payload);
    return data;
  },

  async updateAppointment(id: number, payload: AppointmentUpdateRequest): Promise<Appointment> {
    const { data } = await axiosClient.put<Appointment>(`/appointments/${id}`, payload);
    return data;
  },

  async updateAppointmentStatus(
    id: number,
    payload: AppointmentStatusUpdateRequest
  ): Promise<Appointment> {
    const { data } = await axiosClient.patch<Appointment>(
      `/appointments/${id}/status`,
      payload
    );
    return data;
  },

  async cancelAppointment(id: number, reason: string): Promise<Appointment> {
    const { data } = await axiosClient.patch<Appointment>(`/appointments/${id}/cancel`, {
      cancellationReason: reason,
    });
    return data;
  },
};

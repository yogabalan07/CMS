import { axiosClient } from '../api/axiosClient';
import {
  AvailabilitySlot,
  Doctor,
  DoctorCreateRequest,
  DoctorFilterParams,
  DoctorUpdateRequest,
  PageResponse,
  TimeSlotAvailability,
} from '../types';
import { buildDoctorQueryParams } from '../utils/queryParams';

export const doctorService = {
  async getDoctors(params: DoctorFilterParams): Promise<PageResponse<Doctor>> {
    const { data } = await axiosClient.get<PageResponse<Doctor>>('/doctors', {
      params: buildDoctorQueryParams(params),
    });
    return data;
  },

  async getDoctorById(id: number): Promise<Doctor> {
    const { data } = await axiosClient.get<Doctor>(`/doctors/${id}`);
    return data;
  },

  async createDoctor(payload: DoctorCreateRequest): Promise<Doctor> {
    const { data } = await axiosClient.post<Doctor>('/doctors', payload);
    return data;
  },

  async updateDoctor(id: number, payload: DoctorUpdateRequest): Promise<Doctor> {
    const { data } = await axiosClient.put<Doctor>(`/doctors/${id}`, payload);
    return data;
  },

  async deleteDoctor(id: number): Promise<void> {
    await axiosClient.delete(`/doctors/${id}`);
  },

  async getDoctorAvailability(doctorId: number): Promise<AvailabilitySlot[]> {
    const { data } = await axiosClient.get<AvailabilitySlot[]>(
      `/doctors/${doctorId}/availability`
    );
    return data;
  },

  async updateDoctorAvailability(
    doctorId: number,
    slots: AvailabilitySlot[]
  ): Promise<AvailabilitySlot[]> {
    const { data } = await axiosClient.put<AvailabilitySlot[]>(
      `/doctors/${doctorId}/availability`,
      slots
    );
    return data;
  },

  async checkAvailableSlots(doctorId: number, date: string): Promise<TimeSlotAvailability[]> {
    const { data } = await axiosClient.get<TimeSlotAvailability[]>(
      `/doctors/${doctorId}/slots`,
      { params: { date } }
    );
    return data;
  },
};

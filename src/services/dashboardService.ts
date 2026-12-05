import { axiosClient } from '../api/axiosClient';
import {
  AdminDashboardStats,
  ClinicSettings,
  DoctorDashboardStats,
  ReceptionistDashboardStats,
  ReportFilterParams,
  ReportSummary,
} from '../types';

export const dashboardService = {
  async getAdminDashboard(): Promise<AdminDashboardStats> {
    const { data } = await axiosClient.get<AdminDashboardStats>('/dashboard/admin');
    return data;
  },

  async getDoctorDashboard(doctorId?: number): Promise<DoctorDashboardStats> {
    const { data } = await axiosClient.get<DoctorDashboardStats>('/dashboard/doctor', {
      params: doctorId ? { doctorId } : undefined,
    });
    return data;
  },

  async getReceptionistDashboard(): Promise<ReceptionistDashboardStats> {
    const { data } = await axiosClient.get<ReceptionistDashboardStats>('/dashboard/receptionist');
    return data;
  },

  async getReports(params: ReportFilterParams): Promise<ReportSummary> {
    const { data } = await axiosClient.get<ReportSummary>('/reports/appointments', {
      params,
    });
    return data;
  },

  async exportReportCsv(params: ReportFilterParams): Promise<Blob> {
    const { data } = await axiosClient.get('/reports/appointments/export', {
      params,
      responseType: 'blob',
    });
    return data;
  },

  async getClinicSettings(): Promise<ClinicSettings> {
    const { data } = await axiosClient.get<ClinicSettings>('/settings');
    return data;
  },

  async updateClinicSettings(payload: ClinicSettings): Promise<ClinicSettings> {
    const { data } = await axiosClient.put<ClinicSettings>('/settings', payload);
    return data;
  },

  async checkApiHealth(): Promise<{ status: string }> {
    const { data } = await axiosClient.get<{ status: string }>('/health');
    return data;
  },
};

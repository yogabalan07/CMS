export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
export type PatientStatus = 'ACTIVE' | 'INACTIVE';

export interface Patient {
  id: number;
  medicalRecordNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: Gender;
  bloodGroup: BloodGroup;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  allergies?: string;
  chronicConditions?: string;
  insuranceProvider?: string;
  insurancePolicyNumber?: string;
  status: PatientStatus;
  lastVisitDate?: string;
  totalVisits: number;
  createdAt: string;
  updatedAt: string;
}

export interface PatientCreateRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: Gender;
  bloodGroup: BloodGroup;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  allergies?: string;
  chronicConditions?: string;
  insuranceProvider?: string;
  insurancePolicyNumber?: string;
}

export interface PatientUpdateRequest extends Partial<PatientCreateRequest> {
  status?: PatientStatus;
}

export interface PatientFilterParams {
  page?: number;
  size?: number;
  sort?: string;
  search?: string;
  gender?: Gender | 'ALL';
  bloodGroup?: BloodGroup | 'ALL';
  status?: PatientStatus | 'ALL';
}

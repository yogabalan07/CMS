import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '../../context/ToastContext';
import { useClinicApi } from '../../hooks/useClinicApi';
import { NormalizedApiError, Patient } from '../../types';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

const patientSchema = z.object({
  firstName: z.string().trim().min(2, 'First name is required (min 2 characters)'),
  lastName: z.string().trim().min(2, 'Last name is required (min 2 characters)'),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().min(7, 'Phone number is required'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  address: z.string().trim().min(5, 'Residential address is required'),
  emergencyContactName: z.string().trim().min(2, 'Emergency contact name is required'),
  emergencyContactPhone: z.string().trim().min(7, 'Emergency contact phone is required'),
  allergies: z.string().optional(),
  chronicConditions: z.string().optional(),
  insuranceProvider: z.string().optional(),
  insurancePolicyNumber: z.string().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

type PatientFormValues = z.infer<typeof patientSchema>;

interface PatientFormModalProps {
  open: boolean;
  onClose: () => void;
  patient?: Patient | null;
  onSaved: () => void;
}

export function PatientFormModal({
  open,
  onClose,
  patient,
  onSaved,
}: PatientFormModalProps) {
  const { createPatient, updatePatient } = useClinicApi();
  const { showToast } = useToast();
  const isEdit = Boolean(patient);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PatientFormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      dateOfBirth: '',
      gender: 'FEMALE',
      bloodGroup: 'O+',
      address: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      allergies: '',
      chronicConditions: '',
      insuranceProvider: '',
      insurancePolicyNumber: '',
      status: 'ACTIVE',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (patient) {
      reset({
        firstName: patient.firstName,
        lastName: patient.lastName,
        email: patient.email,
        phone: patient.phone,
        dateOfBirth: patient.dateOfBirth,
        gender: patient.gender,
        bloodGroup: patient.bloodGroup,
        address: patient.address,
        emergencyContactName: patient.emergencyContactName,
        emergencyContactPhone: patient.emergencyContactPhone,
        allergies: patient.allergies ?? '',
        chronicConditions: patient.chronicConditions ?? '',
        insuranceProvider: patient.insuranceProvider ?? '',
        insurancePolicyNumber: patient.insurancePolicyNumber ?? '',
        status: patient.status,
      });
    } else {
      reset({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        dateOfBirth: '',
        gender: 'FEMALE',
        bloodGroup: 'O+',
        address: '',
        emergencyContactName: '',
        emergencyContactPhone: '',
        allergies: '',
        chronicConditions: '',
        insuranceProvider: '',
        insurancePolicyNumber: '',
        status: 'ACTIVE',
      });
    }
  }, [open, patient, reset]);

  const onSubmit = async (values: PatientFormValues) => {
    try {
      if (isEdit && patient) {
        await updatePatient(patient.id, values);
        showToast('success', 'Patient updated', `${values.firstName} ${values.lastName} saved.`);
      } else {
        await createPatient(values);
        showToast('success', 'Patient registered', `${values.firstName} ${values.lastName} added.`);
      }
      onSaved();
      onClose();
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      if (apiErr.fieldErrors) {
        Object.entries(apiErr.fieldErrors).forEach(([field, msg]) => {
          setError(field as keyof PatientFormValues, { message: msg });
        });
      }
      showToast('error', 'Failed to save patient', apiErr.message);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Patient Record' : 'Register New Patient'}
      subtitle={
        isEdit
          ? `Updating ${patient?.medicalRecordNumber}`
          : 'Create an outpatient medical profile'
      }
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="patient-firstName" className="block text-xs font-medium text-slate-700">
              First Name *
            </label>
            <input
              id="patient-firstName"
              type="text"
              {...register('firstName')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
            {errors.firstName && (
              <p className="mt-1 text-xs text-red-600">{errors.firstName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="patient-lastName" className="block text-xs font-medium text-slate-700">
              Last Name *
            </label>
            <input
              id="patient-lastName"
              type="text"
              {...register('lastName')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
            {errors.lastName && (
              <p className="mt-1 text-xs text-red-600">{errors.lastName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="patient-email" className="block text-xs font-medium text-slate-700">
              Email Address *
            </label>
            <input
              id="patient-email"
              type="email"
              {...register('email')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="patient-phone" className="block text-xs font-medium text-slate-700">
              Phone Number *
            </label>
            <input
              id="patient-phone"
              type="tel"
              {...register('phone')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
            {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
          </div>

          <div>
            <label htmlFor="patient-dob" className="block text-xs font-medium text-slate-700">
              Date of Birth *
            </label>
            <input
              id="patient-dob"
              type="date"
              {...register('dateOfBirth')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
            {errors.dateOfBirth && (
              <p className="mt-1 text-xs text-red-600">{errors.dateOfBirth.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="patient-gender" className="block text-xs font-medium text-slate-700">
                Gender *
              </label>
              <select
                id="patient-gender"
                {...register('gender')}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                <option value="FEMALE">Female</option>
                <option value="MALE">Male</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="patient-bloodGroup"
                className="block text-xs font-medium text-slate-700"
              >
                Blood Group *
              </label>
              <select
                id="patient-bloodGroup"
                {...register('bloodGroup')}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                {(['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'] as const).map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="patient-address" className="block text-xs font-medium text-slate-700">
            Residential Address *
          </label>
          <input
            id="patient-address"
            type="text"
            {...register('address')}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
          {errors.address && (
            <p className="mt-1 text-xs text-red-600">{errors.address.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="patient-emergencyName"
              className="block text-xs font-medium text-slate-700"
            >
              Emergency Contact Name *
            </label>
            <input
              id="patient-emergencyName"
              type="text"
              {...register('emergencyContactName')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
            {errors.emergencyContactName && (
              <p className="mt-1 text-xs text-red-600">{errors.emergencyContactName.message}</p>
            )}
          </div>
          <div>
            <label
              htmlFor="patient-emergencyPhone"
              className="block text-xs font-medium text-slate-700"
            >
              Emergency Contact Phone *
            </label>
            <input
              id="patient-emergencyPhone"
              type="tel"
              {...register('emergencyContactPhone')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
            {errors.emergencyContactPhone && (
              <p className="mt-1 text-xs text-red-600">{errors.emergencyContactPhone.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="patient-allergies" className="block text-xs font-medium text-slate-700">
              Known Allergies
            </label>
            <input
              id="patient-allergies"
              type="text"
              placeholder="e.g., Penicillin, Latex"
              {...register('allergies')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="patient-conditions"
              className="block text-xs font-medium text-slate-700"
            >
              Chronic Conditions
            </label>
            <input
              id="patient-conditions"
              type="text"
              placeholder="e.g., Mild Hypertension"
              {...register('chronicConditions')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="patient-insurance" className="block text-xs font-medium text-slate-700">
              Insurance Provider
            </label>
            <input
              id="patient-insurance"
              type="text"
              {...register('insuranceProvider')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="patient-policy" className="block text-xs font-medium text-slate-700">
              Policy Number
            </label>
            <input
              id="patient-policy"
              type="text"
              {...register('insurancePolicyNumber')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>
        </div>

        {isEdit && (
          <div>
            <label htmlFor="patient-status" className="block text-xs font-medium text-slate-700">
              Record Status
            </label>
            <select
              id="patient-status"
              {...register('status')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none sm:w-48"
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {isEdit ? 'Save Changes' : 'Register Patient'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

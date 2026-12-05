import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '../../context/ToastContext';
import { useClinicApi } from '../../hooks/useClinicApi';
import { Doctor, NormalizedApiError } from '../../types';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

const doctorSchema = z.object({
  fullName: z.string().trim().min(3, 'Full name is required'),
  email: z.string().trim().email('Valid email address is required'),
  phone: z.string().trim().min(7, 'Phone number is required'),
  department: z.string().trim().min(2, 'Department is required'),
  specialization: z.string().trim().min(2, 'Specialization is required'),
  licenseNumber: z.string().trim().min(4, 'Medical license number is required'),
  qualification: z.string().trim().min(2, 'Qualification is required'),
  yearsOfExperience: z.number().min(0, 'Must be 0 or greater').max(70),
  consultationFee: z.number().min(10, 'Fee must be at least $10').max(5000),
  roomNumber: z.string().trim().min(1, 'Room or suite number is required'),
  status: z.enum(['AVAILABLE', 'ON_LEAVE', 'IN_SURGERY', 'INACTIVE']).optional(),
  bio: z.string().optional(),
});

type DoctorFormValues = z.infer<typeof doctorSchema>;

interface DoctorFormModalProps {
  open: boolean;
  onClose: () => void;
  doctor?: Doctor | null;
  onSaved: () => void;
}

const DEPARTMENTS = [
  'Cardiology',
  'General Medicine',
  'Orthopedics',
  'Dermatology',
  'Pediatrics',
  'Neurology',
  'ENT',
];

export function DoctorFormModal({
  open,
  onClose,
  doctor,
  onSaved,
}: DoctorFormModalProps) {
  const { createDoctor, updateDoctor } = useClinicApi();
  const { showToast } = useToast();
  const isEdit = Boolean(doctor);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DoctorFormValues>({
    resolver: zodResolver(doctorSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      department: 'Cardiology',
      specialization: '',
      licenseNumber: '',
      qualification: 'MD',
      yearsOfExperience: 5,
      consultationFee: 150,
      roomNumber: '',
      status: 'AVAILABLE',
      bio: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (doctor) {
      reset({
        fullName: doctor.fullName,
        email: doctor.email,
        phone: doctor.phone,
        department: doctor.department,
        specialization: doctor.specialization,
        licenseNumber: doctor.licenseNumber,
        qualification: doctor.qualification,
        yearsOfExperience: doctor.yearsOfExperience,
        consultationFee: doctor.consultationFee,
        roomNumber: doctor.roomNumber,
        status: doctor.status,
        bio: doctor.bio ?? '',
      });
    } else {
      reset({
        fullName: '',
        email: '',
        phone: '',
        department: 'Cardiology',
        specialization: '',
        licenseNumber: '',
        qualification: 'MD',
        yearsOfExperience: 5,
        consultationFee: 150,
        roomNumber: '',
        status: 'AVAILABLE',
        bio: '',
      });
    }
  }, [open, doctor, reset]);

  const onSubmit = async (values: DoctorFormValues) => {
    try {
      if (isEdit && doctor) {
        await updateDoctor(doctor.id, values);
        showToast('success', 'Physician updated', `${values.fullName} saved.`);
      } else {
        await createDoctor(values);
        showToast('success', 'Physician added', `${values.fullName} added to roster.`);
      }
      onSaved();
      onClose();
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      if (apiErr.fieldErrors) {
        Object.entries(apiErr.fieldErrors).forEach(([field, msg]) => {
          setError(field as keyof DoctorFormValues, { message: msg });
        });
      }
      showToast('error', 'Failed to save physician', apiErr.message);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Physician Profile' : 'Add Physician'}
      subtitle={isEdit ? `${doctor?.employeeCode} · ${doctor?.department}` : 'Register a clinical provider'}
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="doc-fullName" className="block text-xs font-medium text-slate-700">
              Full Name *
            </label>
            <input
              id="doc-fullName"
              type="text"
              placeholder="Dr. Evelyn Harper"
              {...register('fullName')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="doc-email" className="block text-xs font-medium text-slate-700">
              Email Address *
            </label>
            <input
              id="doc-email"
              type="email"
              {...register('email')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="doc-phone" className="block text-xs font-medium text-slate-700">
              Phone Number *
            </label>
            <input
              id="doc-phone"
              type="tel"
              {...register('phone')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
            {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
          </div>

          <div>
            <label htmlFor="doc-department" className="block text-xs font-medium text-slate-700">
              Department *
            </label>
            <select
              id="doc-department"
              {...register('department')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="doc-specialization"
              className="block text-xs font-medium text-slate-700"
            >
              Specialization *
            </label>
            <input
              id="doc-specialization"
              type="text"
              {...register('specialization')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
            {errors.specialization && (
              <p className="mt-1 text-xs text-red-600">{errors.specialization.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="doc-license" className="block text-xs font-medium text-slate-700">
              Medical License Number *
            </label>
            <input
              id="doc-license"
              type="text"
              {...register('licenseNumber')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
            {errors.licenseNumber && (
              <p className="mt-1 text-xs text-red-600">{errors.licenseNumber.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="doc-qualification" className="block text-xs font-medium text-slate-700">
              Qualification *
            </label>
            <input
              id="doc-qualification"
              type="text"
              placeholder="MD, FACC"
              {...register('qualification')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
            {errors.qualification && (
              <p className="mt-1 text-xs text-red-600">{errors.qualification.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="doc-room" className="block text-xs font-medium text-slate-700">
              Consultation Room / Suite *
            </label>
            <input
              id="doc-room"
              type="text"
              placeholder="Suite 204"
              {...register('roomNumber')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
            {errors.roomNumber && (
              <p className="mt-1 text-xs text-red-600">{errors.roomNumber.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="doc-exp" className="block text-xs font-medium text-slate-700">
              Years of Experience *
            </label>
            <input
              id="doc-exp"
              type="number"
              {...register('yearsOfExperience', { valueAsNumber: true })}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
            />
            {errors.yearsOfExperience && (
              <p className="mt-1 text-xs text-red-600">{errors.yearsOfExperience.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="doc-fee" className="block text-xs font-medium text-slate-700">
              Consultation Fee (USD) *
            </label>
            <input
              id="doc-fee"
              type="number"
              {...register('consultationFee', { valueAsNumber: true })}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
            />
            {errors.consultationFee && (
              <p className="mt-1 text-xs text-red-600">{errors.consultationFee.message}</p>
            )}
          </div>
        </div>

        {isEdit && (
          <div>
            <label htmlFor="doc-status" className="block text-xs font-medium text-slate-700">
              Availability Status
            </label>
            <select
              id="doc-status"
              {...register('status')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none sm:w-56"
            >
              <option value="AVAILABLE">Available</option>
              <option value="ON_LEAVE">On Leave</option>
              <option value="IN_SURGERY">In Procedure</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        )}

        <div>
          <label htmlFor="doc-bio" className="block text-xs font-medium text-slate-700">
            Clinical Summary / Bio
          </label>
          <textarea
            id="doc-bio"
            rows={3}
            {...register('bio')}
            className="mt-1 w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {isEdit ? 'Save Physician' : 'Add Physician'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

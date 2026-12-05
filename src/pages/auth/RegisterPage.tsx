import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { NormalizedApiError } from '../../types';
import { getDefaultRouteForRole } from '../../utils/queryParams';

const registerSchema = z
  .object({
    fullName: z.string().trim().min(3, 'Full name must be at least 3 characters'),
    email: z.string().trim().email('Enter a valid email address'),
    phone: z.string().trim().min(7, 'Phone number is required'),
    role: z.enum(['ADMIN', 'DOCTOR', 'RECEPTIONIST']),
    department: z.string().optional(),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      role: 'RECEPTIONIST',
      department: 'Patient Intake',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setApiError(null);
    try {
      const user = await registerAccount({
        fullName: values.fullName,
        email: values.email,
        phone: values.phone,
        role: values.role,
        department: values.department,
        password: values.password,
      });
      showToast('success', 'Account created', `Signed in as ${user.fullName}.`);
      navigate(getDefaultRouteForRole(user.role), { replace: true });
    } catch (err) {
      const normalized = err as NormalizedApiError;
      if (normalized.fieldErrors) {
        Object.entries(normalized.fieldErrors).forEach(([field, msg]) => {
          setError(field as keyof RegisterFormValues, { message: msg });
        });
      }
      setApiError(normalized.message);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <Link to="/login" className="font-display text-lg font-bold text-slate-900">
            Aegis Clinical
          </Link>
          <Link to="/login" className="text-xs font-medium text-teal-700 hover:underline">
            Back to Sign In
          </Link>
        </div>

        <h1 className="mt-6 font-display text-2xl font-bold text-slate-900">
          Create Staff Account
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Register credentials with your clinic Spring Boot authentication service.
        </p>

        {apiError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-fullName" className="block text-xs font-medium text-slate-700">
                Full Name *
              </label>
              <input
                id="reg-fullName"
                type="text"
                {...register('fullName')}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-xs font-medium text-slate-700">
                Phone *
              </label>
              <input
                id="reg-phone"
                type="tel"
                {...register('phone')}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-slate-700">
              Work Email *
            </label>
            <input
              id="reg-email"
              type="email"
              {...register('email')}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-role" className="block text-xs font-medium text-slate-700">
                Clinical Role *
              </label>
              <select
                id="reg-role"
                {...register('role')}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                <option value="RECEPTIONIST">Receptionist</option>
                <option value="DOCTOR">Doctor</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </div>

            <div>
              <label htmlFor="reg-dept" className="block text-xs font-medium text-slate-700">
                Department
              </label>
              <input
                id="reg-dept"
                type="text"
                {...register('department')}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-password" className="block text-xs font-medium text-slate-700">
                Password *
              </label>
              <input
                id="reg-password"
                type="password"
                {...register('password')}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-confirmPassword"
                className="block text-xs font-medium text-slate-700"
              >
                Confirm Password *
              </label>
              <input
                id="reg-confirmPassword"
                type="password"
                {...register('confirmPassword')}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">{errors.confirmPassword.message}</p>
              )}
            </div>
          </div>

          <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
            Create Account
          </Button>
        </form>
      </div>
    </div>
  );
}

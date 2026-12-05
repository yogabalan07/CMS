import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { getApiBaseUrl } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { NormalizedApiError, UserRole } from '../../types';
import { getDefaultRouteForRole } from '../../utils/queryParams';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid clinical email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login, enterPreviewMode } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setApiError(null);
    try {
      const user = await login(values);
      showToast('success', 'Signed in', `Welcome back, ${user.fullName}.`);
      navigate(getDefaultRouteForRole(user.role), { replace: true });
    } catch (err) {
      const normalized = err as NormalizedApiError;
      setApiError(normalized.message);
    }
  };

  const handlePreview = (role: UserRole) => {
    enterPreviewMode(role);
    navigate(getDefaultRouteForRole(role), { replace: true });
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-slate-50 lg:h-screen lg:grid-cols-12 lg:overflow-hidden">
      {/* Left Form Panel */}
      <div className="flex flex-col justify-between overflow-y-auto px-6 py-8 sm:px-12 lg:col-span-6 lg:px-16 xl:col-span-5">
        <div>
          <Link
            to="/login"
            className="font-display text-xl font-bold tracking-tight text-slate-900"
          >
            Aegis Clinical
          </Link>
        </div>

        <div className="mx-auto my-8 w-full max-w-md">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Sign in to your clinic workspace
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Access patient records, physician schedules, and appointment intake with your staff
            credentials.
          </p>

          {apiError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-700">
                Work Email
              </label>
              <div className="relative mt-1">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@aegisclinical.org"
                  {...register('email')}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-teal-700 hover:text-teal-800 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  {...register('password')}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-10 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
              Sign In
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-600">
            New clinical staff member?{' '}
            <Link to="/register" className="font-medium text-teal-700 hover:underline">
              Create staff account
            </Link>
          </p>

          <div className="mt-8 border-t border-slate-200 pt-5">
            <p className="text-xs font-medium text-slate-700">
              Spring Boot API disconnected? Preview role layouts
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Live requests target <span className="font-mono">{getApiBaseUrl()}</span>. Use a
              preview session below to inspect role workflows offline.
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Button variant="outline" size="sm" onClick={() => handlePreview('ADMIN')}>
                Admin
              </Button>
              <Button variant="outline" size="sm" onClick={() => handlePreview('DOCTOR')}>
                Doctor
              </Button>
              <Button variant="outline" size="sm" onClick={() => handlePreview('RECEPTIONIST')}>
                Receptionist
              </Button>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          Aegis Clinical Operations · HIPAA-ready appointment orchestration
        </p>
      </div>

      {/* Right Visual Panel */}
      <div className="relative hidden overflow-hidden bg-teal-900 lg:col-span-6 lg:block xl:col-span-7">
        {!imgFailed ? (
          <img
            src="/src/assets/images/auth_clinic_hero_1796361872551.jpg"
            alt="Aegis Clinical modern reception interior"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-teal-800 to-slate-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />
        <div className="absolute bottom-10 left-10 right-10 max-w-xl text-white">
          <p className="text-xs font-medium tracking-wide text-teal-200">
            Outpatient Care Coordination
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold leading-snug">
            Unified scheduling for administrators, physicians, and front-desk reception.
          </h2>
          <p className="mt-2 text-sm text-slate-200">
            Real-time slot conflict checks, role-scoped clinical queues, and clean patient intake
            connected directly to your Spring Boot REST API.
          </p>
        </div>
      </div>
    </div>
  );
}

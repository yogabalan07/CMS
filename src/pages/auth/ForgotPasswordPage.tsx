import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { normalizeApiError } from '../../api/axiosClient';
import { Button } from '../../components/common/Button';
import { authService } from '../../services/authService';

const forgotSchema = z.object({
  email: z.string().trim().email('Enter a valid work email address'),
});

type ForgotValues = z.infer<typeof forgotSchema>;

export function ForgotPasswordPage() {
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotValues) => {
    setApiError(null);
    setSubmittedMsg(null);
    try {
      const res = await authService.forgotPassword(values);
      setSubmittedMsg(
        res.message || 'If an account matches that address, password reset instructions have been sent.'
      );
    } catch (err) {
      setApiError(normalizeApiError(err).message);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <Link to="/login" className="font-display text-lg font-bold text-slate-900">
          Aegis Clinical
        </Link>
        <h1 className="mt-5 font-display text-2xl font-bold text-slate-900">Reset Password</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your clinical staff email to receive a password recovery link.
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

        {submittedMsg && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs text-emerald-800"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{submittedMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-medium text-slate-700">
              Work Email
            </label>
            <input
              id="forgot-email"
              type="email"
              placeholder="name@aegisclinical.org"
              {...register('email')}
              className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
            )}
          </div>

          <Button type="submit" loading={isSubmitting} className="w-full" size="lg">
            Send Recovery Link
          </Button>
        </form>

        <div className="mt-5 text-center">
          <Link to="/login" className="text-xs font-medium text-teal-700 hover:underline">
            Return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

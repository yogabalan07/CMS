import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Activity, CheckCircle2, Server } from 'lucide-react';
import { normalizeApiError } from '../../api/axiosClient';
import { Button } from '../../components/common/Button';
import { ErrorBanner } from '../../components/common/FeedbackStates';
import { envConfig, getApiBaseUrl, setApiBaseUrlOverride } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useClinicApi } from '../../hooks/useClinicApi';
import { dashboardService } from '../../services/dashboardService';
import { ClinicSettings, NormalizedApiError } from '../../types';

const settingsSchema = z.object({
  clinicName: z.string().trim().min(2, 'Clinic name is required'),
  clinicPhone: z.string().trim().min(7, 'Phone is required'),
  clinicEmail: z.string().trim().email('Valid email is required'),
  address: z.string().trim().min(5, 'Address is required'),
  timezone: z.string().min(2),
  defaultSlotMinutes: z.number().min(10).max(120),
  openingTime: z.string().min(1),
  closingTime: z.string().min(1),
  allowOnlineBooking: z.boolean(),
  requireAppointmentConfirmation: z.boolean(),
  smsRemindersEnabled: z.boolean(),
  emailRemindersEnabled: z.boolean(),
  reminderLeadHours: z.number().min(1).max(72),
});

type SettingsValues = z.infer<typeof settingsSchema>;

export function SettingsPage() {
  const { user } = useAuth();
  const { fetchSettings, updateSettings } = useClinicApi();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [apiUrlInput, setApiUrlInput] = useState(getApiBaseUrl());
  const [pingResult, setPingResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pinging, setPinging] = useState(false);

  const isAdmin = user?.role === 'ADMIN';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data: ClinicSettings = await fetchSettings();
      reset(data);
    } catch (err) {
      setError((err as NormalizedApiError).message);
    } finally {
      setLoading(false);
    }
  }, [fetchSettings, reset]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = async (values: SettingsValues) => {
    try {
      await updateSettings(values);
      showToast('success', 'Settings saved', 'Clinic configuration updated.');
    } catch (err) {
      showToast('error', 'Save failed', (err as NormalizedApiError).message);
    }
  };

  const handleSaveApiUrl = () => {
    setApiBaseUrlOverride(apiUrlInput);
    setPingResult(null);
    showToast('info', 'API Base URL updated', `Active endpoint: ${getApiBaseUrl()}`);
  };

  const handleResetApiUrl = () => {
    setApiBaseUrlOverride(null);
    setApiUrlInput(envConfig.defaultApiBaseUrl);
    setPingResult(null);
    showToast('info', 'API Base URL reset', `Restored ${envConfig.defaultApiBaseUrl}`);
  };

  const handleTestConnection = async () => {
    setPinging(true);
    setPingResult(null);
    try {
      const res = await dashboardService.checkApiHealth();
      setPingResult({ ok: true, message: `Connected (${res.status || 'UP'})` });
    } catch (err) {
      setPingResult({ ok: false, message: normalizeApiError(err).message });
    } finally {
      setPinging(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Spring Boot API Integration Settings */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Server className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Spring Boot REST API Configuration
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Default endpoint configured via <span className="font-mono">VITE_API_BASE_URL</span>
                : <span className="font-mono text-slate-700">{envConfig.defaultApiBaseUrl}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="api-base-url" className="block text-xs font-medium text-slate-700">
              Active API Base URL
            </label>
            <input
              id="api-base-url"
              type="url"
              value={apiUrlInput}
              onChange={(e) => setApiUrlInput(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="md" onClick={handleSaveApiUrl}>
              Apply Endpoint
            </Button>
            <Button variant="ghost" size="md" onClick={handleResetApiUrl}>
              Reset Default
            </Button>
            <Button
              size="md"
              loading={pinging}
              onClick={handleTestConnection}
              icon={<Activity className="h-4 w-4" aria-hidden="true" />}
            >
              Test Connection
            </Button>
          </div>
        </div>

        {pingResult && (
          <div
            role="status"
            className={`mt-3 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs ${
              pingResult.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {pingResult.ok && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
            <span>{pingResult.message}</span>
          </div>
        )}
      </section>

      {/* Clinic Operations Settings */}
      {error ? (
        <ErrorBanner title="Failed to load clinic settings" message={error} onRetry={load} />
      ) : loading ? (
        <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="rounded-xl border border-slate-200 bg-white p-6"
          noValidate
        >
          <div className="border-b border-slate-200 pb-4">
            <h2 className="text-base font-semibold text-slate-900">Clinic Profile & Scheduling</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isAdmin
                ? 'Configure clinic hours, default consultation durations, and reminder rules.'
                : 'View active clinic operating hours and notification defaults (Admin required to modify).'}
            </p>
          </div>

          <fieldset disabled={!isAdmin} className="mt-5 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-name" className="block text-xs font-medium text-slate-700">
                  Clinic Name *
                </label>
                <input
                  id="set-name"
                  type="text"
                  {...register('clinicName')}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 disabled:bg-slate-50"
                />
                {errors.clinicName && (
                  <p className="mt-1 text-xs text-red-600">{errors.clinicName.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="set-phone" className="block text-xs font-medium text-slate-700">
                  Reception Phone *
                </label>
                <input
                  id="set-phone"
                  type="tel"
                  {...register('clinicPhone')}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 disabled:bg-slate-50"
                />
              </div>

              <div>
                <label htmlFor="set-email" className="block text-xs font-medium text-slate-700">
                  Clinic Email *
                </label>
                <input
                  id="set-email"
                  type="email"
                  {...register('clinicEmail')}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 disabled:bg-slate-50"
                />
              </div>

              <div>
                <label htmlFor="set-tz" className="block text-xs font-medium text-slate-700">
                  Timezone
                </label>
                <input
                  id="set-tz"
                  type="text"
                  {...register('timezone')}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 disabled:bg-slate-50"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="set-address" className="block text-xs font-medium text-slate-700">
                  Facility Address *
                </label>
                <input
                  id="set-address"
                  type="text"
                  {...register('address')}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 disabled:bg-slate-50"
                />
              </div>

              <div>
                <label htmlFor="set-open" className="block text-xs font-medium text-slate-700">
                  Opening Time
                </label>
                <input
                  id="set-open"
                  type="time"
                  {...register('openingTime')}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 tabular-nums disabled:bg-slate-50"
                />
              </div>

              <div>
                <label htmlFor="set-close" className="block text-xs font-medium text-slate-700">
                  Closing Time
                </label>
                <input
                  id="set-close"
                  type="time"
                  {...register('closingTime')}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 tabular-nums disabled:bg-slate-50"
                />
              </div>

              <div>
                <label htmlFor="set-slot" className="block text-xs font-medium text-slate-700">
                  Default Slot Duration (min)
                </label>
                <input
                  id="set-slot"
                  type="number"
                  {...register('defaultSlotMinutes', { valueAsNumber: true })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 tabular-nums disabled:bg-slate-50"
                />
              </div>

              <div>
                <label htmlFor="set-lead" className="block text-xs font-medium text-slate-700">
                  Reminder Lead Time (hours)
                </label>
                <input
                  id="set-lead"
                  type="number"
                  {...register('reminderLeadHours', { valueAsNumber: true })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 tabular-nums disabled:bg-slate-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
              <label className="flex items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  {...register('allowOnlineBooking')}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                <span>Allow patient portal booking</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  {...register('requireAppointmentConfirmation')}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                <span>Require front-desk confirmation</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  {...register('smsRemindersEnabled')}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                <span>Enable SMS reminders</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  {...register('emailRemindersEnabled')}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                <span>Enable email reminders</span>
              </label>
            </div>
          </fieldset>

          {isAdmin && (
            <div className="mt-6 flex justify-end border-t border-slate-200 pt-4">
              <Button type="submit" loading={isSubmitting}>
                Save Clinic Settings
              </Button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}

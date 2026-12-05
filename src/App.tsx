import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PreviewStoreProvider } from './context/PreviewStoreContext';
import { ToastProvider } from './context/ToastContext';
import { AppointmentsPage } from './pages/appointments/AppointmentsPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { UnauthorizedPage } from './pages/auth/UnauthorizedPage';
import { CalendarPage } from './pages/calendar/CalendarPage';
import { AdminDashboard } from './pages/dashboards/AdminDashboard';
import { DoctorDashboard } from './pages/dashboards/DoctorDashboard';
import { ReceptionistDashboard } from './pages/dashboards/ReceptionistDashboard';
import { DoctorsPage } from './pages/doctors/DoctorsPage';
import { PatientsPage } from './pages/patients/PatientsPage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { SettingsPage } from './pages/settings/SettingsPage';
import { getDefaultRouteForRole } from './utils/queryParams';

function RootRedirect() {
  const { isAuthenticated, isLoading, user } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <PreviewStoreProvider>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              {/* Role-Protected Dashboards */}
              <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                <Route element={<AppShell />}>
                  <Route path="/admin/dashboard" element={<AdminDashboard />} />
                </Route>
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['DOCTOR']} />}>
                <Route element={<AppShell />}>
                  <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
                </Route>
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['RECEPTIONIST']} />}>
                <Route element={<AppShell />}>
                  <Route path="/receptionist/dashboard" element={<ReceptionistDashboard />} />
                </Route>
              </Route>

              {/* Shared Clinical Modules with RBAC */}
              <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'DOCTOR', 'RECEPTIONIST']} />}>
                <Route element={<AppShell />}>
                  <Route path="/appointments" element={<AppointmentsPage />} />
                  <Route path="/calendar" element={<CalendarPage />} />
                  <Route path="/patients" element={<PatientsPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'RECEPTIONIST']} />}>
                <Route element={<AppShell />}>
                  <Route path="/doctors" element={<DoctorsPage />} />
                </Route>
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'DOCTOR']} />}>
                <Route element={<AppShell />}>
                  <Route path="/reports" element={<ReportsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<RootRedirect />} />
            </Routes>
          </PreviewStoreProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

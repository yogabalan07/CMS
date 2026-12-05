import React, { startTransition, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  CalendarClock,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getApiBaseUrl } from '../../config/env';
import { UserRole } from '../../types';
import { getDefaultRouteForRole } from '../../utils/queryParams';
import { Button } from '../common/Button';
import { BookAppointmentModal } from '../forms/BookAppointmentModal';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/admin/dashboard',
    icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />,
    roles: ['ADMIN'],
  },
  {
    label: 'Dashboard',
    to: '/doctor/dashboard',
    icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />,
    roles: ['DOCTOR'],
  },
  {
    label: 'Dashboard',
    to: '/receptionist/dashboard',
    icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />,
    roles: ['RECEPTIONIST'],
  },
  {
    label: 'Appointments',
    to: '/appointments',
    icon: <CalendarClock className="h-4 w-4" aria-hidden="true" />,
    roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST'],
  },
  {
    label: 'Calendar',
    to: '/calendar',
    icon: <Calendar className="h-4 w-4" aria-hidden="true" />,
    roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST'],
  },
  {
    label: 'Patients',
    to: '/patients',
    icon: <Users className="h-4 w-4" aria-hidden="true" />,
    roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST'],
  },
  {
    label: 'Doctors',
    to: '/doctors',
    icon: <Stethoscope className="h-4 w-4" aria-hidden="true" />,
    roles: ['ADMIN', 'RECEPTIONIST'],
  },
  {
    label: 'Reports',
    to: '/reports',
    icon: <BarChart3 className="h-4 w-4" aria-hidden="true" />,
    roles: ['ADMIN', 'DOCTOR'],
  },
  {
    label: 'Settings',
    to: '/settings',
    icon: <Settings className="h-4 w-4" aria-hidden="true" />,
    roles: ['ADMIN', 'DOCTOR', 'RECEPTIONIST'],
  },
];

const ROUTE_TITLES: Record<string, string> = {
  '/admin/dashboard': 'Administration Overview',
  '/doctor/dashboard': 'Physician Workspace',
  '/receptionist/dashboard': 'Front Desk Reception',
  '/appointments': 'Appointments',
  '/calendar': 'Scheduling Calendar',
  '/patients': 'Patients',
  '/doctors': 'Doctors & Schedules',
  '/reports': 'Clinical Reports',
  '/settings': 'Clinic Settings',
};

export function AppShell() {
  const { user, logout, isPreviewMode, enterPreviewMode, exitPreviewMode } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickBookOpen, setQuickBookOpen] = useState(false);

  if (!user) return null;

  const visibleNavItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'Clinical Workspace';
  const roleLabel =
    user.role === 'ADMIN'
      ? 'Administrator'
      : user.role === 'DOCTOR'
        ? 'Physician'
        : 'Receptionist';

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleSwitchPreviewRole = (nextRole: UserRole) => {
    startTransition(() => {
      enterPreviewMode(nextRole);
      navigate(getDefaultRouteForRole(nextRole), { replace: true });
    });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <NavLink
          to={getDefaultRouteForRole(user.role)}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          onClick={() => setMobileMenuOpen(false)}
        >
          Aegis Clinical
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-teal-50 text-teal-800'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              }`
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-200 p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-700 font-display text-xs font-semibold text-white">
            {user.fullName
              .split(' ')
              .map((n) => n[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900">{user.fullName}</p>
            <p className="truncate text-xs text-slate-500">{roleLabel}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-slate-200 bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline">Workspace</span>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="truncate font-display text-base font-semibold text-slate-900 sm:text-lg">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Button
              size="sm"
              onClick={() => setQuickBookOpen(true)}
              icon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              Book Appointment
            </Button>
          </div>
        </header>

        {isPreviewMode && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-teal-200 bg-teal-50/70 px-4 py-2 text-xs text-teal-900 sm:px-6 lg:px-8">
            <p className="min-w-0">
              Preview session active. Connect your Spring Boot API at{' '}
              <span className="font-mono">{getApiBaseUrl()}</span> for persistent PostgreSQL data.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-900">
                <span>Role:</span>
                <select
                  aria-label="Switch preview role"
                  value={user.role}
                  onChange={(e) => handleSwitchPreviewRole(e.target.value as UserRole)}
                  className="rounded border border-teal-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
                >
                  <option value="ADMIN">Admin</option>
                  <option value="DOCTOR">Doctor</option>
                  <option value="RECEPTIONIST">Receptionist</option>
                </select>
              </label>
              <button
                type="button"
                onClick={() => {
                  exitPreviewMode();
                  navigate('/login');
                }}
                className="rounded border border-teal-300 bg-white px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100"
              >
                Exit Preview
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      <BookAppointmentModal
        open={quickBookOpen}
        onClose={() => setQuickBookOpen(false)}
        onBooked={() => {
          setQuickBookOpen(false);
          window.dispatchEvent(new CustomEvent('aegis:data-updated'));
        }}
      />
    </div>
  );
}

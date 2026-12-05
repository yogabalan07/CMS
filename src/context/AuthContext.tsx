import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { normalizeApiError, tokenStorage } from '../api/axiosClient';
import { PREVIEW_USERS } from '../data/previewSessionData';
import { authService } from '../services/authService';
import { LoginRequest, RegisterRequest, User, UserRole } from '../types';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isPreviewMode: boolean;
  login: (payload: LoginRequest) => Promise<User>;
  register: (payload: RegisterRequest) => Promise<User>;
  logout: () => Promise<void>;
  enterPreviewMode: (role: UserRole) => void;
  exitPreviewMode: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const PREVIEW_ROLE_KEY = 'aegis_preview_role';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(false);

  const hydrateSession = useCallback(async () => {
    // Support explicit ?preview=ADMIN|DOCTOR|RECEPTIONIST or ?autostart=1 query param for quick inspection
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const previewParam = params.get('preview')?.toUpperCase() as UserRole | undefined;
      const autostart = params.get('autostart');

      if (previewParam && (previewParam === 'ADMIN' || previewParam === 'DOCTOR' || previewParam === 'RECEPTIONIST')) {
        setUser(PREVIEW_USERS[previewParam]);
        setIsPreviewMode(true);
        setIsLoading(false);
        return;
      }

      if (autostart === '1') {
        setUser(PREVIEW_USERS.ADMIN);
        setIsPreviewMode(true);
        setIsLoading(false);
        return;
      }

      const savedPreviewRole = window.sessionStorage.getItem(PREVIEW_ROLE_KEY) as UserRole | null;
      if (savedPreviewRole && PREVIEW_USERS[savedPreviewRole]) {
        setUser(PREVIEW_USERS[savedPreviewRole]);
        setIsPreviewMode(true);
        setIsLoading(false);
        return;
      }
    }

    const token = tokenStorage.getAccessToken();
    if (!token) {
      setIsLoading(false);
      return;
    }

    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      setIsPreviewMode(false);
    } catch {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void hydrateSession();
  }, [hydrateSession]);

  useEffect(() => {
    const handleAuthExpired = () => {
      tokenStorage.clear();
      setUser(null);
      setIsPreviewMode(false);
    };
    window.addEventListener('aegis:auth-expired', handleAuthExpired);
    return () => window.removeEventListener('aegis:auth-expired', handleAuthExpired);
  }, []);

  const login = useCallback(async (payload: LoginRequest): Promise<User> => {
    try {
      const response = await authService.login(payload);
      tokenStorage.setTokens(response.accessToken, response.refreshToken);
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem(PREVIEW_ROLE_KEY);
      }
      setIsPreviewMode(false);
      setUser(response.user);
      return response.user;
    } catch (err) {
      throw normalizeApiError(err);
    }
  }, []);

  const register = useCallback(async (payload: RegisterRequest): Promise<User> => {
    try {
      const response = await authService.register(payload);
      tokenStorage.setTokens(response.accessToken, response.refreshToken);
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem(PREVIEW_ROLE_KEY);
      }
      setIsPreviewMode(false);
      setUser(response.user);
      return response.user;
    } catch (err) {
      throw normalizeApiError(err);
    }
  }, []);

  const logout = useCallback(async () => {
    if (!isPreviewMode && tokenStorage.getAccessToken()) {
      try {
        await authService.logout();
      } catch {
        // Proceed with client token revocation even if server logout fails
      }
    }
    tokenStorage.clear();
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(PREVIEW_ROLE_KEY);
    }
    setIsPreviewMode(false);
    setUser(null);
  }, [isPreviewMode]);

  const enterPreviewMode = useCallback((role: UserRole) => {
    tokenStorage.clear();
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(PREVIEW_ROLE_KEY, role);
    }
    setUser(PREVIEW_USERS[role]);
    setIsPreviewMode(true);
  }, []);

  const exitPreviewMode = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(PREVIEW_ROLE_KEY);
    }
    setIsPreviewMode(false);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        isPreviewMode,
        login,
        register,
        logout,
        enterPreviewMode,
        exitPreviewMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

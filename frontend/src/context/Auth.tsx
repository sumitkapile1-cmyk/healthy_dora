import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { api, ApiError, clearApiCache } from '../services/api';

export type User = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
  isVerified?: boolean;
};

export type OtpChallenge = {
  requiresOtp: true;
  email: string;
  maskedTarget: string;
  resendInSeconds: number;
  devOtp?: string;
};

type RegisterData = { name: string; email: string; phone?: string; password: string };

type AuthState = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<OtpChallenge | null>;
  register: (data: RegisterData) => Promise<OtpChallenge>;
  verifyOtp: (email: string, otp: string) => Promise<User>;
  resendOtp: (email: string) => Promise<{ maskedTarget: string; resendInSeconds: number; devOtp?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  async function refreshUser() {
    try {
      const r = await api<{ user: User }>('/auth/me');
      setUser(r.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshUser();
  }, []);

  async function login(email: string, password: string): Promise<OtpChallenge | null> {
    const r = await api<{ user?: User } & Partial<OtpChallenge>>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    if (r.requiresOtp && r.email) {
      return {
        requiresOtp: true,
        email: r.email,
        maskedTarget: r.maskedTarget || r.email,
        resendInSeconds: r.resendInSeconds ?? 30,
        devOtp: r.devOtp,
      };
    }
    if (r.user) setUser(r.user);
    return null;
  }

  async function register(data: RegisterData): Promise<OtpChallenge> {
    const r = await api<OtpChallenge>('/auth/register', { method: 'POST', body: data });
    return r;
  }

  async function verifyOtp(email: string, otp: string): Promise<User> {
    const r = await api<{ user: User }>('/auth/verify-otp', { method: 'POST', body: { email, otp } });
    setUser(r.user);
    return r.user;
  }

  async function resendOtp(email: string) {
    return api<{ maskedTarget: string; resendInSeconds: number; devOtp?: string }>('/auth/resend-otp', {
      method: 'POST',
      body: { email },
    });
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    clearApiCache();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, verifyOtp, resendOtp, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export function errorText(err: unknown): string {
  if (err instanceof ApiError) {
    const first = err.fieldErrors && Object.values(err.fieldErrors).flat()[0];
    return first || err.message;
  }
  return 'Could not reach the server. Please try again.';
}

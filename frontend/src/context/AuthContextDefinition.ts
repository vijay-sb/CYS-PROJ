import { createContext } from 'react';

interface User {
  userId: string;
  role: string;
  email: string;
}

export interface LoginResponse {
  requiresOtp: boolean;
  userId: string;
  message?: string;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<LoginResponse>;
  verifyLoginOtp: (userId: string, otp: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

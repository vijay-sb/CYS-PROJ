import { useState, type ReactNode } from 'react';
import axios from 'axios';
import { AuthContext } from './AuthContextDefinition';

interface User {
  userId: string;
  role: string;
  email: string;
}

interface LoginResponse {
  requiresOtp: boolean;
  userId: string;
  message?: string;
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [user, setUser] = useState<User | null>(() => {
    const storedUserId = localStorage.getItem('userId');
    const storedRole = localStorage.getItem('role');
    const storedEmail = localStorage.getItem('email');
    if (storedUserId && storedRole && storedEmail) {
      return { userId: storedUserId, role: storedRole, email: storedEmail };
    }
    return null;
  });

  const login = async (email: string, password: string): Promise<LoginResponse> => {
    try {
      const response = await axios.post('http://localhost:3000/api/auth/login', {
        email,
        password,
      });

      // Now login returns requiresOtp instead of token
      return response.data as LoginResponse;
    } catch (error) {
      console.error('Login failed', error);
      throw error;
    }
  };

  const verifyLoginOtp = async (userId: string, otp: string) => {
    try {
      const response = await axios.post('http://localhost:3000/api/auth/verify-login-otp', {
        userId,
        otp,
      });

      const { token: newToken, role, userId: id, email: userEmail } = response.data;

      localStorage.setItem('token', newToken);
      localStorage.setItem('role', role);
      localStorage.setItem('userId', id);
      localStorage.setItem('email', userEmail);

      setToken(newToken);
      setUser({ userId: id, role, email: userEmail });
    } catch (error) {
      console.error('OTP verification failed', error);
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('userId');
    localStorage.removeItem('email');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, verifyLoginOtp, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
};

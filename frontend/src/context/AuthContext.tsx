import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { authService } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (u: string, p: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  login: async () => {},
  logout: () => {},
  isLoading: true,
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>({
    id: 1,
    username: 'admin',
    email: 'admin@graphshield.ai',
    full_name: 'Lead Fraud Analyst',
    role: 'admin',
    is_active: true,
    created_at: new Date().toISOString(),
  });
  const [token, setToken] = useState<string | null>(localStorage.getItem('graphshield_token') || 'demo_token');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await authService.getMe();
        if (currentUser) setUser(currentUser);
      } catch (e) {
        // Fall back to default analyst for smooth demo experience
      } finally {
        setIsLoading(false);
      }
    };
    fetchUser();
  }, []);

  const login = async (u: string, p: string) => {
    setIsLoading(true);
    try {
      const data = await authService.login(u, p);
      localStorage.setItem('graphshield_token', data.access_token);
      setToken(data.access_token);
      setUser(data.user);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('graphshield_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

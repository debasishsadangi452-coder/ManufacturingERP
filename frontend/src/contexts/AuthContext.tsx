import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '@/lib/api';

interface User {
  username: string;
  role: string;
  email: string;
  first_name: string;
  last_name: string;
  company_name?: string;
  company_slug?: string;
  auto_approve_limit: number;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  login: (access: string, refresh: string) => Promise<void>;
  loginAsDemo: () => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(!!localStorage.getItem('access_token'));
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchProfile = async () => {
    const token = localStorage.getItem('access_token');
    if (token === 'demo_token') {
      setUser({
        username: 'demo_admin',
        role: 'admin',
        email: 'demo@clearwave.com',
        first_name: 'Demo',
        last_name: 'Administrator',
        company_name: 'VGT ERP AI',
        company_slug: 'clearwave',
        auto_approve_limit: 1000000
      });
      setIsAuthenticated(true);
      setIsLoading(false);
      return;
    }

    try {
      const response = await api.get('/api/auth/profile/');
      setUser(response.data);
      setIsAuthenticated(true);
    } catch (error: any) {
      console.error('Failed to fetch profile:', error);
      if (error.response?.status === 401) {
         logout();
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      fetchProfile();
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (access: string, refresh: string) => {
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);
    setIsAuthenticated(true);
    await fetchProfile();
  };

  const loginAsDemo = () => {
    localStorage.setItem('access_token', 'demo_token');
    localStorage.setItem('refresh_token', 'demo_refresh_token');
    setIsAuthenticated(true);
    setUser({
      username: 'demo_admin',
      role: 'admin',
      email: 'demo@clearwave.com',
      first_name: 'Demo',
      last_name: 'Administrator',
      company_name: 'VGT ERP AI',
      company_slug: 'clearwave',
      auto_approve_limit: 1000000
    });
    setIsLoading(false);
    window.location.href = '/';
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setIsAuthenticated(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, loginAsDemo, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

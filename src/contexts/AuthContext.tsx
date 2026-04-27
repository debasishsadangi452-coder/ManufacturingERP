import React, { createContext, useContext, useState, useEffect } from 'react';

interface User {
  username: string;
  role: string;
  email: string;
  first_name: string;
  last_name: string;
  auto_approve_limit: number;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  login: (access: string, refresh: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(!!localStorage.getItem('access_token'));
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchProfile = async (token: string) => {
    // Demo Mode Bypass
    if (token === 'demo-token') {
      setUser({
        username: 'demo_admin',
        role: 'admin',
        email: 'demo@freshfizz.com',
        first_name: 'Demo',
        last_name: 'Administrator',
        auto_approve_limit: 10000
      });
      setIsAuthenticated(true);
      setIsLoading(false);
      return;
    }

    const baseUrl = import.meta.env.DEV 
      ? 'http://127.0.0.1:8000' 
      : 'https://manufacturingerp-production.up.railway.app';
      
    try {
      const response = await fetch(`${baseUrl}/api/auth/profile/`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        setIsAuthenticated(true);
      } else {
        logout();
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      // Fallback for dev environment if backend is unreachable but we want to stay logged in
      if (import.meta.env.DEV && token === 'demo-token') {
         // Already handled above, but just in case
      } else {
        logout();
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      fetchProfile(token);
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (access: string, refresh: string) => {
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);
    await fetchProfile(access);
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setIsAuthenticated(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout, isLoading }}>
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

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authApi } from '../api/services';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'Employee' | 'DepartmentHead' | 'AssetManager' | 'Admin';
  department?: { _id: string; name: string };
  status: 'Active' | 'Inactive';
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  updateUser: (user: User) => void;
  isAdmin: boolean;
  isAssetManager: boolean;
  isDeptHead: boolean;
  canManageAssets: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('token');
      if (savedToken) {
        try {
          const { user } = await authApi.getMe();
          setUser(user);
        } catch {
          localStorage.removeItem('token');
          setToken(null);
        }
      }
      setIsLoading(false);
    };
    initAuth();
  }, []);

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const updateUser = (updatedUser: User) => setUser(updatedUser);

  const isAdmin = user?.role === 'Admin';
  const isAssetManager = user?.role === 'AssetManager';
  const isDeptHead = user?.role === 'DepartmentHead';
  const canManageAssets = isAdmin || isAssetManager;

  return (
    <AuthContext.Provider value={{
      user, token, isLoading, login, logout, updateUser,
      isAdmin, isAssetManager, isDeptHead, canManageAssets,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

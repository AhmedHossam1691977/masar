'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, AuthMeResponse } from './types';
import { authApi, apiClient } from './api';

interface AuthContextType {
  user: User | null;
  permissions: string[];
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const hasPermission = (permission: string): boolean => {
    return permissions.includes(permission);
  };

  const hasAnyPermission = (requiredPermissions: string[]): boolean => {
    return requiredPermissions.some(p => permissions.includes(p));
  };

  const checkAuth = async () => {
    setIsLoading(true);
    try {
      const response = await authApi.getMe() as AuthMeResponse;
      setUser(response.user);
      setPermissions(response.permissions || []);
    } catch (error) {
      console.log('[v0] Auth check failed, clearing session');
      apiClient.setToken(null);
      setUser(null);
      setPermissions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (identifier: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await authApi.login(identifier, password) as any;
      apiClient.setToken(response.token);
      setUser(response.user);
      // Fetch permissions after login
      const meResponse = await authApi.getMe() as AuthMeResponse;
      setPermissions(meResponse.permissions || []);
    } catch (error) {
      apiClient.setToken(null);
      setUser(null);
      setPermissions([]);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await authApi.logout();
    } catch (error) {
      console.error('[v0] Logout error:', error);
    } finally {
      apiClient.setToken(null);
      setUser(null);
      setPermissions([]);
      setIsLoading(false);
    }
  };

  // Check auth on mount
  useEffect(() => {
    checkAuth();
  }, []);

  const value: AuthContextType = {
    user,
    permissions,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
    checkAuth,
    hasPermission,
    hasAnyPermission,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

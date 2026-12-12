import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  apiFetch,
  getAdminToken,
  getCustomerToken,
  setAdminToken,
  setCustomerToken,
} from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loadingCustomer, setLoadingCustomer] = useState(Boolean(getCustomerToken()));
  const [loadingAdmin, setLoadingAdmin] = useState(Boolean(getAdminToken()));

  const refreshCustomer = useCallback(async () => {
    const token = getCustomerToken();
    if (!token) {
      setCustomer(null);
      setLoadingCustomer(false);
      return;
    }
    try {
      const data = await apiFetch('/api/auth/me', { tokenType: 'customer' });
      if (data.user?.role === 'customer') {
        setCustomer(data.user);
      } else {
        setCustomerToken('');
        setCustomer(null);
      }
    } catch {
      setCustomerToken('');
      setCustomer(null);
    } finally {
      setLoadingCustomer(false);
    }
  }, []);

  const refreshAdmin = useCallback(async () => {
    const token = getAdminToken();
    if (!token) {
      setAdmin(null);
      setLoadingAdmin(false);
      return;
    }
    try {
      const data = await apiFetch('/api/auth/me', { tokenType: 'admin' });
      if (data.user?.role === 'admin') {
        setAdmin(data.user);
      } else {
        setAdminToken('');
        setAdmin(null);
      }
    } catch {
      setAdminToken('');
      setAdmin(null);
    } finally {
      setLoadingAdmin(false);
    }
  }, []);

  useEffect(() => {
    refreshCustomer();
    refreshAdmin();
  }, [refreshCustomer, refreshAdmin]);

  async function loginCustomer(identifier, password) {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { identifier, password },
      tokenType: 'none',
    });
    setCustomerToken(data.token);
    setCustomer(data.user);
    return data.user;
  }

  async function registerCustomer(payload) {
    const data = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: payload,
      tokenType: 'none',
    });
    setCustomerToken(data.token);
    setCustomer(data.user);
    return data.user;
  }

  async function updateCustomerProfile(payload) {
    const data = await apiFetch('/api/auth/me', {
      method: 'PATCH',
      body: payload,
      tokenType: 'customer',
    });
    setCustomer(data.user);
    return data.user;
  }

  function logoutCustomer() {
    setCustomerToken('');
    setCustomer(null);
  }

  async function loginAdmin(identifier, password) {
    const data = await apiFetch('/api/auth/admin/login', {
      method: 'POST',
      body: { identifier, password },
      tokenType: 'none',
    });
    setAdminToken(data.token);
    setAdmin(data.user);
    return data.user;
  }

  function logoutAdmin() {
    setAdminToken('');
    setAdmin(null);
  }

  return (
    <AuthContext.Provider
      value={{
        customer,
        admin,
        loadingCustomer,
        loadingAdmin,
        loginCustomer,
        registerCustomer,
        updateCustomerProfile,
        logoutCustomer,
        loginAdmin,
        logoutAdmin,
        refreshCustomer,
        refreshAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

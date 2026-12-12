import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { apiFetch } from '../lib/api';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({
    restaurantName: 'CHAITU FOODS',
    contactPhone: '7989890353',
    openingHours: '9:00 AM – 10:00 PM',
    upiId: '7989890353@ybl',
    paymentQrImage: '/uploads/qr/restaurant-upi-qr.jpeg',
    paymentInstructions:
      'Scan the QR code with any UPI app, pay the exact order amount, and submit your 12-digit UTR / Transaction ID.',
    razorpayConfigured: false,
    razorpayKeyId: '',
  });

  const refreshSettings = useCallback(async () => {
    try {
      const data = await apiFetch('/api/settings', { tokenType: 'none' });
      if (data.settings) setSettings(data.settings);
    } catch {
      // Keep fallback settings
    }
  }, []);

  useEffect(() => {
    refreshSettings();
    const socket = io('/', { path: '/socket.io', transports: ['websocket', 'polling'] });
    socket.on('settings:updated', () => {
      refreshSettings();
    });
    return () => socket.disconnect();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider value={{ settings, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}

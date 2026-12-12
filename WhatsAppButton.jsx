import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

export default function WhatsAppButton() {
  const { settings } = useSettings();
  const url = `https://wa.me/91${settings.contactPhone}?text=${encodeURIComponent(
    'Hello CHAITU FOODS! I would like to inquire about an order.'
  )}`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-xl shadow-emerald-600/30 transition-transform hover:scale-105 no-print"
      aria-label="WhatsApp Support"
    >
      <MessageCircle className="w-5 h-5" />
      <span className="hidden sm:inline">WhatsApp Support</span>
    </a>
  );
}

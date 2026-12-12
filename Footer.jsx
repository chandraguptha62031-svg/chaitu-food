import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Clock, MessageCircle, UtensilsCrossed, ShieldCheck } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

export default function Footer() {
  const { settings } = useSettings();

  return (
    <footer className="bg-stone-950 text-stone-300 mt-16 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 rounded-lg bg-orange-600 flex items-center justify-center text-white">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <span className="font-display font-extrabold text-xl text-white tracking-tight">
              {settings.restaurantName}
            </span>
          </div>
          <p className="text-sm text-stone-400 leading-relaxed max-w-sm">
            Serving sizzling burgers, crispy golden fries, refreshing mocktails, and chilled shakes
            crafted fresh to order every single day.
          </p>
        </div>

        <div>
          <h4 className="font-display font-bold text-white mb-3">Quick Links</h4>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/menu" className="hover:text-orange-400 transition-colors">
                Browse Full Menu
              </Link>
            </li>
            <li>
              <Link to="/cart" className="hover:text-orange-400 transition-colors">
                Shopping Cart
              </Link>
            </li>
            <li>
              <Link to="/track" className="hover:text-orange-400 transition-colors">
                Live Order Tracking
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-orange-400 transition-colors">
                Contact & WhatsApp Support
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-display font-bold text-white mb-3">Restaurant Info</h4>
          <div className="space-y-2.5 text-sm text-stone-400">
            <p className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-orange-400 shrink-0" />
              <span>Opening Hours: {settings.openingHours}</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-orange-400 shrink-0" />
              <a href={`tel:${settings.contactPhone}`} className="hover:text-white">
                +91 {settings.contactPhone}
              </a>
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Payments: UPI QR, Razorpay, Cards & Cash on Delivery</span>
            </p>
            <a
              href={`https://wa.me/91${settings.contactPhone}?text=${encodeURIComponent(
                'Hello CHAITU FOODS! I need help with my food order.'
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 mt-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-stone-800/80 py-4 px-4 text-center text-xs text-stone-500">
        © {new Date().getFullYear()} {settings.restaurantName}. All rights reserved. Prices in INR (₹).
      </div>
    </footer>
  );
}

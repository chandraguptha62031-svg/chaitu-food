import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Menu as MenuIcon,
  X,
  Phone,
  Clock,
  User,
  MapPin,
  Search,
  UtensilsCrossed,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { formatINR } from '../lib/api';

export default function Navbar() {
  const { totalItems, subtotal, setIsDrawerOpen, scannedTable, selectQrTable } = useCart();
  const { customer, logoutCustomer } = useAuth();
  const { settings } = useSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: 'Home' },
    { to: '/menu', label: 'Menu' },
    { to: '/track', label: 'Track Order' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/95 backdrop-blur-md no-print">
      {/* Top Info Strip */}
      <div className="bg-stone-950 text-stone-200 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-orange-400" />
              <span>Open Daily: {settings.openingHours}</span>
            </span>
            <a
              href={`tel:${settings.contactPhone}`}
              className="inline-flex items-center gap-1.5 hover:text-orange-400 transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-orange-400" />
              <span>{settings.contactPhone}</span>
            </a>
          </div>
          <div className="flex items-center gap-3">
            {scannedTable ? (
              <span className="inline-flex items-center gap-1.5 bg-orange-500/20 text-orange-300 border border-orange-500/40 px-2.5 py-0.5 rounded-full font-medium">
                <MapPin className="w-3 h-3" />
                QR Active: {scannedTable}
                <button
                  onClick={() => selectQrTable('')}
                  className="ml-1 hover:text-white"
                  title="Clear table lock"
                >
                  ×
                </button>
              </span>
            ) : (
              <span className="text-stone-400 hidden sm:inline">
                Dine-in • Takeaway • Home Delivery
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Nav */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-md shadow-orange-500/25">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display font-extrabold text-xl tracking-tight text-stone-900 block leading-none">
              CHAITU FOODS
            </span>
            <span className="text-[11px] font-medium text-orange-600 tracking-wider uppercase">
              Fresh & Fast Kitchen
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-orange-50 text-orange-600'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => navigate('/menu')}
            className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 px-3 py-2 rounded-lg hover:bg-stone-100 transition-colors"
          >
            <Search className="w-4 h-4" />
            <span>Search</span>
          </button>

          {customer ? (
            <div className="hidden md:flex items-center gap-2">
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-sm font-semibold transition-colors"
              >
                <User className="w-4 h-4 text-orange-600" />
                <span className="max-w-[110px] truncate">{customer.name}</span>
              </Link>
              <button
                onClick={logoutCustomer}
                className="text-xs font-semibold text-stone-500 hover:text-red-600 px-2 py-1"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-lg text-sm font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-2 rounded-lg text-sm font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-colors"
              >
                Sign Up
              </Link>
            </div>
          )}

          {/* Cart Button */}
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm shadow-sm shadow-orange-600/25 transition-all cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{totalItems}</span>
            {subtotal > 0 && (
              <span className="hidden sm:inline border-l border-orange-400/60 pl-2">
                {formatINR(subtotal)}
              </span>
            )}
          </button>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg text-stone-700 hover:bg-stone-100"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <MenuIcon className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-stone-200 bg-white px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-4 py-2.5 rounded-lg text-sm font-semibold ${
                  isActive ? 'bg-orange-50 text-orange-600' : 'text-stone-700 hover:bg-stone-50'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <Link
            to="/cart"
            onClick={() => setMobileOpen(false)}
            className="block px-4 py-2.5 rounded-lg text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            Shopping Cart ({totalItems})
          </Link>
          <div className="pt-2 border-t border-stone-100 flex items-center gap-2">
            {customer ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-4 py-2.5 rounded-lg bg-stone-100 text-stone-900 font-semibold text-sm"
                >
                  My Profile ({customer.name})
                </Link>
                <button
                  onClick={() => {
                    logoutCustomer();
                    setMobileOpen(false);
                  }}
                  className="px-4 py-2.5 rounded-lg bg-red-50 text-red-600 font-semibold text-sm"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-4 py-2.5 rounded-lg border border-stone-300 text-stone-800 font-semibold text-sm"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-4 py-2.5 rounded-lg bg-stone-900 text-white font-semibold text-sm"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

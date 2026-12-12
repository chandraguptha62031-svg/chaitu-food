import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Phone,
  Utensils,
  ShoppingBag,
  Truck,
  QrCode,
  ShieldCheck,
  Sparkles,
  Plus,
  Minus,
} from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const { items: cartItems, addItem, updateQuantity, scannedTable, setIsDrawerOpen } = useCart();
  const { settings } = useSettings();

  useEffect(() => {
    apiFetch('/api/menu', { tokenType: 'none' })
      .then((data) => setFeatured((data.items || []).slice(0, 6)))
      .catch(() => {});
  }, []);

  const getQty = (id) => cartItems.find((i) => i._id === id)?.quantity || 0;

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-stone-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(234,88,12,0.28),transparent_55%)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 relative z-10 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-300 text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Freshly Crafted Burgers, Snacks & Shakes • {settings.openingHours}</span>
            </div>

            {scannedTable && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-sm font-bold">
                <QrCode className="w-4 h-4 text-emerald-400" />
                <span>Seated at {scannedTable} — Your Dine-in table is auto-selected!</span>
              </div>
            )}

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
              Craving Bold Flavors?{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-300">
                Order from CHAITU FOODS
              </span>
            </h1>

            <p className="text-stone-300 text-base sm:text-lg max-w-2xl leading-relaxed">
              Flame-grilled cheeseburgers, fiery peri-peri crispy chicken, golden French fries, and
              handcrafted chilled shakes. Dine at your table, grab a quick takeaway, or get doorstep
              delivery.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-base shadow-lg shadow-orange-600/30 transition-all"
              >
                <span>Explore Full Menu</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-base transition-all"
              >
                <span>Track My Order</span>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-stone-800 max-w-lg">
              <div>
                <p className="text-xs text-stone-400 uppercase tracking-wider">Hours</p>
                <p className="font-semibold text-sm text-white mt-0.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-orange-400" />
                  9 AM – 10 PM
                </p>
              </div>
              <div>
                <p className="text-xs text-stone-400 uppercase tracking-wider">Order Line</p>
                <p className="font-semibold text-sm text-white mt-0.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-orange-400" />
                  {settings.contactPhone}
                </p>
              </div>
              <div>
                <p className="text-xs text-stone-400 uppercase tracking-wider">Menu Starts</p>
                <p className="font-semibold text-sm text-white mt-0.5">From ₹49</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
            <div className="space-y-3.5">
              <img
                src="/uploads/menu/cheeseburger.jpg"
                alt="Cheeseburger"
                className="w-full h-48 object-cover rounded-2xl shadow-2xl border border-white/10"
              />
              <img
                src="/uploads/menu/french-fries.jpg"
                alt="French Fries"
                className="w-full h-36 object-cover rounded-2xl shadow-2xl border border-white/10"
              />
            </div>
            <div className="space-y-3.5 pt-6">
              <img
                src="/uploads/menu/chicken-burgers.jpg"
                alt="Chicken Burgers"
                className="w-full h-36 object-cover rounded-2xl shadow-2xl border border-white/10"
              />
              <img
                src="/uploads/menu/milk-shake.jpg"
                alt="Milk Shake"
                className="w-full h-48 object-cover rounded-2xl shadow-2xl border border-white/10"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Dining Modes Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-8 relative z-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-5 shadow-lg shadow-stone-900/5 border border-stone-200/80 flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
              <Utensils className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-stone-900">Dine-In Table Ordering</h3>
              <p className="text-sm text-stone-500 mt-1">
                Scan your table QR or pick Table 01–10 at checkout. Order multiple rounds seamlessly.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-lg shadow-stone-900/5 border border-stone-200/80 flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-stone-900">Express Takeaway</h3>
              <p className="text-sm text-stone-500 mt-1">
                Skip the queue. Place your order online and pick it up piping hot from our counter.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-lg shadow-stone-900/5 border border-stone-200/80 flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-stone-900">Fast Home Delivery</h3>
              <p className="text-sm text-stone-500 mt-1">
                Pay via UPI QR, Razorpay, Cards, or Cash on Delivery and track live preparation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Menu Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-orange-600">
              Crowd Favorites
            </span>
            <h2 className="font-display text-3xl font-extrabold text-stone-900 mt-1">
              Signature Picks from Our Kitchen
            </h2>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-orange-600 hover:text-orange-700"
          >
            <span>View All 15 Items</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featured.map((item) => {
            const qty = getQty(item._id);
            return (
              <div
                key={item._id}
                className="group bg-white rounded-2xl border border-stone-200/90 overflow-hidden shadow-sm hover:shadow-xl transition-all flex flex-col"
              >
                <div className="relative h-52 overflow-hidden bg-stone-100">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {item.badge && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-stone-950/80 text-white text-xs font-semibold backdrop-blur-xs">
                      {item.badge}
                    </span>
                  )}
                  <span
                    className={`absolute top-3 right-3 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                      item.isVeg ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
                    }`}
                  >
                    {item.isVeg ? 'VEG' : 'NON-VEG'}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display font-bold text-lg text-stone-900">{item.name}</h3>
                    <span className="font-display font-extrabold text-lg text-orange-600 shrink-0">
                      {formatINR(item.price)}
                    </span>
                  </div>
                  <p className="text-sm text-stone-500 mt-2 line-clamp-2 flex-1">
                    {item.description}
                  </p>

                  <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-600">
                      {item.isAvailable ? '● Available Now' : 'Currently Sold Out'}
                    </span>

                    {qty === 0 ? (
                      <button
                        disabled={!item.isAvailable}
                        onClick={() => {
                          addItem(item, 1);
                          setIsDrawerOpen(true);
                        }}
                        className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-stone-300 text-white text-sm font-bold transition-colors cursor-pointer"
                      >
                        Add to Cart
                      </button>
                    ) : (
                      <div className="inline-flex items-center rounded-xl border border-orange-200 bg-orange-50">
                        <button
                          onClick={() => updateQuantity(item._id, qty - 1)}
                          className="p-2 text-orange-700 hover:bg-orange-100 rounded-l-xl"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="px-3 text-sm font-bold text-orange-900">{qty}</span>
                        <button
                          onClick={() => updateQuantity(item._id, qty + 1)}
                          className="p-2 text-orange-700 hover:bg-orange-100 rounded-r-xl"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Trusted Payments Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
        <div className="rounded-3xl bg-gradient-to-r from-orange-600 to-amber-600 p-8 sm:p-10 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-orange-600/20">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest bg-white/15 px-3 py-1 rounded-full">
              <ShieldCheck className="w-4 h-4" />
              <span>100% Verified Payments</span>
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-extrabold">
              Pay Effortlessly with UPI QR, Razorpay, Cards or COD
            </h3>
            <p className="text-orange-100 text-sm sm:text-base max-w-xl">
              Every digital payment is verified through Razorpay or restaurant UPI reconciliation,
              with live payment confirmation on your order receipt.
            </p>
          </div>
          <Link
            to="/menu"
            className="shrink-0 px-6 py-3.5 rounded-xl bg-white text-orange-700 font-extrabold text-sm hover:bg-orange-50 shadow-md transition-colors"
          >
            Start Ordering Now
          </Link>
        </div>
      </section>
    </div>
  );
}

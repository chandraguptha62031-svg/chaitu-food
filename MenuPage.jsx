import React, { useEffect, useMemo, useState } from 'react';
import { Search, Plus, Minus, ShoppingBag, QrCode, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiFetch, formatINR } from '../lib/api';
import { useCart } from '../context/CartContext';

const CATEGORIES = [
  'All',
  'Burgers & Sandwiches',
  'Crispy & Snacks',
  'Salads & Starters',
  'Beverages & Shakes',
];

export default function MenuPage() {
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  const {
    items: cartItems,
    addItem,
    updateQuantity,
    totalItems,
    subtotal,
    scannedTable,
    selectQrTable,
    setIsDrawerOpen,
  } = useCart();

  useEffect(() => {
    setLoading(true);
    apiFetch('/api/menu?includeUnavailable=true', { tokenType: 'none' })
      .then((data) => setMenuItems(data.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (vegOnly && !item.isVeg) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [menuItems, selectedCategory, searchQuery, vegOnly]);

  const getQty = (id) => cartItems.find((i) => i._id === id)?.quantity || 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Table QR Active Banner */}
      {scannedTable && (
        <div className="mb-6 rounded-2xl bg-orange-50 border border-orange-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-stone-900 text-sm">
                QR Table Connected: <span className="text-orange-600">{scannedTable}</span>
              </p>
              <p className="text-xs text-stone-600">
                Your order will automatically be linked to {scannedTable} at checkout.
              </p>
            </div>
          </div>
          <button
            onClick={() => selectQrTable('')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 hover:text-stone-900 px-3 py-1.5 rounded-lg bg-white border border-stone-200"
          >
            <X className="w-3.5 h-3.5" />
            Clear Table
          </button>
        </div>
      )}

      {/* Header & Search */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-orange-600">
            CHAITU FOODS MENU
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-stone-900 mt-1">
            Freshly Prepared Food & Drinks
          </h1>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative min-w-[260px]">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search burgers, fries, shakes..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <button
            onClick={() => setVegOnly(!vegOnly)}
            className={`px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
              vegOnly
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white border-stone-300 text-stone-700 hover:bg-stone-50'
            }`}
          >
            {vegOnly ? '✓ Veg Only' : 'Veg Only'}
          </button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-7">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === cat
                ? 'bg-stone-900 text-white shadow-sm'
                : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 rounded-2xl bg-stone-200/70 animate-pulse" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-stone-200">
          <p className="font-bold text-stone-800 text-lg">No matching dishes found</p>
          <p className="text-sm text-stone-500 mt-1">Try clearing your search or category filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const qty = getQty(item._id);
            return (
              <div
                key={item._id}
                className={`bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm hover:shadow-lg transition-all flex flex-col ${
                  !item.isAvailable ? 'opacity-75' : ''
                }`}
              >
                <div className="relative h-52 bg-stone-100 overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  {item.badge && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-stone-950/80 text-white text-xs font-semibold">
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
                  {!item.isAvailable && (
                    <div className="absolute inset-0 bg-stone-950/55 flex items-center justify-center">
                      <span className="px-4 py-1.5 rounded-full bg-red-600 text-white font-bold text-xs tracking-wider uppercase">
                        Unavailable
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                        {item.category}
                      </p>
                      <h3 className="font-display font-bold text-lg text-stone-900 mt-0.5">
                        {item.name}
                      </h3>
                    </div>
                    <span className="font-display font-extrabold text-xl text-orange-600 shrink-0">
                      {formatINR(item.price)}
                    </span>
                  </div>

                  <p className="text-sm text-stone-500 mt-2 flex-1 leading-relaxed">
                    {item.description}
                  </p>

                  <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
                    <span
                      className={`text-xs font-bold ${
                        item.isAvailable ? 'text-emerald-600' : 'text-red-500'
                      }`}
                    >
                      {item.isAvailable ? '● In Stock' : '● Sold Out'}
                    </span>

                    {qty === 0 ? (
                      <button
                        disabled={!item.isAvailable}
                        onClick={() => addItem(item, 1)}
                        className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-stone-300 disabled:cursor-not-allowed text-white font-bold text-sm transition-colors cursor-pointer"
                      >
                        Add to Cart
                      </button>
                    ) : (
                      <div className="inline-flex items-center rounded-xl border border-orange-300 bg-orange-50">
                        <button
                          onClick={() => updateQuantity(item._id, qty - 1)}
                          className="p-2 text-orange-700 hover:bg-orange-100 rounded-l-xl cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="px-3.5 text-sm font-extrabold text-orange-950">{qty}</span>
                        <button
                          onClick={() => updateQuantity(item._id, qty + 1)}
                          className="p-2 text-orange-700 hover:bg-orange-100 rounded-r-xl cursor-pointer"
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
      )}

      {/* Floating Bottom Cart Bar */}
      {totalItems > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-xl bg-stone-950 text-white rounded-2xl p-3.5 shadow-2xl border border-stone-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold">
                {totalItems} {totalItems === 1 ? 'item' : 'items'} in cart
              </p>
              <p className="text-xs text-stone-400">Total: {formatINR(subtotal)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-semibold"
            >
              View Cart
            </button>
            <Link
              to="/checkout"
              className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-bold"
            >
              Checkout →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

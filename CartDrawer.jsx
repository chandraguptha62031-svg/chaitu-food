import React from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatINR } from '../lib/api';

export default function CartDrawer() {
  const {
    items,
    subtotal,
    totalItems,
    isDrawerOpen,
    setIsDrawerOpen,
    updateQuantity,
    removeItem,
    scannedTable,
  } = useCart();
  const navigate = useNavigate();

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print">
      <div
        className="fixed inset-0 bg-stone-950/50 backdrop-blur-xs"
        onClick={() => setIsDrawerOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-orange-600" />
            <h2 className="font-display font-bold text-lg text-stone-900">
              Your Order ({totalItems})
            </h2>
          </div>
          <button
            onClick={() => setIsDrawerOpen(false)}
            className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {scannedTable && (
          <div className="px-5 py-2.5 bg-orange-50 border-b border-orange-100 text-xs font-semibold text-orange-800">
            Table QR Detected: Ordering for {scannedTable}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 rounded-2xl bg-stone-100 mx-auto flex items-center justify-center text-stone-400 mb-3">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <p className="font-semibold text-stone-700">Your cart is empty</p>
              <p className="text-sm text-stone-500 mt-1">
                Explore our burgers, crispy snacks, and chilled drinks to start ordering.
              </p>
              <button
                onClick={() => {
                  setIsDrawerOpen(false);
                  navigate('/menu');
                }}
                className="mt-5 px-5 py-2.5 rounded-xl bg-orange-600 text-white font-semibold text-sm hover:bg-orange-700"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item._id}
                className="flex gap-3 p-3 rounded-xl border border-stone-200 bg-stone-50/50"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-18 h-18 rounded-lg object-cover bg-stone-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-semibold text-stone-900 text-sm truncate">{item.name}</h4>
                    <button
                      onClick={() => removeItem(item._id)}
                      className="text-stone-400 hover:text-red-600 p-0.5"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">{formatINR(item.price)} each</p>
                  <div className="flex items-center justify-between mt-2.5">
                    <div className="inline-flex items-center rounded-lg border border-stone-300 bg-white">
                      <button
                        onClick={() => updateQuantity(item._id, item.quantity - 1)}
                        className="p-1.5 text-stone-600 hover:text-orange-600"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-sm font-bold text-stone-900">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item._id, item.quantity + 1)}
                        className="p-1.5 text-stone-600 hover:text-orange-600"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-bold text-stone-900 text-sm">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 border-t border-stone-200 bg-stone-50 space-y-3">
            <div className="flex items-center justify-between text-base font-bold text-stone-900">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            <p className="text-xs text-stone-500">
              Select Dine-in table, Takeaway, or Home Delivery on the checkout screen.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  setIsDrawerOpen(false);
                  navigate('/cart');
                }}
                className="px-4 py-3 rounded-xl border border-stone-300 bg-white text-stone-800 font-semibold text-sm hover:bg-stone-100"
              >
                View Cart
              </button>
              <button
                onClick={() => {
                  setIsDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="px-4 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 shadow-md shadow-orange-600/20"
              >
                <span>Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

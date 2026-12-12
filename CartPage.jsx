import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, Minus, Trash2, ShoppingBag, ArrowRight, Utensils } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatINR } from '../lib/api';

export default function CartPage() {
  const { items, subtotal, totalItems, updateQuantity, removeItem, clearCart } = useCart();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-stone-900">Shopping Cart</h1>
          <p className="text-sm text-stone-500 mt-1">
            Review your selected items before selecting your table or delivery option.
          </p>
        </div>
        {items.length > 0 && (
          <button
            onClick={clearCart}
            className="text-xs font-semibold text-red-600 hover:text-red-700 px-3 py-2 rounded-lg hover:bg-red-50"
          >
            Clear Cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-orange-50 text-orange-600 mx-auto flex items-center justify-center mb-4">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="font-display text-xl font-bold text-stone-900">Your cart is empty</h2>
          <p className="text-sm text-stone-500 mt-1 max-w-md mx-auto">
            Browse our delicious burgers, snacks, salads, and refreshing drinks to start an order.
          </p>
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 mt-6 px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm"
          >
            <Utensils className="w-4 h-4" />
            <span>Browse Food Menu</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={item._id}
                className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center gap-4 shadow-xs"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-22 h-22 rounded-xl object-cover bg-stone-100 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-stone-400 uppercase">{item.category}</p>
                  <h3 className="font-display font-bold text-lg text-stone-900 truncate">
                    {item.name}
                  </h3>
                  <p className="text-sm font-semibold text-orange-600 mt-0.5">
                    {formatINR(item.price)}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className="inline-flex items-center rounded-xl border border-stone-300 bg-stone-50">
                    <button
                      onClick={() => updateQuantity(item._id, item.quantity - 1)}
                      className="p-2 text-stone-700 hover:text-orange-600"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-3 text-sm font-bold text-stone-900">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      className="p-2 text-stone-700 hover:text-orange-600"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-stone-900">
                      {formatINR(item.price * item.quantity)}
                    </span>
                    <button
                      onClick={() => removeItem(item._id)}
                      className="text-stone-400 hover:text-red-600"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-stone-200 p-6 shadow-sm sticky top-24">
            <h2 className="font-display font-bold text-xl text-stone-900 mb-4">Order Summary</h2>
            <div className="space-y-2.5 text-sm border-b border-stone-100 pb-4">
              <div className="flex justify-between text-stone-600">
                <span>Items ({totalItems})</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Taxes & Packaging</span>
                <span className="text-emerald-600 font-semibold">Included</span>
              </div>
            </div>
            <div className="flex justify-between items-center py-4 font-display font-extrabold text-xl text-stone-900">
              <span>Total</span>
              <span className="text-orange-600">{formatINR(subtotal)}</span>
            </div>
            <Link
              to="/checkout"
              className="w-full py-3.5 px-5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-orange-600/20"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/menu"
              className="w-full mt-2.5 py-2.5 px-5 rounded-xl border border-stone-200 text-stone-700 font-semibold text-sm inline-flex items-center justify-center hover:bg-stone-50"
            >
              Add More Items
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { User, Save, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatINR, formatDateTime } from '../lib/api';
import PaymentStatusBadge from '../components/PaymentStatusBadge';

export default function ProfilePage() {
  const { customer, loadingCustomer, updateCustomerProfile, logoutCustomer } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', defaultAddress: '' });
  const [orders, setOrders] = useState([]);
  const [savedMsg, setSavedMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (customer) {
      setForm({
        name: customer.name || '',
        email: customer.email || '',
        defaultAddress: customer.defaultAddress || '',
      });
      apiFetch('/api/orders/my', { tokenType: 'customer' })
        .then((d) => setOrders(d.orders || []))
        .catch(() => {});
    }
  }, [customer]);

  if (loadingCustomer) {
    return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-stone-500">Loading profile...</div>;
  }

  if (!customer) {
    return <Navigate to="/login" replace />;
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await updateCustomerProfile(form);
      setSavedMsg('Profile updated successfully.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-5 bg-white rounded-3xl border border-stone-200 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-extrabold text-stone-900">
                {customer.name}
              </h1>
              <p className="text-xs text-stone-500">+91 {customer.mobile}</p>
            </div>
          </div>
          <button
            onClick={logoutCustomer}
            className="text-xs font-semibold text-red-600 hover:underline"
          >
            Logout
          </button>
        </div>

        {savedMsg && (
          <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{savedMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-600 mb-1">Email Address</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-600 mb-1">
              Saved Delivery Address
            </label>
            <textarea
              rows={3}
              value={form.defaultAddress}
              onChange={(e) => setForm({ ...form, defaultAddress: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <h2 className="font-display text-2xl font-extrabold text-stone-900">Your Order History</h2>
        {orders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center">
            <p className="font-semibold text-stone-700">No orders placed yet</p>
            <Link
              to="/menu"
              className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-orange-600 text-white font-bold text-sm"
            >
              Order Now
            </Link>
          </div>
        ) : (
          orders.map((order) => (
            <div
              key={order._id}
              className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-display font-extrabold text-lg text-stone-900">
                    {order.orderCode}
                  </span>
                  <span className="ml-2 px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold">
                    {order.orderStatus}
                  </span>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {formatDateTime(order.createdAt)} • {order.orderType.replace('_', ' ')}
                    {order.tableNumber ? ` (${order.tableNumber})` : ''}
                  </p>
                </div>
                <span className="font-display font-extrabold text-xl text-orange-600">
                  {formatINR(order.totalAmount)}
                </span>
              </div>

              <div className="text-xs text-stone-600 space-y-1">
                {order.items.map((item, idx) => (
                  <p key={idx}>
                    {item.name} × {item.quantity} – {formatINR(item.lineTotal)}
                  </p>
                ))}
              </div>

              <PaymentStatusBadge order={order} />

              <div className="pt-1 flex justify-end">
                <Link
                  to={`/track/${encodeURIComponent(order.orderCode)}?mobile=${encodeURIComponent(
                    order.customerMobile
                  )}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:underline"
                >
                  <span>Live Track Order</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

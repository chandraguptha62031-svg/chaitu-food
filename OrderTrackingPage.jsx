import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  Search,
  CheckCircle2,
  ChefHat,
  BellRing,
  PackageCheck,
  Clock,
  XCircle,
  Send,
} from 'lucide-react';
import { apiFetch, formatINR, formatDateTime } from '../lib/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import PaymentStatusBadge from '../components/PaymentStatusBadge';

const STEPS = [
  { key: 'NEW', label: 'Order Placed', icon: Clock },
  { key: 'ACCEPTED', label: 'Accepted', icon: CheckCircle2 },
  { key: 'PREPARING', label: 'Preparing', icon: ChefHat },
  { key: 'READY', label: 'Order Ready', icon: BellRing },
  { key: 'COMPLETED', label: 'Completed', icon: PackageCheck },
];

export default function OrderTrackingPage() {
  const { orderCode: paramCode } = useParams();
  const [searchParams] = useSearchParams();
  const { recentOrders } = useCart();
  const { customer } = useAuth();
  const { settings } = useSettings();

  const [codeInput, setCodeInput] = useState(paramCode ? decodeURIComponent(paramCode) : '');
  const [mobileInput, setMobileInput] = useState(
    searchParams.get('mobile') || customer?.mobile || ''
  );
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [upiRefInput, setUpiRefInput] = useState('');
  const [upiMessage, setUpiMessage] = useState('');

  const lookupOrder = useCallback(
    async (targetCode, targetMobile) => {
      if (!targetCode) return;
      setLoading(true);
      setError('');
      try {
        const cleanCode = targetCode.trim().toUpperCase().startsWith('#')
          ? targetCode.trim().toUpperCase()
          : `#${targetCode.trim().toUpperCase()}`;
        const qs = targetMobile ? `?mobile=${encodeURIComponent(targetMobile.trim())}` : '';
        const data = await apiFetch(
          `/api/orders/track/${encodeURIComponent(cleanCode)}${qs}`,
          { tokenType: customer ? 'customer' : 'none' }
        );
        setOrder(data.order);
      } catch (err) {
        setOrder(null);
        setError(err.message || 'Could not find order.');
      } finally {
        setLoading(false);
      }
    },
    [customer]
  );

  useEffect(() => {
    if (paramCode) {
      const decoded = decodeURIComponent(paramCode);
      setCodeInput(decoded);
      lookupOrder(decoded, searchParams.get('mobile') || customer?.mobile || '');
    }
  }, [paramCode, searchParams, customer, lookupOrder]);

  useEffect(() => {
    if (!order?.orderCode) return;
    const socket = io('/', { path: '/socket.io', transports: ['websocket', 'polling'] });
    socket.emit('track:join', order.orderCode);
    socket.on('order:updated', (payload) => {
      if (payload?.order?.orderCode === order.orderCode) {
        setOrder(payload.order);
      }
    });
    return () => {
      socket.emit('track:leave', order.orderCode);
      socket.disconnect();
    };
  }, [order?.orderCode]);

  async function handleSubmitUpi(e) {
    e.preventDefault();
    setUpiMessage('');
    try {
      const data = await apiFetch(
        `/api/orders/${encodeURIComponent(order.orderCode)}/submit-upi`,
        {
          method: 'POST',
          body: { upiReference: upiRefInput },
          tokenType: 'none',
        }
      );
      setOrder(data.order);
      setUpiMessage('UPI Reference submitted! Awaiting verification from Chaitu Foods.');
      setUpiRefInput('');
    } catch (err) {
      setUpiMessage(err.message);
    }
  }

  const isRejectedOrCancelled =
    order && (order.orderStatus === 'REJECTED' || order.orderStatus === 'CANCELLED');
  const currentStepIdx = order ? STEPS.findIndex((s) => s.key === order.orderStatus) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="text-center">
        <span className="text-xs font-bold uppercase tracking-widest text-orange-600">
          Real-Time Kitchen Status
        </span>
        <h1 className="font-display text-3xl font-extrabold text-stone-900 mt-1">
          Track Your Order
        </h1>
      </div>

      {/* Search Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookupOrder(codeInput, mobileInput);
        }}
        className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-bold text-stone-600 mb-1">Order ID</label>
          <input
            type="text"
            required
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="e.g. #CF001"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-xs font-bold text-stone-600 mb-1">
            Customer Mobile Number
          </label>
          <input
            type="tel"
            value={mobileInput}
            onChange={(e) => setMobileInput(e.target.value)}
            placeholder="9876543210"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <div className="sm:col-span-2 flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>Track</span>
          </button>
        </div>
      </form>

      {/* Quick Recent Orders */}
      {recentOrders.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-stone-500">Recent Orders:</span>
          {recentOrders.map((r) => (
            <button
              key={r.orderCode}
              onClick={() => {
                setCodeInput(r.orderCode);
                setMobileInput(r.customerMobile);
                lookupOrder(r.orderCode, r.customerMobile);
              }}
              className="px-3 py-1.5 rounded-full bg-white border border-stone-200 hover:border-orange-500 text-xs font-bold text-stone-800 cursor-pointer"
            >
              {r.orderCode} • {formatINR(r.totalAmount)}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 font-medium">
          {error}
        </div>
      )}

      {order && (
        <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-5">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-2xl font-extrabold text-stone-900">
                  Order {order.orderCode}
                </h2>
                <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-bold">
                  {order.orderType.replace('_', ' ')}
                  {order.tableNumber ? ` • ${order.tableNumber}` : ''}
                </span>
              </div>
              <p className="text-xs text-stone-500 mt-1">
                Placed on {formatDateTime(order.createdAt)} • {order.customerName} (
                {order.customerMobile})
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-stone-500 uppercase font-semibold">Total Amount</p>
              <p className="font-display text-2xl font-extrabold text-orange-600">
                {formatINR(order.totalAmount)}
              </p>
            </div>
          </div>

          {/* Live Stepper */}
          {isRejectedOrCancelled ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 flex items-center gap-3 text-red-900">
              <XCircle className="w-7 h-7 text-red-600 shrink-0" />
              <div>
                <p className="font-display font-bold text-lg">Order {order.orderStatus}</p>
                <p className="text-sm text-red-700">
                  Please contact Chaitu Foods at {settings.contactPhone} if you need assistance.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {STEPS.map((step, idx) => {
                const Icon = step.icon;
                const completed = idx <= currentStepIdx;
                const active = idx === currentStepIdx;
                return (
                  <div
                    key={step.key}
                    className={`rounded-2xl p-3.5 border text-center transition-all ${
                      active
                        ? 'border-orange-500 bg-orange-50 ring-2 ring-orange-500/20'
                        : completed
                        ? 'border-emerald-200 bg-emerald-50/70'
                        : 'border-stone-200 bg-stone-50/50 opacity-60'
                    }`}
                  >
                    <Icon
                      className={`w-6 h-6 mx-auto mb-1.5 ${
                        active
                          ? 'text-orange-600'
                          : completed
                          ? 'text-emerald-600'
                          : 'text-stone-400'
                      }`}
                    />
                    <p className="text-xs font-bold text-stone-900">{step.label}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Payment Confirmation Display */}
          <PaymentStatusBadge order={order} detailed />

          {/* Pending UPI QR submission helper */}
          {order.paymentMethod === 'UPI_QR' && order.paymentStatus !== 'PAID' && (
            <div className="rounded-2xl border border-orange-200 bg-orange-50/50 p-5 grid sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-4 text-center bg-white p-3 rounded-xl border border-stone-200">
                <img
                  src={settings.paymentQrImage}
                  alt="UPI QR"
                  className="w-36 h-36 mx-auto object-contain"
                />
                <p className="text-xs font-bold mt-1">{formatINR(order.totalAmount)}</p>
              </div>
              <form onSubmit={handleSubmitUpi} className="sm:col-span-8 space-y-2.5">
                <p className="text-sm font-bold text-stone-900">
                  Already paid via UPI QR? Submit your UTR / Transaction ID:
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={upiRefInput}
                    onChange={(e) => setUpiRefInput(e.target.value)}
                    placeholder="12-digit UTR / Ref ID"
                    className="flex-1 px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-sm font-mono"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-orange-600 text-white font-bold text-sm inline-flex items-center gap-1.5"
                  >
                    <Send className="w-4 h-4" />
                    Submit
                  </button>
                </div>
                {upiMessage && <p className="text-xs font-semibold text-orange-800">{upiMessage}</p>}
              </form>
            </div>
          )}

          {/* Ordered Items */}
          <div>
            <h3 className="font-display font-bold text-base text-stone-900 mb-3">Selected Food</h3>
            <div className="rounded-2xl border border-stone-200 divide-y divide-stone-100">
              {order.items.map((item, i) => (
                <div key={i} className="p-3.5 flex items-center justify-between text-sm">
                  <span className="font-semibold text-stone-800">
                    {item.name} × {item.quantity}
                  </span>
                  <span className="font-bold text-stone-900">{formatINR(item.lineTotal)}</span>
                </div>
              ))}
            </div>
            {order.specialInstructions && (
              <p className="mt-3 text-xs text-stone-600 bg-stone-50 p-3 rounded-xl border border-stone-200">
                <strong>Special Instructions:</strong> {order.specialInstructions}
              </p>
            )}
            {order.deliveryAddress && (
              <p className="mt-2 text-xs text-stone-600 bg-stone-50 p-3 rounded-xl border border-stone-200">
                <strong>Delivery Address:</strong> {order.deliveryAddress}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

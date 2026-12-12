import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  Utensils,
  ShoppingBag,
  Truck,
  QrCode,
  CreditCard,
  Banknote,
  Smartphone,
  ShieldCheck,
  AlertCircle,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';

export default function CheckoutPage() {
  const { items, subtotal, clearCart, scannedTable, recordRecentOrder } = useCart();
  const { customer } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const [tables, setTables] = useState([]);
  const [orderType, setOrderType] = useState('DINE_IN');
  const [selectedTable, setSelectedTable] = useState(scannedTable || '');
  const [customerName, setCustomerName] = useState(customer?.name || '');
  const [customerMobile, setCustomerMobile] = useState(customer?.mobile || '');
  const [deliveryAddress, setDeliveryAddress] = useState(customer?.defaultAddress || '');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI_QR');
  const [upiReference, setUpiReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const idempotencyKeyRef = useRef(`ORD-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);

  useEffect(() => {
    if (customer) {
      setCustomerName((prev) => prev || customer.name || '');
      setCustomerMobile((prev) => prev || customer.mobile || '');
      setDeliveryAddress((prev) => prev || customer.defaultAddress || '');
    }
  }, [customer]);

  useEffect(() => {
    if (scannedTable) {
      setOrderType('DINE_IN');
      setSelectedTable(scannedTable);
    }
  }, [scannedTable]);

  const fetchTables = async () => {
    try {
      const data = await apiFetch('/api/tables', { tokenType: 'none' });
      setTables(data.tables || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchTables();
    const socket = io('/', { path: '/socket.io', transports: ['websocket', 'polling'] });
    socket.on('table:updated', fetchTables);
    return () => socket.disconnect();
  }, []);

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-stone-900">Your cart is empty</h1>
        <p className="text-stone-500 text-sm mt-2">
          Add some food items from our menu before checking out.
        </p>
        <Link
          to="/menu"
          className="inline-block mt-6 px-6 py-3 rounded-xl bg-orange-600 text-white font-bold text-sm"
        >
          Go to Menu
        </Link>
      </div>
    );
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    setError('');

    if (orderType === 'DINE_IN') {
      if (!selectedTable) {
        setError('Please select a table number for Dine-in orders.');
        return;
      }
      const chosen = tables.find((t) => t.tableNumber === selectedTable);
      if (chosen && chosen.status === 'DISABLED') {
        setError(`${chosen.displayName} is currently disabled. Please choose another table.`);
        return;
      }
    }

    if (orderType === 'DELIVERY' && deliveryAddress.trim().length < 8) {
      setError('Please enter your complete delivery address.');
      return;
    }

    if ((paymentMethod === 'RAZORPAY' || paymentMethod === 'CARD') && !settings.razorpayConfigured) {
      setError(
        'Razorpay / Card gateway requires RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env. Please choose UPI QR or Cash on Delivery.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerName: customerName.trim(),
        customerMobile: customerMobile.trim(),
        orderType,
        tableNumber: orderType === 'DINE_IN' ? selectedTable : null,
        deliveryAddress: orderType === 'DELIVERY' ? deliveryAddress.trim() : '',
        specialInstructions: specialInstructions.trim(),
        paymentMethod,
        upiReference: paymentMethod === 'UPI_QR' ? upiReference.trim() : '',
        idempotencyKey: idempotencyKeyRef.current,
        items: items.map((i) => ({ menuItemId: i._id, quantity: i.quantity })),
      };

      const data = await apiFetch('/api/orders', {
        method: 'POST',
        body: payload,
        tokenType: customer ? 'customer' : 'none',
      });

      const createdOrder = data.order;

      // If Razorpay / Card payment, open Razorpay Checkout Modal and verify signature on server
      if ((paymentMethod === 'RAZORPAY' || paymentMethod === 'CARD') && data.razorpayOrder) {
        if (!window.Razorpay) {
          throw new Error('Razorpay SDK failed to load. Please refresh or use UPI QR.');
        }

        await new Promise((resolve, reject) => {
          const rz = new window.Razorpay({
            key: data.razorpayOrder.keyId,
            amount: data.razorpayOrder.amount,
            currency: data.razorpayOrder.currency,
            name: settings.restaurantName,
            description: `Order ${createdOrder.orderCode}`,
            order_id: data.razorpayOrder.id,
            prefill: {
              name: createdOrder.customerName,
              contact: createdOrder.customerMobile,
            },
            theme: { color: '#ea580c' },
            handler: async (response) => {
              try {
                await apiFetch(
                  `/api/orders/${encodeURIComponent(createdOrder.orderCode)}/verify-razorpay`,
                  {
                    method: 'POST',
                    body: response,
                    tokenType: 'none',
                  }
                );
                resolve();
              } catch (verifyErr) {
                reject(verifyErr);
              }
            },
            modal: {
              ondismiss: () => {
                resolve(); // Order created as PAYMENT PENDING
              },
            },
          });
          rz.open();
        });
      }

      recordRecentOrder(createdOrder);
      clearCart();
      // Fresh idempotency key for next order
      idempotencyKeyRef.current = `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      navigate(
        `/track/${encodeURIComponent(createdOrder.orderCode)}?mobile=${encodeURIComponent(
          createdOrder.customerMobile
        )}`
      );
    } catch (err) {
      setError(err.message || 'Could not place your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-widest text-orange-600">
          Secure Checkout
        </span>
        <h1 className="font-display text-3xl font-extrabold text-stone-900 mt-1">
          Complete Your Order
        </h1>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 flex items-start gap-3 text-red-800 text-sm">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Order Type */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs">
            <h2 className="font-display font-bold text-lg text-stone-900 mb-4">
              1. Select Dining Option
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'DINE_IN', label: 'Dine-in', desc: 'Select Table Number', icon: Utensils },
                { id: 'TAKEAWAY', label: 'Takeaway', desc: 'Counter Pickup', icon: ShoppingBag },
                { id: 'DELIVERY', label: 'Home Delivery', desc: 'Doorstep Delivery', icon: Truck },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = orderType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOrderType(opt.id)}
                    className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-orange-600 bg-orange-50/70'
                        : 'border-stone-200 hover:border-stone-300 bg-white'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 mb-2 ${active ? 'text-orange-600' : 'text-stone-500'}`}
                    />
                    <p className="font-bold text-sm text-stone-900">{opt.label}</p>
                    <p className="text-xs text-stone-500 mt-0.5">{opt.desc}</p>
                  </button>
                );
              })}
            </div>

            {/* Table Selector when Dine-in */}
            {orderType === 'DINE_IN' && (
              <div className="mt-6 pt-5 border-t border-stone-100">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <label className="text-sm font-bold text-stone-800">
                    Choose Your Table Number *
                  </label>
                  {scannedTable && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                      <QrCode className="w-3.5 h-3.5" />
                      QR Selected: {scannedTable}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {tables.map((t) => {
                    const isDisabled = t.status === 'DISABLED';
                    const isOccupied = t.status === 'OCCUPIED';
                    const isSelected = selectedTable === t.tableNumber;

                    return (
                      <button
                        key={t._id}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => setSelectedTable(t.tableNumber)}
                        className={`p-3 rounded-xl border text-center transition-all relative ${
                          isDisabled
                            ? 'bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed opacity-65'
                            : isSelected
                            ? 'bg-orange-600 border-orange-600 text-white shadow-md shadow-orange-600/20 cursor-pointer'
                            : isOccupied
                            ? 'bg-amber-50 border-amber-300 text-amber-900 hover:border-amber-500 cursor-pointer'
                            : 'bg-white border-stone-200 text-stone-800 hover:border-orange-400 cursor-pointer'
                        }`}
                      >
                        <p className="font-display font-bold text-sm">{t.displayName}</p>
                        <p
                          className={`text-[10px] font-semibold mt-0.5 uppercase tracking-wide ${
                            isSelected
                              ? 'text-orange-100'
                              : isDisabled
                              ? 'text-stone-400'
                              : isOccupied
                              ? 'text-amber-700'
                              : 'text-emerald-600'
                          }`}
                        >
                          {isDisabled
                            ? 'Disabled'
                            : isOccupied
                            ? 'In Session'
                            : 'Available'}
                        </p>
                        {isDisabled && (
                          <Lock className="w-3 h-3 absolute top-2 right-2 text-stone-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-stone-500 mt-2.5">
                  Disabled tables cannot be selected. Selecting an &ldquo;In Session&rdquo; table adds
                  these items to that table&apos;s ongoing session.
                </p>
              </div>
            )}

            {/* Delivery Address when Home Delivery */}
            {orderType === 'DELIVERY' && (
              <div className="mt-5 pt-5 border-t border-stone-100">
                <label className="block text-sm font-bold text-stone-800 mb-1.5">
                  Delivery Address *
                </label>
                <textarea
                  rows={3}
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House/Flat No, Street, Landmark, Area..."
                  className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            )}
          </div>

          {/* 2. Customer Details */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-stone-900">
                2. Customer Details
              </h2>
              {!customer && (
                <Link to="/login" className="text-xs font-bold text-orange-600 hover:underline">
                  Have an account? Login
                </Link>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Rahul Kumar"
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  pattern="[6-9][0-9]{9}"
                  title="Enter a valid 10-digit Indian mobile number"
                  value={customerMobile}
                  onChange={(e) => setCustomerMobile(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                Special Instructions (Optional)
              </label>
              <input
                type="text"
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="e.g., Less spicy, extra cheese, no ice in iced tea..."
                className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          {/* 3. Payment Method */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-4">
            <h2 className="font-display font-bold text-lg text-stone-900">
              3. Payment Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  id: 'UPI_QR',
                  label: 'UPI QR Scan',
                  desc: 'PhonePe, GPay, Paytm, FamPay',
                  icon: QrCode,
                },
                {
                  id: 'RAZORPAY',
                  label: 'Razorpay',
                  desc: settings.razorpayConfigured ? 'Instant UPI / Netbanking' : 'Requires Gateway Keys',
                  icon: Smartphone,
                },
                {
                  id: 'CARD',
                  label: 'Debit / Credit Card',
                  desc: settings.razorpayConfigured ? 'Visa, Mastercard, RuPay' : 'Requires Gateway Keys',
                  icon: CreditCard,
                },
                {
                  id: 'COD',
                  label: 'Cash on Delivery',
                  desc: 'Pay cash at table / delivery',
                  icon: Banknote,
                },
              ].map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`p-4 rounded-xl border-2 text-left transition-all flex items-start gap-3 cursor-pointer ${
                      active
                        ? 'border-orange-600 bg-orange-50/70'
                        : 'border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <Icon className={`w-5 h-5 mt-0.5 ${active ? 'text-orange-600' : 'text-stone-500'}`} />
                    <div>
                      <p className="font-bold text-sm text-stone-900">{m.label}</p>
                      <p className="text-xs text-stone-500 mt-0.5">{m.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* UPI QR Details Panel */}
            {paymentMethod === 'UPI_QR' && (
              <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50/50 p-5 grid sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-5 bg-white p-3 rounded-xl border border-stone-200 text-center">
                  <img
                    src={settings.paymentQrImage}
                    alt="Chaitu Foods Payment QR"
                    className="w-44 h-44 mx-auto object-contain rounded-lg"
                  />
                  <p className="text-xs font-bold text-stone-800 mt-2">
                    Pay Exact Amount: <span className="text-orange-600">{formatINR(subtotal)}</span>
                  </p>
                  <p className="text-[11px] text-stone-500 font-mono mt-0.5">{settings.upiId}</p>
                </div>
                <div className="sm:col-span-7 space-y-3">
                  <h3 className="font-bold text-stone-900 text-sm">
                    Scan & Pay {formatINR(subtotal)} via UPI
                  </h3>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {settings.paymentInstructions}
                  </p>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      UPI UTR / Transaction Reference ID
                    </label>
                    <input
                      type="text"
                      value={upiReference}
                      onChange={(e) => setUpiReference(e.target.value)}
                      placeholder="Enter 12-digit UTR (e.g. 432198765432)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <p className="text-[11px] text-stone-500 mt-1">
                      Your order stays <strong>PAYMENT PENDING</strong> until our cashier verifies
                      the transaction.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {(paymentMethod === 'RAZORPAY' || paymentMethod === 'CARD') &&
              !settings.razorpayConfigured && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  <strong>Razorpay Gateway Notice:</strong> Test/live Razorpay API keys are not set
                  in <code>backend/.env</code> yet. Configure <code>RAZORPAY_KEY_ID</code> and{' '}
                  <code>RAZORPAY_KEY_SECRET</code> to process live gateway payments, or select{' '}
                  <strong>UPI QR Scan</strong> / <strong>Cash on Delivery</strong>.
                </div>
              )}

            {paymentMethod === 'COD' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                Your order will be marked <strong>CASH ON DELIVERY – NOT YET PAID</strong> until cash
                is collected by our staff.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Order Summary */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-6 shadow-sm sticky top-24 space-y-5">
          <h2 className="font-display font-bold text-xl text-stone-900">Order Summary</h2>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item._id} className="flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-11 h-11 rounded-lg object-cover bg-stone-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-900 truncate">{item.name}</p>
                    <p className="text-xs text-stone-500">
                      {formatINR(item.price)} × {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-stone-900 shrink-0">
                  {formatINR(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-stone-200 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-stone-600">
              <span>Order Type</span>
              <span className="font-bold text-stone-900">
                {orderType === 'DINE_IN'
                  ? `Dine-in (${selectedTable || 'Select Table'})`
                  : orderType === 'TAKEAWAY'
                  ? 'Takeaway'
                  : 'Home Delivery'}
              </span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-stone-100 font-display font-extrabold text-xl text-stone-900">
              <span>Total Payable</span>
              <span className="text-orange-600">{formatINR(subtotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-stone-400 text-white font-extrabold text-base shadow-lg shadow-orange-600/25 inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>{submitting ? 'Placing Order...' : `Place Order • ${formatINR(subtotal)}`}</span>
          </button>

          <p className="text-[11px] text-stone-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Prices & order details are verified securely on our server.</span>
          </p>
        </div>
      </form>
    </div>
  );
}

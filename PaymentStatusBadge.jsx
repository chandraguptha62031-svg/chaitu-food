import React from 'react';
import { CheckCircle2, Clock, Banknote, AlertTriangle } from 'lucide-react';
import { formatINR, formatDateTime } from '../lib/api';

export default function PaymentStatusBadge({ order, detailed = false }) {
  if (!order) return null;

  if (order.paymentStatus === 'PAID') {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
        <div className="flex items-center gap-2 font-extrabold text-xs sm:text-sm tracking-wide">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>PAYMENT RECEIVED ✓</span>
        </div>
        {detailed && (
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-emerald-800">
            <p>
              <span className="font-semibold">Customer:</span> {order.customerName}
            </p>
            <p>
              <span className="font-semibold">Amount Paid:</span>{' '}
              {formatINR(order.paymentDetails?.amountPaid || order.totalAmount)}
            </p>
            {order.tableNumber && (
              <p>
                <span className="font-semibold">Table:</span> {order.tableNumber}
              </p>
            )}
            <p>
              <span className="font-semibold">Transaction ID:</span>{' '}
              <span className="font-mono">
                {order.paymentDetails?.transactionId ||
                  order.paymentDetails?.razorpayPaymentId ||
                  order.paymentDetails?.upiReference ||
                  'Verified'}
              </span>
            </p>
            <p className="sm:col-span-2">
              <span className="font-semibold">Payment Time:</span>{' '}
              {formatDateTime(order.paymentDetails?.paidAt || order.updatedAt)}
            </p>
          </div>
        )}
      </div>
    );
  }

  if (order.paymentMethod === 'COD' || order.paymentStatus === 'COD_PENDING') {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
        <div className="flex items-center gap-2 font-extrabold text-xs sm:text-sm tracking-wide">
          <Banknote className="w-4 h-4 text-amber-600 shrink-0" />
          <span>CASH ON DELIVERY – NOT YET PAID</span>
        </div>
        {detailed && (
          <p className="text-xs text-amber-800 mt-1">
            Collect {formatINR(order.totalAmount)} in cash before marking payment as received.
          </p>
        )}
      </div>
    );
  }

  if (order.paymentStatus === 'FAILED') {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-red-900">
        <div className="flex items-center gap-2 font-extrabold text-xs sm:text-sm tracking-wide">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          <span>PAYMENT FAILED</span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-orange-200 bg-orange-50 p-3 text-orange-900">
      <div className="flex items-center gap-2 font-extrabold text-xs sm:text-sm tracking-wide">
        <Clock className="w-4 h-4 text-orange-600 shrink-0" />
        <span>PAYMENT PENDING</span>
      </div>
      {detailed && order.paymentDetails?.upiReference && (
        <p className="text-xs text-orange-800 mt-1">
          Customer submitted UTR/Ref:{' '}
          <span className="font-mono font-bold">{order.paymentDetails.upiReference}</span> — awaiting
          verification.
        </p>
      )}
    </div>
  );
}

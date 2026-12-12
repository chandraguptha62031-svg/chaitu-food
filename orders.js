const express = require('express');
const crypto = require('crypto');
const Razorpay = require('razorpay');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const Table = require('../models/Table');
const { getNextOrderCode } = require('../models/Counter');
const { optionalAuth, requireAuth } = require('../middleware/auth');

const router = express.Router();

function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

// Create a new order (customer or guest)
router.post('/', optionalAuth, async (req, res) => {
  try {
    const {
      customerName,
      customerMobile,
      orderType,
      tableNumber,
      deliveryAddress,
      items,
      specialInstructions,
      paymentMethod,
      upiReference,
      idempotencyKey,
    } = req.body;

    // Prevent duplicate orders using idempotency key
    if (idempotencyKey) {
      const existing = await Order.findOne({ idempotencyKey: String(idempotencyKey).trim() });
      if (existing) {
        return res.status(200).json({ order: existing, deduplicated: true });
      }
    }

    const cleanName = String(customerName || req.user?.name || '').trim();
    const cleanMobile = String(customerMobile || req.user?.mobile || '').trim();

    if (cleanName.length < 2) {
      return res.status(400).json({ message: 'Customer full name is required.' });
    }
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      return res.status(400).json({ message: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    if (!['DINE_IN', 'TAKEAWAY', 'DELIVERY'].includes(orderType)) {
      return res.status(400).json({ message: 'Order type must be DINE_IN, TAKEAWAY, or DELIVERY.' });
    }
    if (!['UPI_QR', 'RAZORPAY', 'CARD', 'COD'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'Invalid payment method selected.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty.' });
    }

    // Validate items and compute authoritative server-side prices
    const menuIds = items.map((i) => i.menuItemId);
    const dbItems = await MenuItem.find({ _id: { $in: menuIds } });
    const dbItemMap = new Map(dbItems.map((m) => [m._id.toString(), m]));

    const validatedItems = [];
    let totalAmount = 0;

    for (const rawItem of items) {
      const qty = Math.floor(Number(rawItem.quantity));
      if (!qty || qty < 1 || qty > 50) {
        return res.status(400).json({ message: 'Invalid item quantity (must be between 1 and 50).' });
      }
      const dbItem = dbItemMap.get(String(rawItem.menuItemId));
      if (!dbItem) {
        return res.status(400).json({ message: 'One or more selected menu items do not exist.' });
      }
      if (!dbItem.isAvailable) {
        return res.status(400).json({ message: `${dbItem.name} is currently unavailable.` });
      }
      const lineTotal = dbItem.price * qty;
      totalAmount += lineTotal;
      validatedItems.push({
        menuItem: dbItem._id,
        name: dbItem.name,
        price: dbItem.price,
        quantity: qty,
        lineTotal,
        image: dbItem.image,
      });
    }

    // Validate delivery address or table selection
    let resolvedTable = null;
    let resolvedTableNumber = null;
    let resolvedTableSessionId = null;
    let cleanAddress = '';

    if (orderType === 'DINE_IN') {
      if (!tableNumber) {
        return res.status(400).json({ message: 'Please select a table number for Dine-in orders.' });
      }
      const normalizedTable = String(tableNumber).trim().toUpperCase();
      resolvedTable = await Table.findOne({ tableNumber: normalizedTable });
      if (!resolvedTable) {
        return res.status(404).json({ message: `Selected table (${normalizedTable}) was not found.` });
      }
      if (resolvedTable.status === 'DISABLED') {
        return res.status(400).json({
          message: `${resolvedTable.displayName} is currently disabled and cannot accept orders.`,
        });
      }

      if (resolvedTable.status === 'AVAILABLE' || !resolvedTable.activeSessionId) {
        resolvedTableSessionId = `SESS-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        resolvedTable.status = 'OCCUPIED';
        resolvedTable.activeSessionId = resolvedTableSessionId;
        resolvedTable.currentCustomerName = cleanName;
        resolvedTable.currentCustomerMobile = cleanMobile;
        resolvedTable.sessionStartedAt = new Date();
        await resolvedTable.save();
      } else {
        // Attach new food items to existing table session without mixing tables
        resolvedTableSessionId = resolvedTable.activeSessionId;
      }
      resolvedTableNumber = resolvedTable.tableNumber;
    } else if (orderType === 'DELIVERY') {
      cleanAddress = String(deliveryAddress || '').trim();
      if (cleanAddress.length < 8) {
        return res.status(400).json({
          message: 'Please provide a complete delivery address for Home Delivery.',
        });
      }
    }

    // Gateway initialization for Razorpay / Card before creating order
    const orderCode = await getNextOrderCode();
    let razorpayOrder = null;
    if (paymentMethod === 'RAZORPAY' || paymentMethod === 'CARD') {
      const rzClient = getRazorpayClient();
      if (!rzClient) {
        return res.status(400).json({
          message:
            'Razorpay gateway keys (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server. Please use UPI QR or Cash on Delivery, or configure Razorpay keys in backend/.env.',
        });
      }
      razorpayOrder = await rzClient.orders.create({
        amount: totalAmount * 100,
        currency: 'INR',
        receipt: orderCode,
        notes: {
          orderCode,
          customerName: cleanName,
          customerMobile: cleanMobile,
        },
      });
    }

    const initialPaymentStatus = paymentMethod === 'COD' ? 'COD_PENDING' : 'PENDING';
    const cleanUpiRef = upiReference ? String(upiReference).trim() : '';

    const order = await Order.create({
      orderCode,
      ...(idempotencyKey ? { idempotencyKey: String(idempotencyKey).trim() } : {}),
      customer: req.user ? req.user._id : null,
      customerName: cleanName,
      customerMobile: cleanMobile,
      orderType,
      table: resolvedTable ? resolvedTable._id : null,
      tableNumber: resolvedTableNumber,
      tableSessionId: resolvedTableSessionId,
      deliveryAddress: cleanAddress,
      items: validatedItems,
      totalAmount,
      specialInstructions: specialInstructions ? String(specialInstructions).trim() : '',
      paymentMethod,
      paymentStatus: initialPaymentStatus,
      paymentDetails: {
        upiReference: cleanUpiRef,
        transactionId: cleanUpiRef,
        razorpayOrderId: razorpayOrder ? razorpayOrder.id : '',
      },
      orderStatus: 'NEW',
      statusHistory: [
        {
          status: 'NEW',
          note: `Order placed via ${orderType.replace('_', ' ')}`,
          updatedBy: cleanName,
          timestamp: new Date(),
        },
      ],
    });

    // Notify private admin dashboard & public table status listeners immediately
    const io = req.app.get('io');
    if (io) {
      io.to('admin').emit('order:new', { order });
      if (resolvedTable) {
        io.emit('table:updated', {
          tableId: resolvedTable._id,
          tableNumber: resolvedTable.tableNumber,
          status: resolvedTable.status,
          activeSessionId: resolvedTable.activeSessionId,
        });
      }
    }

    return res.status(201).json({
      order,
      razorpayOrder: razorpayOrder
        ? {
            id: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            keyId: process.env.RAZORPAY_KEY_ID,
          }
        : null,
    });
  } catch (err) {
    console.error('Create order error:', err);
    return res.status(500).json({ message: err.message || 'Could not place order.' });
  }
});

// Verify Razorpay / Card payment using HMAC-SHA256 signature verification
router.post('/:orderCode/verify-razorpay', async (req, res) => {
  try {
    const orderCode = decodeURIComponent(req.params.orderCode);
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: 'Incomplete Razorpay payment verification payload.' });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return res.status(500).json({ message: 'Razorpay secret is not configured on the server.' });
    }

    const order = await Order.findOne({ orderCode });
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    if (order.paymentDetails?.razorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({ message: 'Razorpay order ID mismatch.' });
    }

    const generatedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (generatedSignature !== razorpay_signature) {
      order.paymentStatus = 'FAILED';
      await order.save();
      return res.status(400).json({ message: 'Payment signature verification failed.' });
    }

    order.paymentStatus = 'PAID';
    order.paymentDetails.razorpayPaymentId = razorpay_payment_id;
    order.paymentDetails.razorpaySignature = razorpay_signature;
    order.paymentDetails.transactionId = razorpay_payment_id;
    order.paymentDetails.paidAt = new Date();
    order.paymentDetails.verifiedBy = 'RAZORPAY_GATEWAY';
    order.paymentDetails.amountPaid = order.totalAmount;
    await order.save();

    const io = req.app.get('io');
    if (io) {
      io.to('admin').emit('order:updated', { order });
      io.to(`order:${order.orderCode}`).emit('order:updated', { order });
    }

    return res.json({ order, verified: true });
  } catch (err) {
    return res.status(500).json({ message: 'Payment verification failed.' });
  }
});

// Submit or update UPI UTR Reference ID (remains PENDING until admin verifies)
router.post('/:orderCode/submit-upi', async (req, res) => {
  try {
    const orderCode = decodeURIComponent(req.params.orderCode);
    const { upiReference } = req.body;
    const cleanRef = String(upiReference || '').trim();
    if (cleanRef.length < 6) {
      return res.status(400).json({ message: 'Please enter a valid UPI UTR / Transaction Reference ID.' });
    }

    const order = await Order.findOne({ orderCode });
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    if (order.paymentStatus === 'PAID') {
      return res.json({ order });
    }

    order.paymentDetails.upiReference = cleanRef;
    order.paymentDetails.transactionId = cleanRef;
    await order.save();

    const io = req.app.get('io');
    if (io) {
      io.to('admin').emit('order:updated', { order });
      io.to(`order:${order.orderCode}`).emit('order:updated', { order });
    }

    return res.json({ order });
  } catch (err) {
    return res.status(500).json({ message: 'Could not submit UPI reference.' });
  }
});

// Logged-in customer's order history
router.get('/my', requireAuth, async (req, res) => {
  try {
    const orders = await Order.find({
      $or: [{ customer: req.user._id }, { customerMobile: req.user.mobile }],
    }).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load your orders.' });
  }
});

// Track an order by Order Code + Mobile verification (or logged-in owner/admin)
router.get('/track/:orderCode', optionalAuth, async (req, res) => {
  try {
    let rawCode = decodeURIComponent(req.params.orderCode).trim().toUpperCase();
    if (!rawCode.startsWith('#')) {
      rawCode = `#${rawCode}`;
    }

    const order = await Order.findOne({ orderCode: rawCode });
    if (!order) {
      return res.status(404).json({ message: `No order found with ID ${rawCode}.` });
    }

    const queryMobile = String(req.query.mobile || '').trim();
    const isAdmin = req.user && req.user.role === 'admin';
    const isOwner =
      req.user &&
      (String(order.customer) === String(req.user._id) || order.customerMobile === req.user.mobile);

    if (!isAdmin && !isOwner && queryMobile !== order.customerMobile) {
      return res.status(403).json({
        message: 'Please provide the customer mobile number used for this order to view tracking details.',
        requiresMobile: true,
      });
    }

    return res.json({ order });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to track order.' });
  }
});

module.exports = router;

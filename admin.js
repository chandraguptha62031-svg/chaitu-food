const express = require('express');
const QRCode = require('qrcode');
const Order = require('../models/Order');
const Table = require('../models/Table');
const MenuItem = require('../models/MenuItem');
const Setting = require('../models/Setting');
const User = require('../models/User');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { qrUpload, menuUpload } = require('../middleware/upload');

const router = express.Router();

// Protect ALL admin routes strictly
router.use(requireAuth, requireAdmin);

// ─── ORDERS ──────────────────────────────────────────────────────────────────

router.get('/orders', async (req, res) => {
  try {
    const { status, paymentStatus, orderType, search } = req.query;
    const filter = {};

    if (status && status !== 'ALL') {
      filter.orderStatus = status;
    }
    if (paymentStatus && paymentStatus !== 'ALL') {
      filter.paymentStatus = paymentStatus;
    }
    if (orderType && orderType !== 'ALL') {
      filter.orderType = orderType;
    }
    if (search && String(search).trim()) {
      const safe = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(safe, 'i');
      filter.$or = [
        { orderCode: regex },
        { customerName: regex },
        { customerMobile: regex },
        { tableNumber: regex },
      ];
    }

    const [orders, allCounts] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).limit(250),
      Order.aggregate([
        {
          $group: {
            _id: null,
            newCount: { $sum: { $cond: [{ $eq: ['$orderStatus', 'NEW'] }, 1, 0] } },
            acceptedCount: { $sum: { $cond: [{ $eq: ['$orderStatus', 'ACCEPTED'] }, 1, 0] } },
            preparingCount: { $sum: { $cond: [{ $eq: ['$orderStatus', 'PREPARING'] }, 1, 0] } },
            readyCount: { $sum: { $cond: [{ $eq: ['$orderStatus', 'READY'] }, 1, 0] } },
            completedCount: { $sum: { $cond: [{ $eq: ['$orderStatus', 'COMPLETED'] }, 1, 0] } },
            cancelledCount: {
              $sum: {
                $cond: [{ $in: ['$orderStatus', ['CANCELLED', 'REJECTED']] }, 1, 0],
              },
            },
            paidCount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, 1, 0] } },
            pendingPaymentCount: {
              $sum: {
                $cond: [{ $in: ['$paymentStatus', ['PENDING', 'COD_PENDING']] }, 1, 0],
              },
            },
          },
        },
      ]),
    ]);

    return res.json({
      orders,
      counts: allCounts[0] || {
        newCount: 0,
        acceptedCount: 0,
        preparingCount: 0,
        readyCount: 0,
        completedCount: 0,
        cancelledCount: 0,
        paidCount: 0,
        pendingPaymentCount: 0,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load orders.' });
  }
});

router.patch('/orders/:id/status', async (req, res) => {
  try {
    const { orderStatus, note } = req.body;
    const allowed = ['ACCEPTED', 'REJECTED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED'];
    if (!allowed.includes(orderStatus)) {
      return res.status(400).json({ message: 'Invalid order status transition.' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    order.orderStatus = orderStatus;
    order.statusHistory.push({
      status: orderStatus,
      note: note || `Status updated to ${orderStatus}`,
      updatedBy: req.user.name || 'Admin',
      timestamp: new Date(),
    });
    await order.save();

    const io = req.app.get('io');
    if (io) {
      io.to('admin').emit('order:updated', { order });
      io.to(`order:${order.orderCode}`).emit('order:updated', { order });
    }

    return res.json({ order });
  } catch (err) {
    return res.status(500).json({ message: 'Could not update order status.' });
  }
});

// Admin manual payment verification (for UPI QR reconciliation or Cash on Delivery collection)
router.patch('/orders/:id/verify-payment', async (req, res) => {
  try {
    const { transactionId } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (order.paymentStatus === 'PAID') {
      return res.json({ order });
    }

    const resolvedTxn =
      (transactionId && String(transactionId).trim()) ||
      order.paymentDetails?.upiReference ||
      order.paymentDetails?.transactionId ||
      (order.paymentMethod === 'COD' ? `CASH-${order.orderCode.replace('#', '')}` : `UPI-${Date.now()}`);

    order.paymentStatus = 'PAID';
    order.paymentDetails.transactionId = resolvedTxn;
    if (order.paymentMethod === 'UPI_QR' && !order.paymentDetails.upiReference) {
      order.paymentDetails.upiReference = resolvedTxn;
    }
    order.paymentDetails.paidAt = new Date();
    order.paymentDetails.verifiedBy = req.user.email || req.user.name || 'Admin';
    order.paymentDetails.amountPaid = order.totalAmount;
    order.statusHistory.push({
      status: order.orderStatus,
      note: `Payment verified (${order.paymentMethod}) - Ref: ${resolvedTxn}`,
      updatedBy: req.user.name || 'Admin',
      timestamp: new Date(),
    });
    await order.save();

    const io = req.app.get('io');
    if (io) {
      io.to('admin').emit('order:updated', { order });
      io.to(`order:${order.orderCode}`).emit('order:updated', { order });
    }

    return res.json({ order });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to verify payment.' });
  }
});

// ─── TABLES & QR CODES ───────────────────────────────────────────────────────

router.get('/tables', async (req, res) => {
  try {
    const tables = await Table.find({}).sort({ tableNumber: 1 });
    const activeSessionIds = tables.map((t) => t.activeSessionId).filter(Boolean);

    const sessionOrders = await Order.find({
      tableSessionId: { $in: activeSessionIds },
      orderStatus: { $nin: ['REJECTED', 'CANCELLED'] },
    }).sort({ createdAt: 1 });

    const ordersBySession = new Map();
    for (const o of sessionOrders) {
      if (!ordersBySession.has(o.tableSessionId)) {
        ordersBySession.set(o.tableSessionId, []);
      }
      ordersBySession.get(o.tableSessionId).push(o);
    }

    const enrichedTables = tables.map((t) => {
      const orders = t.activeSessionId ? ordersBySession.get(t.activeSessionId) || [] : [];
      const totalBill = orders.reduce((acc, o) => acc + o.totalAmount, 0);
      const unpaidAmount = orders
        .filter((o) => o.paymentStatus !== 'PAID')
        .reduce((acc, o) => acc + o.totalAmount, 0);
      return {
        ...t.toObject(),
        currentOrders: orders,
        totalBill,
        unpaidAmount,
      };
    });

    return res.json({ tables: enrichedTables });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load table management data.' });
  }
});

router.post('/tables', async (req, res) => {
  try {
    const { tableNumber, displayName, capacity } = req.body;
    if (!tableNumber || !String(tableNumber).trim()) {
      return res.status(400).json({ message: 'Table number is required.' });
    }
    const normalized = String(tableNumber).trim().toUpperCase();
    const exists = await Table.findOne({ tableNumber: normalized });
    if (exists) {
      return res.status(409).json({ message: `${normalized} already exists.` });
    }

    const table = await Table.create({
      tableNumber: normalized,
      displayName: displayName ? String(displayName).trim() : normalized,
      capacity: Number(capacity) || 4,
      status: 'AVAILABLE',
    });

    const io = req.app.get('io');
    if (io) io.emit('table:updated', { tableId: table._id, tableNumber: table.tableNumber, status: table.status });

    return res.status(201).json({ table });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Could not create table.' });
  }
});

router.patch('/tables/:id', async (req, res) => {
  try {
    const { tableNumber, displayName, capacity, action, status } = req.body;
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ message: 'Table not found.' });
    }

    if (action === 'RELEASE' || status === 'AVAILABLE') {
      table.status = 'AVAILABLE';
      table.activeSessionId = null;
      table.currentCustomerName = '';
      table.currentCustomerMobile = '';
      table.sessionStartedAt = null;
    } else if (action === 'DISABLE' || status === 'DISABLED') {
      if (table.status === 'OCCUPIED') {
        return res.status(400).json({
          message: 'Please mark the occupied table as Available before disabling it.',
        });
      }
      table.status = 'DISABLED';
    } else if (action === 'ENABLE') {
      table.status = 'AVAILABLE';
    }

    if (tableNumber && String(tableNumber).trim()) {
      const normalized = String(tableNumber).trim().toUpperCase();
      if (normalized !== table.tableNumber) {
        const conflict = await Table.findOne({ tableNumber: normalized, _id: { $ne: table._id } });
        if (conflict) {
          return res.status(409).json({ message: `Table ${normalized} already exists.` });
        }
        table.tableNumber = normalized;
      }
    }
    if (displayName && String(displayName).trim()) {
      table.displayName = String(displayName).trim();
    }
    if (capacity) {
      table.capacity = Math.max(1, Number(capacity));
    }

    await table.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('table:updated', {
        tableId: table._id,
        tableNumber: table.tableNumber,
        status: table.status,
        activeSessionId: table.activeSessionId,
      });
    }

    return res.json({ table });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Could not update table.' });
  }
});

router.delete('/tables/:id', async (req, res) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ message: 'Table not found.' });
    }
    if (table.status === 'OCCUPIED') {
      return res.status(400).json({ message: 'Cannot delete an occupied table. Mark it available first.' });
    }
    await table.deleteOne();
    const io = req.app.get('io');
    if (io) io.emit('table:updated', { tableId: table._id, deleted: true });
    return res.json({ deleted: true });
  } catch (err) {
    return res.status(500).json({ message: 'Could not delete table.' });
  }
});

router.get('/tables/:id/qr', async (req, res) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ message: 'Table not found.' });
    }
    const baseUrl = req.query.origin || process.env.CLIENT_URL || 'http://localhost:5173';
    const orderUrl = `${String(baseUrl).replace(/\/$/, '')}/menu?table=${encodeURIComponent(
      table.tableNumber
    )}`;
    const qrDataUrl = await QRCode.toDataURL(orderUrl, {
      width: 400,
      margin: 2,
      color: { dark: '#1c1917', light: '#ffffff' },
    });
    return res.json({
      tableNumber: table.tableNumber,
      displayName: table.displayName,
      orderUrl,
      qrDataUrl,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to generate table QR code.' });
  }
});

// ─── MENU MANAGEMENT ─────────────────────────────────────────────────────────

router.get('/menu', async (req, res) => {
  try {
    const items = await MenuItem.find({}).sort({ sortOrder: 1, name: 1 });
    return res.json({ items });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch menu items.' });
  }
});

router.post('/menu', menuUpload.single('imageFile'), async (req, res) => {
  try {
    const { name, category, price, description, image, isAvailable, isVeg, badge } = req.body;
    if (!name || !category || !price || !description) {
      return res.status(400).json({ message: 'Name, category, price, and description are required.' });
    }

    const slug = String(name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const imagePath = req.file
      ? `/uploads/menu/${req.file.filename}`
      : image || '/uploads/menu/cheeseburger.jpg';

    const item = await MenuItem.create({
      name: String(name).trim(),
      slug: `${slug}-${Date.now().toString().slice(-4)}`,
      category,
      price: Number(price),
      description: String(description).trim(),
      image: imagePath,
      isAvailable: isAvailable === undefined ? true : isAvailable === 'true' || isAvailable === true,
      isVeg: isVeg === undefined ? true : isVeg === 'true' || isVeg === true,
      badge: badge ? String(badge).trim() : '',
    });

    const io = req.app.get('io');
    if (io) io.emit('menu:updated', { item });
    return res.status(201).json({ item });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Could not create menu item.' });
  }
});

router.patch('/menu/:id', menuUpload.single('imageFile'), async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Menu item not found.' });
    }

    const { name, category, price, description, image, isAvailable, isVeg, badge } = req.body;
    if (name !== undefined) item.name = String(name).trim();
    if (category !== undefined) item.category = category;
    if (price !== undefined) item.price = Number(price);
    if (description !== undefined) item.description = String(description).trim();
    if (badge !== undefined) item.badge = String(badge).trim();
    if (isAvailable !== undefined) {
      item.isAvailable = isAvailable === true || isAvailable === 'true';
    }
    if (isVeg !== undefined) {
      item.isVeg = isVeg === true || isVeg === 'true';
    }
    if (req.file) {
      item.image = `/uploads/menu/${req.file.filename}`;
    } else if (image !== undefined && String(image).trim()) {
      item.image = String(image).trim();
    }

    await item.save();
    const io = req.app.get('io');
    if (io) io.emit('menu:updated', { item });
    return res.json({ item });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Could not update menu item.' });
  }
});

router.delete('/menu/:id', async (req, res) => {
  try {
    const item = await MenuItem.findByIdAndDelete(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Menu item not found.' });
    }
    const io = req.app.get('io');
    if (io) io.emit('menu:updated', { deletedId: req.params.id });
    return res.json({ deleted: true });
  } catch (err) {
    return res.status(500).json({ message: 'Could not delete menu item.' });
  }
});

// ─── ANALYTICS & REPORTS ─────────────────────────────────────────────────────

router.get('/analytics', async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOf14Days = new Date(startOfToday);
    startOf14Days.setDate(startOf14Days.getDate() - 13);

    const startOf8Weeks = new Date(startOfToday);
    startOf8Weeks.setDate(startOf8Weeks.getDate() - 55);

    const startOf12Months = new Date(now.getFullYear(), now.getMonth() - 11, 1);

    const validOrderFilter = { orderStatus: { $nin: ['REJECTED', 'CANCELLED'] } };

    const [
      overallStats,
      todayStats,
      topFoods,
      tables,
      uniqueOrderCustomers,
      registeredCustomers,
      dailyReport,
      weeklyReport,
      monthlyReport,
    ] = await Promise.all([
      Order.aggregate([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            validOrders: {
              $sum: { $cond: [{ $not: [{ $in: ['$orderStatus', ['REJECTED', 'CANCELLED']] }] }, 1, 0] },
            },
            totalRevenue: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$paymentStatus', 'PAID'] },
                      { $not: [{ $in: ['$orderStatus', ['REJECTED', 'CANCELLED']] }] },
                    ],
                  },
                  '$totalAmount',
                  0,
                ],
              },
            },
            grossOrderValue: {
              $sum: {
                $cond: [
                  { $not: [{ $in: ['$orderStatus', ['REJECTED', 'CANCELLED']] }] },
                  '$totalAmount',
                  0,
                ],
              },
            },
            paidOrders: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, 1, 0] } },
            pendingPayments: {
              $sum: { $cond: [{ $in: ['$paymentStatus', ['PENDING', 'COD_PENDING']] }, 1, 0] },
            },
            pendingPaymentAmount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $in: ['$paymentStatus', ['PENDING', 'COD_PENDING']] },
                      { $not: [{ $in: ['$orderStatus', ['REJECTED', 'CANCELLED']] }] },
                    ],
                  },
                  '$totalAmount',
                  0,
                ],
              },
            },
          },
        },
      ]),
      Order.aggregate([
        { $match: { createdAt: { $gte: startOfToday }, ...validOrderFilter } },
        {
          $group: {
            _id: null,
            todayOrders: { $sum: 1 },
            todaySales: { $sum: '$totalAmount' },
            todayPaidSales: {
              $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, '$totalAmount', 0] },
            },
          },
        },
      ]),
      Order.aggregate([
        { $match: validOrderFilter },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.name',
            totalQty: { $sum: '$items.quantity' },
            totalRevenue: { $sum: '$items.lineTotal' },
          },
        },
        { $sort: { totalQty: -1 } },
        { $limit: 10 },
      ]),
      Table.find({}).select('status'),
      Order.distinct('customerMobile'),
      User.countDocuments({ role: 'customer' }),
      Order.aggregate([
        { $match: { createdAt: { $gte: startOf14Days }, ...validOrderFilter } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            orders: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
            paidRevenue: {
              $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, '$totalAmount', 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $match: { createdAt: { $gte: startOf8Weeks }, ...validOrderFilter } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-W%V', date: '$createdAt' } },
            orders: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
            paidRevenue: {
              $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, '$totalAmount', 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $match: { createdAt: { $gte: startOf12Months }, ...validOrderFilter } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            orders: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
            paidRevenue: {
              $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, '$totalAmount', 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const overall = overallStats[0] || {
      totalOrders: 0,
      validOrders: 0,
      totalRevenue: 0,
      grossOrderValue: 0,
      paidOrders: 0,
      pendingPayments: 0,
      pendingPaymentAmount: 0,
    };
    const today = todayStats[0] || { todayOrders: 0, todaySales: 0, todayPaidSales: 0 };

    const occupiedTables = tables.filter((t) => t.status === 'OCCUPIED').length;
    const availableTables = tables.filter((t) => t.status === 'AVAILABLE').length;
    const disabledTables = tables.filter((t) => t.status === 'DISABLED').length;

    return res.json({
      summary: {
        todaySales: today.todaySales,
        todayPaidSales: today.todayPaidSales,
        todayOrders: today.todayOrders,
        totalRevenue: overall.totalRevenue,
        grossOrderValue: overall.grossOrderValue,
        totalOrders: overall.totalOrders,
        totalCustomers: Math.max(uniqueOrderCustomers.length, registeredCustomers),
        occupiedTables,
        availableTables,
        disabledTables,
        pendingPayments: overall.pendingPayments,
        pendingPaymentAmount: overall.pendingPaymentAmount,
        paidOrders: overall.paidOrders,
      },
      mostOrderedFoods: topFoods.map((f) => ({
        name: f._id,
        quantity: f.totalQty,
        revenue: f.totalRevenue,
      })),
      reports: {
        daily: dailyReport,
        weekly: weeklyReport,
        monthly: monthlyReport,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to generate analytics report.' });
  }
});

// ─── SETTINGS & PAYMENT QR UPLOAD ────────────────────────────────────────────

router.get('/settings', async (req, res) => {
  try {
    const setting = await Setting.findOne({ key: 'restaurant' });
    return res.json({ settings: setting });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load settings.' });
  }
});

router.patch('/settings', qrUpload.single('qrImage'), async (req, res) => {
  try {
    const { restaurantName, contactPhone, openingHours, upiId, paymentInstructions } = req.body;
    const updates = {};
    if (restaurantName) updates.restaurantName = String(restaurantName).trim();
    if (contactPhone) updates.contactPhone = String(contactPhone).trim();
    if (openingHours) updates.openingHours = String(openingHours).trim();
    if (upiId) updates.upiId = String(upiId).trim();
    if (paymentInstructions !== undefined) {
      updates.paymentInstructions = String(paymentInstructions).trim();
    }
    if (req.file) {
      updates.paymentQrImage = `/uploads/qr/${req.file.filename}`;
    }

    const settings = await Setting.findOneAndUpdate(
      { key: 'restaurant' },
      { $set: updates },
      { new: true, upsert: true }
    );

    const io = req.app.get('io');
    if (io) io.emit('settings:updated', { settings });

    return res.json({ settings });
  } catch (err) {
    return res.status(500).json({ message: 'Could not update restaurant settings.' });
  }
});

module.exports = router;

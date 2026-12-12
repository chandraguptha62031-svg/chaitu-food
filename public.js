const express = require('express');
const MenuItem = require('../models/MenuItem');
const Table = require('../models/Table');
const Setting = require('../models/Setting');

const router = express.Router();

// Public menu listing with category & search filtering
router.get('/menu', async (req, res) => {
  try {
    const { category, search, includeUnavailable } = req.query;
    const filter = {};
    if (includeUnavailable !== 'true') {
      filter.isAvailable = true;
    }
    if (category && category !== 'All') {
      filter.category = category;
    }
    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
    }

    const items = await MenuItem.find(filter).sort({ sortOrder: 1, name: 1 });
    return res.json({ items });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load menu.' });
  }
});

// Public table list for customer checkout (never exposes private customer info)
router.get('/tables', async (req, res) => {
  try {
    const tables = await Table.find({})
      .select('tableNumber displayName capacity status activeSessionId')
      .sort({ tableNumber: 1 });
    return res.json({ tables });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load tables.' });
  }
});

// Public restaurant settings & payment QR configuration
router.get('/settings', async (req, res) => {
  try {
    const setting = await Setting.findOne({ key: 'restaurant' });
    const razorpayKeyId = process.env.RAZORPAY_KEY_ID || '';
    const razorpayConfigured = Boolean(
      process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    );

    return res.json({
      settings: {
        restaurantName: setting?.restaurantName || 'CHAITU FOODS',
        contactPhone: setting?.contactPhone || '7989890353',
        openingHours: setting?.openingHours || '9:00 AM – 10:00 PM',
        upiId: setting?.upiId || '7989890353@ybl',
        paymentQrImage: setting?.paymentQrImage || '/uploads/qr/restaurant-upi-qr.jpeg',
        paymentInstructions: setting?.paymentInstructions || '',
        razorpayConfigured,
        razorpayKeyId: razorpayConfigured ? razorpayKeyId : '',
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load restaurant settings.' });
  }
});

module.exports = router;

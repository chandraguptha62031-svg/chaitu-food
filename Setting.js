const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'restaurant',
    },
    restaurantName: {
      type: String,
      default: 'CHAITU FOODS',
    },
    contactPhone: {
      type: String,
      default: '7989890353',
    },
    openingHours: {
      type: String,
      default: '9:00 AM – 10:00 PM',
    },
    upiId: {
      type: String,
      default: '7989890353@ybl',
    },
    paymentQrImage: {
      type: String,
      default: '/uploads/qr/restaurant-upi-qr.jpeg',
    },
    paymentInstructions: {
      type: String,
      default:
        'Scan the QR code with PhonePe, Google Pay, Paytm, FamPay or any UPI app. Pay the exact order amount and enter your 12-digit UTR / Transaction Reference ID below.',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);

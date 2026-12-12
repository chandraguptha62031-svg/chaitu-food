const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: String,
      required: [true, 'Table number is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
    },
    capacity: {
      type: Number,
      default: 4,
      min: 1,
      max: 24,
    },
    status: {
      type: String,
      enum: ['AVAILABLE', 'OCCUPIED', 'DISABLED'],
      default: 'AVAILABLE',
    },
    activeSessionId: {
      type: String,
      default: null,
    },
    currentCustomerName: {
      type: String,
      default: '',
      trim: true,
    },
    currentCustomerMobile: {
      type: String,
      default: '',
      trim: true,
    },
    sessionStartedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Table', tableSchema);

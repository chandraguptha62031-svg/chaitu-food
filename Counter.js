const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);

async function getNextOrderCode() {
  const counter = await Counter.findByIdAndUpdate(
    'orderCode',
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  const padded = String(counter.seq).padStart(3, '0');
  return `#CF${padded}`;
}

module.exports = { Counter, getNextOrderCode };

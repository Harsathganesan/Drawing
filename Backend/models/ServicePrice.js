const mongoose = require('mongoose');

const servicePriceSchema = new mongoose.Schema({
  serviceId: {
    type: String, // 'pencil' | 'color'
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  prices: {
    A4: {
      type: Number,
      required: true,
      default: 699
    },
    A3: {
      type: Number,
      required: true,
      default: 1199
    },
    A2: {
      type: Number,
      required: true,
      default: 1999
    },
    A1: {
      type: Number,
      required: true,
      default: 3499
    }
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  collection: 'service_prices'
});

// Update the updatedAt field before saving
servicePriceSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.models.ServicePrice || mongoose.model('ServicePrice', servicePriceSchema);


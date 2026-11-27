const express = require('express');
const router = express.Router();
const ServicePrice = require('../models/ServicePrice');

const DEFAULT_SEED_PRICES = [
  {
    serviceId: 'pencil',
    name: 'Pencil Art',
    description: 'Handcrafted monochrome graphite & charcoal portraits with fine textures and lifelike depth.',
    prices: {
      A4: 699,
      A3: 1199,
      A2: 1999,
      A1: 3499
    }
  },
  {
    serviceId: 'color',
    name: 'Color Art',
    description: 'Vibrant, rich multi-layered color pencil portraits capturing radiant skin tones and true-to-life emotions.',
    prices: {
      A4: 999,
      A3: 1699,
      A2: 2799,
      A1: 4999
    }
  }
];

// Helper to seed defaults if DB is empty
async function ensureSeedPrices() {
  try {
    const count = await ServicePrice.countDocuments();
    if (count === 0) {
      console.log('Seeding initial service prices for Pencil Art & Color Art...');
      await ServicePrice.insertMany(DEFAULT_SEED_PRICES);
    }
  } catch (err) {
    console.error('Error seeding default prices:', err.message);
  }
}

// @route   GET /api/prices
// @desc    Get all service prices (Pencil Art and Color Art)
router.get('/', async (req, res) => {
  try {
    await ensureSeedPrices();
    const list = await ServicePrice.find().sort({ updatedAt: 1 }).lean();
    
    // Normalize into key-value map keyed by serviceId
    const formatted = {};
    list.forEach(item => {
      formatted[item.serviceId] = item;
    });

    // Ensure both pencil and color are present
    DEFAULT_SEED_PRICES.forEach(def => {
      if (!formatted[def.serviceId]) {
        formatted[def.serviceId] = def;
      }
    });

    res.status(200).json({
      success: true,
      data: formatted
    });
  } catch (error) {
    console.error('Fetch Prices Error:', error);
    // Return default seed data as fallback so website never breaks
    const fallback = {};
    DEFAULT_SEED_PRICES.forEach(item => {
      fallback[item.serviceId] = item;
    });
    res.status(200).json({
      success: true,
      data: fallback,
      note: 'Returned default prices due to DB error'
    });
  }
});

// @route   PUT /api/prices/:serviceId
// @desc    Update prices for a specific service (pencil or color)
router.put('/:serviceId', async (req, res) => {
  try {
    const serviceId = req.params.serviceId.toLowerCase().trim();
    const { prices, name, description } = req.body;

    if (!prices || typeof prices !== 'object') {
      return res.status(400).json({
        success: false,
        message: 'Prices object containing A4, A3, A2, A1 is required'
      });
    }

    const cleanPrices = {
      A4: Number(prices.A4) || 0,
      A3: Number(prices.A3) || 0,
      A2: Number(prices.A2) || 0,
      A1: Number(prices.A1) || 0
    };

    const updateDoc = {
      prices: cleanPrices,
      updatedAt: new Date()
    };
    if (name) updateDoc.name = name;
    if (description) updateDoc.description = description;

    const updated = await ServicePrice.findOneAndUpdate(
      { serviceId },
      { $set: updateDoc },
      { new: true, upsert: true }
    );

    res.status(200).json({
      success: true,
      message: `${updated.name || serviceId} prices updated successfully`,
      data: updated
    });
  } catch (error) {
    console.error('Update Service Price Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update service prices',
      error: error.message
    });
  }
});

// @route   PUT /api/prices
// @desc    Bulk update prices for both services
router.put('/', async (req, res) => {
  try {
    const { pencil, color } = req.body;
    const updates = [];

    if (pencil && pencil.prices) {
      updates.push(
        ServicePrice.findOneAndUpdate(
          { serviceId: 'pencil' },
          {
            $set: {
              name: pencil.name || 'Pencil Art',
              description: pencil.description || '',
              prices: {
                A4: Number(pencil.prices.A4) || 699,
                A3: Number(pencil.prices.A3) || 1199,
                A2: Number(pencil.prices.A2) || 1999,
                A1: Number(pencil.prices.A1) || 3499
              },
              updatedAt: new Date()
            }
          },
          { new: true, upsert: true }
        )
      );
    }

    if (color && color.prices) {
      updates.push(
        ServicePrice.findOneAndUpdate(
          { serviceId: 'color' },
          {
            $set: {
              name: color.name || 'Color Art',
              description: color.description || '',
              prices: {
                A4: Number(color.prices.A4) || 999,
                A3: Number(color.prices.A3) || 1699,
                A2: Number(color.prices.A2) || 2799,
                A1: Number(color.prices.A1) || 4999
              },
              updatedAt: new Date()
            }
          },
          { new: true, upsert: true }
        )
      );
    }

    await Promise.all(updates);

    const allPrices = await ServicePrice.find().sort({ updatedAt: 1 }).lean();
    const formatted = {};
    allPrices.forEach(item => {
      formatted[item.serviceId] = item;
    });

    res.status(200).json({
      success: true,
      message: 'All service prices updated successfully',
      data: formatted
    });
  } catch (error) {
    console.error('Bulk Update Prices Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update service prices',
      error: error.message
    });
  }
});

module.exports = router;


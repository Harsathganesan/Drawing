// services/priceService.js
import axios from 'axios';

const STORAGE_KEY = 'harsath_service_prices_v1';

const getApiUrl = () => {
  if (process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL;
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'http://localhost:5001/api';
    }
    if (window.location.hostname === 'drawing-ochre.vercel.app') {
      return '/api';
    }
    if (window.location.hostname.endsWith('vercel.app')) {
      return 'https://drawing-ochre.vercel.app/api';
    }
  }
  return 'https://drawing-8587.onrender.com/api';
};

const API_URL = getApiUrl();

export const DEFAULT_PRICES = {
  pencil: {
    serviceId: 'pencil',
    name: 'Pencil Art',
    description: 'Fine graphite & charcoal drawings crafted with micro-detailed shading, soft tonal transitions, and rich realistic textures.',
    prices: {
      A4: 699,
      A3: 1199,
      A2: 1999,
      A1: 3499
    }
  },
  color: {
    serviceId: 'color',
    name: 'Color Art',
    description: 'Vivid multi-layer color pencil portraits capturing luminous skin tones, vibrant color vibrancy, and authentic expressions.',
    prices: {
      A4: 999,
      A3: 1699,
      A2: 2799,
      A1: 4999
    }
  }
};

export const priceService = {
  // Get prices: checks local storage first, then fetches fresh from DB and updates
  getPrices: async () => {
    let localData = null;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        localData = JSON.parse(stored);
      }
    } catch (e) {
      console.warn('LocalStorage read error for prices:', e);
    }

    if (!localData || !localData.pencil || !localData.color) {
      localData = { ...DEFAULT_PRICES };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(localData));
      } catch (e) {
        console.warn(e);
      }
    }

    // Fetch latest prices from MongoDB database
    try {
      const res = await axios.get(`${API_URL}/prices`, { timeout: 4500 });
      if (res.data && res.data.success && res.data.data) {
        const backendData = res.data.data;
        const merged = {
          pencil: {
            ...DEFAULT_PRICES.pencil,
            ...(backendData.pencil || {}),
            prices: {
              ...DEFAULT_PRICES.pencil.prices,
              ...(backendData.pencil?.prices || {})
            }
          },
          color: {
            ...DEFAULT_PRICES.color,
            ...(backendData.color || {}),
            prices: {
              ...DEFAULT_PRICES.color.prices,
              ...(backendData.color?.prices || {})
            }
          }
        };

        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        } catch (e) {
          console.warn(e);
        }
        return merged;
      }
    } catch {
      // Backend unavailable; serve smoothly from cache
    }

    return localData;
  },

  // Update prices for a specific service (pencil or color) in database
  updateServicePrice: async (serviceId, priceData) => {
    const key = serviceId.toLowerCase();

    let current = { ...DEFAULT_PRICES };
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) current = JSON.parse(stored);
    } catch (e) {
      console.warn(e);
    }

    const updatedPrices = {
      A4: Number(priceData.A4) || 0,
      A3: Number(priceData.A3) || 0,
      A2: Number(priceData.A2) || 0,
      A1: Number(priceData.A1) || 0
    };

    // 1. Persist to MongoDB database first
    const res = await axios.put(
      `${API_URL}/prices/${key}`,
      {
        prices: updatedPrices,
        name: current[key]?.name || (key === 'color' ? 'Color Art' : 'Pencil Art')
      },
      { timeout: 10000 }
    );

    if (!res.data?.success) {
      throw new Error(res.data?.message || 'Database rejected price update');
    }

    current[key] = {
      ...current[key],
      ...(res.data.data || {}),
      prices: updatedPrices
    };

    // 2. Update LocalStorage & notify public website
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(new CustomEvent('harsath_prices_updated', { detail: current }));

    return current;
  },

  // Bulk update both Pencil Art & Color Art prices in database
  bulkUpdatePrices: async (pricesPayload) => {
    let current = { ...DEFAULT_PRICES };
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) current = JSON.parse(stored);
    } catch (e) {
      console.warn(e);
    }

    if (pricesPayload.pencil?.prices) {
      current.pencil.prices = {
        A4: Number(pricesPayload.pencil.prices.A4) || 0,
        A3: Number(pricesPayload.pencil.prices.A3) || 0,
        A2: Number(pricesPayload.pencil.prices.A2) || 0,
        A1: Number(pricesPayload.pencil.prices.A1) || 0
      };
    }

    if (pricesPayload.color?.prices) {
      current.color.prices = {
        A4: Number(pricesPayload.color.prices.A4) || 0,
        A3: Number(pricesPayload.color.prices.A3) || 0,
        A2: Number(pricesPayload.color.prices.A2) || 0,
        A1: Number(pricesPayload.color.prices.A1) || 0
      };
    }

    // 1. Persist to MongoDB database first
    const res = await axios.put(`${API_URL}/prices`, current, { timeout: 10000 });
    if (!res.data?.success) {
      throw new Error(res.data?.message || 'Database rejected bulk price update');
    }

    const syncedData = res.data.data || current;

    // 2. Update LocalStorage & notify public website
    localStorage.setItem(STORAGE_KEY, JSON.stringify(syncedData));
    window.dispatchEvent(new CustomEvent('harsath_prices_updated', { detail: syncedData }));

    return syncedData;
  },

  // Reset to default pricing
  resetToDefaults: async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PRICES));
    window.dispatchEvent(new CustomEvent('harsath_prices_updated', { detail: DEFAULT_PRICES }));
    try {
      await axios.put(`${API_URL}/prices`, DEFAULT_PRICES, { timeout: 6000 });
    } catch (err) {
      console.log('Local reset complete:', err.message);
    }
    return DEFAULT_PRICES;
  }
};

export default priceService;

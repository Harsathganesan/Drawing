import axios from 'axios';

const getApiUrl = () => {
  if (process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL;
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'http://localhost:5001/api';
    }
    if (window.location.hostname.endsWith('vercel.app')) {
      return '/api';
    }
  }
  return 'https://drawing-8587.onrender.com/api';
};

const API_URL = getApiUrl();

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

api.interceptors.request.use(
  (config) => config,
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ERR_NETWORK' || error.code === 'ECONNREFUSED') {
      return Promise.reject({
        message: 'Server connection offline. Local sync mode active.',
        code: 'NETWORK_ERROR',
      });
    }

    if (error.code === 'ECONNABORTED') {
      return Promise.reject({
        message: 'Request timeout. Please try again.',
        code: 'TIMEOUT',
      });
    }

    if (error.response) {
      const msg =
        error.response.data?.message ||
        `Server Error (${error.response.status})`;
      return Promise.reject({ message: msg, code: 'SERVER_ERROR', status: error.response.status });
    }

    return Promise.reject({ message: 'Unknown error occurred.', code: 'UNKNOWN' });
  }
);

const ORDERS_STORAGE_KEY = 'harsath_customer_orders_v2';
const FEEDBACKS_STORAGE_KEY = 'harsath_feedbacks_v2';

export const orderApi = {
  // Create new order (MongoDB is single source of truth)
  createOrder: async (orderData) => {
    const response = await api.post('/orders', orderData, { timeout: 15000 });
    window.dispatchEvent(new CustomEvent('harsath_orders_updated'));
    return response.data;
  },

  // Track single order by orderNumber from MongoDB
  trackOrder: async (orderNumber) => {
    const cleanId = String(orderNumber || '').replace(/^#/, '').trim();
    if (!cleanId) {
      throw new Error('Please enter a valid Order ID.');
    }

    const response = await api.get(`/orders/track/${encodeURIComponent(cleanId)}`, { timeout: 10000 });
    if (response.data?.success && response.data?.order) {
      return response.data.order;
    }

    throw new Error(`No order found with ID "${cleanId}".`);
  },

  // Get all orders directly from MongoDB (reflects DB deletes/updates immediately)
  getOrders: async () => {
    const response = await api.get('/orders', { timeout: 10000 });
    let backendList = [];
    if (Array.isArray(response.data)) {
      backendList = response.data;
    } else if (response.data?.orders && Array.isArray(response.data.orders)) {
      backendList = response.data.orders;
    }

    const sorted = backendList
      .map((item) => ({ ...item, status: item.status || 'Pending' }))
      .sort((a, b) => new Date(b.createdAt || b.orderDate || 0) - new Date(a.createdAt || a.orderDate || 0));

    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(sorted));
    } catch (_) {}

    return sorted;
  },

  // Update order status in MongoDB
  updateOrderStatus: async (orderId, newStatus) => {
    await api.put(`/orders/${orderId}`, { status: newStatus }, { timeout: 8000 });
    window.dispatchEvent(new CustomEvent('harsath_orders_updated'));
    return true;
  },

  // Delete an order from MongoDB
  deleteOrder: async (orderId) => {
    await api.delete(`/orders/${orderId}`, { timeout: 8000 });
    window.dispatchEvent(new CustomEvent('harsath_orders_updated'));
    return true;
  },

  // Upload reference image to Cloudinary via backend
  uploadImage: async (file) => {
    try {
      const formData = new FormData();
      formData.append('photo', file);

      const response = await api.post('/orders/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      return response.data;
    } catch (error) {
      console.error('Cloudinary upload failed, using client image fallback:', error);
      // Client-side fallback to DataURL so user is never blocked
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve({
            success: true,
            data: { url: reader.result, filename: file.name }
          });
        };
        reader.readAsDataURL(file);
      });
    }
  },

  // Submit contact message directly to MongoDB
  submitFeedback: async (feedbackData) => {
    const response = await api.post('/feedback', feedbackData);
    return response.data;
  },

  // Get all feedback messages directly from MongoDB
  getFeedbacks: async () => {
    const res = await api.get('/feedback', { timeout: 8000 });
    const list = Array.isArray(res.data) ? res.data : [];
    const sorted = list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    try {
      localStorage.setItem(FEEDBACKS_STORAGE_KEY, JSON.stringify(sorted));
    } catch (_) {}
    return sorted;
  },

  deleteFeedback: async (id) => {
    await api.delete(`/feedback/${id}`, { timeout: 8000 });
    return true;
  },

  healthCheck: async () => {
    try {
      const response = await axios.get(API_URL.replace('/api', ''), { timeout: 5000 });
      return response.status === 200;
    } catch {
      return false;
    }
  },
};

export default orderApi;

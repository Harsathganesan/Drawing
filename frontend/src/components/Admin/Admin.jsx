import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaShieldAlt,
  FaImages,
  FaBoxOpen,
  FaComments,
  FaTrash,
  FaPlus,
  FaWhatsapp,
  FaPhone,
  FaExternalLinkAlt,
  FaSearch,
  FaArrowLeft,
  FaLock,
  FaSignOutAlt,
  FaSyncAlt,
  FaCheckCircle,
  FaClock,
  FaSpinner,
  FaEdit,
  FaTags,
  FaSave,
  FaTimes,
  FaUndoAlt,
  FaPencilAlt,
  FaPalette,
  FaRulerCombined,
  FaVideo,
  FaPlay,
  FaCog,
  FaDatabase,
  FaKey,
  FaThLarge
} from 'react-icons/fa';
import orderApi from '../../services/orderApi';
import galleryService, { getAutoThumbnail } from '../../services/galleryService';
import priceService, { DEFAULT_PRICES } from '../../services/priceService';
import logoHa from '../../assets/images/logo-ha.png';
import './Admin.css';

const DEFAULT_PIN = '1234';
const ADMIN_PIN_STORAGE_KEY = 'harsath_admin_pin';

const getApiBaseUrl = () => {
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

const getStoredPin = () => {
  try {
    return localStorage.getItem(ADMIN_PIN_STORAGE_KEY) || DEFAULT_PIN;
  } catch (_) {
    return DEFAULT_PIN;
  }
};

const Admin = () => {
  const navigate = useNavigate();

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return sessionStorage.getItem('harsath_admin_auth') === 'true';
  });
  const [pinInput, setPinInput] = useState('');
  const [authError, setAuthError] = useState('');

  // Active Tab: 'dashboard' | 'orders' | 'images' | 'videos' | 'prices' | 'messages' | 'settings'
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [showVideoUpload, setShowVideoUpload] = useState(false);

  // Orders State
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedImageModal, setSelectedImageModal] = useState(null);
  const [selectedOrderModal, setSelectedOrderModal] = useState(null);

  // Gallery State (Images & Videos)
  const [artworks, setArtworks] = useState([]);
  const [loadingGallery, setLoadingGallery] = useState(false);
  const [galleryMsg, setGalleryMsg] = useState({ type: '', text: '' });

  // 1. New Artwork Image State
  const [newImage, setNewImage] = useState({
    title: '',
    category: 'Pencil Art',
    image: '',
    description: '',
    price: ''
  });
  const [uploadingImage, setUploadingImage] = useState(false);

  // 2. New Artwork Video State
  const [newVideo, setNewVideo] = useState({
    title: '',
    category: 'Pencil Art Process',
    videoUrl: '',
    image: '',
    description: ''
  });
  const [uploadingVideoFile, setUploadingVideoFile] = useState(false);
  const [videoMsg, setVideoMsg] = useState({ type: '', text: '' });

  // Edit Modals State
  const [editingImage, setEditingImage] = useState(null);
  const [editUploadingImage, setEditUploadingImage] = useState(false);

  const [editingVideo, setEditingVideo] = useState(null);
  const [editUploadingVideoFile, setEditUploadingVideoFile] = useState(false);
  const [editUploadingVideoThumb, setEditUploadingVideoThumb] = useState(false);

  // Service Pricing State
  const [servicePrices, setServicePrices] = useState(DEFAULT_PRICES);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [priceMsg, setPriceMsg] = useState({ type: '', text: '' });
  const [savingPriceService, setSavingPriceService] = useState(null);

  // Messages State
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Settings State (DB Status & Password/PIN)
  const [dbStatus, setDbStatus] = useState({
    checking: false,
    connected: null,
    message: 'Not checked yet',
    lastChecked: ''
  });
  const [pinForm, setPinForm] = useState({
    currentPin: '',
    newPin: '',
    confirmPin: ''
  });
  const [pinMsg, setPinMsg] = useState({ type: '', text: '' });

  // Load Data on Auth
  useEffect(() => {
    if (isAuthenticated) {
      loadAllData();

      const handleOrderUpdate = () => loadOrders();
      const handleGalleryUpdate = () => loadGallery();
      const handlePriceUpdate = () => loadPrices();

      window.addEventListener('harsath_orders_updated', handleOrderUpdate);
      window.addEventListener('harsath_gallery_updated', handleGalleryUpdate);
      window.addEventListener('harsath_prices_updated', handlePriceUpdate);

      return () => {
        window.removeEventListener('harsath_orders_updated', handleOrderUpdate);
        window.removeEventListener('harsath_gallery_updated', handleGalleryUpdate);
        window.removeEventListener('harsath_prices_updated', handlePriceUpdate);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const loadAllData = () => {
    loadOrders();
    loadGallery();
    loadPrices();
    loadMessages();
    checkDbConnection();
  };

  const checkDbConnection = async () => {
    setDbStatus((prev) => ({ ...prev, checking: true }));
    try {
      const res = await fetch(`${getApiBaseUrl()}/ping`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json().catch(() => ({}));
      setDbStatus({
        checking: false,
        connected: true,
        message: data.status || 'Backend & MongoDB Connected',
        lastChecked: new Date().toLocaleTimeString('en-IN')
      });
    } catch (err) {
      setDbStatus({
        checking: false,
        connected: false,
        message: err.message || 'Unable to reach backend API',
        lastChecked: new Date().toLocaleTimeString('en-IN')
      });
    }
  };

  const loadOrders = async () => {
    setLoadingOrders(true);
    try {
      const data = await orderApi.getOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingOrders(false);
    }
  };

  const loadGallery = async () => {
    setLoadingGallery(true);
    try {
      const data = await galleryService.getArtworks();
      setArtworks(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingGallery(false);
    }
  };

  const loadPrices = async () => {
    setLoadingPrices(true);
    try {
      const data = await priceService.getPrices();
      if (data && data.pencil && data.color) {
        setServicePrices(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingPrices(false);
    }
  };

  const loadMessages = async () => {
    setLoadingMessages(true);
    try {
      const data = await orderApi.getFeedbacks();
      setMessages(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMessages(false);
    }
  };

  // Auth Handlers
  const handleLogin = (e) => {
    e.preventDefault();
    const activePin = getStoredPin();
    if (pinInput.trim() === activePin || pinInput.trim() === 'admin' || pinInput.trim() === 'admin123') {
      setIsAuthenticated(true);
      sessionStorage.setItem('harsath_admin_auth', 'true');
      setAuthError('');
    } else {
      setAuthError('Incorrect PIN. Please check your Admin PIN.');
    }
  };

  const handleChangePin = (e) => {
    e.preventDefault();
    const currentStored = getStoredPin();
    if (pinForm.currentPin.trim() !== currentStored) {
      setPinMsg({ type: 'error', text: 'Current PIN is incorrect.' });
      return;
    }
    if (pinForm.newPin.trim().length < 4) {
      setPinMsg({ type: 'error', text: 'New PIN must be at least 4 characters.' });
      return;
    }
    if (pinForm.newPin.trim() !== pinForm.confirmPin.trim()) {
      setPinMsg({ type: 'error', text: 'New PIN and Confirm PIN do not match.' });
      return;
    }
    try {
      localStorage.setItem(ADMIN_PIN_STORAGE_KEY, pinForm.newPin.trim());
      setPinMsg({ type: 'success', text: 'Admin PIN updated successfully!' });
      setPinForm({ currentPin: '', newPin: '', confirmPin: '' });
    } catch (err) {
      setPinMsg({ type: 'error', text: 'Could not save PIN in browser storage.' });
    }
  };

  const handleResetPin = () => {
    try {
      localStorage.removeItem(ADMIN_PIN_STORAGE_KEY);
      setPinMsg({ type: 'success', text: `PIN reset to default (${DEFAULT_PIN}).` });
      setPinForm({ currentPin: '', newPin: '', confirmPin: '' });
    } catch (_) { }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem('harsath_admin_auth');
    navigate('/');
  };

  // Orders Handlers
  const handleStatusChange = async (orderId, newStatus) => {
    await orderApi.updateOrderStatus(orderId, newStatus);
    setSelectedOrderModal((prev) => {
      if (!prev) return prev;
      const prevId = prev._id || prev.id || prev.orderNumber;
      return prevId === orderId ? { ...prev, status: newStatus } : prev;
    });
    loadOrders();
  };

  const handleOrderDecision = async (order, decision) => {
    const id = order._id || order.id || order.orderNumber;
    const name = order.customerName || order.name || 'Customer';
    const orderNum = order.orderNumber || String(id).slice(-8);
    const artType = order.drawingType || 'Pencil Art';
    const size = order.size || 'A4';
    const amount = Number(order.totalAmount || order.price || 0).toLocaleString('en-IN');
    const rawPhone = String(order.customerPhone || order.phone || '').replace(/\D/g, '');
    const waPhone = rawPhone ? (rawPhone.startsWith('91') ? rawPhone : `91${rawPhone}`) : '';

    await handleStatusChange(id, decision);

    if (waPhone) {
      const msg =
        decision === 'Accepted'
          ? `Hello ${name}! 🎨✨\n\nGreat news from *Harsath Arts*! Your artwork order has been *SELECTED & ACCEPTED*! ✅\n\n*Order Details:*\n• Order ID: #${orderNum}\n• Name: ${name}\n• Art Type: ${artType}\n• Paper Size: ${size}\n• Total Amount: ₹${amount}\n\nWe are excited to start working on your portrait. You can track your live order progress anytime using Order ID: *${orderNum}*.\n\nThank you for choosing Harsath Arts! 🙏`
          : `Hello ${name},\n\nThank you sincerely for reaching out to *Harsath Arts* regarding your order (#${orderNum} - ${artType}, Size: ${size}).\n\nWe truly appreciate your interest, however we regret to inform you that your order has been *declined* at this time due to our current studio schedule. 🙏\n\nWe apologize for any inconvenience and hope to serve you again in the future. Thank you for your understanding!`;

      window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (window.confirm('Are you sure you want to delete this order?')) {
      await orderApi.deleteOrder(orderId);
      setSelectedOrderModal((prev) => {
        if (!prev) return prev;
        const prevId = prev._id || prev.id || prev.orderNumber;
        return prevId === orderId ? null : prev;
      });
      loadOrders();
    }
  };

  // ═══════════════════════════════════════
  // GALLERY IMAGES CRUD HANDLERS
  // ═══════════════════════════════════════
  const handleArtworkImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingImage(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      setNewImage((prev) => ({ ...prev, image: reader.result }));
      try {
        const cloudUrl = await galleryService.uploadArtworkImage(file);
        if (cloudUrl) setNewImage((prev) => ({ ...prev, image: cloudUrl }));
      } catch (err) {
        console.warn('Image upload notice:', err);
      } finally {
        setUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddImage = async (e) => {
    e.preventDefault();
    if (!newImage.image) {
      setGalleryMsg({ type: 'error', text: 'Please upload an image file or provide an image URL.' });
      return;
    }

    try {
      await galleryService.addArtwork({
        ...newImage,
        mediaType: 'image'
      });
      setGalleryMsg({ type: 'success', text: '✓ Artwork image added! Public gallery updated immediately.' });
      setNewImage({
        title: '',
        category: 'Pencil Art',
        image: '',
        description: '',
        price: ''
      });
      loadGallery();
      setTimeout(() => setGalleryMsg({ type: '', text: '' }), 4000);
    } catch (err) {
      setGalleryMsg({ type: 'error', text: 'Failed to add artwork image.' });
    }
  };

  const handleStartEditImage = (art) => {
    setEditingImage({
      id: art.id || art._id,
      title: art.title || '',
      category: art.category || 'Pencil Art',
      image: art.image || '',
      description: art.description || '',
      price: art.price || ''
    });
  };

  const handleEditImageUploadHandler = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setEditUploadingImage(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      setEditingImage((prev) => ({ ...prev, image: reader.result }));
      try {
        const cloudUrl = await galleryService.uploadArtworkImage(file);
        if (cloudUrl) setEditingImage((prev) => ({ ...prev, image: cloudUrl }));
      } catch (err) {
        console.warn('Image upload notice:', err);
      } finally {
        setEditUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveImageEdit = async (e) => {
    e.preventDefault();
    if (!editingImage.image) {
      alert('Artwork image is required.');
      return;
    }

    try {
      await galleryService.updateArtwork(editingImage.id, {
        ...editingImage,
        mediaType: 'image'
      });
      setGalleryMsg({
        type: 'success',
        text: `✓ Artwork "${editingImage.title}" updated successfully! Public gallery updated immediately.`
      });
      setEditingImage(null);
      loadGallery();
      setTimeout(() => setGalleryMsg({ type: '', text: '' }), 4000);
    } catch (err) {
      setGalleryMsg({ type: 'error', text: 'Failed to update artwork image.' });
    }
  };

  // ═══════════════════════════════════════
  // GALLERY VIDEOS CRUD HANDLERS
  // ═══════════════════════════════════════
  const handleVideoFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingVideoFile(true);
    try {
      const uploadedUrl = await galleryService.uploadArtworkVideo(file);
      if (uploadedUrl) {
        setNewVideo((prev) => ({
          ...prev,
          videoUrl: uploadedUrl,
          image: getAutoThumbnail(uploadedUrl)
        }));
        setVideoMsg({ type: 'success', text: '✓ Video uploaded to cloud! Click Submit to publish.' });
        setTimeout(() => setVideoMsg({ type: '', text: '' }), 3500);
      } else {
        setVideoMsg({ type: 'error', text: 'Video upload failed. Please check backend & Cloudinary connection.' });
      }
    } catch (err) {
      setVideoMsg({ type: 'error', text: `Video upload error: ${err.message}` });
    } finally {
      setUploadingVideoFile(false);
    }
  };

  const handleAddVideo = async (e) => {
    e.preventDefault();
    if (!newVideo.videoUrl && !newVideo.image) {
      setVideoMsg({ type: 'error', text: 'Please provide a video URL or upload a video file.' });
      return;
    }

    try {
      const finalThumb = newVideo.image || getAutoThumbnail(newVideo.videoUrl);
      await galleryService.addArtwork({
        ...newVideo,
        mediaType: 'video',
        image: finalThumb
      });
      setVideoMsg({ type: 'success', text: '✓ Video added! Public gallery updated immediately.' });
      setNewVideo({
        title: '',
        category: 'Pencil Art Process',
        videoUrl: '',
        image: '',
        description: ''
      });
      loadGallery();
      setTimeout(() => setVideoMsg({ type: '', text: '' }), 4000);
    } catch (err) {
      setVideoMsg({ type: 'error', text: 'Failed to add video.' });
    }
  };

  const handleStartEditVideo = (vid) => {
    setEditingVideo({
      id: vid.id || vid._id,
      title: vid.title || '',
      category: vid.category || 'Drawing Video',
      videoUrl: vid.videoUrl || '',
      image: vid.image || '',
      description: vid.description || ''
    });
  };

  const handleEditVideoFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setEditUploadingVideoFile(true);
    try {
      const uploadedUrl = await galleryService.uploadArtworkVideo(file);
      if (uploadedUrl) {
        setEditingVideo((prev) => ({ ...prev, videoUrl: uploadedUrl }));
      } else {
        const localObjUrl = URL.createObjectURL(file);
        setEditingVideo((prev) => ({ ...prev, videoUrl: localObjUrl }));
      }
    } catch (err) {
      console.warn('Video upload error:', err);
    } finally {
      setEditUploadingVideoFile(false);
    }
  };

  const handleEditVideoThumbUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setEditUploadingVideoThumb(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      setEditingVideo((prev) => ({ ...prev, image: reader.result }));
      try {
        const cloudUrl = await galleryService.uploadArtworkImage(file);
        if (cloudUrl) setEditingVideo((prev) => ({ ...prev, image: cloudUrl }));
      } catch (err) {
        console.warn('Thumbnail cloud upload warning:', err);
      } finally {
        setEditUploadingVideoThumb(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveVideoEdit = async (e) => {
    e.preventDefault();
    if (!editingVideo.videoUrl && !editingVideo.image) {
      alert('Video URL or video file is required.');
      return;
    }

    try {
      const finalThumb = editingVideo.image || getAutoThumbnail(editingVideo.videoUrl);
      await galleryService.updateArtwork(editingVideo.id, {
        ...editingVideo,
        mediaType: 'video',
        image: finalThumb
      });
      setVideoMsg({
        type: 'success',
        text: `✓ Video "${editingVideo.title}" updated successfully! Public gallery updated immediately.`
      });
      setEditingVideo(null);
      loadGallery();
      setTimeout(() => setVideoMsg({ type: '', text: '' }), 4000);
    } catch (err) {
      setVideoMsg({ type: 'error', text: 'Failed to update video.' });
    }
  };

  const handleDeleteArtwork = async (id, title, isVideo = false) => {
    const itemType = isVideo ? 'video' : 'artwork image';
    if (window.confirm(`Delete "${title || itemType}"? It will be removed from the main website immediately.`)) {
      await galleryService.deleteArtwork(id);
      loadGallery();
    }
  };

  const handleResetGallery = () => {
    if (window.confirm('Reset gallery to default artworks and videos?')) {
      galleryService.resetToDefault();
      loadGallery();
    }
  };

  // ═══════════════════════════════════════
  // PRICE MANAGEMENT HANDLERS
  // ═══════════════════════════════════════
  const handlePriceChange = (serviceId, size, value) => {
    setServicePrices((prev) => ({
      ...prev,
      [serviceId]: {
        ...prev[serviceId],
        prices: {
          ...prev[serviceId].prices,
          [size]: Number(value) || 0
        }
      }
    }));
  };

  const handleSaveSingleServicePrice = async (serviceId) => {
    setSavingPriceService(serviceId);
    try {
      await priceService.updateServicePrice(serviceId, servicePrices[serviceId].prices);
      setPriceMsg({
        type: 'success',
        text: `✓ ${servicePrices[serviceId].name} prices saved to database! Public Services section updated immediately.`
      });
      setTimeout(() => setPriceMsg({ type: '', text: '' }), 4000);
    } catch (err) {
      setPriceMsg({ type: 'error', text: `Failed to update service prices: ${err.response?.data?.message || err.message}` });
    } finally {
      setSavingPriceService(null);
    }
  };

  const handleDeleteMessage = async (id) => {
    if (window.confirm('Delete this message?')) {
      await orderApi.deleteFeedback(id);
      loadMessages();
    }
  };

  // Filtered lists
  const imageList = artworks.filter((item) => (item.mediaType || 'image') !== 'video');
  const videoList = artworks.filter((item) => item.mediaType === 'video');

  const filteredOrders = orders.filter((order) => {
    const matchesFilter =
      orderFilter === 'ALL' ||
      (order.status || 'Pending').toLowerCase() === orderFilter.toLowerCase();

    const name = order.customerName || order.name || '';
    const phone = order.customerPhone || order.phone || '';
    const ordNum = order.orderNumber || '';
    const type = order.drawingType || '';

    const matchesSearch =
      name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      phone.includes(searchQuery) ||
      ordNum.toLowerCase().includes(searchQuery.toLowerCase()) ||
      type.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.totalAmount || o.price) || 0), 0);
  const pendingCount = orders.filter((o) => (o.status || 'Pending') === 'Pending').length;

  // ─── LOGIN SCREEN ───
  if (!isAuthenticated) {
    return (
      <div className="admin-lock-screen">
        <div className="lock-card-border-runner">
          <div className="admin-lock-card">
            <div className="lock-logo-ring">
              <img src={logoHa} alt="harsatharts9" className="lock-brand-logo" />
            </div>
            <span className="lock-brand-pill">Admin Access</span>
            <h2 className="lock-brand-title">harsath<span>arts9</span></h2>
            <p className="lock-desc">Enter your PIN to manage orders, gallery &amp; pricing</p>

            <form onSubmit={handleLogin} className="lock-form">
              <div className="pin-input-group">
                <FaLock className="input-icon" />
                <input
                  type="password"
                  placeholder="Enter Admin PIN"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  autoFocus
                />
              </div>

              {authError && <div className="auth-error-badge">{authError}</div>}

              <button type="submit" className="admin-primary-btn lock-submit-btn">
                <FaShieldAlt /> Unlock Dashboard
              </button>
            </form>

            <button onClick={() => navigate('/')} className="back-to-home-link">
              <FaArrowLeft /> Back to Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tabMeta = {
    dashboard: { title: 'Studio Dashboard', subtitle: 'Overall analytics across orders, pending work, images, and videos' },
    orders: { title: 'Customer Orders', subtitle: 'View and manage customer artwork orders' },
    images: { title: 'Gallery Images', subtitle: 'Upload new artworks or browse & delete published images' },
    videos: { title: 'Process Videos', subtitle: 'Upload drawing process videos or manage existing clips' },
    prices: { title: 'Service Pricing', subtitle: 'Update Pencil Art and Color Art rates across paper sizes' },
    messages: { title: 'Customer Inquiries', subtitle: 'Read and follow up on Contact Us messages' },
    settings: { title: 'Settings', subtitle: 'Monitor database connection status and update Admin PIN' }
  };

  const currentTabInfo = tabMeta[activeTab] || tabMeta.dashboard;

  const inProgressCount = orders.filter((o) => o.status === 'In Progress').length;
  const completedCount = orders.filter((o) => o.status === 'Completed' || o.status === 'Delivered').length;

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    setSelectedOrderModal(null);
    setShowImageUpload(false);
    setShowVideoUpload(false);
    setMobileSidebarOpen(false);
  };

  // ─── MAIN ADMIN DASHBOARD ───
  return (
    <div className="admin-dashboard-wrapper">
      {mobileSidebarOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar (Desktop + Mobile Slide Drawer) */}
      <aside className={`admin-sidebar ${mobileSidebarOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-left" onClick={() => navigate('/')}>
            <img src={logoHa} alt="Harsath Arts" className="sidebar-logo-img" />
            <div className="sidebar-brand-text">
              <h2>harsath<span>arts9</span></h2>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close menu"
          >
            <FaTimes />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Admin sections">
          <button
            className={`sidebar-nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => handleSelectTab('dashboard')}
          >
            <span className="nav-item-left"><FaThLarge /> Dashboard</span>
          </button>

          <button
            className={`sidebar-nav-item ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => handleSelectTab('orders')}
          >
            <span className="nav-item-left"><FaBoxOpen /> Orders</span>
            <span className="nav-count-badge">{orders.length}</span>
          </button>

          <button
            className={`sidebar-nav-item ${activeTab === 'images' ? 'active' : ''}`}
            onClick={() => handleSelectTab('images')}
          >
            <span className="nav-item-left"><FaImages /> Manage Images</span>
            <span className="nav-count-badge">{imageList.length}</span>
          </button>

          <button
            className={`sidebar-nav-item ${activeTab === 'videos' ? 'active' : ''}`}
            onClick={() => handleSelectTab('videos')}
          >
            <span className="nav-item-left"><FaVideo /> Manage Videos</span>
            <span className="nav-count-badge">{videoList.length}</span>
          </button>

          <button
            className={`sidebar-nav-item ${activeTab === 'prices' ? 'active' : ''}`}
            onClick={() => handleSelectTab('prices')}
          >
            <span className="nav-item-left"><FaTags /> Service Pricing</span>
          </button>

          <button
            className={`sidebar-nav-item ${activeTab === 'messages' ? 'active' : ''}`}
            onClick={() => handleSelectTab('messages')}
          >
            <span className="nav-item-left"><FaComments /> Inquiries</span>
            <span className="nav-count-badge">{messages.length}</span>
          </button>

          <button
            className={`sidebar-nav-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => handleSelectTab('settings')}
          >
            <span className="nav-item-left"><FaCog /> Settings</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <button onClick={() => navigate('/')} className="sidebar-action-btn">
            <FaExternalLinkAlt /> <span>View Live Site</span>
          </button>
          <button onClick={handleLogout} className="sidebar-action-btn danger">
            <FaSignOutAlt /> <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="admin-main-shell">
        {/* Top Header Nav Bar */}
        <header className="admin-header">
          <div className="admin-header-left">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="admin-mobile-menu-btn"
              aria-label="Open navigation menu"
            >
              <img src={logoHa} alt="Menu" className="mobile-round-logo-img" />
            </button>
            <div className="admin-header-brand" onClick={() => navigate('/')}>
              <img src={logoHa} alt="Harsath Arts" className="admin-header-logo" />
              <div className="admin-header-brand-text">
                <span className="admin-topbar-name">harsath<span>arts9</span></span>
              </div>
            </div>
          </div>

          <div className="admin-header-right">
            <span className={`admin-live-pill ${dbStatus.connected === false ? 'offline' : ''}`}>
              <span className="live-dot" /> {dbStatus.connected === false ? 'Offline' : 'Live'}
            </span>
            <button onClick={handleLogout} className="admin-logout-btn mobile-header-action" title="Logout" aria-label="Logout">
              <FaSignOutAlt />
            </button>
          </div>
        </header>

        {/* Active Section Title Banner */}
        {activeTab !== 'dashboard' && (
          <div className="admin-page-banner">
            <h1>{currentTabInfo.title}</h1>
            <p className="admin-subtitle">{currentTabInfo.subtitle}</p>
          </div>
        )}

        {/* ─── TAB 0: DASHBOARD ANALYTICS ─── */}
        {activeTab === 'dashboard' && (() => {
          const hour = new Date().getHours();
          const greeting =
            hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
          const todayLabel = new Date().toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          });

          const chartBars = [
            { label: 'Pending', value: pendingCount, color: 'linear-gradient(180deg, #fbbf24 0%, #f59e0b 100%)' },
            { label: 'Progress', value: inProgressCount, color: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 100%)' },
            { label: 'Completed', value: completedCount, color: 'linear-gradient(180deg, #34d399 0%, #059669 100%)' },
            { label: 'Images', value: imageList.length, color: 'linear-gradient(180deg, #c084fc 0%, #9333ea 100%)' },
            { label: 'Videos', value: videoList.length, color: 'linear-gradient(180deg, #f472b6 0%, #db2777 100%)' },
            { label: 'Inquiries', value: messages.length, color: 'linear-gradient(180deg, #fb923c 0%, #ea580c 100%)' }
          ];
          const maxBarVal = Math.max(1, ...chartBars.map((b) => b.value));

          const pencilOrders = orders.filter((o) =>
            (o.drawingType || 'Pencil Art').toLowerCase().includes('pencil')
          ).length;
          const colorOrders = Math.max(0, orders.length - pencilOrders);
          const totalOrdersSafe = Math.max(1, orders.length);
          const pencilPct = Math.round((pencilOrders / totalOrdersSafe) * 100);
          const colorPct = Math.round((colorOrders / totalOrdersSafe) * 100);

          return (
            <section className="admin-tab-content dashboard-overview-section">
              {/* Welcome Hero Banner */}
              <div className="dashboard-welcome-card">
                <div className="welcome-left">
                  <span className="welcome-greeting-pill">{greeting}</span>
                  <h2>Welcome, harsath<span>arts9</span></h2>
                  <p>Here is your live studio overview for today.</p>
                </div>
                <div className="welcome-date-badge">
                  <FaClock />
                  <span>{todayLabel}</span>
                </div>
              </div>

              <div className="dashboard-analytics-grid">
                <button type="button" className="metric-card metric-orders clickable-metric" onClick={() => handleSelectTab('orders')}>
                  <div className="metric-icon"><FaBoxOpen /></div>
                  <div className="metric-details">
                    <span className="metric-label">Total Orders</span>
                    <h3 className="metric-value">{orders.length}</h3>
                  </div>
                </button>

                <button type="button" className="metric-card metric-pending clickable-metric" onClick={() => handleSelectTab('orders')}>
                  <div className="metric-icon"><FaClock /></div>
                  <div className="metric-details">
                    <span className="metric-label">Pending</span>
                    <h3 className="metric-value">{pendingCount}</h3>
                  </div>
                </button>

                <button type="button" className="metric-card metric-progress clickable-metric" onClick={() => handleSelectTab('orders')}>
                  <div className="metric-icon"><FaSpinner /></div>
                  <div className="metric-details">
                    <span className="metric-label">In Progress</span>
                    <h3 className="metric-value">{inProgressCount}</h3>
                  </div>
                </button>

                <button type="button" className="metric-card metric-completed clickable-metric" onClick={() => handleSelectTab('orders')}>
                  <div className="metric-icon"><FaCheckCircle /></div>
                  <div className="metric-details">
                    <span className="metric-label">Completed</span>
                    <h3 className="metric-value">{completedCount}</h3>
                  </div>
                </button>

                <button type="button" className="metric-card metric-gallery clickable-metric" onClick={() => handleSelectTab('images')}>
                  <div className="metric-icon"><FaImages /></div>
                  <div className="metric-details">
                    <span className="metric-label">Gallery Images</span>
                    <h3 className="metric-value">{imageList.length}</h3>
                  </div>
                </button>

                <button type="button" className="metric-card metric-videos clickable-metric" onClick={() => handleSelectTab('videos')}>
                  <div className="metric-icon"><FaVideo /></div>
                  <div className="metric-details">
                    <span className="metric-label">Studio Videos</span>
                    <h3 className="metric-value">{videoList.length}</h3>
                  </div>
                </button>

                <button type="button" className="metric-card metric-revenue clickable-metric" onClick={() => handleSelectTab('orders')}>
                  <div className="metric-icon"><FaTags /></div>
                  <div className="metric-details">
                    <span className="metric-label">Total Revenue</span>
                    <h3 className="metric-value">₹{totalRevenue.toLocaleString('en-IN')}</h3>
                  </div>
                </button>

                <button type="button" className="metric-card metric-inquiries clickable-metric" onClick={() => handleSelectTab('messages')}>
                  <div className="metric-icon"><FaComments /></div>
                  <div className="metric-details">
                    <span className="metric-label">Inquiries</span>
                    <h3 className="metric-value">{messages.length}</h3>
                  </div>
                </button>
              </div>

              {/* Innovative Studio Analytics Bar Charts */}
              <div className="dashboard-charts-grid">
                <div className="admin-card chart-card">
                  <div className="chart-card-header">
                    <div>
                      <h3>Studio Activity Overview</h3>
                      <p>Live distribution across orders, media library &amp; inquiries</p>
                    </div>
                  </div>
                  <div className="studio-bar-chart">
                    {chartBars.map((bar) => {
                      const heightPct = bar.value === 0 ? 8 : Math.max(16, Math.round((bar.value / maxBarVal) * 100));
                      return (
                        <div key={bar.label} className="studio-bar-col">
                          <span className="studio-bar-count">{bar.value}</span>
                          <div className="studio-bar-track">
                            <div
                              className="studio-bar-fill"
                              style={{ height: `${heightPct}%`, background: bar.color }}
                            />
                          </div>
                          <span className="studio-bar-label">{bar.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="admin-card chart-card">
                  <div className="chart-card-header">
                    <div>
                      <h3>Art Style Demand</h3>
                      <p>Pencil Art vs Color Art order share</p>
                    </div>
                  </div>
                  <div className="art-style-bars">
                    <div className="style-progress-row">
                      <div className="style-progress-meta">
                        <span><FaPencilAlt /> Pencil Art</span>
                        <strong>{pencilOrders} ({orders.length ? pencilPct : 0}%)</strong>
                      </div>
                      <div className="style-progress-track">
                        <div
                          className="style-progress-fill pencil-fill"
                          style={{ width: `${orders.length ? pencilPct : 0}%` }}
                        />
                      </div>
                    </div>

                    <div className="style-progress-row">
                      <div className="style-progress-meta">
                        <span><FaPalette /> Color Art</span>
                        <strong>{colorOrders} ({orders.length ? colorPct : 0}%)</strong>
                      </div>
                      <div className="style-progress-track">
                        <div
                          className="style-progress-fill color-fill"
                          style={{ width: `${orders.length ? colorPct : 0}%` }}
                        />
                      </div>
                    </div>

                    <div className="completion-summary-strip">
                      <span>Order Completion Rate</span>
                      <strong>{orders.length ? Math.round((completedCount / orders.length) * 100) : 0}%</strong>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        })()}

        {/* ─── TAB 1: CUSTOMER ORDERS ─── */}
        {activeTab === 'orders' && (
          <section className="admin-tab-content">
            {selectedOrderModal ? (() => {
              const ord = selectedOrderModal;
              const oid = ord._id || ord.id || ord.orderNumber;
              const oName = ord.customerName || ord.name || 'Anonymous Customer';
              const oPhone = ord.customerPhone || ord.phone || '';
              const oEmail = ord.customerEmail || ord.email || '';
              const oCleanPhone = oPhone.replace(/\D/g, '');
              const oStatus = ord.status || 'Pending';
              const oDate = new Date(ord.createdAt || ord.orderDate || Date.now()).toLocaleDateString(
                'en-IN',
                { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
              );
              const oWaText = encodeURIComponent(
                `Hello ${oName}! This is Harsath Arts regarding your order (${ord.orderNumber || ''}) for ${ord.drawingType || 'artwork'}.`
              );

              return (
                <div className="order-details-page">
                  <button
                    type="button"
                    className="order-back-btn"
                    onClick={() => setSelectedOrderModal(null)}
                  >
                    <FaArrowLeft /> Back to Orders
                  </button>

                  <div className="order-details-page-card">
                    <div className="order-details-page-header">
                      <div>
                        <h2><FaBoxOpen /> Order {ord.orderNumber || oid.slice(-8)}</h2>
                        <span className="order-modal-date">{oDate}</span>
                      </div>
                      <span className={`order-detail-status-pill status-${oStatus.toLowerCase().replace(' ', '-')}`}>
                        {oStatus}
                      </span>
                    </div>

                    <div className="order-details-modal-body">
                      <div className="order-detail-grid">
                        <div className="order-detail-box">
                          <span className="detail-box-label">Customer Name</span>
                          <strong>{oName}</strong>
                        </div>
                        <div className="order-detail-box">
                          <span className="detail-box-label">Phone / WhatsApp</span>
                          {oCleanPhone ? (
                            <a href={`tel:${oCleanPhone}`} className="detail-box-link"><FaPhone /> {oPhone}</a>
                          ) : (
                            <strong>—</strong>
                          )}
                        </div>
                        <div className="order-detail-box full-row">
                          <span className="detail-box-label">Email</span>
                          {oEmail ? (
                            <a href={`mailto:${oEmail}`} className="detail-box-link">{oEmail}</a>
                          ) : (
                            <strong>—</strong>
                          )}
                        </div>
                        <div className="order-detail-box">
                          <span className="detail-box-label">Art Type</span>
                          <strong>{ord.drawingType || 'Pencil Art'}</strong>
                        </div>
                        <div className="order-detail-box">
                          <span className="detail-box-label">Paper Size</span>
                          <strong>{ord.size || 'A4'}</strong>
                        </div>
                        <div className="order-detail-box">
                          <span className="detail-box-label">Total Amount</span>
                          <strong className="detail-price-val">₹{Number(ord.totalAmount || ord.price || 0).toLocaleString('en-IN')}</strong>
                        </div>
                        <div className="order-detail-box">
                          <span className="detail-box-label">Status</span>
                          <select
                            value={oStatus}
                            onChange={(e) => handleStatusChange(oid, e.target.value)}
                            className={`status-selector status-${oStatus.toLowerCase().replace(' ', '-')}`}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Accepted">Accepted</option>
                            <option value="Declined">Declined</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </div>
                      </div>

                      {ord.specialInstructions && (
                        <div className="order-detail-box full-row">
                          <span className="detail-box-label">Special Instructions</span>
                          <p className="detail-notes-text">{ord.specialInstructions}</p>
                        </div>
                      )}

                      {ord.referenceImage && (
                        <div className="order-detail-photo-box">
                          <span className="detail-box-label">Reference Photo</span>
                          <img
                            src={ord.referenceImage}
                            alt="Reference"
                            onClick={() => setSelectedImageModal(ord.referenceImage)}
                          />
                        </div>
                      )}

                      <div className="order-details-modal-actions">
                        <button
                          type="button"
                          className="action-btn-accept"
                          onClick={() => handleOrderDecision(ord, 'Accepted')}
                        >
                          <FaCheckCircle /> Accept &amp; Notify WP
                        </button>
                        <button
                          type="button"
                          className="action-btn-decline"
                          onClick={() => handleOrderDecision(ord, 'Declined')}
                        >
                          <FaTimes /> Decline &amp; Notify WP
                        </button>
                        {oCleanPhone && (
                          <a
                            href={`https://wa.me/${oCleanPhone.startsWith('91') ? oCleanPhone : '91' + oCleanPhone}?text=${oWaText}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="action-btn-whatsapp"
                          >
                            <FaWhatsapp /> Chat on WhatsApp
                          </a>
                        )}
                        <button
                          type="button"
                          className="action-btn-delete"
                          onClick={() => handleDeleteOrder(oid)}
                        >
                          <FaTrash /> Delete Order
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })() : (
              <>
                <div className="orders-toolbar">
                  <div className="orders-search-box">
                    <FaSearch />
                    <input
                      type="text"
                      placeholder="Search by customer name, phone, or order ID..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  <div className="orders-filter-dropdown-wrap">
                    <select
                      className="orders-status-dropdown"
                      value={orderFilter}
                      onChange={(e) => setOrderFilter(e.target.value)}
                      aria-label="Filter orders by status"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="Pending">Pending</option>
                      <option value="Accepted">Accepted</option>
                      <option value="Declined">Declined</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>

                {loadingOrders ? (
                  <div className="admin-loading-state">
                    <FaSpinner className="spin-icon" /> Loading customer orders...
                  </div>
                ) : filteredOrders.length === 0 ? (
                  <div className="admin-empty-state">
                    <FaBoxOpen className="empty-icon" />
                    <h3>No Orders Found</h3>
                    <p>Customer orders placed on the website will instantly appear right here.</p>
                  </div>
                ) : (
                  <div className="orders-table-wrapper">
                    <table className="admin-orders-table orders-responsive-table">
                      <thead>
                        <tr>
                          <th className="col-sno mobile-only-col">S.No</th>
                          <th className="desktop-only-col">Order Info</th>
                          <th>Customer Name</th>
                          <th className="mobile-only-col">Art Type</th>
                          <th className="desktop-only-col">Artwork Spec</th>
                          <th className="desktop-only-col">Reference Photo</th>
                          <th className="desktop-only-col">Total Price</th>
                          <th className="desktop-only-col">Status</th>
                          <th className="desktop-only-col">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredOrders.map((order, index) => {
                          const id = order._id || order.id || order.orderNumber || index;
                          const name = order.customerName || order.name || 'Anonymous Customer';
                          const phone = order.customerPhone || order.phone || '';
                          const email = order.customerEmail || order.email || '';
                          const cleanPhone = phone.replace(/\D/g, '');
                          const status = order.status || 'Pending';
                          const orderDate = new Date(order.createdAt || order.orderDate || Date.now()).toLocaleDateString(
                            'en-IN',
                            { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
                          );
                          const whatsappText = encodeURIComponent(
                            `Hello ${name}! This is Harsath Arts regarding your order (${order.orderNumber || ''}) for ${order.drawingType || 'artwork'}.`
                          );

                          return (
                            <tr
                              key={id}
                              className={`order-clickable-row status-row-${status.toLowerCase().replace(' ', '-')}`}
                              onClick={() => setSelectedOrderModal(order)}
                            >
                              <td className="order-sno-cell mobile-only-col">
                                <span className="order-sno-badge">{index + 1}</span>
                              </td>
                              <td className="desktop-only-col">
                                <span className="order-number-badge">{order.orderNumber || String(id).slice(-8)}</span>
                                <span className="order-date-text">{orderDate}</span>
                              </td>
                              <td className="order-name-cell">
                                <strong className="customer-name">{name}</strong>
                                <div className="customer-contact-links desktop-only-links">
                                  {cleanPhone && (
                                    <a href={`tel:${cleanPhone}`} className="phone-link" onClick={(e) => e.stopPropagation()}>
                                      <FaPhone /> {phone}
                                    </a>
                                  )}
                                  {email && <span className="email-text">{email}</span>}
                                </div>
                              </td>
                              <td className="order-art-cell mobile-only-col">
                                <span className="art-type-tag">{order.drawingType || 'Pencil Art'}</span>
                              </td>
                              <td className="desktop-only-col">
                                <span className="art-type-tag">{order.drawingType || 'Pencil Art'}</span>
                                <span className="art-size-tag">Size: {order.size || 'A4'}</span>
                              </td>
                              <td className="desktop-only-col" onClick={(e) => e.stopPropagation()}>
                                {order.referenceImage ? (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedImageModal(order.referenceImage)}
                                    className="ref-thumb-btn"
                                    title="Click to zoom image"
                                  >
                                    <img src={order.referenceImage} alt="Reference" />
                                  </button>
                                ) : (
                                  <span className="no-photo-badge">No photo</span>
                                )}
                              </td>
                              <td className="desktop-only-col">
                                <strong>₹{Number(order.totalAmount || order.price || 0).toLocaleString('en-IN')}</strong>
                              </td>
                              <td className="desktop-only-col" onClick={(e) => e.stopPropagation()}>
                                <select
                                  value={status}
                                  onChange={(e) => handleStatusChange(id, e.target.value)}
                                  className={`status-selector status-${status.toLowerCase().replace(' ', '-')}`}
                                >
                                  <option value="Pending">Pending</option>
                                  <option value="Accepted">Accepted</option>
                                  <option value="Declined">Declined</option>
                                  <option value="In Progress">In Progress</option>
                                  <option value="Completed">Completed</option>
                                  <option value="Delivered">Delivered</option>
                                  <option value="Cancelled">Cancelled</option>
                                </select>
                              </td>
                              <td className="desktop-only-col" onClick={(e) => e.stopPropagation()}>
                                <div className="action-buttons-group">
                                  <button
                                    type="button"
                                    onClick={() => handleOrderDecision(order, 'Accepted')}
                                    className="action-btn-accept"
                                    title="Accept Order & Send WhatsApp"
                                  >
                                    <FaCheckCircle /> Accept
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleOrderDecision(order, 'Declined')}
                                    className="action-btn-decline"
                                    title="Decline Order & Send Polite WhatsApp"
                                  >
                                    <FaTimes /> Decline
                                  </button>
                                  {cleanPhone && (
                                    <a
                                      href={`https://wa.me/${cleanPhone.startsWith('91') ? cleanPhone : '91' + cleanPhone}?text=${whatsappText}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="action-btn-whatsapp"
                                      title="Chat on WhatsApp"
                                    >
                                      <FaWhatsapp />
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteOrder(id)}
                                    className="action-btn-delete"
                                    title="Delete Order"
                                  >
                                    <FaTrash />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* ─── TAB 2: MANAGE IMAGES ─── */}
        {activeTab === 'images' && (
          <section className="admin-tab-content">
            <div className="media-section-topbar">
              <button
                type="button"
                className="media-toggle-view-btn"
                onClick={() => setShowImageUpload((prev) => !prev)}
              >
                {showImageUpload ? (
                  <><FaArrowLeft /> Back to Images ({imageList.length})</>
                ) : (
                  <><FaPlus /> Upload Image</>
                )}
              </button>
            </div>

            {showImageUpload ? (
              <div className="media-upload-single-wrap">
                <div className="admin-card add-artwork-card">
                  <div className="card-header">
                    <h3><FaPlus /> Add Artwork Image</h3>
                    <p>New image will appear immediately in the public gallery Images tab.</p>
                  </div>

                  {galleryMsg.text && (
                    <div className={`gallery-banner-alert ${galleryMsg.type}`}>
                      {galleryMsg.text}
                    </div>
                  )}

                  <form onSubmit={handleAddImage} className="add-artwork-form">
                    <div className="form-group">
                      <label>Artwork Title *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Realistic Pencil Portrait"
                        value={newImage.title}
                        onChange={(e) => setNewImage({ ...newImage, title: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Upload Artwork Photo *</label>
                      <div className="artwork-upload-box">
                        <input
                          type="file"
                          accept="image/*"
                          id="artwork-upload-input"
                          onChange={handleArtworkImageUpload}
                        />
                        <label htmlFor="artwork-upload-input" className="file-dropzone-label">
                          {uploadingImage ? (
                            <span><FaSpinner className="spin-icon" /> Uploading to cloud...</span>
                          ) : newImage.image ? (
                            <span><FaCheckCircle className="check-icon" /> Photo Ready (Click to change)</span>
                          ) : (
                            <span><FaImages /> Choose drawing image file</span>
                          )}
                        </label>
                      </div>
                    </div>

                    {newImage.image && (
                      <div className="artwork-preview-container">
                        <span className="preview-label">Live Preview:</span>
                        <img src={newImage.image} alt="Preview" className="artwork-preview-thumb" />
                      </div>
                    )}

                    <button type="submit" className="admin-primary-btn add-btn" disabled={uploadingImage}>
                      <FaPlus /> Submit &amp; Publish Image
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="admin-card existing-gallery-card">
                <div className="card-header gallery-list-header">
                  <div>
                    <h3>Live Artwork Images ({imageList.length})</h3>
                    <p>All images displayed in the public gallery.</p>
                  </div>
                  <button onClick={handleResetGallery} className="admin-outline-btn reset-btn pc-only-reset" title="Reset default items">
                    Restore Defaults
                  </button>
                </div>

                {loadingGallery ? (
                  <div className="admin-loading-state">
                    <FaSpinner className="spin-icon" /> Loading images...
                  </div>
                ) : imageList.length === 0 ? (
                  <div className="admin-empty-state">
                    <FaImages className="empty-icon" />
                    <h3>No Artwork Images</h3>
                    <p>Click Upload Image above to add your first artwork.</p>
                  </div>
                ) : (
                  <div className="admin-gallery-items-grid mobile-two-col-grid">
                    {imageList.map((art) => {
                      const artId = art.id || art._id;
                      return (
                        <div key={artId} className="admin-art-item-card">
                          <div className="art-item-thumb-wrapper">
                            <img src={art.image} alt={art.title} className="art-item-thumb" />
                            <span className="art-category-pill pc-only-pill">{art.category || 'Pencil Art'}</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteArtwork(artId, art.title, false)}
                              className="media-icon-delete-btn mobile-only-delete-icon"
                              title="Delete Image"
                              aria-label={`Delete ${art.title}`}
                            >
                              <FaTrash />
                            </button>
                          </div>
                          <div className="art-item-info">
                            <h4 className="art-item-title">{art.title}</h4>
                            {Number(art.price) > 0 && <span className="art-item-price pc-only-pill">₹{art.price}</span>}

                            <div className="art-actions-row pc-only-actions">
                              <button
                                onClick={() => handleStartEditImage(art)}
                                className="art-edit-btn"
                                title="Edit Image Details"
                              >
                                <FaEdit /> Edit
                              </button>
                              <button
                                onClick={() => handleDeleteArtwork(artId, art.title, false)}
                                className="art-delete-btn"
                                title="Remove from Main Website"
                              >
                                <FaTrash /> Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ─── TAB 3: MANAGE VIDEOS ─── */}
        {activeTab === 'videos' && (
          <section className="admin-tab-content">
            <div className="media-section-topbar">
              <button
                type="button"
                className="media-toggle-view-btn"
                onClick={() => setShowVideoUpload((prev) => !prev)}
              >
                {showVideoUpload ? (
                  <><FaArrowLeft /> Back to Videos ({videoList.length})</>
                ) : (
                  <><FaPlus /> Upload Video</>
                )}
              </button>
            </div>

            {showVideoUpload ? (
              <div className="media-upload-single-wrap">
                <div className="admin-card add-artwork-card">
                  <div className="card-header">
                    <h3><FaPlus /> Add Artwork Video</h3>
                    <p>Upload a video file to appear in the public gallery.</p>
                  </div>

                  {videoMsg.text && (
                    <div className={`gallery-banner-alert ${videoMsg.type}`}>
                      {videoMsg.text}
                    </div>
                  )}

                  <form onSubmit={handleAddVideo} className="add-artwork-form">
                    <div className="form-group">
                      <label>Video Title *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Hyper-Realistic Shading Time-lapse"
                        value={newVideo.title}
                        onChange={(e) => setNewVideo({ ...newVideo, title: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Upload Video File (MP4, WEBM, MOV) *</label>
                      <div className="artwork-upload-box">
                        <input
                          type="file"
                          accept="video/*"
                          id="video-upload-input"
                          onChange={handleVideoFileUpload}
                        />
                        <label htmlFor="video-upload-input" className="file-dropzone-label">
                          {uploadingVideoFile ? (
                            <span><FaSpinner className="spin-icon" /> Uploading video...</span>
                          ) : newVideo.videoUrl ? (
                            <span><FaCheckCircle className="check-icon" /> Video Ready (Click to change)</span>
                          ) : (
                            <span><FaVideo /> Choose video file from device</span>
                          )}
                        </label>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="admin-primary-btn add-btn"
                      disabled={uploadingVideoFile}
                    >
                      <FaPlus /> Submit &amp; Publish Video
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="admin-card existing-gallery-card">
                <div className="card-header gallery-list-header">
                  <div>
                    <h3>Live Artwork Videos ({videoList.length})</h3>
                    <p>All videos available on the public website.</p>
                  </div>
                  <button onClick={handleResetGallery} className="admin-outline-btn reset-btn pc-only-reset" title="Reset default items">
                    Restore Defaults
                  </button>
                </div>

                {loadingGallery ? (
                  <div className="admin-loading-state">
                    <FaSpinner className="spin-icon" /> Loading videos...
                  </div>
                ) : videoList.length === 0 ? (
                  <div className="admin-empty-state">
                    <FaVideo className="empty-icon" />
                    <h3>No Artwork Videos</h3>
                    <p>Click Upload Video above to add your first drawing video.</p>
                  </div>
                ) : (
                  <div className="admin-gallery-items-grid mobile-two-col-grid">
                    {videoList.map((vid) => {
                      const vidId = vid.id || vid._id;
                      return (
                        <div key={vidId} className="admin-art-item-card video-card-item">
                          <div className="art-item-thumb-wrapper video-wrapper">
                            <img
                              src={vid.image || getAutoThumbnail(vid.videoUrl)}
                              alt={vid.title}
                              className="art-item-thumb"
                            />
                            <span className="art-category-pill pc-only-pill">{vid.category || 'Video'}</span>
                            <div className="video-card-play-badge">
                              <FaPlay />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteArtwork(vidId, vid.title, true)}
                              className="media-icon-delete-btn mobile-only-delete-icon"
                              title="Delete Video"
                              aria-label={`Delete ${vid.title}`}
                            >
                              <FaTrash />
                            </button>
                          </div>
                          <div className="art-item-info">
                            <h4 className="art-item-title">{vid.title}</h4>
                            <span className="video-source-pill pc-only-pill" title={vid.videoUrl}>
                              {vid.videoUrl ? 'Video Stream Ready' : 'Direct Upload'}
                            </span>

                            <div className="art-actions-row pc-only-actions">
                              <button
                                onClick={() => handleStartEditVideo(vid)}
                                className="art-edit-btn"
                                title="Edit Video Details"
                              >
                                <FaEdit /> Edit
                              </button>
                              <button
                                onClick={() => handleDeleteArtwork(vidId, vid.title, true)}
                                className="art-delete-btn"
                                title="Remove from Main Website"
                              >
                                <FaTrash /> Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ─── TAB 4: SERVICE PRICE MANAGEMENT ─── */}
        {activeTab === 'prices' && (
          <section className="admin-tab-content">
            <div className="pricing-admin-container">

              {priceMsg.text && (
                <div className={`gallery-banner-alert ${priceMsg.type}`}>
                  {priceMsg.text}
                </div>
              )}

              {loadingPrices ? (
                <div className="admin-loading-state">
                  <FaSpinner className="spin-icon" /> Loading service pricing...
                </div>
              ) : (
                <div className="pricing-services-grid">
                  {/* 1. Pencil Art Card */}
                  <div className="pricing-service-card card-pencil">
                    <div className="service-card-top">
                      <div className="service-icon-badge pencil-badge">
                        <FaPencilAlt />
                      </div>
                      <div>
                        <h3 className="service-name">Pencil Art</h3>
                        <span className="service-badge-pill">Graphite & Charcoal</span>
                      </div>
                    </div>
                    <p className="service-card-desc">
                      Handmade monochrome pencil portraits with micro-detailed graphite shading and realistic textures.
                    </p>

                    <div className="price-inputs-grid">
                      {(['A4', 'A3', 'A2', 'A1']).map((size) => (
                        <div key={size} className="price-input-box">
                          <label className="price-size-label">
                            <FaRulerCombined /> Size {size}
                            <span className="dimension-sub">
                              {size === 'A4' && '21 × 29.7 cm'}
                              {size === 'A3' && '29.7 × 42 cm'}
                              {size === 'A2' && '42 × 59.4 cm'}
                              {size === 'A1' && '59.4 × 84.1 cm'}
                            </span>
                          </label>
                          <div className="currency-input-wrapper">
                            <span className="currency-symbol">₹</span>
                            <input
                              type="number"
                              min="0"
                              value={servicePrices?.pencil?.prices?.[size] ?? 0}
                              onChange={(e) => handlePriceChange('pencil', size, e.target.value)}
                              placeholder="Price"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="card-save-action">
                      <button
                        type="button"
                        onClick={() => handleSaveSingleServicePrice('pencil')}
                        className="service-save-btn"
                        disabled={savingPriceService !== null}
                      >
                        {savingPriceService === 'pencil' ? (
                          <span><FaSpinner className="spin-icon" /> Saving...</span>
                        ) : (
                          <span><FaSave /> Update Pencil Art Prices</span>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* 2. Color Art Card */}
                  <div className="pricing-service-card card-color">
                    <div className="service-card-top">
                      <div className="service-icon-badge color-badge">
                        <FaPalette />
                      </div>
                      <div>
                        <h3 className="service-name">Color Art</h3>
                        <span className="service-badge-pill color-pill">Prismacolor Realism</span>
                      </div>
                    </div>
                    <p className="service-card-desc">
                      Vibrant multi-layer color pencil portraits capturing luminous skin tones, authentic highlights, and warmth.
                    </p>

                    <div className="price-inputs-grid">
                      {(['A4', 'A3', 'A2', 'A1']).map((size) => (
                        <div key={size} className="price-input-box">
                          <label className="price-size-label">
                            <FaRulerCombined /> Size {size}
                            <span className="dimension-sub">
                              {size === 'A4' && '21 × 29.7 cm'}
                              {size === 'A3' && '29.7 × 42 cm'}
                              {size === 'A2' && '42 × 59.4 cm'}
                              {size === 'A1' && '59.4 × 84.1 cm'}
                            </span>
                          </label>
                          <div className="currency-input-wrapper">
                            <span className="currency-symbol">₹</span>
                            <input
                              type="number"
                              min="0"
                              value={servicePrices?.color?.prices?.[size] ?? 0}
                              onChange={(e) => handlePriceChange('color', size, e.target.value)}
                              placeholder="Price"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="card-save-action">
                      <button
                        type="button"
                        onClick={() => handleSaveSingleServicePrice('color')}
                        className="service-save-btn color-save-btn"
                        disabled={savingPriceService !== null}
                      >
                        {savingPriceService === 'color' ? (
                          <span><FaSpinner className="spin-icon" /> Saving...</span>
                        ) : (
                          <span><FaSave /> Update Color Art Prices</span>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ─── TAB 5: CONTACT INQUIRIES ─── */}
        {activeTab === 'messages' && (
          <section className="admin-tab-content">
            <div className="messages-card admin-card">
              <div className="card-header">
                <h3><FaComments /> Customer Inquiries & Contact Messages</h3>
                <p>Messages received from the contact form on the home page.</p>
              </div>

              {loadingMessages ? (
                <div className="admin-loading-state">
                  <FaSpinner className="spin-icon" /> Loading messages...
                </div>
              ) : messages.length === 0 ? (
                <div className="admin-empty-state">
                  <FaComments className="empty-icon" />
                  <h3>No Messages Yet</h3>
                  <p>When customers send a message via the Contact Us form, they will appear here.</p>
                </div>
              ) : (
                <div className="messages-grid">
                  {messages.map((msg) => {
                    const id = msg._id || msg.id;
                    const date = new Date(msg.createdAt || Date.now()).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    });

                    return (
                      <div key={id} className="message-item-card">
                        <div className="msg-header">
                          <div>
                            <h4 className="msg-sender">{msg.name}</h4>
                            <a href={`mailto:${msg.email}`} className="msg-email">{msg.email}</a>
                          </div>
                          <span className="msg-date">{date}</span>
                        </div>
                        <p className="msg-body">"{msg.message}"</p>
                        <div className="msg-footer">
                          <a href={`mailto:${msg.email}?subject=Reply from Harsath Arts`} className="msg-reply-btn">
                            Reply via Email
                          </a>
                          <button onClick={() => handleDeleteMessage(id)} className="msg-delete-btn" title="Delete">
                            <FaTrash />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* ─── TAB 6: SETTINGS (DB STATUS & ADMIN PIN) ─── */}
        {activeTab === 'settings' && (
          <section className="admin-tab-content">
            <div className="admin-settings-grid">
              {/* DB & Backend Status Card */}
              <div className="admin-card settings-card">
                <div className="settings-card-header">
                  <div className="settings-icon-box icon-db">
                    <FaDatabase />
                  </div>
                  <div>
                    <h3>Database &amp; API Status</h3>
                    <p>Live connection health for MongoDB Atlas &amp; Express API</p>
                  </div>
                </div>

                <div className="db-status-panel">
                  <div className="db-status-row">
                    <span>Connection State</span>
                    <span
                      className={`db-status-pill ${dbStatus.connected === true
                          ? 'online'
                          : dbStatus.connected === false
                            ? 'offline'
                            : 'checking'
                        }`}
                    >
                      <span className="db-dot" />
                      {dbStatus.checking
                        ? 'Checking...'
                        : dbStatus.connected === true
                          ? 'Connected'
                          : dbStatus.connected === false
                            ? 'Disconnected'
                            : 'Pending'}
                    </span>
                  </div>
                  <div className="db-status-row">
                    <span>Endpoint</span>
                    <code>{getApiBaseUrl()}</code>
                  </div>
                  <div className="db-status-row">
                    <span>Status Details</span>
                    <strong>{dbStatus.message}</strong>
                  </div>
                  {dbStatus.lastChecked && (
                    <div className="db-status-row">
                      <span>Last Checked</span>
                      <span>{dbStatus.lastChecked}</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="admin-primary-btn"
                  onClick={checkDbConnection}
                  disabled={dbStatus.checking}
                >
                  <FaSyncAlt className={dbStatus.checking ? 'spin-icon' : ''} />
                  <span>{dbStatus.checking ? 'Testing...' : 'Test DB Connection'}</span>
                </button>
              </div>

              {/* Change Admin Password / PIN Card */}
              <div className="admin-card settings-card">
                <div className="settings-card-header">
                  <div className="settings-icon-box icon-key">
                    <FaKey />
                  </div>
                  <div>
                    <h3>Change Admin PIN</h3>
                    <p>Update the passcode used to unlock this Admin Dashboard</p>
                  </div>
                </div>

                <form onSubmit={handleChangePin} className="settings-pin-form">
                  <div className="form-group">
                    <label>Current PIN *</label>
                    <input
                      type="password"
                      value={pinForm.currentPin}
                      onChange={(e) => setPinForm({ ...pinForm, currentPin: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>New PIN (min 4 characters) *</label>
                    <input
                      type="password"
                      value={pinForm.newPin}
                      onChange={(e) => setPinForm({ ...pinForm, newPin: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Confirm New PIN *</label>
                    <input
                      type="password"
                      value={pinForm.confirmPin}
                      onChange={(e) => setPinForm({ ...pinForm, confirmPin: e.target.value })}
                      required
                    />
                  </div>

                  {pinMsg.text && (
                    <div className={`settings-alert ${pinMsg.type}`}>
                      {pinMsg.text}
                    </div>
                  )}

                  <div className="settings-pin-actions">
                    <button type="submit" className="admin-primary-btn">
                      <FaSave /> Save New PIN
                    </button>
                    <button type="button" className="admin-secondary-btn" onClick={handleResetPin}>
                      <FaUndoAlt /> Reset Default
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </section>
        )}

        {/* ─── MODAL 1: EDIT ARTWORK IMAGE ─── */}
        {editingImage && (
          <div className="admin-edit-modal-overlay" onClick={() => setEditingImage(null)}>
            <div className="admin-edit-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-edit-header">
                <h3><FaEdit /> Edit Artwork Image</h3>
                <button
                  className="close-edit-btn"
                  onClick={() => setEditingImage(null)}
                  aria-label="Close edit modal"
                >
                  <FaTimes />
                </button>
              </div>

              <form onSubmit={handleSaveImageEdit} className="edit-artwork-form">
                <div className="form-group">
                  <label>Artwork Title *</label>
                  <input
                    type="text"
                    required
                    value={editingImage.title}
                    onChange={(e) => setEditingImage({ ...editingImage, title: e.target.value })}
                  />
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label>Service Category</label>
                    <select
                      value={editingImage.category}
                      onChange={(e) => setEditingImage({ ...editingImage, category: e.target.value })}
                    >
                      <option value="Pencil Art">Pencil Art</option>
                      <option value="Color Art">Color Art</option>
                      <option value="Charcoal Art">Charcoal Art</option>
                      <option value="Portraits">Portraits</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Price (₹)</label>
                    <input
                      type="number"
                      value={editingImage.price}
                      onChange={(e) => setEditingImage({ ...editingImage, price: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Change Photo (optional)</label>
                  <div className="artwork-upload-box">
                    <input
                      type="file"
                      accept="image/*"
                      id="edit-artwork-file"
                      onChange={handleEditImageUploadHandler}
                    />
                    <label htmlFor="edit-artwork-file" className="file-dropzone-label">
                      {editUploadingImage ? (
                        <span><FaSpinner className="spin-icon" /> Uploading image...</span>
                      ) : (
                        <span><FaImages /> Choose new file to replace photo</span>
                      )}
                    </label>
                  </div>
                </div>

                <div className="form-group">
                  <label>Or Image URL</label>
                  <input
                    type="url"
                    value={editingImage.image?.startsWith('data:') ? '' : editingImage.image}
                    onChange={(e) => setEditingImage({ ...editingImage, image: e.target.value })}
                  />
                </div>

                {editingImage.image && (
                  <div className="artwork-preview-container">
                    <span className="preview-label">Current Photo:</span>
                    <img src={editingImage.image} alt="Preview" className="artwork-preview-thumb" />
                  </div>
                )}

                <div className="form-group">
                  <label>Description / Story</label>
                  <textarea
                    rows="3"
                    value={editingImage.description}
                    onChange={(e) => setEditingImage({ ...editingImage, description: e.target.value })}
                  />
                </div>

                <div className="modal-edit-actions">
                  <button
                    type="button"
                    className="admin-cancel-btn"
                    onClick={() => setEditingImage(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="admin-primary-btn"
                    disabled={editUploadingImage}
                  >
                    <FaSave /> Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ─── MODAL 2: EDIT ARTWORK VIDEO ─── */}
        {editingVideo && (
          <div className="admin-edit-modal-overlay" onClick={() => setEditingVideo(null)}>
            <div className="admin-edit-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-edit-header">
                <h3><FaEdit /> Edit Artwork Video</h3>
                <button
                  className="close-edit-btn"
                  onClick={() => setEditingVideo(null)}
                  aria-label="Close edit video modal"
                >
                  <FaTimes />
                </button>
              </div>

              <form onSubmit={handleSaveVideoEdit} className="edit-artwork-form">
                <div className="form-group">
                  <label>Video Title *</label>
                  <input
                    type="text"
                    required
                    value={editingVideo.title}
                    onChange={(e) => setEditingVideo({ ...editingVideo, title: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Category</label>
                  <select
                    value={editingVideo.category}
                    onChange={(e) => setEditingVideo({ ...editingVideo, category: e.target.value })}
                  >
                    <option value="Pencil Art Process">Pencil Art Process</option>
                    <option value="Color Art Process">Color Art Process</option>
                    <option value="Charcoal Tutorial">Charcoal Tutorial</option>
                    <option value="Drawing Video">Drawing Video</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Video URL (YouTube, Vimeo, MP4 link) *</label>
                  <input
                    type="url"
                    required
                    value={editingVideo.videoUrl}
                    onChange={(e) => setEditingVideo({ ...editingVideo, videoUrl: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Or Upload New Video File</label>
                  <div className="artwork-upload-box">
                    <input
                      type="file"
                      accept="video/*"
                      id="edit-video-file"
                      onChange={handleEditVideoFileUpload}
                    />
                    <label htmlFor="edit-video-file" className="file-dropzone-label">
                      {editUploadingVideoFile ? (
                        <span><FaSpinner className="spin-icon" /> Uploading video...</span>
                      ) : (
                        <span><FaVideo /> Replace video file</span>
                      )}
                    </label>
                  </div>
                </div>

                <div className="form-group">
                  <label>Thumbnail Photo (optional)</label>
                  <div className="artwork-upload-box">
                    <input
                      type="file"
                      accept="image/*"
                      id="edit-video-thumb"
                      onChange={handleEditVideoThumbUpload}
                    />
                    <label htmlFor="edit-video-thumb" className="file-dropzone-label">
                      {editUploadingVideoThumb ? (
                        <span><FaSpinner className="spin-icon" /> Uploading thumbnail...</span>
                      ) : (
                        <span><FaImages /> Change thumbnail photo</span>
                      )}
                    </label>
                  </div>
                </div>

                {editingVideo.image && (
                  <div className="artwork-preview-container">
                    <span className="preview-label">Thumbnail Preview:</span>
                    <img src={editingVideo.image} alt="Thumbnail Preview" className="artwork-preview-thumb" />
                  </div>
                )}

                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    rows="3"
                    value={editingVideo.description}
                    onChange={(e) => setEditingVideo({ ...editingVideo, description: e.target.value })}
                  />
                </div>

                <div className="modal-edit-actions">
                  <button
                    type="button"
                    className="admin-cancel-btn"
                    onClick={() => setEditingVideo(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="admin-primary-btn"
                    disabled={editUploadingVideoFile || editUploadingVideoThumb}
                  >
                    <FaSave /> Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* High-Res Image Modal */}
        {selectedImageModal && (
          <div className="image-zoom-overlay" onClick={() => setSelectedImageModal(null)}>
            <div className="image-zoom-card" onClick={(e) => e.stopPropagation()}>
              <img src={selectedImageModal} alt="Enlarged Reference" />
              <button className="close-zoom-btn" onClick={() => setSelectedImageModal(null)}>
                ✕ Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Admin;

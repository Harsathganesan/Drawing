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
  FaEye,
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
  FaPlay
} from 'react-icons/fa';
import orderApi from '../../services/orderApi';
import galleryService, { getAutoThumbnail } from '../../services/galleryService';
import priceService, { DEFAULT_PRICES } from '../../services/priceService';
import './Admin.css';

const DEFAULT_PIN = '1234';

const Admin = () => {
  const navigate = useNavigate();

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return sessionStorage.getItem('harsath_admin_auth') === 'true';
  });
  const [pinInput, setPinInput] = useState('');
  const [authError, setAuthError] = useState('');

  // Active Tab: 'orders' | 'images' | 'videos' | 'prices' | 'messages'
  const [activeTab, setActiveTab] = useState('orders');

  // Orders State
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedImageModal, setSelectedImageModal] = useState(null);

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
    if (pinInput.trim() === DEFAULT_PIN || pinInput.trim() === 'admin' || pinInput.trim() === 'admin123') {
      setIsAuthenticated(true);
      sessionStorage.setItem('harsath_admin_auth', 'true');
      setAuthError('');
    } else {
      setAuthError('Incorrect PIN. Default PIN is 1234');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem('harsath_admin_auth');
    navigate('/');
  };

  // Orders Handlers
  const handleStatusChange = async (orderId, newStatus) => {
    await orderApi.updateOrderStatus(orderId, newStatus);
    loadOrders();
  };

  const handleDeleteOrder = async (orderId) => {
    if (window.confirm('Are you sure you want to delete this order?')) {
      await orderApi.deleteOrder(orderId);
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

  const handleSaveAllPrices = async () => {
    setSavingPriceService('all');
    try {
      await priceService.bulkUpdatePrices(servicePrices);
      setPriceMsg({
        type: 'success',
        text: '✓ All service prices updated successfully in database! Public website reflected.'
      });
      setTimeout(() => setPriceMsg({ type: '', text: '' }), 4000);
    } catch (err) {
      setPriceMsg({ type: 'error', text: `Failed to update service prices: ${err.response?.data?.message || err.message}` });
    } finally {
      setSavingPriceService(null);
    }
  };

  const handleResetDefaultPrices = async () => {
    if (window.confirm('Reset all service prices to standard default prices?')) {
      setSavingPriceService('reset');
      try {
        const def = await priceService.resetToDefaults();
        setServicePrices(def);
        setPriceMsg({ type: 'success', text: 'Restored default service pricing.' });
        setTimeout(() => setPriceMsg({ type: '', text: '' }), 4000);
      } catch (err) {
        setPriceMsg({ type: 'error', text: 'Failed to reset prices.' });
      } finally {
        setSavingPriceService(null);
      }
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
        <div className="admin-lock-card">
          <div className="lock-icon-wrapper">
            <FaShieldAlt className="lock-icon" />
          </div>
          <h2>Harsath Arts — Admin Portal</h2>
          <p className="lock-desc">Enter your Admin PIN to manage Orders, Gallery (Images & Videos) and Pricing</p>

          <form onSubmit={handleLogin} className="lock-form">
            <div className="pin-input-group">
              <FaLock className="input-icon" />
              <input
                type="password"
                placeholder="Enter PIN (Default: 1234)"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                autoFocus
              />
            </div>

            {authError && <div className="auth-error-badge">{authError}</div>}

            <button type="submit" className="admin-primary-btn">
              Unlock Dashboard
            </button>

            <button
              type="button"
              className="quick-unlock-btn"
              onClick={() => {
                setPinInput(DEFAULT_PIN);
                setIsAuthenticated(true);
                sessionStorage.setItem('harsath_admin_auth', 'true');
              }}
            >
              Quick Access (Default: 1234)
            </button>
          </form>

          <button onClick={() => navigate('/')} className="back-to-home-link">
            <FaArrowLeft /> Back to Website
          </button>
        </div>
      </div>
    );
  }

  // ─── MAIN ADMIN DASHBOARD ───
  return (
    <div className="admin-dashboard-wrapper">
      {/* Top Bar */}
      <header className="admin-header">
        <div className="admin-header-left">
          <button onClick={() => navigate('/')} className="admin-nav-back-btn" title="View Main Site">
            <FaArrowLeft />
          </button>
          <div className="admin-brand-info">
            <h1>HARSATH ARTS <span>/ Admin</span></h1>
            <p className="admin-subtitle">Live Store, Images, Videos & Pricing Management</p>
          </div>
        </div>

        <div className="admin-header-right">
          <button onClick={loadAllData} className="admin-refresh-btn" title="Refresh Data">
            <FaSyncAlt /> <span>Refresh</span>
          </button>
          <button onClick={() => navigate('/')} className="admin-site-btn">
            <FaExternalLinkAlt /> <span>View Site</span>
          </button>
          <button onClick={handleLogout} className="admin-logout-btn" title="Logout">
            <FaSignOutAlt /> <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Metrics Row */}
      <section className="admin-metrics-grid">
        <div className="metric-card metric-orders">
          <div className="metric-icon"><FaBoxOpen /></div>
          <div className="metric-details">
            <span className="metric-label">Total Orders</span>
            <h3 className="metric-value">{orders.length}</h3>
          </div>
        </div>

        <div className="metric-card metric-pending">
          <div className="metric-icon"><FaClock /></div>
          <div className="metric-details">
            <span className="metric-label">Pending Orders</span>
            <h3 className="metric-value">{pendingCount}</h3>
          </div>
        </div>

        <div className="metric-card metric-gallery">
          <div className="metric-icon"><FaImages /></div>
          <div className="metric-details">
            <span className="metric-label">Live Images</span>
            <h3 className="metric-value">{imageList.length}</h3>
          </div>
        </div>

        <div className="metric-card metric-videos">
          <div className="metric-icon"><FaVideo /></div>
          <div className="metric-details">
            <span className="metric-label">Live Videos</span>
            <h3 className="metric-value">{videoList.length}</h3>
          </div>
        </div>

        <div className="metric-card metric-revenue">
          <div className="metric-icon"><FaCheckCircle /></div>
          <div className="metric-details">
            <span className="metric-label">Total Revenue</span>
            <h3 className="metric-value">₹{totalRevenue.toLocaleString('en-IN')}</h3>
          </div>
        </div>
      </section>

      {/* Navigation Tabs - Separate Images & Videos */}
      <nav className="admin-tabs-nav">
        <button
          className={`admin-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          <FaBoxOpen /> Orders ({orders.length})
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'images' ? 'active' : ''}`}
          onClick={() => setActiveTab('images')}
        >
          <FaImages /> Manage Images ({imageList.length})
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'videos' ? 'active' : ''}`}
          onClick={() => setActiveTab('videos')}
        >
          <FaVideo /> Manage Videos ({videoList.length})
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'prices' ? 'active' : ''}`}
          onClick={() => setActiveTab('prices')}
        >
          <FaTags /> Service Pricing
        </button>
        <button
          className={`admin-tab-btn ${activeTab === 'messages' ? 'active' : ''}`}
          onClick={() => setActiveTab('messages')}
        >
          <FaComments /> Inquiries ({messages.length})
        </button>
      </nav>

      {/* ─── TAB 1: CUSTOMER ORDERS ─── */}
      {activeTab === 'orders' && (
        <section className="admin-tab-content">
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

            <div className="orders-filter-chips">
              {['ALL', 'Pending', 'Accepted', 'Declined', 'In Progress', 'Completed', 'Cancelled'].map((status) => (
                <button
                  key={status}
                  className={`filter-chip ${orderFilter === status ? 'active' : ''}`}
                  onClick={() => setOrderFilter(status)}
                >
                  {status}
                </button>
              ))}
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
              <table className="admin-orders-table">
                <thead>
                  <tr>
                    <th>Order Info</th>
                    <th>Customer Details</th>
                    <th>Artwork Spec</th>
                    <th>Reference Photo</th>
                    <th>Total Price</th>
                    <th>Status</th>
                    <th>Quick Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => {
                    const id = order._id || order.id || order.orderNumber;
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
                      `Hello ${name}! This is Harsath Arts regarding your order (${order.orderNumber || ''}) for ${order.drawingType || 'artwork'}. We are working on your sketch!`
                    );

                    return (
                      <tr key={id} className={`status-row-${status.toLowerCase().replace(' ', '-')}`}>
                        <td className="cell-order-id">
                          <span className="order-number-badge">{order.orderNumber || id.slice(-8)}</span>
                          <span className="order-date-text">{orderDate}</span>
                        </td>

                        <td className="cell-customer">
                          <strong className="customer-name">{name}</strong>
                          <div className="customer-contact-links">
                            {cleanPhone && (
                              <a href={`tel:${cleanPhone}`} className="phone-link">
                                <FaPhone /> {phone}
                              </a>
                            )}
                            {email && <span className="email-text">{email}</span>}
                          </div>
                        </td>

                        <td className="cell-spec">
                          <span className="art-type-tag">{order.drawingType || 'Pencil Art'}</span>
                          <span className="art-size-tag">Size: {order.size || 'A4'}</span>
                          {order.specialInstructions && (
                            <p className="special-notes" title={order.specialInstructions}>
                              "{order.specialInstructions}"
                            </p>
                          )}
                        </td>

                        <td className="cell-photo">
                          {order.referenceImage ? (
                            <button
                              onClick={() => setSelectedImageModal(order.referenceImage)}
                              className="ref-thumb-btn"
                              title="Click to zoom image"
                            >
                              <img src={order.referenceImage} alt="Reference" />
                              <span className="zoom-hint"><FaEye /> Zoom</span>
                            </button>
                          ) : (
                            <span className="no-photo-badge">No photo</span>
                          )}
                        </td>

                        <td className="cell-price">
                          <strong>₹{Number(order.totalAmount || order.price || 0).toLocaleString('en-IN')}</strong>
                          <span className="payment-method-badge">{order.paymentMethod || 'Online'}</span>
                        </td>

                        <td className="cell-status">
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

                        <td className="cell-actions">
                          <div className="action-buttons-group">
                            {cleanPhone && (
                              <a
                                href={`https://wa.me/${cleanPhone.startsWith('91') ? cleanPhone : '91' + cleanPhone}?text=${whatsappText}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="action-btn-whatsapp"
                                title="Chat on WhatsApp"
                              >
                                <FaWhatsapp /> Chat
                              </a>
                            )}
                            <button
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
        </section>
      )}

      {/* ─── TAB 2: MANAGE IMAGES ─── */}
      {activeTab === 'images' && (
        <section className="admin-tab-content">
          <div className="gallery-admin-layout">
            {/* Left: Add Artwork Image Form */}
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
                  <FaPlus /> Submit & Publish Image
                </button>
              </form>
            </div>

            {/* Right: Current Live Images Grid */}
            <div className="admin-card existing-gallery-card">
              <div className="card-header gallery-list-header">
                <div>
                  <h3>Live Artwork Images ({imageList.length})</h3>
                  <p>All images displayed in the public gallery. Admin can Edit or Delete anytime.</p>
                </div>
                <button onClick={handleResetGallery} className="admin-outline-btn reset-btn" title="Reset default items">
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
                  <p>Add your first artwork image using the form on the left.</p>
                </div>
              ) : (
                <div className="admin-gallery-items-grid">
                  {imageList.map((art) => {
                    const artId = art.id || art._id;
                    return (
                      <div key={artId} className="admin-art-item-card">
                        <div className="art-item-thumb-wrapper">
                          <img src={art.image} alt={art.title} className="art-item-thumb" />
                          <span className="art-category-pill">{art.category || 'Pencil Art'}</span>
                        </div>
                        <div className="art-item-info">
                          <h4 className="art-item-title">{art.title}</h4>
                          {Number(art.price) > 0 && <span className="art-item-price">₹{art.price}</span>}
                          
                          <div className="art-actions-row">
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
          </div>
        </section>
      )}

      {/* ─── TAB 3: MANAGE VIDEOS ─── */}
      {activeTab === 'videos' && (
        <section className="admin-tab-content">
          <div className="gallery-admin-layout">
            {/* Left: Add Artwork Video Form */}
            <div className="admin-card add-artwork-card">
              <div className="card-header">
                <h3><FaPlus /> Add Artwork Video</h3>
                <p>Upload a video file or paste a YouTube / Video URL to appear in the public gallery.</p>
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
                  <FaPlus /> Submit & Publish Video
                </button>
              </form>
            </div>

            {/* Right: Current Live Videos Grid */}
            <div className="admin-card existing-gallery-card">
              <div className="card-header gallery-list-header">
                <div>
                  <h3>Live Artwork Videos ({videoList.length})</h3>
                  <p>All videos available on the public website. Admin can Edit or Delete anytime.</p>
                </div>
                <button onClick={handleResetGallery} className="admin-outline-btn reset-btn" title="Reset default items">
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
                  <p>Add your first drawing process video using the form on the left.</p>
                </div>
              ) : (
                <div className="admin-gallery-items-grid">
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
                          <span className="art-category-pill">{vid.category || 'Video'}</span>
                          <div className="video-card-play-badge">
                            <FaPlay />
                          </div>
                        </div>
                        <div className="art-item-info">
                          <h4 className="art-item-title">{vid.title}</h4>
                          <span className="video-source-pill" title={vid.videoUrl}>
                            {vid.videoUrl ? 'Video Stream Ready' : 'Direct Upload'}
                          </span>
                          
                          <div className="art-actions-row">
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
          </div>
        </section>
      )}

      {/* ─── TAB 4: SERVICE PRICE MANAGEMENT ─── */}
      {activeTab === 'prices' && (
        <section className="admin-tab-content">
          <div className="pricing-admin-container">
            <div className="pricing-banner-header">
              <div className="header-info">
                <h2><FaTags /> Manage Service Prices</h2>
                <p>
                  Set separate prices for <strong>Pencil Art</strong> and <strong>Color Art</strong> across all common paper sizes (A4, A3, A2, A1).
                  Changes automatically update the public Services section and Order page.
                </p>
              </div>
              <div className="header-actions">
                <button
                  onClick={handleResetDefaultPrices}
                  className="admin-outline-btn"
                  title="Reset to default prices"
                  disabled={savingPriceService !== null}
                >
                  <FaUndoAlt /> Reset Defaults
                </button>
                <button
                  onClick={handleSaveAllPrices}
                  className="admin-primary-btn save-all-btn"
                  disabled={savingPriceService !== null}
                >
                  {savingPriceService === 'all' ? (
                    <span><FaSpinner className="spin-icon" /> Saving...</span>
                  ) : (
                    <span><FaSave /> Save All Prices to Database</span>
                  )}
                </button>
              </div>
            </div>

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
  );
};

export default Admin;

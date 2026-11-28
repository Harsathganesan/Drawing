import React, { useState, useEffect } from 'react';
import {
  FaSpinner,
  FaArrowLeft,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaImage,
  FaCheckCircle,
  FaPencilAlt,
  FaPalette
} from 'react-icons/fa';
import { useNavigate, useLocation } from 'react-router-dom';
import orderApi from '../../services/orderApi';
import priceService, { DEFAULT_PRICES } from '../../services/priceService';
import './order.css';

const SIZE_LIST = [
  { key: 'A4', dim: '21 × 30 cm' },
  { key: 'A3', dim: '30 × 42 cm' },
  { key: 'A2', dim: '42 × 59 cm' },
  { key: 'A1', dim: '59 × 84 cm' }
];

const Order = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [createdOrderNumber, setCreatedOrderNumber] = useState('');
  const [pricesData, setPricesData] = useState(DEFAULT_PRICES);

  const initialDrawingType = location.state?.service || 'Pencil Art';
  const initialSize = location.state?.size || 'A4';

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    drawingType: initialDrawingType,
    size: initialSize,
    referenceImage: null,
    imagePreview: null
  });

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const livePrices = await priceService.getPrices();
        if (livePrices) setPricesData(livePrices);
      } catch (err) {
        console.warn('Failed to fetch prices for order form:', err);
      }
    };
    fetchPrices();

    const handlePriceUpdate = (e) => {
      if (e?.detail) setPricesData(e.detail);
      else fetchPrices();
    };

    window.addEventListener('harsath_prices_updated', handlePriceUpdate);
    window.addEventListener('storage', handlePriceUpdate);
    window.addEventListener('focus', fetchPrices);

    return () => {
      window.removeEventListener('harsath_prices_updated', handlePriceUpdate);
      window.removeEventListener('storage', handlePriceUpdate);
      window.removeEventListener('focus', fetchPrices);
    };
  }, []);

  const isColor = formData.drawingType.toLowerCase().includes('color');
  const serviceKey = isColor ? 'color' : 'pencil';
  const activePrices = pricesData?.[serviceKey]?.prices || DEFAULT_PRICES[serviceKey].prices;
  const currentPrice = activePrices[formData.size] || (isColor ? 999 : 699);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const previewUrl = URL.createObjectURL(file);
      setFormData((prev) => ({
        ...prev,
        referenceImage: file,
        imagePreview: previewUrl
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let imageUrl = '';
      if (formData.referenceImage) {
        try {
          const uploadResponse = await orderApi.uploadImage(formData.referenceImage);
          imageUrl = uploadResponse?.data?.url || uploadResponse?.url || '';
        } catch (uploadError) {
          console.error('Image upload failed, fallback to preview:', uploadError);
          imageUrl = formData.imagePreview || '';
        }
      }

      const orderData = {
        customerName: formData.name,
        customerEmail: formData.email,
        email: formData.email,
        customerPhone: formData.phone.replace(/\D/g, ''),
        phone: formData.phone.replace(/\D/g, ''),
        drawingType: formData.drawingType,
        size: formData.size,
        quantity: 1,
        price: currentPrice,
        totalAmount: currentPrice,
        referenceImage: imageUrl || formData.imagePreview || '',
        paymentMethod: 'online',
        specialInstructions: ''
      };

      const res = await orderApi.createOrder(orderData);
      const ordNum = res?.orderNumber || res?.data?.orderNumber || '';
      setCreatedOrderNumber(ordNum);
      setSuccess(true);
      setTimeout(() => {
        navigate(ordNum ? `/track?id=${encodeURIComponent(ordNum)}` : '/');
      }, 2800);
    } catch (err) {
      setError(err.message || 'Failed to place order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="simple-order-page">
      {loading && (
        <div className="artistry-fullscreen-loader">
          <div className="artistry-loader-content">
            <FaSpinner className="artistry-loader-spinner" />
            <h3>Placing Your Order...</h3>
            <p>Please wait a moment.</p>
          </div>
        </div>
      )}

      <div className="simple-order-card">
        <div className="order-top-bar">
          <div className="order-heading-inline">
            <button type="button" className="order-back-pill" onClick={() => navigate('/')}>
              <FaArrowLeft /> Back
            </button>
            <div>
              <h1>Place Your Order</h1>
              <p>Select style, size &amp; upload your reference photo.</p>
            </div>
          </div>
          <span className="order-badge-pill">Custom Portrait</span>
        </div>

        <form onSubmit={handleSubmit} className="simple-order-form">
          <div className="order-rect-grid">
            {/* Left Side: Art Style + Size + Photo */}
            <div className="order-rect-col">
              <div className="order-section-block">
                <label className="order-block-label">1. Art Style</label>
                <div className="style-pill-grid">
                  <button
                    type="button"
                    className={`style-pill-btn ${!isColor ? 'active' : ''}`}
                    onClick={() => setFormData((prev) => ({ ...prev, drawingType: 'Pencil Art' }))}
                  >
                    <FaPencilAlt className="style-pill-icon" />
                    <div>
                      <strong>Pencil Art</strong>
                      <small>Graphite &amp; Charcoal</small>
                    </div>
                  </button>

                  <button
                    type="button"
                    className={`style-pill-btn ${isColor ? 'active color-style' : ''}`}
                    onClick={() => setFormData((prev) => ({ ...prev, drawingType: 'Color Art' }))}
                  >
                    <FaPalette className="style-pill-icon" />
                    <div>
                      <strong>Color Art</strong>
                      <small>Polychromos</small>
                    </div>
                  </button>
                </div>
              </div>

              <div className="order-section-block">
                <label className="order-block-label">2. Paper Size</label>
                <div className="size-chip-grid">
                  {SIZE_LIST.map((item) => {
                    const selected = formData.size === item.key;
                    const price = activePrices[item.key] || 0;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        className={`size-chip-btn ${selected ? 'active' : ''}`}
                        onClick={() => setFormData((prev) => ({ ...prev, size: item.key }))}
                      >
                        <span className="chip-size-name">{item.key}</span>
                        <span className="chip-size-dim">{item.dim}</span>
                        <span className="chip-size-price">₹{price}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="order-section-block">
                <label className="order-block-label">3. Reference Photo</label>
                <label htmlFor="ref-upload" className="simple-upload-area">
                  {formData.imagePreview ? (
                    <div className="upload-preview-row">
                      <img src={formData.imagePreview} alt="Reference preview" className="upload-thumb" />
                      <div className="upload-preview-info">
                        <strong><FaCheckCircle /> {formData.referenceImage?.name}</strong>
                        <span>Click to change photo</span>
                      </div>
                    </div>
                  ) : (
                    <div className="upload-empty-row">
                      <FaImage className="upload-icon" />
                      <span>Upload Reference Photo (JPG, PNG)</span>
                    </div>
                  )}
                  <input type="file" id="ref-upload" accept="image/*" onChange={handleImageChange} />
                </label>
              </div>
            </div>

            {/* Right Side: Contact Details + Checkout */}
            <div className="order-rect-col order-rect-right">
              <div className="order-section-block">
                <label className="order-block-label">4. Your Details</label>
                <div className="order-inputs-grid">
                  <div className="simple-input-group">
                    <label><FaUser /> Full Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="simple-input-group">
                    <label><FaPhone /> Phone / WhatsApp *</label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="simple-input-group full-span">
                    <label><FaEnvelope /> Email *</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="order-checkout-bar">
                <div className="checkout-total-box">
                  <span>{formData.drawingType} • {formData.size}</span>
                  <strong>₹{currentPrice}</strong>
                </div>
                <button type="submit" className="simple-submit-btn" disabled={loading}>
                  Confirm Order
                </button>
              </div>

              {error && <p className="artistry-msg error">{error}</p>}
              {success && (
                <p className="artistry-msg success">
                  Order placed! {createdOrderNumber ? `Your Order ID: ${createdOrderNumber}. ` : ''}Redirecting to Track Order...
                </p>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Order;

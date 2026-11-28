import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  FaSearch,
  FaSpinner,
  FaCheckCircle,
  FaClock,
  FaPaintBrush,
  FaBoxOpen,
  FaTruck,
  FaTimesCircle,
  FaArrowLeft
} from 'react-icons/fa';
import orderApi from '../../services/orderApi';
import './TrackOrder.css';

const PROGRESS_STEPS = [
  { key: 'Pending', label: 'Order Placed', icon: <FaClock /> },
  { key: 'Accepted', label: 'Accepted', icon: <FaCheckCircle /> },
  { key: 'In Progress', label: 'Sketching', icon: <FaPaintBrush /> },
  { key: 'Completed', label: 'Completed', icon: <FaBoxOpen /> },
  { key: 'Delivered', label: 'Delivered', icon: <FaTruck /> }
];

const TrackOrder = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialId = searchParams.get('id') || '';
  const [orderIdInput, setOrderIdInput] = useState(initialId);
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const performTrack = useCallback(async (idToTrack) => {
    const clean = String(idToTrack || '').trim();
    if (!clean) {
      setError('Please enter your Order ID (e.g. 2026001).');
      setTrackedOrder(null);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const order = await orderApi.trackOrder(clean);
      setTrackedOrder(order);
    } catch (err) {
      setTrackedOrder(null);
      setError(err.message || 'Order not found. Please check your Order ID.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialId) {
      performTrack(initialId);
    }
  }, [initialId, performTrack]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = orderIdInput.trim();
    if (clean) {
      setSearchParams({ id: clean });
    }
    performTrack(clean);
  };

  const currentStatus = trackedOrder?.status || 'Pending';
  const isCancelledOrDeclined = currentStatus === 'Declined' || currentStatus === 'Cancelled';
  const currentStepIndex = PROGRESS_STEPS.findIndex((s) => s.key === currentStatus);

  return (
    <div className="track-order-page">
      <div className="track-order-container">
        <Link to="/" className="track-back-link">
          <FaArrowLeft /> Back to Home
        </Link>

        <div className="track-header-box">
          <span className="track-badge">Live Order Tracking</span>
          <h1>Track Your Order</h1>
          <p>Enter your Order ID (e.g. <strong>2026001</strong>) to check your artwork progress.</p>
        </div>

        <form onSubmit={handleSubmit} className="track-search-form">
          <div className="track-input-wrap">
            <FaSearch className="track-search-icon" />
            <input
              type="text"
              placeholder="Enter Order ID (e.g. 2026001)"
              value={orderIdInput}
              onChange={(e) => setOrderIdInput(e.target.value)}
            />
          </div>
          <button type="submit" className="track-submit-btn" disabled={loading}>
            {loading ? <><FaSpinner className="spin-icon" /> Checking...</> : 'Track Order'}
          </button>
        </form>

        {error && (
          <div className="track-error-banner">
            <FaTimesCircle /> {error}
          </div>
        )}

        {trackedOrder && (
          <div className="track-result-card">
            <div className="track-result-top">
              <div>
                <span className="track-id-label">Order ID</span>
                <h2 className="track-id-value">#{trackedOrder.orderNumber}</h2>
              </div>
              <span className={`track-status-pill status-${currentStatus.toLowerCase().replace(' ', '-')}`}>
                {currentStatus}
              </span>
            </div>

            {isCancelledOrDeclined ? (
              <div className="track-stopped-banner">
                <FaTimesCircle />
                <div>
                  <strong>Order {currentStatus}</strong>
                  <p>Please contact Harsath Arts via WhatsApp or Contact Us for more details.</p>
                </div>
              </div>
            ) : (
              <div className="track-stepper">
                {PROGRESS_STEPS.map((step, idx) => {
                  const isDone = currentStepIndex >= idx;
                  const isCurrent = currentStepIndex === idx;
                  return (
                    <div
                      key={step.key}
                      className={`track-step ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
                    >
                      <div className="track-step-icon">{step.icon}</div>
                      <span className="track-step-label">{step.label}</span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="track-details-grid">
              <div className="track-detail-item">
                <span>Customer</span>
                <strong>{trackedOrder.customerName || 'Customer'}</strong>
              </div>
              <div className="track-detail-item">
                <span>Art Type</span>
                <strong>{trackedOrder.drawingType || 'Pencil Art'}</strong>
              </div>
              <div className="track-detail-item">
                <span>Paper Size</span>
                <strong>{trackedOrder.size || 'A4'}</strong>
              </div>
              <div className="track-detail-item">
                <span>Total Amount</span>
                <strong>₹{Number(trackedOrder.totalAmount || trackedOrder.price || 0).toLocaleString('en-IN')}</strong>
              </div>
              <div className="track-detail-item">
                <span>Order Date</span>
                <strong>
                  {new Date(trackedOrder.orderDate || trackedOrder.createdAt || Date.now()).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                  })}
                </strong>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TrackOrder;


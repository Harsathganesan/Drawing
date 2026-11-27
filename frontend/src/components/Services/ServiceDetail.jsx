import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FaPencilAlt,
  FaPalette,
  FaArrowLeft,
  FaArrowRight,
  FaCheckCircle,
  FaRulerCombined
} from 'react-icons/fa';
import priceService, { DEFAULT_PRICES } from '../../services/priceService';
import './ServiceDetail.css';

const SIZE_DIMENSIONS = {
  A4: '21.0 × 29.7 cm (Standard Frame)',
  A3: '29.7 × 42.0 cm (Most Popular)',
  A2: '42.0 × 59.4 cm (Large Wall Art)',
  A1: '59.4 × 84.1 cm (Grand Statement)'
};

const ServiceDetail = () => {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const [pricesData, setPricesData] = useState(DEFAULT_PRICES);

  const activeId = serviceId === 'color' ? 'color' : 'pencil';

  const loadPrices = async () => {
    try {
      const data = await priceService.getPrices();
      if (data && data.pencil && data.color) {
        setPricesData(data);
      }
    } catch (err) {
      console.error('Failed to load dynamic prices:', err);
    }
  };

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const handleViewportChange = (e) => {
      if (!e.matches) {
        navigate('/', { replace: true, state: { openService: activeId } });
      }
    };

    if (!mq.matches) {
      navigate('/', { replace: true, state: { openService: activeId } });
      return;
    }

    mq.addEventListener('change', handleViewportChange);
    return () => mq.removeEventListener('change', handleViewportChange);
  }, [activeId, navigate]);

  useEffect(() => {
    window.scrollTo(0, 0);
    loadPrices();

    const handlePriceUpdate = (e) => {
      if (e?.detail) setPricesData(e.detail);
      else loadPrices();
    };

    window.addEventListener('harsath_prices_updated', handlePriceUpdate);
    window.addEventListener('storage', handlePriceUpdate);
    window.addEventListener('focus', loadPrices);

    return () => {
      window.removeEventListener('harsath_prices_updated', handlePriceUpdate);
      window.removeEventListener('storage', handlePriceUpdate);
      window.removeEventListener('focus', loadPrices);
    };
  }, [activeId]);

  const serviceMap = {
    pencil: {
      id: 'pencil',
      title: 'Pencil Art',
      subtitle: 'Graphite & Charcoal Fine Art',
      description:
        'Handcrafted monochrome pencil portraits featuring micro-detailed shading, smooth skin gradients, and soulful photorealism.',
      icon: <FaPencilAlt />,
      iconBg: '#f1f5f9',
      accentColor: '#334155',
      prices: pricesData?.pencil?.prices || DEFAULT_PRICES.pencil.prices,
      features: [
        '100% Hand-Drawn with Premium Graphite & Charcoal',
        'Archival 300 GSM Heavyweight Paper',
        'Smudge-proof protective fixative coat',
        'Carefully framed & shipped across India'
      ]
    },
    color: {
      id: 'color',
      title: 'Color Art',
      subtitle: 'Faber-Castell Polychromos',
      description:
        'Vibrant, rich multi-layer color pencil portraits capturing warm skin tones, glowing highlights, and life-like vibrancy.',
      icon: <FaPalette />,
      iconBg: '#fff1f2',
      accentColor: '#f43f5e',
      prices: pricesData?.color?.prices || DEFAULT_PRICES.color.prices,
      features: [
        'Hand-drawn with Faber-Castell Polychromos Pencils',
        'Rich multi-layer blending for vivid realism',
        'Acid-free UV-resistant museum paper',
        'Perfect gift for Birthdays, Weddings & Anniversaries'
      ]
    }
  };

  const service = serviceMap[activeId];

  const handleBackToServices = () => {
    navigate('/');
    setTimeout(() => {
      const el = document.getElementById('services');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  };

  const handleOrderRedirect = (size = 'A4') => {
    navigate('/order', { state: { service: service.title, size } });
  };

  return (
    <section className={`service-detail-page theme-${service.id}`}>
      <div className="service-detail-container">
        {/* Top Navigation Bar */}
        <div className="detail-top-bar">
          <button type="button" className="detail-back-btn" onClick={handleBackToServices}>
            <FaArrowLeft /> Back to Services
          </button>
        </div>

        {/* Main Detail Card */}
        <div className="service-detail-card">
          <div className="detail-hero-row">
            <div
              className="detail-icon-badge"
              style={{ backgroundColor: service.iconBg, color: service.accentColor }}
            >
              {service.icon}
            </div>
            <div className="detail-title-group">
              <span className="detail-sub-tag">{service.subtitle}</span>
              <h1 className="detail-main-title">{service.title}</h1>
            </div>
            <div className="detail-starting-box">
              <span>Starting at</span>
              <strong>₹{service.prices.A4}</strong>
            </div>
          </div>

          <p className="detail-main-desc">{service.description}</p>

          <div className="detail-columns-grid">
            {/* Left: Highlights */}
            <div className="detail-panel-box">
              <h2 className="panel-heading">Service Highlights</h2>
              <ul className="detail-features-list">
                {service.features.map((feat, idx) => (
                  <li key={idx}>
                    <FaCheckCircle className="detail-check-icon" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                className="detail-order-cta"
                onClick={() => handleOrderRedirect('A4')}
              >
                Order {service.title} Now <FaArrowRight />
              </button>
            </div>

            {/* Right: Paper Sizes & Live Pricing */}
            <div className="detail-panel-box">
              <h2 className="panel-heading">
                <FaRulerCombined /> Paper Sizes &amp; Live Pricing
              </h2>
              <div className="detail-sizes-list">
                {(['A4', 'A3', 'A2', 'A1']).map((size) => (
                  <button
                    key={size}
                    type="button"
                    className="detail-size-row"
                    onClick={() => handleOrderRedirect(size)}
                  >
                    <div className="size-row-left">
                      <strong>{size}</strong>
                      <span>{SIZE_DIMENSIONS[size]}</span>
                    </div>
                    <div className="size-row-right">
                      <span className="size-row-price">₹{service.prices[size]}</span>
                      <span className="size-row-select">Order</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ServiceDetail;


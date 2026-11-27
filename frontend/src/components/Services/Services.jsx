import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FaPencilAlt, FaPalette, FaTimes, FaArrowRight, FaCheckCircle, FaRulerCombined } from 'react-icons/fa';
import { useNavigate, useLocation } from 'react-router-dom';
import priceService, { DEFAULT_PRICES } from '../../services/priceService';
import { useScrollLock } from '../../utils/scrollLock';
import './Service.css';

const Services = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [pricesData, setPricesData] = useState(DEFAULT_PRICES);
  const [selectedService, setSelectedService] = useState(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 768px)').matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const handleMediaChange = (e) => {
      setIsMobile(e.matches);
      if (e.matches) {
        setSelectedService(null);
      }
    };
    setIsMobile(mq.matches);
    mq.addEventListener('change', handleMediaChange);
    return () => mq.removeEventListener('change', handleMediaChange);
  }, []);

  useScrollLock(Boolean(selectedService && !isMobile));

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
    loadPrices();

    // Listen for live price updates from Admin Panel across tabs & pages
    const handlePriceUpdate = (e) => {
      if (e?.detail) {
        setPricesData(e.detail);
      } else {
        loadPrices();
      }
    };

    window.addEventListener('harsath_prices_updated', handlePriceUpdate);
    window.addEventListener('storage', handlePriceUpdate);
    window.addEventListener('focus', loadPrices);

    return () => {
      window.removeEventListener('harsath_prices_updated', handlePriceUpdate);
      window.removeEventListener('storage', handlePriceUpdate);
      window.removeEventListener('focus', loadPrices);
    };
  }, []);

  const pencilPrices = pricesData?.pencil?.prices || DEFAULT_PRICES.pencil.prices;
  const colorPrices = pricesData?.color?.prices || DEFAULT_PRICES.color.prices;

  const services = [
    {
      id: 'pencil',
      title: 'Pencil Art',
      subtitle: 'Graphite & Charcoal Fine Art',
      description: 'Handcrafted monochrome pencil portraits featuring micro-detailed shading, smooth skin gradients, and soulful photorealism.',
      icon: <FaPencilAlt />,
      color: '#f8fafc',
      badgeColor: '#0f172a',
      accentColor: '#334155',
      startingPrice: pencilPrices.A4,
      prices: pencilPrices,
      features: [
        '100% Hand-Drawn with Premium Graphite & Charcoal',
        'Archival 300 GSM Heavyweight Paper',
        'Smudge-proof protective fixative coat',
        'Carefully framed & shipped across India'
      ]
    },
    {
      id: 'color',
      title: 'Color Art',
      subtitle: 'Faber-Castell Polychromos',
      description: 'Vibrant, rich multi-layer color pencil portraits capturing warm skin tones, glowing highlights, and life-like vibrancy.',
      icon: <FaPalette />,
      color: '#fff1f2',
      badgeColor: '#e11d48',
      accentColor: '#f43f5e',
      startingPrice: colorPrices.A4,
      prices: colorPrices,
      features: [
        'Hand-drawn with Faber-Castell Polychromos Pencils',
        'Rich multi-layer blending for vivid realism',
        'Acid-free UV-resistant museum paper',
        'Perfect gift for Birthdays, Weddings & Anniversaries'
      ]
    }
  ];

  // If redirected back from /services/:serviceId when switching to PC view, open the modal on #services
  useEffect(() => {
    const openId = location.state?.openService;
    if (!openId || isMobile) return;

    const matched = services.find((s) => s.id === openId);
    if (matched) {
      setSelectedService(matched);
      setTimeout(() => {
        const el = document.getElementById('services');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      navigate(location.pathname, { replace: true, state: {} });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, isMobile]);

  const sizeDimensions = {
    A4: '21.0 × 29.7 cm (Standard Frame)',
    A3: '29.7 × 42.0 cm (Most Popular)',
    A2: '42.0 × 59.4 cm (Large Wall Art)',
    A1: '59.4 × 84.1 cm (Grand Statement)'
  };

  const handleOrderRedirect = (serviceTitle, size = 'A4') => {
    setSelectedService(null);
    navigate('/order', { state: { service: serviceTitle, size } });
  };

  const handleOpenServiceDetails = (service) => {
    if (isMobile || window.matchMedia('(max-width: 768px)').matches) {
      setSelectedService(null);
      navigate(`/services/${service.id}`);
    } else {
      setSelectedService(service);
    }
  };

  return (
    <section id="services" className="services-section">
      <div className="services-container">
        <div className="services-header reveal reveal-up">
          <span className="section-tag">WHAT I CREATE</span>
          <h2 className="services-title">Handmade Art Services</h2>
          <div className="title-underline"></div>
          <p className="services-intro-text">
            Choose between classic Graphite Pencil Art or Vibrant Color Art. All artworks are available in 4 standard paper sizes.
          </p>
        </div>

        {/* Display ONLY Two Services */}
        <div className="services-dual-grid">
          {services.map((service) => (
            <div
              key={service.id}
              className={`service-card dual-service-card card-${service.id} reveal reveal-up`}
              onClick={() => handleOpenServiceDetails(service)}
            >
              <div className="service-top-row">
                <div className="service-header-left">
                  <div
                    className="service-icon-wrapper"
                    style={{ backgroundColor: service.color, color: service.accentColor }}
                  >
                    {service.icon}
                  </div>
                  <div className="service-title-stack">
                    <h3 className="service-card-title">{service.title}</h3>
                    <span className="service-card-subtitle">{service.subtitle}</span>
                  </div>
                </div>
                <div className="service-price-tag">
                  <span className="price-tag-label">Starting at</span>
                  <span className="price-tag-value">₹{service.startingPrice}</span>
                </div>
              </div>

              <p className="service-description">{service.description}</p>

              {/* Sizes Grid */}
              <div className="service-sizes-box">
                <span className="sizes-title"><FaRulerCombined /> Available Paper Sizes & Prices:</span>
                <div className="service-sizes-grid">
                  {(['A4', 'A3', 'A2', 'A1']).map((size) => (
                    <div key={size} className="size-price-badge">
                      <span className="size-name">{size}</span>
                      <span className="size-price">₹{service.prices[size]}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="service-card-footer">
                <button
                  type="button"
                  className="service-explore-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenServiceDetails(service);
                  }}
                >
                  View Details & Sizes
                </button>
                <button
                  type="button"
                  className="service-order-fast-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOrderRedirect(service.title);
                  }}
                >
                  Order {service.title} <FaArrowRight />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Details & Pricing Modal for PC/Desktop view only (never rendered on mobile) */}
        {selectedService && !isMobile &&
          createPortal(
            <div className="modal-overlay" onClick={() => setSelectedService(null)}>
              <div className="modal-content service-modal-dialog" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => setSelectedService(null)}
                  className="modal-close"
                  aria-label="Close dialog"
                >
                  <FaTimes />
                </button>

                <div className="modal-header">
                  <div
                    className="modal-icon-small"
                    style={{ backgroundColor: selectedService.color, color: selectedService.accentColor }}
                  >
                    {selectedService.icon}
                  </div>
                  <div>
                    <h3 className="modal-title">{selectedService.title}</h3>
                    <span className="modal-service-sub">{selectedService.subtitle}</span>
                  </div>
                </div>

                <div className="modal-body modal-rect-grid">
                  <div className="modal-rect-left">
                    <p className="modal-service-desc">{selectedService.description}</p>

                    <div className="detail-section">
                      <h4 className="detail-label">Service Highlights</h4>
                      <ul className="modal-features-list">
                        {selectedService.features.map((feat, i) => (
                          <li key={i}><FaCheckCircle className="feat-check" /> {feat}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="modal-rect-right">
                    <div className="detail-section">
                      <h4 className="detail-label">Paper Sizes & Live Pricing</h4>
                      <div className="modal-sizes-table">
                        {(['A4', 'A3', 'A2', 'A1']).map((size) => (
                          <div
                            key={size}
                            className="modal-size-row"
                            onClick={() => handleOrderRedirect(selectedService.title, size)}
                          >
                            <div className="size-info-col">
                              <span className="size-letter">{size}</span>
                              <span className="size-dimension">{sizeDimensions[size]}</span>
                            </div>
                            <div className="size-action-col">
                              <span className="modal-size-price">₹{selectedService.prices[size]}</span>
                              <span className="modal-select-pill">Select</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  className="book-now-btn"
                  onClick={() => handleOrderRedirect(selectedService.title)}
                >
                  Order {selectedService.title} Now <FaArrowRight />
                </button>
              </div>
            </div>,
            document.body
          )}
      </div>
    </section>
  );
};

export default Services;

import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FaHome } from 'react-icons/fa';
import './Navbar.css';
import logoImg from '../../assets/images/logo-ha.png';

const NAV_ITEMS = [
  { name: 'Home', id: 'home', path: '#home', icon: <FaHome className="home-icon" />, className: 'nav-home' },
  { name: 'About', id: 'about', path: '#about', className: 'nav-about' },
  { name: 'Services', id: 'services', path: '#services', className: 'nav-services' },
  { name: 'Gallery', id: 'gallery', path: '#gallery', className: 'nav-gallery' },
  { name: 'Contact Us', id: 'contact', path: '#contact', className: 'nav-contact' }
];

const THEME_COLORS = {
  'Home': '#ef4444',
  'About': '#3b82f6',
  'Services': '#f59e0b',
  'Gallery': '#0ea5e9',
  'Contact Us': '#7c3aed',
  'Track Order': '#059669',
  'Order': '#f43f5e'
};

const Navbar = () => {
  const [activeLink, setActiveLink] = useState('Home');
  const [scrolled, setScrolled] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isOrderPage = location.pathname === '/order';
  const isTrackPage = location.pathname === '/track';
  const isServiceDetailPage = location.pathname.startsWith('/services');

  useEffect(() => {
    if (isOrderPage) {
      setActiveLink('Order');
      return;
    }

    if (isTrackPage) {
      setActiveLink('Track Order');
      return;
    }

    if (isServiceDetailPage) {
      setActiveLink('Services');
      return;
    }

    const updateActiveSection = () => {
      const scrollY = window.scrollY;
      setScrolled(scrollY > 36);

      // If near bottom of page, highlight Contact Us
      const nearBottom = window.innerHeight + scrollY >= document.documentElement.scrollHeight - 80;
      if (nearBottom) {
        setActiveLink('Contact Us');
        return;
      }

      const offset = 150;
      let current = 'Home';

      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= offset) {
          current = item.name;
        }
      }

      setActiveLink(current);
    };

    updateActiveSection();
    window.addEventListener('scroll', updateActiveSection, { passive: true });
    window.addEventListener('resize', updateActiveSection, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateActiveSection);
      window.removeEventListener('resize', updateActiveSection);
    };
  }, [isOrderPage, isTrackPage, isServiceDetailPage, location.pathname]);

  const toggleMenu = () => {
    setIsOpen((prev) => !prev);
  };

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      if (window.__lenis) window.__lenis.stop();
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      if (window.__lenis) window.__lenis.start();
    }

    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      if (window.__lenis) window.__lenis.start();
    };
  }, [isOpen]);

  const handleNavClick = (e, item) => {
    e.preventDefault();
    setActiveLink(item.name);
    setIsOpen(false);

    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        const target = document.getElementById(item.id);
        if (target) target.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }

    const target = document.getElementById(item.id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <nav className={`navbar${scrolled ? ' scrolled' : ''}`}>
      <div className="nav-container">
        <Link
          to="/"
          className="logo-group"
          onClick={() => {
            setActiveLink('Home');
            setIsOpen(false);
          }}
        >
          <img src={logoImg} alt="logo" className="logo-icon" />
          <div className="logo-text-wrapper">
            <h1 className="logo-name">
              harsath<span className="logo-name-gradient">arts9</span>
            </h1>
            <span className="logo-tagline">Bringing Imagination to Life</span>
          </div>
        </Link>

        <div className="hamburger" onClick={toggleMenu}>
          <div className={`bar ${isOpen ? 'animate' : ''}`}></div>
          <div className={`bar ${isOpen ? 'animate' : ''}`}></div>
          <div className={`bar ${isOpen ? 'animate' : ''}`}></div>
        </div>

        <div className={`nav-links ${isOpen ? 'mobile-active' : ''}`}>
          {NAV_ITEMS.map((item) => {
            const isActive = activeLink === item.name;
            const accent = THEME_COLORS[item.name];
            return (
              <a
                key={item.name}
                href={item.path}
                className={`nav-link ${item.className} ${isActive ? 'active' : ''}`}
                style={isActive ? { color: accent } : undefined}
                onClick={(e) => handleNavClick(e, item)}
              >
                <span className="nav-link-label">
                  {item.icon && item.icon}
                  <span>{item.name}</span>
                </span>
                {isActive && (
                  <span
                    className="active-dot"
                    style={{ backgroundColor: accent }}
                  />
                )}
              </a>
            );
          })}

          <Link
            to="/track"
            className={`nav-link nav-track ${activeLink === 'Track Order' ? 'active' : ''}`}
            style={activeLink === 'Track Order' ? { color: THEME_COLORS['Track Order'] } : undefined}
            onClick={() => {
              setActiveLink('Track Order');
              setIsOpen(false);
            }}
          >
            <span>Track Order</span>
            {activeLink === 'Track Order' && (
              <span
                className="active-dot"
                style={{ backgroundColor: THEME_COLORS['Track Order'] }}
              />
            )}
          </Link>

          <Link
            to="/order"
            className="mobile-only mobile-order-btn"
            onClick={() => setIsOpen(false)}
          >
            Place Your Order
          </Link>
        </div>

        <Link
          to="/order"
          className="place-order-btn desktop-only"
          style={{ background: THEME_COLORS[activeLink] || '#f43f5e' }}
        >
          Place Your Order
        </Link>
      </div>

      {isOpen && (
        <div
          className="nav-mobile-backdrop"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}
    </nav>
  );
};

export default Navbar;

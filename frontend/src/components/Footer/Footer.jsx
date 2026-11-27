import React from 'react';
import { FaInstagram, FaWhatsapp, FaYoutube } from 'react-icons/fa';
import './Footer.css';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="footer-glow" />

      <div className="footer-container">
        {/* Brand */}
        <div className="footer-brand">
          <span className="footer-logo-name">
            harsath<span className="footer-logo-gradient">arts9</span>
          </span>
          <p className="footer-tagline">Bringing Imagination to Life</p>
        </div>

        {/* Social links */}
        <div className="footer-socials">
          <span className="footer-socials-label">Follow &amp; Connect</span>
          <div className="footer-social-grid">
            <a
              href="https://instagram.com/harsatharts9"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn instagram"
              aria-label="Instagram"
              title="Instagram"
            >
              <FaInstagram />
            </a>
            <a
              href="https://wa.me/918608445905"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn whatsapp"
              aria-label="WhatsApp"
              title="WhatsApp"
            >
              <FaWhatsapp />
            </a>
            <a
              href="https://youtube.com/@harsatharts928"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn youtube"
              aria-label="YouTube"
              title="YouTube"
            >
              <FaYoutube />
            </a>
          </div>
        </div>
      </div>

      <div className="footer-divider" />

      <div className="footer-bottom">
        <p className="footer-copy">
          © {year} <strong>harsatharts9</strong>. All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
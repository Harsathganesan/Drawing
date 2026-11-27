import React, { useState } from 'react';
import {
  FaPhone,
  FaEnvelope,
  FaMapMarkerAlt,
  FaPaperPlane,
  FaInstagram,
  FaWhatsapp,
  FaYoutube,
  FaSpinner,
  FaCheckCircle,
  FaUser,
  FaTag
} from 'react-icons/fa';
import orderApi from '../../services/orderApi';
import './Contact.css';

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.phone.trim() ||
      !formData.subject.trim() ||
      !formData.message.trim()
    ) {
      setStatus({ type: 'error', message: 'Please fill in all required fields.' });
      return;
    }

    setLoading(true);
    setStatus({ type: '', message: '' });

    const waMessage = `Hello Harsath!\n\nName: ${formData.name.trim()}\nEmail: ${formData.email.trim()}\nPhone: ${formData.phone.trim()}\nSubject: ${formData.subject.trim()}\nMessage: ${formData.message.trim()}`;
    const waUrl = `https://wa.me/918608445905?text=${encodeURIComponent(waMessage)}`;

    // Open WhatsApp synchronously on user click so browsers never block it
    const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (!win) {
      window.location.href = waUrl;
    }

    try {
      await orderApi.submitFeedback(formData);
    } catch (err) {
      console.warn('Contact form backend log error:', err);
    } finally {
      setStatus({
        type: 'success',
        message: 'Opening WhatsApp to send your message to +91 86084 45905!'
      });
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: ''
      });
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="contact-section">
      {/* Subtle Muted Background Video */}
      <div className="contact-bg-video-wrapper" aria-hidden="true">
        <video
          className="contact-bg-video"
          src="https://res.cloudinary.com/dahehk43c/video/upload/v1795777807/harsath_arts_backgrounds/bg_contact.mp4"
          autoPlay
          loop
          muted
          playsInline
          onLoadedMetadata={(e) => {
            e.target.muted = true;
            e.target.volume = 0;
          }}
        />
        <div className="contact-bg-video-overlay"></div>
      </div>

      <div className="contact-container">
        {/* Section Header */}
        <div className="contact-header reveal reveal-up">
          <span className="section-tag">📬 GET IN TOUCH</span>
          <h2 className="contact-title">Contact Us</h2>
          <div className="title-underline"></div>
          <p className="contact-subtitle">
            Reach out for custom portraits or queries.
          </p>
        </div>

        <div className="contact-layout">
          {/* Left Column: Direct Contact Info Cards */}
          <div className="contact-info-panel reveal reveal-left">
            <div className="contact-cards-stack">
              {/* Direct Phone */}
              <div className="contact-card card-phone">
                <div className="card-icon-box icon-phone">
                  <FaPhone />
                </div>
                <div className="card-text-box">
                  <span className="card-label">Phone</span>
                  <a href="tel:+916382245266" className="card-primary-value">+91 63822 45266</a>
                </div>
              </div>

              {/* Email */}
              <div className="contact-card card-email">
                <div className="card-icon-box icon-mail">
                  <FaEnvelope />
                </div>
                <div className="card-text-box">
                  <span className="card-label">Email</span>
                  <a href="mailto:harsatharts2005@gmail.com" className="card-primary-value">
                    harsatharts2005@gmail.com
                  </a>
                </div>
              </div>

              {/* Studio Location */}
              <div className="contact-card card-location">
                <div className="card-icon-box icon-loc">
                  <FaMapMarkerAlt />
                </div>
                <div className="card-text-box">
                  <span className="card-label">Location</span>
                  <strong className="card-primary-value loc-text">Pudukkottai, Tamil Nadu</strong>
                </div>
              </div>
            </div>

            {/* Social Follow */}
            <div className="contact-social-bar">
              <span className="social-bar-label">Follow Artist:</span>
              <div className="social-pills-row">
                <a
                  href="https://instagram.com/harsatharts9"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-btn instagram"
                  aria-label="Instagram"
                >
                  <FaInstagram />
                </a>
                <a
                  href="https://wa.me/918608445905"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-btn whatsapp"
                  aria-label="WhatsApp"
                >
                  <FaWhatsapp />
                </a>
                <a
                  href="https://youtube.com/@harsatharts928"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-btn youtube"
                  aria-label="YouTube"
                >
                  <FaYoutube />
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Form */}
          <div className="contact-form-panel reveal reveal-right">
            <div className="form-card-inner">
              <div className="form-card-header">
                <h3>Send a Message</h3>
              </div>

              <form className="contact-form" onSubmit={handleSubmit}>
                <div className="form-field-group">
                  <label><FaUser className="field-icon" /> Your Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-field-group">
                  <label><FaEnvelope className="field-icon" /> Your Email *</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-field-group">
                  <label><FaPhone className="field-icon" /> Phone / WhatsApp *</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-field-group">
                  <label><FaTag className="field-icon" /> Subject *</label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-field-group">
                  <label>Your Message / Custom Details *</label>
                  <textarea
                    name="message"
                    rows="5"
                    value={formData.message}
                    onChange={handleChange}
                    required
                  ></textarea>
                </div>

                <button type="submit" className="contact-submit-btn" disabled={loading}>
                  {loading ? (
                    <>
                      <FaSpinner className="spinner" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <FaPaperPlane />
                      <span>Submit</span>
                    </>
                  )}
                </button>

                {status.message && (
                  <div className={`status-banner-alert ${status.type}`}>
                    {status.type === 'success' && <FaCheckCircle />}
                    <span>{status.message}</span>
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;

import React from 'react';
import {
  FaInstagram,
  FaWhatsapp,
  FaYoutube
} from 'react-icons/fa';
import './About.css';
import aboutArtistImg from '../../assets/images/about-artist.jpg';

const About = () => {
  return (
    <section id="about" className="about-section">
      {/* Subtle Muted Ambient Background Video */}
      <div className="about-bg-video-wrapper" aria-hidden="true">
        <video
          className="about-bg-video"
          src="/bg-drawing.mp4"
          autoPlay
          loop
          muted
          playsInline
          onLoadedMetadata={(e) => {
            e.target.muted = true;
            e.target.volume = 0;
          }}
        />
        <div className="about-bg-video-overlay"></div>
      </div>

      <div className="about-container">
        {/* Section Header */}
        <div className="about-header reveal reveal-up">
          <span className="section-tag">✨ ARTIST PROFILE</span>
          <h2 className="about-title">The Soul Behind the Strokes</h2>
          <div className="title-underline"></div>
          <p className="about-subtitle">
            Meet Harsath — Dedicated Pencil & Portrait Artist breathing timeless life into paper.
          </p>
        </div>

        {/* Main Content Layout */}
        <div className="about-content">
          {/* Left Column: Visual Profile & Stat Cards */}
          <div className="about-visual reveal reveal-left">
            <div className="profile-frame-wrapper">
              <div className="profile-frame">
                <img
                  src={aboutArtistImg}
                  alt="Harsath Artist"
                  className="profile-image"
                />
                <div className="profile-overlay-glow"></div>
              </div>
            </div>
          </div>

          {/* Right Column: Story, Highlights & Action */}
          <div className="about-details reveal reveal-right">
            <div className="greeting-wrapper">
              <h3 className="details-greeting">
                Hi, I'm <span className="highlight-name">Harsath</span>
              </h3>
              <p className="artist-bio-tagline">
                A Hyperrealistic Artist &amp; Creative Creator.
              </p>
            </div>

            <p className="details-description">
              My artistic journey began in 8th grade with a passion for drawing and a curiosity to
              turn imagination into reality. What started as a simple hobby gradually became a
              lifelong passion.
            </p>

            <p className="details-description">
              Over the past <strong>8 years</strong>, I have continuously explored, learned, and
              refined my artistic skills, specializing in <strong>hyperrealistic pencil art and colour art</strong>.
              I focus on capturing intricate details, realistic textures, depth, shading, and
              expressions to bring every artwork to life.
            </p>

            <p className="details-description">
              For the past <strong>2 years</strong>, I have been accepting custom art commissions and
              transforming people&apos;s memories, emotions, and special moments into meaningful
              handmade artworks.
            </p>

            <p className="details-description">
              Every portrait I create reflects patience, creativity, dedication, and attention to
              detail. My goal is not just to draw a picture, but to create artwork that people can
              connect with and cherish forever.
            </p>

            <p className="details-description">
              <strong>
                From a childhood passion to a growing artistic journey – I believe every pencil
                stroke tells a story.
              </strong>
            </p>

            {/* Quick Achievements Row */}
            <div className="about-stats-row">
              <div className="stat-box">
                <span className="stat-number">8 Years</span>
                <span className="stat-label">Experience</span>
              </div>
              <div className="stat-box">
                <span className="stat-number">500+</span>
                <span className="stat-label">Artworks</span>
              </div>
              <div className="stat-box">
                <span className="stat-number">30+</span>
                <span className="stat-label">Happy Customers</span>
              </div>
            </div>

            {/* Actions & Social Links */}
            <div className="about-actions-bar">
              <div className="about-socials-group">
                <span className="socials-lead">Follow Me:</span>
                <a
                  href="https://instagram.com/harsatharts9"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="about-social-link instagram"
                  aria-label="Instagram"
                >
                  <FaInstagram />
                </a>
                <a
                  href="https://wa.me/918608445905"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="about-social-link whatsapp"
                  aria-label="WhatsApp"
                >
                  <FaWhatsapp />
                </a>
                <a
                  href="https://youtube.com/@harsatharts928"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="about-social-link youtube"
                  aria-label="YouTube"
                >
                  <FaYoutube />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;

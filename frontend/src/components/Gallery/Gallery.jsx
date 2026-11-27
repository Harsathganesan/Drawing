import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  FaEye,
  FaTimes,
  FaPalette,
  FaPaintBrush,
  FaPlay,
  FaImages,
  FaVideo,
  FaChevronDown,
  FaChevronUp
} from 'react-icons/fa';
import galleryService, { formatVideoUrl } from '../../services/galleryService';
import { useScrollLock } from '../../utils/scrollLock';
import './Gallery.css';

const INITIAL_IMAGE_LIMIT = 8; // 2 rows x 4 columns on desktop
const MOBILE_IMAGE_LIMIT = 6; // 3 rows x 2 columns on mobile
const INITIAL_VIDEO_LIMIT = 6; // 2 rows x 3 columns on desktop

const Gallery = () => {
  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMediaTab, setActiveMediaTab] = useState('images'); // 'images' | 'videos'
  const [showAllImages, setShowAllImages] = useState(false);
  const [showAllVideos, setShowAllVideos] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 768px)').matches : false
  );

  // Modal States
  const [selectedArtwork, setSelectedArtwork] = useState(null); // for Image Lightbox
  const [selectedVideo, setSelectedVideo] = useState(null); // for Video Player
  const [isPortraitVideo, setIsPortraitVideo] = useState(false);

  useScrollLock(Boolean(selectedArtwork || selectedVideo));

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const onChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!selectedVideo) {
      setIsPortraitVideo(false);
      return;
    }
    const url = selectedVideo.videoUrl || '';
    setIsPortraitVideo(url.includes('/shorts/'));
  }, [selectedVideo]);

  const fetchArtworks = async () => {
    try {
      const list = await galleryService.getArtworks();
      setArtworks(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load gallery artworks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArtworks();

    // Listen to admin gallery updates in real-time across tabs/pages
    const handleUpdate = () => {
      fetchArtworks();
    };

    window.addEventListener('harsath_gallery_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('focus', fetchArtworks);

    return () => {
      window.removeEventListener('harsath_gallery_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('focus', fetchArtworks);
    };
  }, []);

  const imageList = artworks.filter((item) => (item.mediaType || 'image') !== 'video');
  const videoList = artworks.filter((item) => item.mediaType === 'video');

  const imageLimit = isMobile ? MOBILE_IMAGE_LIMIT : INITIAL_IMAGE_LIMIT;
  const visibleImages = showAllImages ? imageList : imageList.slice(0, imageLimit);
  const visibleVideos = showAllVideos ? videoList : videoList.slice(0, INITIAL_VIDEO_LIMIT);

  const isEmbedVideo = (url) => {
    if (!url) return false;
    return url.includes('youtube.com') || url.includes('youtu.be') || url.includes('vimeo.com');
  };

  return (
    <section id="gallery" className="gallery-section">
      <div className="gallery-container">
        {/* Section Header */}
        <div className="gallery-header reveal reveal-up">
          <span className="section-tag">
            <FaPaintBrush className="tag-icon" /> MASTERPIECE COLLECTION
          </span>
          <h2 className="gallery-title">Art Gallery</h2>
          <div className="title-underline"></div>
          <p className="gallery-subtitle">
            Explore 100% handcrafted original drawings and behind-the-scenes creation videos.
          </p>

          {/* Two Tabs: Images & Videos */}
          <div className="gallery-media-tabs">
            <button
              className={`gallery-tab-btn ${activeMediaTab === 'images' ? 'active' : ''}`}
              onClick={() => setActiveMediaTab('images')}
            >
              <FaImages /> Images
            </button>
            <button
              className={`gallery-tab-btn ${activeMediaTab === 'videos' ? 'active' : ''}`}
              onClick={() => setActiveMediaTab('videos')}
            >
              <FaVideo /> Videos
            </button>
          </div>
        </div>

        {/* ─── TAB 1: IMAGES GALLERY GRID ─── */}
        {activeMediaTab === 'images' && (
          <>
            <div className="gallery-grid">
              {visibleImages.map((artwork, idx) => (
                <div
                  key={artwork.id || artwork._id || idx}
                  className="gallery-item"
                  onClick={() => setSelectedArtwork(artwork)}
                >
                  <div className="gallery-image-wrapper">
                    <img
                      src={artwork.image}
                      alt={artwork.title || `Artwork ${idx + 1}`}
                      className="gallery-image"
                      loading="lazy"
                    />
                    <div className="gallery-card-overlay">
                      <div className="overlay-content">
                        <h3 className="overlay-title">{artwork.title || 'Handmade Artwork'}</h3>
                        <span className="overlay-view-hint">
                          <FaEye /> Click to View
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {imageList.length > imageLimit && (
              <div className="gallery-toggle-more-wrap">
                <button
                  type="button"
                  className="gallery-toggle-more-btn"
                  onClick={() => setShowAllImages((prev) => !prev)}
                >
                  {showAllImages ? (
                    <>
                      View Less <FaChevronUp />
                    </>
                  ) : (
                    <>
                      View More ({imageList.length - imageLimit}+) <FaChevronDown />
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}

        {/* ─── TAB 2: VIDEOS GALLERY GRID ─── */}
        {activeMediaTab === 'videos' && (
          <>
            <div className="gallery-videos-grid">
              {visibleVideos.map((video, idx) => (
                <div
                  key={video.id || video._id || idx}
                  className="gallery-video-card"
                  onClick={() => setSelectedVideo(video)}
                >
                  <div className="video-thumb-wrapper">
                    <img
                      src={video.image || 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop&q=80'}
                      alt={video.title || `Video ${idx + 1}`}
                      className="video-thumb-img"
                      loading="lazy"
                    />
                    <div className="video-play-overlay">
                      <button className="video-play-btn" aria-label="Play Video">
                        <FaPlay />
                      </button>
                    </div>
                    <span className="video-badge-pill">{video.category || 'Drawing Video'}</span>
                  </div>

                  <div className="video-card-meta">
                    <h3 className="video-title">{video.title || 'Art Process Video'}</h3>
                    {video.description && (
                      <p className="video-desc">{video.description}</p>
                    )}
                    <span className="video-watch-link">
                      <FaPlay className="mini-play" /> Click to Watch Video
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {videoList.length > INITIAL_VIDEO_LIMIT && (
              <div className="gallery-toggle-more-wrap">
                <button
                  type="button"
                  className="gallery-toggle-more-btn"
                  onClick={() => setShowAllVideos((prev) => !prev)}
                >
                  {showAllVideos ? (
                    <>
                      View Less <FaChevronUp />
                    </>
                  ) : (
                    <>
                      View More ({videoList.length - INITIAL_VIDEO_LIMIT}+) <FaChevronDown />
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}

        {/* Empty States */}
        {!loading && activeMediaTab === 'images' && imageList.length === 0 && (
          <div className="gallery-empty-state">
            <FaPalette className="empty-gallery-icon" />
            <p>No artwork images published yet. Add images from Admin Panel.</p>
          </div>
        )}

        {!loading && activeMediaTab === 'videos' && videoList.length === 0 && (
          <div className="gallery-empty-state">
            <FaVideo className="empty-gallery-icon" />
            <p>No artwork videos published yet. Upload or add video URLs from Admin Panel.</p>
          </div>
        )}

      </div>

      {/* ─── MODAL 1: Pure Image Lightbox (No Text) ─── */}
      {selectedArtwork &&
        createPortal(
          <div className="gallery-lightbox-overlay" onClick={() => setSelectedArtwork(null)}>
            <div className="gallery-lightbox-modal image-only-lightbox" onClick={(e) => e.stopPropagation()}>
              <button
                className="lightbox-close-btn"
                onClick={() => setSelectedArtwork(null)}
                aria-label="Close modal"
              >
                <FaTimes />
              </button>

              <div className="lightbox-image-only-wrapper">
                <img src={selectedArtwork.image} alt={selectedArtwork.title || 'Artwork'} />
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ─── MODAL 2: Video Player Modal ─── */}
      {selectedVideo &&
        createPortal(
          <div className="gallery-video-modal-overlay" onClick={() => setSelectedVideo(null)}>
            <div
              className={`gallery-video-modal-dialog ${isPortraitVideo ? 'portrait-video-dialog' : ''}`}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="video-modal-close-btn"
                onClick={() => setSelectedVideo(null)}
                aria-label="Close video player"
              >
                <FaTimes />
              </button>

              <div className={`video-player-container ${isPortraitVideo ? 'is-portrait' : ''}`}>
                {isEmbedVideo(selectedVideo.videoUrl) ? (
                  <iframe
                    src={formatVideoUrl(selectedVideo.videoUrl, true)}
                    title={selectedVideo.title || 'Artwork Video'}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="video-player-iframe"
                  />
                ) : (
                  <video
                    src={selectedVideo.videoUrl || selectedVideo.image}
                    controls
                    autoPlay
                    playsInline
                    className="video-player-html5"
                    onLoadedMetadata={(e) => {
                      const { videoWidth, videoHeight } = e.currentTarget;
                      if (videoHeight > videoWidth) {
                        setIsPortraitVideo(true);
                      } else {
                        setIsPortraitVideo(false);
                      }
                    }}
                  >
                    Your browser does not support the video tag.
                  </video>
                )}
              </div>

              <div className="video-modal-info">
                <span className="modal-category-badge">{selectedVideo.category || 'Process Video'}</span>
                <h2 className="video-modal-title">{selectedVideo.title || 'Drawing Process Video'}</h2>
                {selectedVideo.description && (
                  <p className="video-modal-desc">{selectedVideo.description}</p>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};

export default Gallery;

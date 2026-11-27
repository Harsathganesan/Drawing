// services/galleryService.js
import artwork1 from '../assets/images/1.jpeg';
import artwork2 from '../assets/images/2.jpeg';
import artwork3 from '../assets/images/3.jpeg';
import artwork4 from '../assets/images/4.jpeg';
import artwork5 from '../assets/images/5.jpeg';
import artwork6 from '../assets/images/c1.jpeg';
import artwork7 from '../assets/images/c4.jpeg';
import artwork8 from '../assets/images/c3.jpeg';
import artwork9 from '../assets/images/c2.jpeg';
import artwork10 from '../assets/images/c5.jpeg';
import axios from 'axios';

const STORAGE_KEY = 'harsath_gallery_artworks_v4';
const getApiUrl = () => {
  if (process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL;
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'http://localhost:5001/api';
    }
    if (window.location.hostname === 'drawing-ochre.vercel.app') {
      return '/api';
    }
    if (window.location.hostname.endsWith('vercel.app')) {
      return 'https://drawing-ochre.vercel.app/api';
    }
  }
  return 'https://drawing-8587.onrender.com/api';
};

const API_URL = getApiUrl();

// Video URL helpers (Supports YouTube, Vimeo, direct MP4, Cloudinary)
export const formatVideoUrl = (rawUrl, autoplay = false) => {
  if (!rawUrl) return '';
  const url = rawUrl.trim();
  
  // YouTube matcher (standard, short, or embed)
  const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
  if (ytMatch && ytMatch[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}${autoplay ? '?autoplay=1&rel=0' : '?rel=0'}`;
  }
  
  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch && vimeoMatch[1]) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}${autoplay ? '?autoplay=1' : ''}`;
  }

  return url;
};

export const getAutoThumbnail = (rawUrl, fallbackImg = '') => {
  if (fallbackImg) return fallbackImg;
  if (!rawUrl) return 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop&q=80';
  
  const ytMatch = rawUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
  if (ytMatch && ytMatch[1]) {
    return `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
  }

  // Auto-generate thumbnail from Cloudinary uploaded video URL
  if (rawUrl.includes('res.cloudinary.com') && rawUrl.includes('/video/upload/')) {
    return rawUrl.replace(/\.(mp4|mov|webm|mkv|avi)(\?.*)?$/i, '.jpg');
  }

  return 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop&q=80';
};

// Initial default artwork images
export const INITIAL_IMAGE_ARTWORKS = [
  {
    id: 'art-1',
    mediaType: 'image',
    title: 'Hyper-Realistic Pencil Portrait',
    category: 'Pencil Art',
    image: artwork1,
    description: 'Detailed graphite shading on premium Strathmore paper with micro-textured skin tones.',
    price: 1499,
    createdAt: new Date('2026-01-10').toISOString()
  },
  {
    id: 'art-2',
    mediaType: 'image',
    title: 'Vibrant Prismacolor Portrait',
    category: 'Color Art',
    image: artwork6,
    description: 'Rich layers of color pencil with lifelike warm skin tones and radiant illumination.',
    price: 1999,
    createdAt: new Date('2026-01-15').toISOString()
  },
  {
    id: 'art-3',
    mediaType: 'image',
    title: 'Soulful Expressive Portrait',
    category: 'Pencil Art',
    image: artwork2,
    description: 'Soft blending and high contrast charcoal details on heavy archival sheet.',
    price: 1299,
    createdAt: new Date('2026-01-20').toISOString()
  },
  {
    id: 'art-4',
    mediaType: 'image',
    title: 'Dramatic Charcoal Artwork',
    category: 'Pencil Art',
    image: artwork7,
    description: 'Deep carbon darks and stark highlights capturing strong emotional presence.',
    price: 1799,
    createdAt: new Date('2026-02-01').toISOString()
  },
  {
    id: 'art-5',
    mediaType: 'image',
    title: 'Cherished Memories Portrait',
    category: 'Pencil Art',
    image: artwork3,
    description: 'Custom anniversary hand-drawn gift portrait created with passion.',
    price: 2499,
    createdAt: new Date('2026-02-10').toISOString()
  },
  {
    id: 'art-6',
    mediaType: 'image',
    title: 'Vivid Celebrity Sketch',
    category: 'Color Art',
    image: artwork8,
    description: 'Color pencil illustration capturing lively energy, fine details, and character.',
    price: 2199,
    createdAt: new Date('2026-02-18').toISOString()
  },
  {
    id: 'art-7',
    mediaType: 'image',
    title: 'Masterpiece Pencil Shading',
    category: 'Pencil Art',
    image: artwork4,
    description: 'Micro-textured graphite pencil rendering crafted with patience and precision.',
    price: 1599,
    createdAt: new Date('2026-03-01').toISOString()
  },
  {
    id: 'art-8',
    mediaType: 'image',
    title: 'Bold Contrast Art Piece',
    category: 'Color Art',
    image: artwork9,
    description: 'Expressive stroke work with rich color blending and stunning visual impact.',
    price: 1899,
    createdAt: new Date('2026-03-12').toISOString()
  },
  {
    id: 'art-9',
    mediaType: 'image',
    title: 'Traditional Fine Art Sketch',
    category: 'Pencil Art',
    image: artwork5,
    description: 'Timeless classic pencil artwork on archival acid-free sheet.',
    price: 1399,
    createdAt: new Date('2026-03-20').toISOString()
  },
  {
    id: 'art-10',
    mediaType: 'image',
    title: 'Cinematic Color Artistry',
    category: 'Color Art',
    image: artwork10,
    description: 'Multi-layer color realism blending vibrant pigments and fine detailing.',
    price: 2299,
    createdAt: new Date('2026-04-01').toISOString()
  }
];

// Initial default artwork videos
export const INITIAL_VIDEO_ARTWORKS = [
  {
    id: 'vid-1',
    mediaType: 'video',
    title: 'Hyper-Realistic Pencil Shading Time-Lapse',
    category: 'Pencil Art',
    image: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop&q=80',
    videoUrl: 'https://www.youtube.com/embed/5qap5aO4i9A',
    description: 'Step-by-step graphite portrait shading process showing layer-by-layer blending techniques.',
    createdAt: new Date('2026-02-15').toISOString()
  },
  {
    id: 'vid-2',
    mediaType: 'video',
    title: 'Vibrant Color Pencil Portrait Creation',
    category: 'Color Art',
    image: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800&auto=format&fit=crop&q=80',
    videoUrl: 'https://www.youtube.com/embed/gU9y3e3VlD8',
    description: 'Blending Prismacolor pencils to achieve realistic glowing skin tones and textures.',
    createdAt: new Date('2026-03-01').toISOString()
  },
  {
    id: 'vid-3',
    mediaType: 'video',
    title: 'Expressive Eyes & Charcoal Details',
    category: 'Pencil Art',
    image: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=800&auto=format&fit=crop&q=80',
    videoUrl: 'https://www.youtube.com/embed/5qap5aO4i9A',
    description: 'Detailed tutorial on drawing reflective highlights in pupils and fine eyelash strokes.',
    createdAt: new Date('2026-03-20').toISOString()
  }
];

export const ALL_INITIAL_ARTWORKS = [...INITIAL_IMAGE_ARTWORKS, ...INITIAL_VIDEO_ARTWORKS];

export const galleryService = {
  // Upload artwork image to Cloudinary/disk via backend
  uploadArtworkImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await axios.post(`${API_URL}/gallery/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 25000
      });
      if (res.data?.data?.url) return res.data.data.url;
      if (res.data?.url) return res.data.url;
    } catch (err1) {
      console.warn('Gallery upload failed, trying orders upload endpoint:', err1.message);
      try {
        const res2 = await axios.post(`${API_URL}/orders/upload`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 25000
        });
        if (res2.data?.data?.url) return res2.data.data.url;
        if (res2.data?.url) return res2.data.url;
      } catch (err2) {
        console.warn('Upload endpoint unavailable:', err2.message);
      }
    }
    return null;
  },

  // Upload artwork video to Cloudinary/disk via backend
  uploadArtworkVideo: async (file) => {
    const formData = new FormData();
    formData.append('video', file);

    try {
      const res = await axios.post(`${API_URL}/gallery/upload-video`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 90000
      });
      if (res.data?.data?.url) return res.data.data.url;
      if (res.data?.url) return res.data.url;
    } catch (err) {
      console.warn('Gallery video upload failed:', err.message);
    }
    return null;
  },

  // Get all artworks from LocalStorage + Backend database
  getArtworks: async () => {
    let localArtworks = null;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        localArtworks = JSON.parse(stored);
      }
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }

    if (!localArtworks || localArtworks.length === 0) {
      localArtworks = [...ALL_INITIAL_ARTWORKS];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(localArtworks));
      } catch (e) {
        console.warn(e);
      }
    }

    // Fetch from backend database
    try {
      const res = await axios.get(`${API_URL}/gallery`, { timeout: 6000 });
      if (res.data && res.data.success && Array.isArray(res.data.data)) {
        const backendItems = res.data.data.map(item => ({
          id: String(item._id || item.id),
          _id: String(item._id || item.id),
          mediaType: item.mediaType || 'image',
          title: item.title || (item.mediaType === 'video' ? 'Drawing Video' : 'Handmade Artwork'),
          category: item.category || 'Pencil Art',
          image: item.image || (item.mediaType === 'video' ? getAutoThumbnail(item.videoUrl) : ''),
          videoUrl: item.videoUrl || '',
          description: item.description || '',
          price: Number(item.price) || 0,
          createdAt: item.createdAt || new Date().toISOString()
        }));

        // Trust MongoDB as source of truth
        localStorage.setItem(STORAGE_KEY, JSON.stringify(backendItems));
        return backendItems;
      }
    } catch {
      // Backend not reached or offline; return local items smoothly
    }

    return localArtworks;
  },

  // Add new artwork (image or video) - persists to MongoDB first
  addArtwork: async (artworkData) => {
    const isVideo = artworkData.mediaType === 'video';
    const finalImage = isVideo
      ? (artworkData.image || getAutoThumbnail(artworkData.videoUrl))
      : artworkData.image;

    const payload = {
      title: artworkData.title || (isVideo ? 'Artwork Video' : 'Custom Artwork'),
      mediaType: isVideo ? 'video' : 'image',
      category: artworkData.category || 'Pencil Art',
      image: finalImage,
      videoUrl: artworkData.videoUrl || '',
      description: artworkData.description || '',
      price: Number(artworkData.price) || 0
    };

    const res = await axios.post(`${API_URL}/gallery`, payload, { timeout: 10000 });
    if (!res.data?.success || !res.data?.data) {
      throw new Error(res.data?.message || 'Database failed to save artwork');
    }

    const saved = res.data.data;
    const newArt = {
      id: String(saved._id || saved.id),
      _id: String(saved._id || saved.id),
      mediaType: saved.mediaType || payload.mediaType,
      title: saved.title,
      category: saved.category,
      image: saved.image,
      videoUrl: saved.videoUrl || '',
      description: saved.description || '',
      price: Number(saved.price) || 0,
      createdAt: saved.createdAt || new Date().toISOString()
    };

    let current = [];
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      current = stored ? JSON.parse(stored) : [];
    } catch {
      current = [];
    }
    current.unshift(newArt);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));

    window.dispatchEvent(new CustomEvent('harsath_gallery_updated'));
    return newArt;
  },

  // Edit / Update existing artwork (image or video) - persists to MongoDB first
  updateArtwork: async (id, updatedData) => {
    const isVideo = updatedData.mediaType === 'video';
    const finalImage = updatedData.image || (isVideo ? getAutoThumbnail(updatedData.videoUrl) : '');

    const payload = {
      title: updatedData.title,
      mediaType: updatedData.mediaType || 'image',
      category: updatedData.category,
      image: finalImage,
      videoUrl: updatedData.videoUrl || '',
      description: updatedData.description || '',
      price: Number(updatedData.price) || 0
    };

    const res = await axios.put(`${API_URL}/gallery/${id}`, payload, { timeout: 10000 });
    if (!res.data?.success || !res.data?.data) {
      throw new Error(res.data?.message || 'Database failed to update artwork');
    }

    const saved = res.data.data;
    const updatedItem = {
      id: String(saved._id || saved.id),
      _id: String(saved._id || saved.id),
      mediaType: saved.mediaType || payload.mediaType,
      title: saved.title,
      category: saved.category,
      image: saved.image,
      videoUrl: saved.videoUrl || '',
      description: saved.description || '',
      price: Number(saved.price) || 0,
      createdAt: saved.createdAt
    };

    let current = [];
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      current = stored ? JSON.parse(stored) : [];
    } catch {
      current = [];
    }
    current = current.map(item => (item.id === id || item._id === id ? updatedItem : item));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));

    window.dispatchEvent(new CustomEvent('harsath_gallery_updated'));
    return updatedItem;
  },

  // Delete artwork - deletes from MongoDB first
  deleteArtwork: async (id) => {
    const res = await axios.delete(`${API_URL}/gallery/${id}`, { timeout: 10000 });
    if (!res.data?.success) {
      throw new Error(res.data?.message || 'Database failed to delete artwork');
    }

    let current = [];
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      current = stored ? JSON.parse(stored) : [];
    } catch {
      current = [];
    }
    const filtered = current.filter(item => item.id !== id && item._id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));

    window.dispatchEvent(new CustomEvent('harsath_gallery_updated'));
    return true;
  },

  // Reset to initial
  resetToDefault: () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ALL_INITIAL_ARTWORKS));
    window.dispatchEvent(new CustomEvent('harsath_gallery_updated'));
    return ALL_INITIAL_ARTWORKS;
  }
};

export default galleryService;

const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

// Explicitly load .env from the Backend directory
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// Safety check for environment variables
const isCloudinaryConfigured = process.env.CLOUD_NAME && process.env.API_KEY && process.env.API_SECRET;

if (!isCloudinaryConfigured) {
  console.warn('⚠️ Cloudinary environment variables are missing. File upload will fallback to local storage.');
}

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME || 'placeholder',
  api_key: process.env.API_KEY || 'placeholder',
  api_secret: process.env.API_SECRET || 'placeholder',
});

// Image storage: Cloudinary or disk storage fallback
const storage = isCloudinaryConfigured 
  ? new CloudinaryStorage({
      cloudinary: cloudinary,
      params: {
        folder: 'drawing-gallery',
        allowed_formats: ['jpg', 'png', 'jpeg', 'webp'],
      },
    })
  : multer.diskStorage({
      destination: (req, file, cb) => {
        const uploadDir = path.join(__dirname, '..', 'uploads');
        if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
        cb(null, uploadDir);
      },
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, 'img-' + uniqueSuffix + path.extname(file.originalname));
      }
    });

// Video storage: Cloudinary (video resource type) or disk storage fallback
const videoStorage = isCloudinaryConfigured
  ? new CloudinaryStorage({
      cloudinary: cloudinary,
      params: {
        folder: 'drawing-videos',
        resource_type: 'video',
        allowed_formats: ['mp4', 'mov', 'webm', 'mkv', 'avi'],
      },
    })
  : multer.diskStorage({
      destination: (req, file, cb) => {
        const uploadDir = path.join(__dirname, '..', 'uploads');
        if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
        cb(null, uploadDir);
      },
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, 'video-' + uniqueSuffix + path.extname(file.originalname));
      }
    });

module.exports = { cloudinary, storage, videoStorage, isCloudinaryConfigured };

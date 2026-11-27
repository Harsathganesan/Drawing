const express = require('express');
const router = express.Router();
const multer = require('multer');
const Artwork = require('../models/Artwork');
const { storage, videoStorage } = require('../config/cloudinary');

const imageUpload = multer({ 
  storage: storage,
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB limit
});

const videoUpload = multer({
  storage: videoStorage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// @route   POST /api/gallery/upload
// @desc    Upload artwork image to storage
router.post('/upload', imageUpload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file uploaded' });
    }
    
    // Cloudinary URL is in req.file.path, disk storage in req.file.filename
    const fileUrl = req.file.path?.startsWith('http')
      ? req.file.path
      : `/uploads/${req.file.filename}`;

    res.status(200).json({
      success: true,
      data: {
        url: fileUrl,
        filename: req.file.filename || req.file.originalname
      }
    });
  } catch (error) {
    console.error('Gallery Image Upload Error:', error);
    res.status(500).json({ success: false, message: 'Image upload failed', error: error.message });
  }
});

// @route   POST /api/gallery/upload-video
// @desc    Upload artwork video to storage
router.post('/upload-video', videoUpload.single('video'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No video file uploaded' });
    }
    
    const fileUrl = req.file.path?.startsWith('http')
      ? req.file.path
      : `/uploads/${req.file.filename}`;

    res.status(200).json({
      success: true,
      data: {
        url: fileUrl,
        filename: req.file.filename || req.file.originalname
      }
    });
  } catch (error) {
    console.error('Gallery Video Upload Error:', error);
    res.status(500).json({ success: false, message: 'Video upload failed', error: error.message });
  }
});

// @route   GET /api/gallery
// @desc    Get gallery artworks (supports ?mediaType=image or ?mediaType=video)
router.get('/', async (req, res) => {
  try {
    const { mediaType } = req.query;
    const filter = {};
    if (mediaType && (mediaType === 'image' || mediaType === 'video')) {
      filter.mediaType = mediaType;
    }

    const artworks = await Artwork.find(filter).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      data: artworks
    });
  } catch (error) {
    console.error('Fetch Gallery Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch gallery items',
      error: error.message
    });
  }
});

// @route   POST /api/gallery
// @desc    Add new artwork (image or video)
router.post('/', async (req, res) => {
  try {
    const { title, mediaType, category, image, videoUrl, description, price } = req.body;
    const type = mediaType === 'video' ? 'video' : 'image';

    if (type === 'image' && !image) {
      return res.status(400).json({
        success: false,
        message: 'Artwork image is required'
      });
    }

    if (type === 'video' && !videoUrl && !image) {
      return res.status(400).json({
        success: false,
        message: 'Video URL or video file is required'
      });
    }

    const newArtwork = new Artwork({
      title: title || (type === 'video' ? 'Artwork Video' : 'Custom Artwork'),
      mediaType: type,
      category: category || (type === 'video' ? 'Drawing Video' : 'Pencil Art'),
      image: image || '',
      videoUrl: videoUrl || '',
      description: description || '',
      price: Number(price) || 0
    });

    const savedArtwork = await newArtwork.save();

    res.status(201).json({
      success: true,
      data: savedArtwork,
      message: `${type === 'video' ? 'Video' : 'Artwork'} added successfully`
    });
  } catch (error) {
    console.error('Add Artwork Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add artwork',
      error: error.message
    });
  }
});

// @route   PUT /api/gallery/:id
// @desc    Edit/update an existing artwork by ID
router.put('/:id', async (req, res) => {
  try {
    const { title, mediaType, category, image, videoUrl, description, price } = req.body;
    const updateData = {};

    if (title !== undefined) updateData.title = title;
    if (mediaType !== undefined) updateData.mediaType = mediaType;
    if (category !== undefined) updateData.category = category;
    if (image !== undefined) updateData.image = image;
    if (videoUrl !== undefined) updateData.videoUrl = videoUrl;
    if (description !== undefined) updateData.description = description;
    if (price !== undefined) updateData.price = Number(price) || 0;

    const updated = await Artwork.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Artwork not found'
      });
    }

    res.status(200).json({
      success: true,
      data: updated,
      message: 'Artwork updated successfully'
    });
  } catch (error) {
    console.error('Update Artwork Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update artwork',
      error: error.message
    });
  }
});

// @route   DELETE /api/gallery/:id
// @desc    Delete artwork by ID
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Artwork.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Artwork not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Artwork deleted successfully'
    });
  } catch (error) {
    console.error('Delete Artwork Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete artwork',
      error: error.message
    });
  }
});

module.exports = router;

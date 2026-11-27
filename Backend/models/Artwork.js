const mongoose = require('mongoose');

const artworkSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    default: 'Custom Artwork'
  },
  mediaType: {
    type: String,
    enum: ['image', 'video'],
    default: 'image'
  },
  category: {
    type: String,
    default: 'Pencil Art'
  },
  image: {
    type: String,
    default: '' // Photo URL for images, or thumbnail URL for videos
  },
  videoUrl: {
    type: String,
    default: '' // Video stream/embed URL for videos
  },
  description: {
    type: String,
    default: ''
  },
  price: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  collection: 'artworks'
});

// Custom validator to ensure either image or videoUrl is present
artworkSchema.pre('validate', function(next) {
  if (this.mediaType === 'video' && !this.videoUrl && !this.image) {
    this.invalidate('videoUrl', 'Video URL or video file is required for videos');
  } else if (this.mediaType === 'image' && !this.image) {
    this.invalidate('image', 'Artwork image is required');
  }
  next();
});

module.exports = mongoose.models.Artwork || mongoose.model('Artwork', artworkSchema);

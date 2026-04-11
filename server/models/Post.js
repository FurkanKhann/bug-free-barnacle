const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  caption: {
    type: String,
    trim: true,
  },
  mediaUrl: {
    type: String,
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      required: true,
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
    }
  },
  visibilityRadius: {
    type: Number,
    default: 10000, // in meters, default 10km
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  comments: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    text: String,
    createdAt: { type: Date, default: Date.now }
  }],
  mediaType: {
    type: String,
    enum: ['image', 'video', null],
    default: null
  },
  visibility: {
    type: String,
    enum: ['public', 'friends'],
    default: 'public'
  },
  postType: {
    type: String,
    enum: ['post', 'story'],
    default: 'post'
  },
  views: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, { timestamps: true });

// Crucial: 2dsphere index for fast geospatial queries
postSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Post', postSchema);

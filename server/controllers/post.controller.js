const Post = require('../models/Post');
const User = require('../models/User');

exports.createPost = async (req, res) => {
  try {
    const { caption, longitude, latitude, visibilityRadius, visibility, postType } = req.body;
    let mediaUrl = null;
    let mediaType = null;

    if (req.file) {
      mediaUrl = `/uploads/${req.file.filename}`;
      mediaType = req.file.mimetype.startsWith('video') ? 'video' : 'image';
    }

    if (longitude === undefined || latitude === undefined) {
      return res.status(400).json({ message: 'Location data (longitude, latitude) is required' });
    }

    const newPost = new Post({
      user: req.user,
      caption,
      mediaUrl,
      mediaType,
      location: {
        type: 'Point',
        coordinates: [longitude, latitude],
      },
      visibilityRadius: visibilityRadius || 10000,
      visibility: visibility || 'public',
      postType: postType || 'post',
    });

    const savedPost = await newPost.save();
    const populatedPost = await savedPost.populate('user', 'username profilePicture');

    // Emit live event
    const io = req.app.get('socketio');
    if (io) {
      io.emit('new_post', populatedPost);
    }

    res.status(201).json(populatedPost);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getNearbyPosts = async (req, res) => {
  try {
    const { longitude, latitude, maxDistance = 10000 } = req.query; // maxDistance default 10km

    if (!longitude || !latitude) {
      return res.status(400).json({ message: 'Location query parameters (longitude, latitude) are required' });
    }

    const currentUser = await User.findById(req.user);

    const posts = await Post.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)],
          },
          $maxDistance: parseInt(maxDistance),
        }
      },
      user: { $nin: currentUser.blockedUsers },
      $or: [
        { visibility: 'public' },
        { visibility: 'friends', user: { $in: currentUser.friends } },
        { user: req.user }
      ],
      $and: [
        {
          $or: [
            { postType: 'post' },
            { postType: 'story', createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
            { postType: { $exists: false } }
          ]
        }
      ]
    })
    .populate('user', 'username profilePicture')
    .sort({ createdAt: -1 })
    .limit(50); // MVP limit

    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.likePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const isLiked = post.likes.includes(req.user);
    if (isLiked) {
      post.likes.pull(req.user);
    } else {
      post.likes.push(req.user);
    }

    await post.save();
    const updatedPost = await post.populate('user', 'username profilePicture');
    
    const io = req.app.get('socketio');
    if (io) io.emit('post_updated', updatedPost);

    res.json(updatedPost);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.commentPost = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ message: 'Text is required' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    post.comments.push({
      user: req.user,
      text,
    });

    await post.save();
    const updatedPost = await post.populate([
      { path: 'user', select: 'username profilePicture' },
      { path: 'comments.user', select: 'username profilePicture' }
    ]);

    const io = req.app.get('socketio');
    if (io) io.emit('post_updated', updatedPost);

    res.json(updatedPost);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.user.toString() !== req.user) {
      return res.status(403).json({ message: 'Not authorized logic' });
    }

    await post.deleteOne();

    const io = req.app.get('socketio');
    if (io) io.emit('post_deleted', req.params.id);

    res.json({ message: 'Post deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.viewPost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    
    if (!post.views) post.views = [];
    if (!post.views.includes(req.user)) {
      post.views.push(req.user);
      await post.save();
    }
    
    res.json({ success: true, viewsCount: post.views.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

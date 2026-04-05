const User = require('../models/User');
const fs = require('fs');

exports.uploadProfilePhoto = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const user = await User.findById(req.user);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.profilePicture = `/uploads/${req.file.filename}`;
    await user.save();

    res.json({ profilePicture: user.profilePicture });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.sendFriendRequest = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    if (targetUserId === req.user) return res.status(400).json({ message: 'Cannot add yourself' });

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) return res.status(404).json({ message: 'User not found' });

    if (targetUser.friends.includes(req.user) || targetUser.friendRequests.includes(req.user)) {
      return res.status(400).json({ message: 'Already friends or request pending' });
    }

    targetUser.friendRequests.push(req.user);
    await targetUser.save();

    res.json({ message: 'Friend request sent' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.acceptFriendRequest = async (req, res) => {
  try {
    const requesterId = req.params.id;
    const currentUser = await User.findById(req.user);

    if (!currentUser.friendRequests.includes(requesterId)) {
      return res.status(400).json({ message: 'No friend request from this user' });
    }

    // Accept
    currentUser.friendRequests.pull(requesterId);
    currentUser.friends.push(requesterId);
    await currentUser.save();

    const requester = await User.findById(requesterId);
    if (requester) {
      requester.friends.push(req.user);
      await requester.save();
    }

    res.json({ message: 'Friend request accepted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.toggleBlockUser = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    if (targetUserId === req.user) return res.status(400).json({ message: 'Cannot block yourself' });

    const currentUser = await User.findById(req.user);
    const targetUser = await User.findById(targetUserId);

    if (currentUser.blockedUsers.includes(targetUserId)) {
      // Unblock
      currentUser.blockedUsers.pull(targetUserId);
      await currentUser.save();
      return res.json({ message: 'User unblocked', blocked: false });
    } else {
      // Block (also remove from friends if there)
      currentUser.blockedUsers.push(targetUserId);
      currentUser.friends.pull(targetUserId);
      if (targetUser) targetUser.friends.pull(req.user);
      
      await currentUser.save();
      if (targetUser) await targetUser.save();

      return res.json({ message: 'User blocked', blocked: true });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.user).select('-password').populate('friendRequests', 'username profilePicture email');
        res.json(user);
    } catch(err) {
        res.status(500).json({ error: err.message });
    }
};

exports.searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json([]);
    
    // Search username case insensitive
    const users = await User.find({
      username: { $regex: q, $options: 'i' },
      _id: { $ne: req.user } // Don't return self
    }).select('username profilePicture').limit(10);
    
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

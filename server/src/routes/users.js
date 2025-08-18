const express = require('express');
const User = require('../models/User');
const Project = require('../models/Project');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();
const Notification = require('../models/Notification');

// Get all users (admin only)
router.get('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20, search, role, subscription } = req.query;
    
    const query = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (role) {
      query.role = role;
    }
    
    if (subscription) {
      query['subscription.plan'] = subscription;
    }
    
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await User.countDocuments(query);
    
    res.json({
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch users',
      message: error.message
    });
  }
});

// Get user by ID
router.get('/:userId', authMiddleware, async (req, res) => {
  try {
    // Users can only view their own profile unless they're admin
    if (req.user._id.toString() !== req.params.userId && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only view your own profile'
      });
    }
    
    const user = await User.findById(req.params.userId)
      .select('-password')
      .populate('stats');
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'The requested user does not exist'
      });
    }
    
    // Get user's project statistics
    const projectStats = await Project.aggregate([
      { $match: { author: user._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
    
    const collaborationStats = await Project.aggregate([
      { $match: { 'collaborators.user': user._id } },
      { $count: 'total' }
    ]);
    
    const stats = {
      projects: {
        total: await Project.countDocuments({ author: user._id }),
        ...projectStats.reduce((acc, stat) => {
          acc[stat._id] = stat.count;
          return acc;
        }, {})
      },
      collaborations: collaborationStats.length > 0 ? collaborationStats[0].total : 0
    };
    
    res.json({
      user,
      stats
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch user',
      message: error.message
    });
  }
});

// Update user (admin only or self)
router.put('/:userId', authMiddleware, async (req, res) => {
  try {
    const { name, role, subscription, preferences, isActive } = req.body;
    
    // Check permissions
    const isSelf = req.user._id.toString() === req.params.userId;
    const isAdmin = req.user.role === 'admin';
    
    if (!isSelf && !isAdmin) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only update your own profile'
      });
    }
    
    // Non-admin users can only update certain fields
    const allowedUpdates = {};
    if (name) allowedUpdates.name = name;
    if (preferences) allowedUpdates.preferences = preferences;
    
    // Admin-only updates
    if (isAdmin) {
      if (role) allowedUpdates.role = role;
      if (subscription) allowedUpdates.subscription = subscription;
      if (isActive !== undefined) allowedUpdates.isActive = isActive;
    }
    
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      allowedUpdates,
      { new: true, runValidators: true }
    ).select('-password');
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'The requested user does not exist'
      });
    }
    
    res.json({
      message: 'User updated successfully',
      user
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to update user',
      message: error.message
    });
  }
});

// Delete user (admin only)
router.delete('/:userId', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'The requested user does not exist'
      });
    }
    
    // Check if user has projects
    const projectCount = await Project.countDocuments({ author: req.params.userId });
    if (projectCount > 0) {
      return res.status(400).json({
        error: 'Cannot delete user',
        message: 'User has existing projects. Please transfer or delete projects first.'
      });
    }
    
    // Remove user from all collaborations
    await Project.updateMany(
      { 'collaborators.user': req.params.userId },
      { $pull: { collaborators: { user: req.params.userId } } }
    );
    
    await User.findByIdAndDelete(req.params.userId);
    
    res.json({
      message: 'User deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to delete user',
      message: error.message
    });
  }
});

// Search users for collaboration
router.get('/search/collaboration', authMiddleware, async (req, res) => {
  try {
    const { query, limit = 10 } = req.query;
    
    if (!query || query.length < 2) {
      return res.status(400).json({
        error: 'Invalid search query',
        message: 'Search query must be at least 2 characters long'
      });
    }
    
    const users = await User.find({
      $and: [
        { _id: { $ne: req.user._id } }, // Exclude current user
        { isActive: true },
        {
          $or: [
            { name: { $regex: query, $options: 'i' } },
            { email: { $regex: query, $options: 'i' } }
          ]
        }
      ]
    })
    .select('name email avatar subscription.plan')
    .limit(parseInt(limit));
    
    res.json({ users });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to search users',
      message: error.message
    });
  }
});

// Get user dashboard stats
router.get('/:userId/dashboard', authMiddleware, async (req, res) => {
  try {
    // Users can only view their own dashboard unless they're admin
    if (req.user._id.toString() !== req.params.userId && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only view your own dashboard'
      });
    }
    
    const userId = req.params.userId;
    
    // Get project statistics
    const projectStats = await Project.aggregate([
      { $match: { author: new User.base.Types.ObjectId(userId) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Get recent projects
    const recentProjects = await Project.find({ author: userId })
      .select('title description status updatedAt')
      .sort({ updatedAt: -1 })
      .limit(5);
    
    // Get collaboration invitations
    const invitations = await Project.find({
      'collaborators.user': userId,
      'collaborators.status': 'pending'
    })
    .select('title description author')
    .populate('author', 'name email');
    
    const stats = {
      projects: {
        total: await Project.countDocuments({ author: userId }),
        ...projectStats.reduce((acc, stat) => {
          acc[stat._id] = stat.count;
          return acc;
        }, {})
      },
      collaborations: await Project.countDocuments({
        'collaborators.user': userId,
        'collaborators.status': 'accepted'
      }),
      invitations: invitations.length,
      recentProjects,
      pendingInvitations: invitations
    };
    
    res.json({ stats });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch dashboard statistics',
      message: error.message
    });
  }
});

module.exports = router; 
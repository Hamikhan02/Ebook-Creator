const express = require('express');
const Notification = require('../models/Notification');
// FIXED: Use require for auth middleware
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get user notifications
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20, unreadOnly } = req.query;
    
    const query = { user: req.user._id };
    
    if (unreadOnly === 'true') {
      query.read = false;
    }
    
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Notification.countDocuments(query);
    const unreadCount = await Notification.countDocuments({ 
      user: req.user._id, 
      read: false 
    });
    
    res.json({
      notifications,
      unreadCount,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch notifications',
      message: error.message
    });
  }
});

// Mark notification as read
router.put('/:notificationId/read', authMiddleware, async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { 
        _id: req.params.notificationId, 
        user: req.user._id 
      },
      { read: true },
      { new: true }
    );
    
    if (!notification) {
      return res.status(404).json({
        error: 'Notification not found',
        message: 'The requested notification does not exist'
      });
    }
    
    res.json({
      message: 'Notification marked as read',
      notification
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to mark notification as read',
      message: error.message
    });
  }
});

// Mark all notifications as read
router.put('/read-all', authMiddleware, async (req, res) => {
  try {
    await Notification.updateMany(
      { 
        user: req.user._id,
        read: false 
      },
      { read: true }
    );
    
    res.json({
      message: 'All notifications marked as read'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to mark notifications as read',
      message: error.message
    });
  }
});

// Delete notification
router.delete('/:notificationId', authMiddleware, async (req, res) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.notificationId,
      user: req.user._id
    });
    
    if (!notification) {
      return res.status(404).json({
        error: 'Notification not found',
        message: 'The requested notification does not exist'
      });
    }
    
    res.json({
      message: 'Notification deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to delete notification',
      message: error.message
    });
  }
});

// Delete all notifications
router.delete('/', authMiddleware, async (req, res) => {
  try {
    await Notification.deleteMany({ user: req.user._id });
    
    res.json({
      message: 'All notifications deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to delete notifications',
      message: error.message
    });
  }
});

// Get notification statistics
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const total = await Notification.countDocuments({ user: req.user._id });
    const unread = await Notification.countDocuments({ 
      user: req.user._id, 
      read: false 
    });
    const read = total - unread;
    
    // Count by type
    const typeStats = await Notification.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          unread: {
            $sum: { $cond: [{ $eq: ['$read', false] }, 1, 0] }
          }
        }
      }
    ]);
    
    res.json({
      stats: {
        total,
        unread,
        read,
        byType: typeStats.reduce((acc, stat) => {
          acc[stat._id] = {
            total: stat.count,
            unread: stat.unread
          };
          return acc;
        }, {})
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch notification statistics',
      message: error.message
    });
  }
});

module.exports = router;
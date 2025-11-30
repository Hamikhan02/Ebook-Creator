const express = require('express');
const Message = require('../models/Message');
const Project = require('../models/Project');
const { authMiddleware, projectOwnershipMiddleware } = require('../middleware/auth');

const router = express.Router();

// Test endpoint to verify messages API is working
router.get('/test/:projectId', authMiddleware, async (req, res) => {
  try {
    console.log('=== MESSAGES TEST ENDPOINT ===');
    console.log('Project ID:', req.params.projectId);
    console.log('User ID:', req.user._id);
    
    res.json({
      message: 'Messages API is working',
      projectId: req.params.projectId,
      userId: req.user._id.toString(),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Test endpoint error:', error);
    res.status(500).json({ error: 'Test endpoint failed', details: error.message });
  }
});

// Get messages for a project
router.get('/project/:projectId', authMiddleware, async (req, res) => {
  try {
    const { projectId } = req.params;
    const { page = 1, limit = 50, before } = req.query;
    
    console.log('=== MESSAGES API DEBUG ===');
    console.log('Project ID:', projectId);
    console.log('User ID:', req.user._id);
    console.log('Query params:', { page, limit, before });
    
    // Verify user has access to project
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        error: 'Project not found',
        message: 'The requested project does not exist'
      });
    }
    
    const userId = req.user._id.toString();
    const isCollaborator = project.author.toString() === userId ||
      project.collaborators.some(collab => 
        collab.user.toString() === userId && collab.status === 'accepted'
      );
    
    if (!isCollaborator) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have access to this project'
      });
    }
    
    // Build query
    const query = { projectId };
    if (before) {
      query.createdAt = { $lt: new Date(before) };
    }
    
    // Get messages with pagination
    const messages = await Message.find(query)
      .populate('userId', 'name email avatar')
      .populate({
        path: 'replyTo',
        populate: {
          path: 'userId',
          select: 'name email'
        }
      })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    // Reverse to show oldest first
    messages.reverse();
    
    // Get total count
    const total = await Message.countDocuments({ projectId });
    
    console.log(`Found ${messages.length} messages (total: ${total})`);
    
    const response = {
      messages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
        hasMore: total > parseInt(page) * parseInt(limit)
      }
    };
    
    console.log('Sending response:', { messageCount: messages.length, total });
    res.json(response);
    
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({
      error: 'Failed to fetch messages',
      message: error.message
    });
  }
});

// Edit a message
router.put('/:messageId', authMiddleware, async (req, res) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;
    const userId = req.user._id.toString();
    
    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        error: 'Invalid content',
        message: 'Message content cannot be empty'
      });
    }
    
    // Find message and verify ownership
    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({
        error: 'Message not found',
        message: 'The requested message does not exist'
      });
    }
    
    if (message.userId.toString() !== userId) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only edit your own messages'
      });
    }
    
    // Check if message is too old to edit (24 hours)
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    if (message.createdAt < twentyFourHoursAgo) {
      return res.status(403).json({
        error: 'Edit time expired',
        message: 'Messages can only be edited within 24 hours'
      });
    }
    
    // Update message
    message.content = content.trim();
    message.edited = true;
    message.editedAt = new Date();
    await message.save();
    
    // Populate user data
    await message.populate('userId', 'name email avatar');
    
    // Emit to project room via socket.io
    const io = req.app.get('io');
    io.to(`project_${message.projectId}`).emit('message-edited', message);
    
    res.json({
      message: 'Message updated successfully',
      data: message
    });
    
  } catch (error) {
    console.error('Error editing message:', error);
    res.status(500).json({
      error: 'Failed to edit message',
      message: error.message
    });
  }
});

// Delete a message
router.delete('/:messageId', authMiddleware, async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id.toString();
    
    // Find message and verify ownership or project admin
    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({
        error: 'Message not found',
        message: 'The requested message does not exist'
      });
    }
    
    // Check if user owns the message or is project owner
    const project = await Project.findById(message.projectId);
    const isOwner = message.userId.toString() === userId;
    const isProjectOwner = project.author.toString() === userId;
    
    if (!isOwner && !isProjectOwner) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only delete your own messages or you must be the project owner'
      });
    }
    
    // Delete message
    await Message.findByIdAndDelete(messageId);
    
    // Emit to project room via socket.io
    const io = req.app.get('io');
    io.to(`project_${message.projectId}`).emit('message-deleted', {
      messageId,
      projectId: message.projectId
    });
    
    res.json({
      message: 'Message deleted successfully'
    });
    
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({
      error: 'Failed to delete message',
      message: error.message
    });
  }
});

// Get message statistics for a project
router.get('/project/:projectId/stats', authMiddleware, async (req, res) => {
  try {
    const { projectId } = req.params;
    
    // Verify user has access to project
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        error: 'Project not found',
        message: 'The requested project does not exist'
      });
    }
    
    const userId = req.user._id.toString();
    const isCollaborator = project.author.toString() === userId ||
      project.collaborators.some(collab => 
        collab.user.toString() === userId && collab.status === 'accepted'
      );
    
    if (!isCollaborator) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have access to this project'
      });
    }
    
    // Get message statistics
    const [
      totalMessages,
      messagesByUser,
      messagesLast7Days,
      mostActiveDay
    ] = await Promise.all([
      Message.countDocuments({ projectId }),
      Message.aggregate([
        { $match: { projectId: project._id } },
        { $group: { _id: '$userId', count: { $sum: 1 } } },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: '$user' },
        { $project: { _id: 1, count: 1, 'user.name': 1, 'user.email': 1 } },
        { $sort: { count: -1 } }
      ]),
      Message.countDocuments({
        projectId,
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      }),
      Message.aggregate([
        { $match: { projectId: project._id } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 1 }
      ])
    ]);
    
    res.json({
      totalMessages,
      messagesByUser,
      messagesLast7Days,
      mostActiveDay: mostActiveDay[0] || null
    });
    
  } catch (error) {
    console.error('Error fetching message stats:', error);
    res.status(500).json({
      error: 'Failed to fetch message statistics',
      message: error.message
    });
  }
});

module.exports = router;

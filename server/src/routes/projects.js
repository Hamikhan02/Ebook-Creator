const express = require('express');
const Project = require('../models/Project');
const Chapter = require('../models/Chapter');
const { authMiddleware, projectOwnershipMiddleware } = require('../middleware/auth');

const router = express.Router();
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');

// Get all projects for authenticated user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query;
    const userId = req.user._id;
    
    const query = {
      $or: [
        { author: userId },
        { 'collaborators.user': userId, 'collaborators.status': 'accepted' }
      ]
    };
    
    if (status) {
      query.status = status;
    }
    
    if (search) {
      query.$and = [
        query.$or ? { $or: query.$or } : {},
        {
          $or: [
            { title: { $regex: search, $options: 'i' } },
            { description: { $regex: search, $options: 'i' } },
            { 'metadata.tags': { $regex: search, $options: 'i' } }
          ]
        }
      ];
      delete query.$or;
    }
    
    const projects = await Project.find(query)
      .populate('author', 'name email')
      .populate('collaborators.user', 'name email')
      .populate('statistics.lastEditedBy', 'name email')
      .sort({ updatedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Project.countDocuments(query);
    
    const serializedProjects = projects.map(p => ({
      ...p.toObject(),
      coverImage: p.coverImage || null,
    }));

    res.json({
      projects: serializedProjects,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch projects',
      message: error.message
    });
  }
});

// Get single project
router.get('/:projectId', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId)
      .populate('author', 'name email')
      .populate('collaborators.user', 'name email')
      .populate('statistics.lastEditedBy', 'name email')
      .populate('chapters');
    
    if (!project) {
      return res.status(404).json({
        error: 'Project not found',
        message: 'The requested project does not exist'
      });
    }
    
    // Update view count
    project.statistics.viewCount += 1;
    await project.save();
    
    res.json({ project });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch project',
      message: error.message
    });
  }
});

// Create new project
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { title, description, metadata, settings } = req.body;
    
    const project = new Project({
      title,
      description,
      author: req.user._id,
      metadata,
      settings,
      statistics: {
        lastEditedBy: req.user._id
      }
    });
    
    await project.save();
    
    // Populate author information
    await project.populate('author', 'name email');
    
    res.status(201).json({
      message: 'Project created successfully',
      project
    });
  } catch (error) {
    // Handle duplicate title error
    if (error.code === 11000 && error.keyPattern && error.keyPattern.title) {
      return res.status(400).json({
        error: 'Duplicate project title',
        message: 'A project with this title already exists for this user'
      });
    }
    
    res.status(500).json({
      error: 'Failed to create project',
      message: error.message
    });
  }
});

// Update project
router.put('/:projectId', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { title, description, metadata, settings, status, visibility, coverImage } = req.body;
    
    const updateData = {
      ...(title && { title }),
      ...(description && { description }),
      ...(metadata && { metadata: { ...req.project.metadata, ...metadata } }),
      ...(settings && { settings: { ...req.project.settings, ...settings } }),
      ...(status && { status }),
      ...(visibility && { visibility }),
      ...(coverImage && { coverImage }),
      'statistics.lastEditedBy': req.user._id,
      'statistics.lastEditedAt': new Date()
    };
    
    const project = await Project.findByIdAndUpdate(
      req.params.projectId,
      updateData,
      { new: true, runValidators: true }
    ).populate('author', 'name email')
     .populate('collaborators.user', 'name email');

    // Log activity
    await Activity.create({
      projectId: req.params.projectId,
      type: 'project_update',
      actor: req.user._id,
      message: 'Project updated',
      payload: updateData
    });
    
    res.json({
      message: 'Project updated successfully',
      project
    });
  } catch (error) {
    // Handle duplicate title error
    if (error.code === 11000 && error.keyPattern && error.keyPattern.title) {
      return res.status(400).json({
        error: 'Duplicate project title',
        message: 'A project with this title already exists for this user'
      });
    }
    
    res.status(500).json({
      error: 'Failed to update project',
      message: error.message
    });
  }
});

// Delete project
router.delete('/:projectId', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    if (!req.isOwner) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'Only project owners can delete projects'
      });
    }
    
    // Delete associated chapters
    await Chapter.deleteMany({ projectId: req.params.projectId });
    
    // Delete project
    await Project.findByIdAndDelete(req.params.projectId);
    
    res.json({
      message: 'Project deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to delete project',
      message: error.message
    });
  }
});

// Add collaborator
router.post('/:projectId/collaborators', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { email, role = 'viewer' } = req.body;
    
    if (!req.isOwner) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'Only project owners can add collaborators'
      });
    }
    
    const User = require('../models/User');
    const user = await User.findOne({ email });
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'No user found with this email address'
      });
    }
    
    // Check if user is already a collaborator
    const existingCollaborator = req.project.collaborators.find(
      collab => collab.user.toString() === user._id.toString()
    );
    
    if (existingCollaborator) {
      return res.status(400).json({
        error: 'User already collaborator',
        message: 'This user is already a collaborator on this project'
      });
    }
    
    // Add collaborator
    await req.project.addCollaborator(user._id, role);
    await Activity.create({ projectId: req.params.projectId, type: 'collaborator_add', actor: req.user._id, message: `Added collaborator ${user.email} as ${role}`, payload: { userId: user._id, role } });
    // Create in-app notification for invitee
    const notification = await Notification.create({
      userId: user._id,
      type: 'invite',
      projectId: req.params.projectId,
      message: `You were invited to collaborate on "${req.project.title}" as ${role}`,
      meta: { role, inviter: { id: req.user._id, name: req.user.name } }
    });
    
    console.log('=== NOTIFICATION CREATED ===');
    console.log('Notification ID:', notification._id);
    console.log('For user ID:', user._id);
    console.log('Notification content:', notification.message);
    
    res.json({
      message: 'Collaborator added successfully',
      collaborator: {
        user: { id: user._id, name: user.name, email: user.email },
        role,
        status: 'pending'
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to add collaborator',
      message: error.message
    });
  }
});

// Update collaborator role
router.put('/:projectId/collaborators/:userId', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { role } = req.body;
    
    if (!req.isOwner) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'Only project owners can update collaborator roles'
      });
    }
    
    const collaborator = req.project.collaborators.find(
      collab => collab.user.toString() === req.params.userId
    );
    
    if (!collaborator) {
      return res.status(404).json({
        error: 'Collaborator not found',
        message: 'This user is not a collaborator on this project'
      });
    }
    
    collaborator.role = role;
    collaborator.permissions = {
      canEdit: role === 'editor' || role === 'owner',
      canComment: true,
      canExport: role === 'editor' || role === 'owner',
      canInvite: role === 'owner'
    };
    
    await req.project.save();
    await Activity.create({ projectId: req.params.projectId, type: 'collaborator_update', actor: req.user._id, message: `Updated collaborator ${req.params.userId} role to ${role}`, payload: { userId: req.params.userId, role } });
    
    res.json({
      message: 'Collaborator role updated successfully',
      collaborator
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to update collaborator',
      message: error.message
    });
  }
});

// Remove collaborator
router.delete('/:projectId/collaborators/:userId', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    if (!req.isOwner) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'Only project owners can remove collaborators'
      });
    }
    
    req.project.collaborators = req.project.collaborators.filter(
      collab => collab.user.toString() !== req.params.userId
    );
    
    await req.project.save();
    await Activity.create({ projectId: req.params.projectId, type: 'collaborator_remove', actor: req.user._id, message: `Removed collaborator ${req.params.userId}`, payload: { userId: req.params.userId } });
    
    res.json({
      message: 'Collaborator removed successfully'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to remove collaborator',
      message: error.message
    });
  }
});

// Get project statistics
router.get('/:projectId/stats', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const chapters = await Chapter.find({ projectId: req.params.projectId });
    
    const stats = {
      chapterCount: chapters.length,
      totalWordCount: chapters.reduce((sum, chapter) => sum + chapter.wordCount, 0),
      totalReadTime: chapters.reduce((sum, chapter) => sum + chapter.estimatedReadTime, 0),
      statusBreakdown: {
        draft: chapters.filter(c => c.status === 'draft').length,
        review: chapters.filter(c => c.status === 'review').length,
        published: chapters.filter(c => c.status === 'published').length
      },
      lastUpdated: req.project.updatedAt,
      viewCount: req.project.statistics.viewCount,
      exportCount: req.project.statistics.exportCount
    };
    
    res.json({ stats });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch project statistics',
      message: error.message
    });
  }
});

// Get project activity
router.get('/:projectId/activity', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const Activity = require('../models/Activity');
    const activities = await Activity.find({ projectId: req.params.projectId })
      .populate('actor', 'name email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit) * 1)
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Activity.countDocuments({ projectId: req.params.projectId });

    res.json({
      activities,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch activity',
      message: error.message
    });
  }
});

module.exports = router; 
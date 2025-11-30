const express = require('express');
const Project = require('../models/Project');
// FIXED: Use require for auth middleware
const { authMiddleware, projectOwnershipMiddleware } = require('../middleware/auth');

const router = express.Router();
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');

// Get all projects for user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    
    // Build query for user's projects and collaborations
    const userProjectsQuery = { author: req.user._id };
    const collaborationQuery = { 
      'collaborators.user': req.user._id,
      'collaborators.status': 'accepted'
    };
    
    if (status) {
      userProjectsQuery.status = status;
      collaborationQuery.status = status;
    }
    
    if (search) {
      const searchRegex = { $regex: search, $options: 'i' };
      userProjectsQuery.$or = [
        { title: searchRegex },
        { description: searchRegex }
      ];
      collaborationQuery.$or = [
        { title: searchRegex },
        { description: searchRegex }
      ];
    }
    
    // Get user's own projects
    const userProjects = await Project.find(userProjectsQuery)
      .populate('author', 'name email')
      .populate('collaborators.user', 'name email')
      .sort({ updatedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    // Get collaboration projects
    const collaborationProjects = await Project.find(collaborationQuery)
      .populate('author', 'name email')
      .populate('collaborators.user', 'name email')
      .sort({ updatedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    // Combine and deduplicate
    const allProjects = [...userProjects];
    collaborationProjects.forEach(project => {
      if (!allProjects.some(p => p._id.toString() === project._id.toString())) {
        allProjects.push(project);
      }
    });
    
    // Sort by updatedAt
    allProjects.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    
    const totalUserProjects = await Project.countDocuments(userProjectsQuery);
    const totalCollaborationProjects = await Project.countDocuments(collaborationQuery);
    
    res.json({
      projects: allProjects,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalUserProjects + totalCollaborationProjects,
        pages: Math.ceil((totalUserProjects + totalCollaborationProjects) / limit)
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
router.get('/:projectId', authMiddleware, async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId)
      .populate('author', 'name email avatar')
      .populate('collaborators.user', 'name email avatar')
      .populate('statistics.lastEditedBy', 'name email');
    
    if (!project) {
      return res.status(404).json({
        error: 'Project not found',
        message: 'The requested project does not exist'
      });
    }
    
    // Check if user has access to the project
    const isOwner = project.author._id.toString() === req.user._id.toString();
    const isCollaborator = project.collaborators.some(
      collab => collab.user._id.toString() === req.user._id.toString() && collab.status === 'accepted'
    );
    
    if (!isOwner && !isCollaborator) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to access this project'
      });
    }
    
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
    const { title, description, coverImage, metadata, settings } = req.body;
    
    const project = new Project({
      title,
      description: description || '',
      author: req.user._id,
      coverImage: coverImage || '',
      metadata: metadata || {},
      settings: settings || {}
    });
    
    await project.save();
    
    await project.populate('author', 'name email');
    
    // Create activity log
    await Activity.create({
      projectId: project._id,
      type: 'project_create',
      actor: req.user._id,
      message: `Created project "${title}"`
    });
    
    res.status(201).json({
      message: 'Project created successfully',
      project
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to create project',
      message: error.message
    });
  }
});

// Update project
router.put('/:projectId', authMiddleware, async (req, res) => {
  try {
    const { title, description, coverImage, status, metadata, settings } = req.body;
    
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({
        error: 'Project not found',
        message: 'The requested project does not exist'
      });
    }
    
    // Check permissions
    const isOwner = project.author.toString() === req.user._id.toString();
    const collaborator = project.collaborators.find(
      collab => collab.user.toString() === req.user._id.toString() && collab.status === 'accepted'
    );
    
    if (!isOwner && (!collaborator || !collaborator.permissions.canEdit)) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to edit this project'
      });
    }
    
    // Update fields
    const updates = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (coverImage !== undefined) updates.coverImage = coverImage;
    if (status !== undefined) updates.status = status;
    if (metadata !== undefined) updates.metadata = { ...project.metadata, ...metadata };
    if (settings !== undefined) updates.settings = { ...project.settings, ...settings };
    
    const updatedProject = await Project.findByIdAndUpdate(
      req.params.projectId,
      updates,
      { new: true, runValidators: true }
    )
    .populate('author', 'name email')
    .populate('collaborators.user', 'name email');
    
    // Update statistics
    await updatedProject.updateStatistics({
      lastEditedBy: req.user._id
    });
    
    // Create activity log
    await Activity.create({
      projectId: project._id,
      type: 'project_update',
      actor: req.user._id,
      message: `Updated project "${title}"`
    });
    
    res.json({
      message: 'Project updated successfully',
      project: updatedProject
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to update project',
      message: error.message
    });
  }
});

// Delete project
router.delete('/:projectId', authMiddleware, async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({
        error: 'Project not found',
        message: 'The requested project does not exist'
      });
    }
    
    // Only owner can delete project
    if (project.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'Only the project owner can delete the project'
      });
    }
    
    await Project.findByIdAndDelete(req.params.projectId);
    
    // Create activity log
    await Activity.create({
      projectId: project._id,
      type: 'project_delete',
      actor: req.user._id,
      message: `Deleted project "${project.title}"`
    });
    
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

// Add collaborator to project
router.post('/:projectId/collaborators', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { userId, permissions = {} } = req.body;
    
    const project = await Project.findById(req.params.projectId);
    
    // Check if user is already a collaborator
    const existingCollaborator = project.collaborators.find(
      collab => collab.user.toString() === userId
    );
    
    if (existingCollaborator) {
      return res.status(400).json({
        error: 'User already collaborator',
        message: 'This user is already a collaborator on this project'
      });
    }
    
    // Add collaborator
    await project.addCollaborator(userId, permissions);
    
    const updatedProject = await Project.findById(req.params.projectId)
      .populate('author', 'name email')
      .populate('collaborators.user', 'name email');
    
    // Create notification for the invited user
    await Notification.create({
      user: userId,
      type: 'collaboration_invite',
      title: 'Collaboration Invitation',
      message: `You've been invited to collaborate on "${project.title}"`,
      data: {
        projectId: project._id,
        projectTitle: project.title,
        inviterName: req.user.name
      }
    });
    
    // Create activity log
    await Activity.create({
      projectId: project._id,
      type: 'collaborator_add',
      actor: req.user._id,
      message: `Added collaborator to project`
    });
    
    res.json({
      message: 'Collaborator added successfully',
      project: updatedProject
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to add collaborator',
      message: error.message
    });
  }
});

// Update collaborator permissions
router.put('/:projectId/collaborators/:userId', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { permissions } = req.body;
    
    const project = await Project.findById(req.params.projectId);
    await project.updateCollaboratorPermissions(req.params.userId, permissions);
    
    const updatedProject = await Project.findById(req.params.projectId)
      .populate('author', 'name email')
      .populate('collaborators.user', 'name email');
    
    res.json({
      message: 'Collaborator permissions updated successfully',
      project: updatedProject
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to update collaborator permissions',
      message: error.message
    });
  }
});

// Remove collaborator from project
router.delete('/:projectId/collaborators/:userId', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId);
    await project.removeCollaborator(req.params.userId);
    
    const updatedProject = await Project.findById(req.params.projectId)
      .populate('author', 'name email')
      .populate('collaborators.user', 'name email');
    
    // Create activity log
    await Activity.create({
      projectId: project._id,
      type: 'collaborator_remove',
      actor: req.user._id,
      message: `Removed collaborator from project`
    });
    
    res.json({
      message: 'Collaborator removed successfully',
      project: updatedProject
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to remove collaborator',
      message: error.message
    });
  }
});

// Respond to collaboration invitation
router.put('/:projectId/collaborators/:userId/respond', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body; // 'accepted' or 'declined'
    
    if (!['accepted', 'declined'].includes(status)) {
      return res.status(400).json({
        error: 'Invalid status',
        message: 'Status must be either "accepted" or "declined"'
      });
    }
    
    const project = await Project.findById(req.params.projectId);
    
    // Check if user is the invited collaborator
    const collaborator = project.collaborators.find(
      collab => collab.user.toString() === req.user._id.toString()
    );
    
    if (!collaborator) {
      return res.status(404).json({
        error: 'Collaboration not found',
        message: 'No collaboration invitation found for this user'
      });
    }
    
    if (collaborator.status !== 'pending') {
      return res.status(400).json({
        error: 'Invalid operation',
        message: 'Collaboration invitation has already been responded to'
      });
    }
    
    await project.respondToCollaboration(req.user._id, status);
    
    const updatedProject = await Project.findById(req.params.projectId)
      .populate('author', 'name email')
      .populate('collaborators.user', 'name email');
    
    // Create notification for project owner
    if (status === 'accepted') {
      await Notification.create({
        user: project.author,
        type: 'collaboration_accepted',
        title: 'Collaboration Accepted',
        message: `${req.user.name} accepted your collaboration invitation for "${project.title}"`,
        data: {
          projectId: project._id,
          projectTitle: project.title,
          collaboratorName: req.user.name
        }
      });
    }
    
    res.json({
      message: `Collaboration invitation ${status} successfully`,
      project: updatedProject
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to respond to collaboration invitation',
      message: error.message
    });
  }
});

// Get project statistics
router.get('/:projectId/stats', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId);
    
    // Get detailed statistics
    const Chapter = require('../models/Chapter');
    const chapters = await Chapter.find({ projectId: req.params.projectId });
    
    const stats = {
      ...project.statistics,
      detailed: {
        totalChapters: chapters.length,
        publishedChapters: chapters.filter(ch => ch.status === 'published').length,
        draftChapters: chapters.filter(ch => ch.status === 'draft').length,
        totalWordCount: chapters.reduce((sum, ch) => sum + (ch.wordCount || 0), 0),
        averageWordCount: chapters.length > 0 ? 
          Math.round(chapters.reduce((sum, ch) => sum + (ch.wordCount || 0), 0) / chapters.length) : 0,
        totalComments: chapters.reduce((sum, ch) => sum + (ch.comments?.length || 0), 0)
      }
    };
    
    res.json({ stats });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch project statistics',
      message: error.message
    });
  }
});

// Get project activity feed
router.get('/:projectId/activity', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    
    const activities = await Activity.find({ projectId: req.params.projectId })
      .populate('actor', 'name email avatar')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Activity.countDocuments({ projectId: req.params.projectId });
    
    res.json({
      activities,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch project activity',
      message: error.message
    });
  }
});

module.exports = router;
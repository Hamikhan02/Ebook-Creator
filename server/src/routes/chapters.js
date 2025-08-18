const express = require('express');
const Chapter = require('../models/Chapter');
const Project = require('../models/Project');
const { authMiddleware, projectOwnershipMiddleware } = require('../middleware/auth');

const router = express.Router();
const Activity = require('../models/Activity');

// Get chapters for a project
router.get('/project/:projectId', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { status, search } = req.query;
    
    const query = { projectId: req.params.projectId };
    
    if (status) {
      query.status = status;
    }
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } }
      ];
    }
    
    const chapters = await Chapter.find(query)
      .populate('comments.user', 'name email')
      .populate('revisions.editedBy', 'name email')
      .sort({ order: 1 });
    
    res.json({ chapters });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch chapters',
      message: error.message
    });
  }
});

// Get single chapter
router.get('/:chapterId', authMiddleware, async (req, res) => {
  try {
    const chapter = await Chapter.findById(req.params.chapterId)
      .populate('comments.user', 'name email')
      .populate('comments.replies.user', 'name email')
      .populate('revisions.editedBy', 'name email');
    
    if (!chapter) {
      return res.status(404).json({
        error: 'Chapter not found',
        message: 'The requested chapter does not exist'
      });
    }
    
    // Check if user has access to the project
    const project = await Project.findById(chapter.projectId);
    const isOwner = project.author.toString() === req.user._id.toString();
    const isCollaborator = project.collaborators.some(
      collab => collab.user.toString() === req.user._id.toString() && collab.status === 'accepted'
    );
    
    if (!isOwner && !isCollaborator) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to access this chapter'
      });
    }
    
    res.json({ chapter });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch chapter',
      message: error.message
    });
  }
});

// Create new chapter
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { projectId, title, content, order } = req.body;
    
    // Check project access
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        error: 'Project not found',
        message: 'The specified project does not exist'
      });
    }
    
    const isOwner = project.author.toString() === req.user._id.toString();
    const collaborator = project.collaborators.find(
      collab => collab.user.toString() === req.user._id.toString() && collab.status === 'accepted'
    );
    
    if (!isOwner && (!collaborator || !collaborator.permissions.canEdit)) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to create chapters in this project'
      });
    }
    
    // Get next order if not specified
    let chapterOrder = order;
    if (!chapterOrder) {
      const lastChapter = await Chapter.findOne({ projectId }).sort({ order: -1 });
      chapterOrder = lastChapter ? lastChapter.order + 1 : 0;
    }
    
    const chapter = new Chapter({
      projectId,
      title,
      content: content || '',
      order: chapterOrder
    });
    
    await chapter.save();
    
    // Update project statistics
    await project.updateStatistics({
      chapterCount: await Chapter.countDocuments({ projectId }),
      lastEditedBy: req.user._id
    });
    await Activity.create({ projectId, type: 'chapter_create', actor: req.user._id, message: `Created chapter "${title}"`, payload: { chapterId: chapter._id } });
    
    res.status(201).json({
      message: 'Chapter created successfully',
      chapter
    });
  } catch (error) {
    // Handle duplicate title error
    if (error.code === 11000 && error.keyPattern && error.keyPattern.title) {
      return res.status(400).json({
        error: 'Duplicate chapter title',
        message: 'A chapter with this title already exists in this project'
      });
    }
    
    res.status(500).json({
      error: 'Failed to create chapter',
      message: error.message
    });
  }
});

// Update chapter
router.put('/:chapterId', authMiddleware, async (req, res) => {
  try {
    const { title, content, status, sections } = req.body;
    
    const chapter = await Chapter.findById(req.params.chapterId);
    if (!chapter) {
      return res.status(404).json({
        error: 'Chapter not found',
        message: 'The requested chapter does not exist'
      });
    }
    
    // Check project access
    const project = await Project.findById(chapter.projectId);
    const isOwner = project.author.toString() === req.user._id.toString();
    const collaborator = project.collaborators.find(
      collab => collab.user.toString() === req.user._id.toString() && collab.status === 'accepted'
    );
    
    if (!isOwner && (!collaborator || !collaborator.permissions.canEdit)) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to edit this chapter'
      });
    }
    
    // Create revision if content changed
    if (content && content !== chapter.content) {
      const changes = {
        added: content.length - chapter.content.length,
        removed: chapter.content.length > content.length ? chapter.content.length - content.length : 0,
        modified: 1
      };
      
      await chapter.createRevision(req.user._id, content, changes);
    }
    
    // Update chapter (using save() to trigger pre-save middleware for word count calculation)
    if (title) chapter.title = title;
    if (content) chapter.content = content;
    if (status) chapter.status = status;
    if (sections) chapter.sections = sections;
    
    await chapter.save();
    
    const updatedChapter = await Chapter.findById(req.params.chapterId)
      .populate('comments.user', 'name email')
      .populate('revisions.editedBy', 'name email');
    
    // Update project statistics
    const chapters = await Chapter.find({ projectId: chapter.projectId });
    await project.updateStatistics({
      wordCount: chapters.reduce((sum, ch) => sum + ch.wordCount, 0),
      lastEditedBy: req.user._id
    });
    await Activity.create({ projectId: chapter.projectId, type: 'chapter_update', actor: req.user._id, message: `Updated chapter "${chapter.title}"`, payload: { chapterId: chapter._id } });
    
    res.json({
      message: 'Chapter updated successfully',
      chapter: updatedChapter
    });
  } catch (error) {
    // Handle duplicate title error
    if (error.code === 11000 && error.keyPattern && error.keyPattern.title) {
      return res.status(400).json({
        error: 'Duplicate chapter title',
        message: 'A chapter with this title already exists in this project'
      });
    }
    
    res.status(500).json({
      error: 'Failed to update chapter',
      message: error.message
    });
  }
});

// Delete chapter
router.delete('/:chapterId', authMiddleware, async (req, res) => {
  try {
    const chapter = await Chapter.findById(req.params.chapterId);
    if (!chapter) {
      return res.status(404).json({
        error: 'Chapter not found',
        message: 'The requested chapter does not exist'
      });
    }
    
    // Check project access
    const project = await Project.findById(chapter.projectId);
    const isOwner = project.author.toString() === req.user._id.toString();
    const collaborator = project.collaborators.find(
      collab => collab.user.toString() === req.user._id.toString() && collab.status === 'accepted'
    );
    
    if (!isOwner && (!collaborator || !collaborator.permissions.canEdit)) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to delete this chapter'
      });
    }
    
    await Chapter.findByIdAndDelete(req.params.chapterId);
    
    // Update project statistics
    await project.updateStatistics({
      chapterCount: await Chapter.countDocuments({ projectId: chapter.projectId }),
      lastEditedBy: req.user._id
    });
    await Activity.create({ projectId: chapter.projectId, type: 'chapter_delete', actor: req.user._id, message: `Deleted chapter "${chapter.title}"`, payload: { chapterId: chapter._id } });
    
    res.json({
      message: 'Chapter deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to delete chapter',
      message: error.message
    });
  }
});

// Reorder chapters
router.put('/project/:projectId/reorder', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { chapterIds } = req.body; // Array of chapter IDs in new order
    
    if (!Array.isArray(chapterIds)) {
      return res.status(400).json({
        error: 'Invalid input',
        message: 'chapterIds must be an array'
      });
    }
    
    // Check edit permissions
    const collaborator = req.project.collaborators.find(
      collab => collab.user.toString() === req.user._id.toString() && collab.status === 'accepted'
    );
    
    if (!req.isOwner && (!collaborator || !collaborator.permissions.canEdit)) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to reorder chapters'
      });
    }
    
    // Update chapter orders
    const updatePromises = chapterIds.map((chapterId, index) => 
      Chapter.findByIdAndUpdate(chapterId, { order: index })
    );
    
    await Promise.all(updatePromises);
    
    // Update project statistics
    await req.project.updateStatistics({
      lastEditedBy: req.user._id
    });
    
    res.json({
      message: 'Chapters reordered successfully'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to reorder chapters',
      message: error.message
    });
  }
});

// Add comment to chapter
router.post('/:chapterId/comments', authMiddleware, async (req, res) => {
  try {
    const { content, position } = req.body;
    
    const chapter = await Chapter.findById(req.params.chapterId);
    if (!chapter) {
      return res.status(404).json({
        error: 'Chapter not found',
        message: 'The requested chapter does not exist'
      });
    }
    
    // Check project access
    const project = await Project.findById(chapter.projectId);
    const isOwner = project.author.toString() === req.user._id.toString();
    const collaborator = project.collaborators.find(
      collab => collab.user.toString() === req.user._id.toString() && collab.status === 'accepted'
    );
    
    if (!isOwner && (!collaborator || !collaborator.permissions.canComment)) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to comment on this chapter'
      });
    }
    
    await chapter.addComment(req.user._id, content, position);
    
    const updatedChapter = await Chapter.findById(req.params.chapterId)
      .populate('comments.user', 'name email');
    
    res.json({
      message: 'Comment added successfully',
      comments: updatedChapter.comments
    });
    await Activity.create({ projectId: chapter.projectId, type: 'comment_add', actor: req.user._id, message: `Added comment on "${chapter.title}"`, payload: { chapterId: chapter._id } });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to add comment',
      message: error.message
    });
  }
});

// Resolve comment
router.put('/:chapterId/comments/:commentId/resolve', authMiddleware, async (req, res) => {
  try {
    const chapter = await Chapter.findById(req.params.chapterId);
    if (!chapter) {
      return res.status(404).json({
        error: 'Chapter not found',
        message: 'The requested chapter does not exist'
      });
    }
    
    await chapter.resolveComment(req.params.commentId);
    
    res.json({
      message: 'Comment resolved successfully'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to resolve comment',
      message: error.message
    });
  }
});

// Restore a chapter to a previous revision
router.put('/:chapterId/revisions/:revisionId/restore', authMiddleware, async (req, res) => {
  try {
    const chapter = await Chapter.findById(req.params.chapterId);
    if (!chapter) {
      return res.status(404).json({
        error: 'Chapter not found',
        message: 'The requested chapter does not exist'
      });
    }

    // Check project access
    const project = await Project.findById(chapter.projectId);
    const isOwner = project.author.toString() === req.user._id.toString();
    const collaborator = project.collaborators.find(
      collab => collab.user.toString() === req.user._id.toString() && collab.status === 'accepted'
    );
    if (!isOwner && (!collaborator || !collaborator.permissions.canEdit)) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to restore revisions for this chapter'
      });
    }

    const revision = chapter.revisions.find(r => r.id === req.params.revisionId);
    if (!revision) {
      return res.status(404).json({
        error: 'Revision not found',
        message: 'The specified revision does not exist'
      });
    }

    // Create a revision of current content before restoring
    await chapter.createRevision(req.user._id, chapter.content, { added: 0, removed: 0, modified: 1 });
    // Restore content
    chapter.content = revision.content;
    await chapter.save();

    const updatedChapter = await Chapter.findById(req.params.chapterId)
      .populate('comments.user', 'name email')
      .populate('revisions.editedBy', 'name email');

    // Update project statistics
    const chapters = await Chapter.find({ projectId: chapter.projectId });
    await project.updateStatistics({
      wordCount: chapters.reduce((sum, ch) => sum + ch.wordCount, 0),
      lastEditedBy: req.user._id
    });

    res.json({
      message: 'Chapter restored to selected revision successfully',
      chapter: updatedChapter
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to restore revision',
      message: error.message
    });
  }
});

module.exports = router; 
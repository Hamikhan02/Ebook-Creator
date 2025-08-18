const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Media = require('../models/Media');
const { authMiddleware, projectOwnershipMiddleware } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Define allowed file types
  const allowedTypes = {
    'image/jpeg': 'image',
    'image/png': 'image',
    'image/gif': 'image',
    'image/webp': 'image',
    'video/mp4': 'video',
    'video/mpeg': 'video',
    'video/quicktime': 'video',
    'audio/mpeg': 'audio',
    'audio/wav': 'audio',
    'audio/ogg': 'audio',
    'application/pdf': 'document',
    'application/msword': 'document',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'document'
  };
  
  if (allowedTypes[file.mimetype]) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.UPLOAD_MAX_SIZE) || 10 * 1024 * 1024 // 10MB default
  }
});

// Get media files for a project
router.get('/project/:projectId', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { type, page = 1, limit = 20 } = req.query;
    
    const media = await Media.getByProject(req.params.projectId, type)
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Media.countDocuments({ 
      projectId: req.params.projectId,
      ...(type && { type })
    });
    
    res.json({
      media,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch media files',
      message: error.message
    });
  }
});

// Get single media file
router.get('/:mediaId', authMiddleware, async (req, res) => {
  try {
    const media = await Media.findById(req.params.mediaId)
      .populate('uploadedBy', 'name email')
      .populate('usage.chapterId', 'title');
    
    if (!media) {
      return res.status(404).json({
        error: 'Media not found',
        message: 'The requested media file does not exist'
      });
    }
    
    // Check project access
    const Project = require('../models/Project');
    const project = await Project.findById(media.projectId);
    const isOwner = project.author.toString() === req.user._id.toString();
    const isCollaborator = project.collaborators.some(
      collab => collab.user.toString() === req.user._id.toString() && collab.status === 'accepted'
    );
    
    if (!isOwner && !isCollaborator) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to access this media file'
      });
    }
    
    res.json({ media });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch media file',
      message: error.message
    });
  }
});

// Upload media file
router.post('/upload/:projectId', authMiddleware, projectOwnershipMiddleware, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        message: 'Please select a file to upload'
      });
    }
    
    // Check edit permissions
    const collaborator = req.project.collaborators.find(
      collab => collab.user.toString() === req.user._id.toString() && collab.status === 'accepted'
    );
    
    if (!req.isOwner && (!collaborator || !collaborator.permissions.canEdit)) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to upload files to this project'
      });
    }
    
    // Determine file type
    const typeMap = {
      'image/jpeg': 'image',
      'image/png': 'image',
      'image/gif': 'image',
      'image/webp': 'image',
      'video/mp4': 'video',
      'video/mpeg': 'video',
      'video/quicktime': 'video',
      'audio/mpeg': 'audio',
      'audio/wav': 'audio',
      'audio/ogg': 'audio',
      'application/pdf': 'document',
      'application/msword': 'document',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'document'
    };
    
    const media = new Media({
      projectId: req.params.projectId,
      uploadedBy: req.user._id,
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      type: typeMap[req.file.mimetype],
      url: `/uploads/${req.file.filename}`,
      description: req.body.description || '',
      tags: req.body.tags ? req.body.tags.split(',').map(tag => tag.trim()) : [],
      altText: req.body.altText || ''
    });
    
    await media.save();
    
    await media.populate('uploadedBy', 'name email');
    
    res.status(201).json({
      message: 'File uploaded successfully',
      media
    });
  } catch (error) {
    // Clean up uploaded file if database save fails
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Failed to delete uploaded file:', err);
      });
    }
    
    res.status(500).json({
      error: 'Failed to upload file',
      message: error.message
    });
  }
});

// Update media metadata
router.put('/:mediaId', authMiddleware, async (req, res) => {
  try {
    const { description, tags, altText } = req.body;
    
    const media = await Media.findById(req.params.mediaId);
    if (!media) {
      return res.status(404).json({
        error: 'Media not found',
        message: 'The requested media file does not exist'
      });
    }
    
    // Check project access
    const Project = require('../models/Project');
    const project = await Project.findById(media.projectId);
    const isOwner = project.author.toString() === req.user._id.toString();
    const collaborator = project.collaborators.find(
      collab => collab.user.toString() === req.user._id.toString() && collab.status === 'accepted'
    );
    
    if (!isOwner && (!collaborator || !collaborator.permissions.canEdit)) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to edit this media file'
      });
    }
    
    const updateData = {};
    if (description !== undefined) updateData.description = description;
    if (tags) updateData.tags = tags.split(',').map(tag => tag.trim());
    if (altText !== undefined) updateData.altText = altText;
    
    const updatedMedia = await Media.findByIdAndUpdate(
      req.params.mediaId,
      updateData,
      { new: true, runValidators: true }
    ).populate('uploadedBy', 'name email');
    
    res.json({
      message: 'Media updated successfully',
      media: updatedMedia
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to update media',
      message: error.message
    });
  }
});

// Delete media file
router.delete('/:mediaId', authMiddleware, async (req, res) => {
  try {
    const media = await Media.findById(req.params.mediaId);
    if (!media) {
      return res.status(404).json({
        error: 'Media not found',
        message: 'The requested media file does not exist'
      });
    }
    
    // Check project access
    const Project = require('../models/Project');
    const project = await Project.findById(media.projectId);
    const isOwner = project.author.toString() === req.user._id.toString();
    const collaborator = project.collaborators.find(
      collab => collab.user.toString() === req.user._id.toString() && collab.status === 'accepted'
    );
    
    if (!isOwner && (!collaborator || !collaborator.permissions.canEdit)) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You do not have permission to delete this media file'
      });
    }
    
    // Delete physical file
    const filePath = path.join(__dirname, '../../uploads', media.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    
    await Media.findByIdAndDelete(req.params.mediaId);
    
    res.json({
      message: 'Media file deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to delete media file',
      message: error.message
    });
  }
});

// Add media usage to chapter
router.post('/:mediaId/usage/:chapterId', authMiddleware, async (req, res) => {
  try {
    const media = await Media.findById(req.params.mediaId);
    if (!media) {
      return res.status(404).json({
        error: 'Media not found',
        message: 'The requested media file does not exist'
      });
    }
    
    await media.addUsage(req.params.chapterId);
    
    res.json({
      message: 'Media usage added successfully'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to add media usage',
      message: error.message
    });
  }
});

// Get project media statistics
router.get('/project/:projectId/stats', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const totalSizeResult = await Media.getTotalSizeByProject(req.params.projectId);
    const totalSize = totalSizeResult.length > 0 ? totalSizeResult[0].totalSize : 0;
    
    const mediaStats = await Media.aggregate([
      { $match: { projectId: new Media.base.Types.ObjectId(req.params.projectId) } },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          totalSize: { $sum: '$size' }
        }
      }
    ]);
    
    const stats = {
      totalFiles: await Media.countDocuments({ projectId: req.params.projectId }),
      totalSize,
      typeBreakdown: mediaStats.reduce((acc, stat) => {
        acc[stat._id] = {
          count: stat.count,
          size: stat.totalSize
        };
        return acc;
      }, {})
    };
    
    res.json({ stats });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch media statistics',
      message: error.message
    });
  }
});

module.exports = router; 
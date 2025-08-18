const express = require('express');
const Project = require('../models/Project');
const Chapter = require('../models/Chapter');
const Version = require('../models/Version');
const { authMiddleware, projectOwnershipMiddleware } = require('../middleware/auth');
const Activity = require('../models/Activity');

const router = express.Router({ mergeParams: true });
const mongoose = require('mongoose');

// List versions
router.get('/project/:projectId/versions', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const versions = await Version.find({ projectId: req.params.projectId }).sort({ createdAt: -1 });
    res.json({ versions });
  } catch (e) {
    res.status(500).json({ error: 'Failed to list versions', message: e.message });
  }
});
// Alias with plural
router.get('/projects/:projectId/versions', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const versions = await Version.find({ projectId: req.params.projectId }).sort({ createdAt: -1 });
    res.json({ versions });
  } catch (e) {
    res.status(500).json({ error: 'Failed to list versions', message: e.message });
  }
});

// Create version
router.post('/project/:projectId/versions', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { versionTag, title, changelog } = req.body;
    if (!versionTag) return res.status(400).json({ error: 'versionTag required' });

    const project = await Project.findById(req.params.projectId).lean();
    const chapters = await Chapter.find({ projectId: req.params.projectId }).sort({ order: 1 }).lean();

    const snapshot = {
      project: {
        title: project.title,
        description: project.description,
        author: project.author,
        coverImage: project.coverImage,
        metadata: project.metadata,
        settings: project.settings
      },
      chapters: chapters.map(c => ({
        title: c.title,
        content: c.content,
        order: c.order
      }))
    };

    const created = await Version.create({
      projectId: req.params.projectId,
      versionTag,
      title: title || versionTag,
      changelog: changelog || '',
      status: 'draft',
      snapshot,
      createdBy: req.user._id
    });
    await Activity.create({ projectId: req.params.projectId, type: 'version_create', actor: req.user._id, message: `Created version ${versionTag}` });

    // Optional: create baseline chapter revisions linked to this snapshot
    try {
      await Promise.all(
        chapters.map(c => {
          return Chapter.updateOne(
            { _id: c._id },
            { $push: { revisions: {
              id: new mongoose.Types.ObjectId().toString(),
              content: c.content || '',
              editedBy: req.user._id,
              changes: { added: 0, removed: 0, modified: 0 },
              createdAt: new Date()
            }}}
          );
        })
      );
    } catch (e) {
      // Non-fatal
      console.warn('Failed to create baseline revisions for version:', e.message);
    }

    res.status(201).json({ version: created });
  } catch (e) {
    res.status(500).json({ error: 'Failed to create version', message: e.message });
  }
});
// Alias with plural
router.post('/projects/:projectId/versions', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { versionTag, title, changelog } = req.body;
    if (!versionTag) return res.status(400).json({ error: 'versionTag required' });

    const project = await Project.findById(req.params.projectId).lean();
    const chapters = await Chapter.find({ projectId: req.params.projectId }).sort({ order: 1 }).lean();

    const snapshot = {
      project: {
        title: project.title,
        description: project.description,
        author: project.author,
        coverImage: project.coverImage,
        metadata: project.metadata,
        settings: project.settings
      },
      chapters: chapters.map(c => ({
        title: c.title,
        content: c.content,
        order: c.order
      }))
    };

    const created = await Version.create({
      projectId: req.params.projectId,
      versionTag,
      title: title || versionTag,
      changelog: changelog || '',
      status: 'draft',
      snapshot,
      createdBy: req.user._id
    });

    // Optional: create baseline chapter revisions linked to this snapshot
    try {
      await Promise.all(
        chapters.map(c => {
          return Chapter.updateOne(
            { _id: c._id },
            { $push: { revisions: {
              id: new mongoose.Types.ObjectId().toString(),
              content: c.content || '',
              editedBy: req.user._id,
              changes: { added: 0, removed: 0, modified: 0 },
              createdAt: new Date()
            }}}
          );
        })
      );
    } catch (e) {
      console.warn('Failed to create baseline revisions for version:', e.message);
    }

    res.status(201).json({ version: created });
  } catch (e) {
    res.status(500).json({ error: 'Failed to create version', message: e.message });
  }
});

// Publish/unpublish version
router.put('/project/:projectId/versions/:versionTag/publish', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { published } = req.body;
    const status = published ? 'published' : 'draft';
    const updated = await Version.findOneAndUpdate(
      { projectId: req.params.projectId, versionTag: req.params.versionTag },
      { status },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Version not found' });
    await Activity.create({ projectId: req.params.projectId, type: 'version_publish', actor: req.user._id, message: `${status === 'published' ? 'Published' : 'Unpublished'} version ${req.params.versionTag}` });
    res.json({ version: updated });
  } catch (e) {
    res.status(500).json({ error: 'Failed to update version', message: e.message });
  }
});
// Alias with plural
router.put('/projects/:projectId/versions/:versionTag/publish', authMiddleware, projectOwnershipMiddleware, async (req, res) => {
  try {
    const { published } = req.body;
    const status = published ? 'published' : 'draft';
    const updated = await Version.findOneAndUpdate(
      { projectId: req.params.projectId, versionTag: req.params.versionTag },
      { status },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Version not found' });
    res.json({ version: updated });
  } catch (e) {
    res.status(500).json({ error: 'Failed to update version', message: e.message });
  }
});

module.exports = router;



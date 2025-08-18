const express = require('express');
const Notification = require('../models/Notification');
const Project = require('../models/Project');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// List notifications for current user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20, unread } = req.query;
    const query = { userId: req.user._id };
    if (unread === 'true') query.read = false;
    const items = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    const total = await Notification.countDocuments(query);
    res.json({ notifications: items, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch notifications', message: e.message });
  }
});

// Mark read
router.put('/:id/read', authMiddleware, async (req, res) => {
  try {
    const updated = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { read: true }, { new: true });
    if (!updated) return res.status(404).json({ error: 'Notification not found' });
    res.json({ notification: updated });
  } catch (e) {
    res.status(500).json({ error: 'Failed to update notification', message: e.message });
  }
});

// Accept invite (in-app)
router.post('/:id/accept', authMiddleware, async (req, res) => {
  try {
    const notif = await Notification.findOne({ _id: req.params.id, userId: req.user._id, type: 'invite' });
    if (!notif) return res.status(404).json({ error: 'Invitation not found' });
    const project = await Project.findById(notif.projectId);
    const collab = project.collaborators.find(c => c.user.toString() === req.user._id.toString());
    if (collab) {
      collab.status = 'accepted';
      await project.save();
    }
    notif.read = true;
    await notif.save();
    res.json({ message: 'Invitation accepted' });
  } catch (e) {
    res.status(500).json({ error: 'Failed to accept invitation', message: e.message });
  }
});

// Decline invite
router.post('/:id/decline', authMiddleware, async (req, res) => {
  try {
    const notif = await Notification.findOne({ _id: req.params.id, userId: req.user._id, type: 'invite' });
    if (!notif) return res.status(404).json({ error: 'Invitation not found' });
    const project = await Project.findById(notif.projectId);
    const collab = project.collaborators.find(c => c.user.toString() === req.user._id.toString());
    if (collab) {
      collab.status = 'declined';
      await project.save();
    }
    notif.read = true;
    await notif.save();
    res.json({ message: 'Invitation declined' });
  } catch (e) {
    res.status(500).json({ error: 'Failed to decline invitation', message: e.message });
  }
});

module.exports = router;



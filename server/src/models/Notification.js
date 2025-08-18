const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true },
  type: { type: String, required: true }, // invite, activity, system
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  message: { type: String, required: true },
  meta: { type: Object },
  read: { type: Boolean, default: false },
}, { timestamps: true, collection: 'notifications' });

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);



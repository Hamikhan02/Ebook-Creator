const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', index: true, required: true },
  type: { type: String, required: true }, // chapter_create, chapter_update, comment_add, collaborator_add, collaborator_update, collaborator_remove, export_create, version_create
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true },
  payload: { type: Object },
}, { timestamps: true, collection: 'activities' });

activitySchema.index({ projectId: 1, createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);



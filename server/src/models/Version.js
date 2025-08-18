const mongoose = require('mongoose');

const projectVersionSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
    index: true
  },
  versionTag: {
    type: String,
    required: true,
    trim: true
  },
  title: {
    type: String,
    trim: true
  },
  changelog: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['draft', 'published'],
    default: 'draft'
  },
  snapshot: {
    project: { type: Object, required: true },
    chapters: { type: Array, required: true }
  },
  artifacts: {
    pdfUrl: { type: String },
    epubUrl: { type: String }
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true,
  collection: 'project_versions'
});

projectVersionSchema.index({ projectId: 1, versionTag: 1 }, { unique: true });

module.exports = mongoose.model('ProjectVersion', projectVersionSchema);



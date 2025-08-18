const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: [true, 'Project ID is required']
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Uploaded by user is required']
  },
  filename: {
    type: String,
    required: [true, 'Filename is required']
  },
  originalName: {
    type: String,
    required: [true, 'Original name is required']
  },
  mimeType: {
    type: String,
    required: [true, 'MIME type is required']
  },
  size: {
    type: Number,
    required: [true, 'File size is required'],
    min: [1, 'File size must be greater than 0'],
    max: [100000000, 'File size cannot exceed 100MB']
  },
  type: {
    type: String,
    enum: ['image', 'video', 'audio', 'document'],
    required: [true, 'Media type is required']
  },
  url: {
    type: String,
    required: [true, 'URL is required']
  },
  altText: {
    type: String,
    default: ''
  },
  thumbnailUrl: {
    type: String
  },
  metadata: {
    width: Number,
    height: Number,
    duration: Number, // for video/audio
    format: String,
    quality: String
  },
  usage: [{
    chapterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chapter'
    },
    usedAt: {
      type: Date,
      default: Date.now
    }
  }],
  tags: [{
    type: String,
    trim: true
  }],
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  downloadCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  collection: 'media'
});

// Indexes
mediaSchema.index({ projectId: 1, type: 1 });
mediaSchema.index({ uploadedBy: 1 });
mediaSchema.index({ filename: 1 });
mediaSchema.index({ 'usage.chapterId': 1 });
mediaSchema.index({ createdAt: -1 });
mediaSchema.index({ size: 1 });

// Instance method to add usage
mediaSchema.methods.addUsage = function(chapterId) {
  const existingUsage = this.usage.find(
    usage => usage.chapterId.toString() === chapterId.toString()
  );
  
  if (!existingUsage) {
    this.usage.push({ chapterId });
  }
  
  return this.save();
};

// Instance method to remove usage
mediaSchema.methods.removeUsage = function(chapterId) {
  this.usage = this.usage.filter(
    usage => usage.chapterId.toString() !== chapterId.toString()
  );
  return this.save();
};

// Instance method to increment download count
mediaSchema.methods.incrementDownload = function() {
  this.downloadCount += 1;
  return this.save();
};

// Static method to get media by project
mediaSchema.statics.getByProject = function(projectId, type = null) {
  const query = { projectId };
  if (type) {
    query.type = type;
  }
  
  return this.find(query)
    .populate('uploadedBy', 'name email')
    .populate('usage.chapterId', 'title')
    .sort({ createdAt: -1 });
};

// Static method to calculate total size by project
mediaSchema.statics.getTotalSizeByProject = function(projectId) {
  return this.aggregate([
    { $match: { projectId: new mongoose.Types.ObjectId(projectId) } },
    { $group: { _id: null, totalSize: { $sum: '$size' } } }
  ]);
};

module.exports = mongoose.model('Media', mediaSchema); 
const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Author is required']
  },
  coverImage: {
    type: String
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft'
  },
  visibility: {
    type: String,
    enum: ['private', 'public', 'shared'],
    default: 'private'
  },
  metadata: {
    genre: String,
    language: {
      type: String,
      default: 'en'
    },
    isbn: String,
    publisher: String,
    publishedDate: Date,
    tags: [{
      type: String,
      trim: true
    }]
  },
  settings: {
    pageSize: {
      type: String,
      enum: ['A4', 'A5', 'Letter'],
      default: 'A4'
    },
    margins: {
      top: {
        type: Number,
        default: 2.5
      },
      bottom: {
        type: Number,
        default: 2.5
      },
      left: {
        type: Number,
        default: 2.5
      },
      right: {
        type: Number,
        default: 2.5
      }
    },
    fonts: {
      heading: {
        type: String,
        default: 'Inter'
      },
      body: {
        type: String,
        default: 'Inter'
      },
      size: {
        type: Number,
        default: 12
      }
    },
    theme: {
      primaryColor: {
        type: String,
        default: '#2563eb'
      },
      secondaryColor: {
        type: String,
        default: '#7c3aed'
      },
      backgroundColor: {
        type: String,
        default: '#ffffff'
      }
    }
  },
  collaborators: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['owner', 'editor', 'viewer', 'commenter', 'reviewer'],
      required: true
    },
    permissions: {
      canEdit: {
        type: Boolean,
        default: false
      },
      canComment: {
        type: Boolean,
        default: true
      },
      canExport: {
        type: Boolean,
        default: false
      },
      canInvite: {
        type: Boolean,
        default: false
      }
    },
    invitedAt: {
      type: Date,
      default: Date.now
    },
    acceptedAt: Date,
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined'],
      default: 'pending'
    }
  }],
  statistics: {
    wordCount: {
      type: Number,
      default: 0
    },
    pageCount: {
      type: Number,
      default: 0
    },
    chapterCount: {
      type: Number,
      default: 0
    },
    lastEditedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    lastEditedAt: {
      type: Date,
      default: Date.now
    },
    viewCount: {
      type: Number,
      default: 0
    },
    exportCount: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true,
  collection: 'projects'
});

// Indexes
projectSchema.index({ author: 1, status: 1 });
projectSchema.index({ 'collaborators.user': 1 });
projectSchema.index({ status: 1, visibility: 1 });
projectSchema.index({ 'metadata.tags': 1 });
projectSchema.index({ 'statistics.lastEditedAt': -1 });
projectSchema.index({ createdAt: -1 });
projectSchema.index({ updatedAt: -1 });
// Unique constraint: project titles must be unique per user
projectSchema.index({ author: 1, title: 1 }, { unique: true });

// Virtual for chapters
projectSchema.virtual('chapters', {
  ref: 'Chapter',
  localField: '_id',
  foreignField: 'projectId'
});

// Pre-save middleware to update statistics
projectSchema.pre('save', function(next) {
  if (this.isModified('statistics.lastEditedAt')) {
    this.statistics.lastEditedAt = new Date();
  }
  next();
});

// Instance method to add collaborator
projectSchema.methods.addCollaborator = function(userId, role = 'viewer') {
  const existingCollaborator = this.collaborators.find(
    collab => collab.user.toString() === userId.toString()
  );
  
  if (!existingCollaborator) {
    this.collaborators.push({
      user: userId,
      role,
      permissions: {
        canEdit: role === 'editor' || role === 'owner',
        canComment: true,
        canExport: role === 'editor' || role === 'owner',
        canInvite: role === 'owner'
      }
    });
  }
  
  return this.save();
};

// Instance method to update statistics
projectSchema.methods.updateStatistics = function(stats) {
  Object.assign(this.statistics, stats);
  this.statistics.lastEditedAt = new Date();
  return this.save();
};

module.exports = mongoose.model('Project', projectSchema); 
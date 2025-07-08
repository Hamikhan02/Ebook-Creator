const mongoose = require('mongoose');

const chapterSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: [true, 'Project ID is required']
  },
  title: {
    type: String,
    required: [true, 'Chapter title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  content: {
    type: String,
    default: ''
  },
  order: {
    type: Number,
    required: [true, 'Chapter order is required']
  },
  status: {
    type: String,
    enum: ['draft', 'review', 'published'],
    default: 'draft'
  },
  wordCount: {
    type: Number,
    default: 0
  },
  estimatedReadTime: {
    type: Number,
    default: 0
  },
  sections: [{
    id: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['text', 'image', 'video', 'audio', 'quote', 'code'],
      required: true
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    order: {
      type: Number,
      required: true
    },
    styles: {
      alignment: {
        type: String,
        enum: ['left', 'center', 'right', 'justify'],
        default: 'left'
      },
      fontSize: {
        type: Number,
        default: 16
      },
      fontWeight: {
        type: String,
        enum: ['normal', 'bold'],
        default: 'normal'
      },
      fontStyle: {
        type: String,
        enum: ['normal', 'italic'],
        default: 'normal'
      },
      color: {
        type: String,
        default: '#000000'
      },
      backgroundColor: {
        type: String,
        default: '#ffffff'
      }
    }
  }],
  comments: [{
    id: {
      type: String,
      required: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    content: {
      type: String,
      required: true
    },
    position: {
      start: {
        type: Number,
        required: true
      },
      end: {
        type: Number,
        required: true
      }
    },
    resolved: {
      type: Boolean,
      default: false
    },
    replies: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
      },
      content: {
        type: String,
        required: true
      },
      createdAt: {
        type: Date,
        default: Date.now
      }
    }],
    createdAt: {
      type: Date,
      default: Date.now
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  }],
  revisions: [{
    id: {
      type: String,
      required: true
    },
    content: {
      type: String,
      required: true
    },
    editedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    changes: {
      added: {
        type: Number,
        default: 0
      },
      removed: {
        type: Number,
        default: 0
      },
      modified: {
        type: Number,
        default: 0
      }
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true,
  collection: 'chapters'
});

// Indexes
chapterSchema.index({ projectId: 1, order: 1 });
chapterSchema.index({ projectId: 1, status: 1 });
chapterSchema.index({ 'comments.user': 1 });
chapterSchema.index({ updatedAt: -1 });
// Unique constraint: chapter titles must be unique within a project
chapterSchema.index({ projectId: 1, title: 1 }, { unique: true });

// Pre-save middleware to calculate word count
chapterSchema.pre('save', function(next) {
  if (this.isModified('content')) {
    // Simple word count calculation
    const words = this.content.replace(/<[^>]*>/g, '').split(/\s+/).filter(word => word.length > 0);
    this.wordCount = words.length;
    this.estimatedReadTime = Math.ceil(words.length / 200); // Assuming 200 words per minute
  }
  next();
});

// Instance method to add comment
chapterSchema.methods.addComment = function(userId, content, position) {
  const comment = {
    id: new mongoose.Types.ObjectId().toString(),
    user: userId,
    content,
    position,
    replies: []
  };
  
  this.comments.push(comment);
  return this.save();
};

// Instance method to resolve comment
chapterSchema.methods.resolveComment = function(commentId) {
  const comment = this.comments.id(commentId);
  if (comment) {
    comment.resolved = true;
    comment.updatedAt = new Date();
  }
  return this.save();
};

// Instance method to create revision
chapterSchema.methods.createRevision = function(userId, newContent, changes) {
  const revision = {
    id: new mongoose.Types.ObjectId().toString(),
    content: newContent,
    editedBy: userId,
    changes
  };
  
  this.revisions.push(revision);
  return this.save();
};

module.exports = mongoose.model('Chapter', chapterSchema); 
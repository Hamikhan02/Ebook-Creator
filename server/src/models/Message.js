const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  projectId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Project', 
    required: true,
    index: true 
  },
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  content: { 
    type: String, 
    required: true,
    maxlength: 2000 
  },
  type: { 
    type: String, 
    enum: ['text', 'system', 'file', 'image'], 
    default: 'text' 
  },
  metadata: {
    // For file uploads, images, etc.
    fileName: String,
    fileSize: Number,
    fileType: String,
    fileUrl: String
  },
  edited: { 
    type: Boolean, 
    default: false 
  },
  editedAt: Date,
  replyTo: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Message' 
  }
}, { 
  timestamps: true, 
  collection: 'messages' 
});

// Indexes for efficient querying
messageSchema.index({ projectId: 1, createdAt: -1 });
messageSchema.index({ userId: 1, createdAt: -1 });

// Virtual for populated user data
messageSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true
});

// Ensure virtual fields are serialized
messageSchema.set('toJSON', { virtuals: true });
messageSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Message', messageSchema);

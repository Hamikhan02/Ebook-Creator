import { ObjectId } from 'mongodb';

export interface ChapterDocument {
  _id: string;
  projectId: ObjectId; // Reference to Project
  title: string;
  content: string; // Rich text content (HTML or Markdown)
  order: number;
  status: 'draft' | 'review' | 'published';
  wordCount: number;
  estimatedReadTime: number; // in minutes
  sections: Array<{
    id: string;
    type: 'text' | 'image' | 'video' | 'audio' | 'quote' | 'code';
    content: any;
    order: number;
    styles?: {
      alignment: 'left' | 'center' | 'right' | 'justify';
      fontSize: number;
      fontWeight: 'normal' | 'bold';
      fontStyle: 'normal' | 'italic';
      color: string;
      backgroundColor: string;
    };
  }>;
  comments: Array<{
    id: string;
    user: ObjectId; // Reference to User
    content: string;
    position: {
      start: number;
      end: number;
    };
    resolved: boolean;
    replies: Array<{
      user: ObjectId;
      content: string;
      createdAt: Date;
    }>;
    createdAt: Date;
    updatedAt: Date;
  }>;
  revisions: Array<{
    id: string;
    content: string;
    editedBy: ObjectId; // Reference to User
    changes: {
      added: number;
      removed: number;
      modified: number;
    };
    createdAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export const chapterSchema = {
  projectId: { type: ObjectId, ref: 'Project', required: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  content: { type: String, default: '' },
  order: { type: Number, required: true },
  status: { type: String, enum: ['draft', 'review', 'published'], default: 'draft' },
  wordCount: { type: Number, default: 0 },
  estimatedReadTime: { type: Number, default: 0 },
  sections: [{
    id: { type: String, required: true },
    type: { type: String, enum: ['text', 'image', 'video', 'audio', 'quote', 'code'], required: true },
    content: { type: Object, required: true },
    order: { type: Number, required: true },
    styles: {
      alignment: { type: String, enum: ['left', 'center', 'right', 'justify'], default: 'left' },
      fontSize: { type: Number, default: 16 },
      fontWeight: { type: String, enum: ['normal', 'bold'], default: 'normal' },
      fontStyle: { type: String, enum: ['normal', 'italic'], default: 'normal' },
      color: { type: String, default: '#000000' },
      backgroundColor: { type: String, default: '#ffffff' }
    }
  }],
  comments: [{
    id: { type: String, required: true },
    user: { type: ObjectId, ref: 'User', required: true },
    content: { type: String, required: true },
    position: {
      start: { type: Number, required: true },
      end: { type: Number, required: true }
    },
    resolved: { type: Boolean, default: false },
    replies: [{
      user: { type: ObjectId, ref: 'User', required: true },
      content: { type: String, required: true },
      createdAt: { type: Date, default: Date.now }
    }],
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
  }],
  revisions: [{
    id: { type: String, required: true },
    content: { type: String, required: true },
    editedBy: { type: ObjectId, ref: 'User', required: true },
    changes: {
      added: { type: Number, default: 0 },
      removed: { type: Number, default: 0 },
      modified: { type: Number, default: 0 }
    },
    createdAt: { type: Date, default: Date.now }
  }]
}, {
  timestamps: true,
  collection: 'chapters'
};

// Indexes for better performance
export const chapterIndexes = [
  { projectId: 1, order: 1 },
  { projectId: 1, status: 1 },
  { 'comments.user': 1 },
  { updatedAt: -1 }
];
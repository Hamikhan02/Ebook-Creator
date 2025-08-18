import { ObjectId } from 'mongodb';

export interface ProjectDocument {
  _id: string;
  title: string;
  description: string;
  author: ObjectId; // Reference to User
  coverImage?: string;
  status: 'draft' | 'published' | 'archived';
  visibility: 'private' | 'public' | 'shared';
  metadata: {
    genre?: string;
    language: string;
    isbn?: string;
    publisher?: string;
    publishedDate?: Date;
    tags: string[];
  };
  settings: {
    pageSize: 'A4' | 'A5' | 'Letter';
    margins: {
      top: number;
      bottom: number;
      left: number;
      right: number;
    };
    fonts: {
      heading: string;
      body: string;
      size: number;
    };
    theme: {
      primaryColor: string;
      secondaryColor: string;
      backgroundColor: string;
    };
  };
  collaborators: Array<{
    user: ObjectId; // Reference to User
    role: 'owner' | 'editor' | 'viewer' | 'commenter' | 'reviewer';
    permissions: {
      canEdit: boolean;
      canComment: boolean;
      canExport: boolean;
      canInvite: boolean;
    };
    invitedAt: Date;
    acceptedAt?: Date;
    status: 'pending' | 'accepted' | 'declined';
  }>;
  statistics: {
    wordCount: number;
    pageCount: number;
    chapterCount: number;
    lastEditedBy: ObjectId;
    lastEditedAt: Date;
    viewCount: number;
    exportCount: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

export const projectSchema = {
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, maxlength: 1000 },
  author: { type: ObjectId, ref: 'User', required: true },
  coverImage: { type: String },
  status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft' },
  visibility: { type: String, enum: ['private', 'public', 'shared'], default: 'private' },
  metadata: {
    genre: { type: String },
    language: { type: String, default: 'en' },
    isbn: { type: String },
    publisher: { type: String },
    publishedDate: { type: Date },
    tags: [{ type: String, trim: true }]
  },
  settings: {
    pageSize: { type: String, enum: ['A4', 'A5', 'Letter'], default: 'A4' },
    margins: {
      top: { type: Number, default: 2.5 },
      bottom: { type: Number, default: 2.5 },
      left: { type: Number, default: 2.5 },
      right: { type: Number, default: 2.5 }
    },
    fonts: {
      heading: { type: String, default: 'Inter' },
      body: { type: String, default: 'Inter' },
      size: { type: Number, default: 12 }
    },
    theme: {
      primaryColor: { type: String, default: '#2563eb' },
      secondaryColor: { type: String, default: '#7c3aed' },
      backgroundColor: { type: String, default: '#ffffff' }
    }
  },
  collaborators: [{
    user: { type: ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['owner', 'editor', 'viewer', 'commenter'], required: true },
    permissions: {
      canEdit: { type: Boolean, default: false },
      canComment: { type: Boolean, default: true },
      canExport: { type: Boolean, default: false },
      canInvite: { type: Boolean, default: false }
    },
    invitedAt: { type: Date, default: Date.now },
    acceptedAt: { type: Date },
    status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' }
  }],
  statistics: {
    wordCount: { type: Number, default: 0 },
    pageCount: { type: Number, default: 0 },
    chapterCount: { type: Number, default: 0 },
    lastEditedBy: { type: ObjectId, ref: 'User' },
    lastEditedAt: { type: Date, default: Date.now },
    viewCount: { type: Number, default: 0 },
    exportCount: { type: Number, default: 0 }
  }
}, {
  timestamps: true,
  collection: 'projects'
};
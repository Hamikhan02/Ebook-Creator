import { ObjectId } from 'mongodb';

export interface MediaDocument {
  _id: string;
  projectId: ObjectId; // Reference to Project
  uploadedBy: ObjectId; // Reference to User
  filename: string;
  originalName: string;
  mimeType: string;
  size: number; // in bytes
  url: string;
  thumbnailUrl?: string;
  type: 'image' | 'video' | 'audio' | 'document';
  metadata: {
    width?: number;
    height?: number;
    duration?: number; // for video/audio in seconds
    format?: string;
    quality?: string;
  };
  storage: {
    provider: 'aws' | 'cloudinary' | 'local';
    bucket?: string;
    key?: string;
    publicId?: string;
  };
  usage: Array<{
    chapterId: ObjectId;
    sectionId: string;
    usedAt: Date;
  }>;
  tags: string[];
  altText?: string;
  caption?: string;
  createdAt: Date;
  updatedAt: Date;
}

export const mediaSchema = {
  projectId: { type: ObjectId, ref: 'Project', required: true },
  uploadedBy: { type: ObjectId, ref: 'User', required: true },
  filename: { type: String, required: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  url: { type: String, required: true },
  thumbnailUrl: { type: String },
  type: { type: String, enum: ['image', 'video', 'audio', 'document'], required: true },
  metadata: {
    width: { type: Number },
    height: { type: Number },
    duration: { type: Number },
    format: { type: String },
    quality: { type: String }
  },
  storage: {
    provider: { type: String, enum: ['aws', 'cloudinary', 'local'], required: true },
    bucket: { type: String },
    key: { type: String },
    publicId: { type: String }
  },
  usage: [{
    chapterId: { type: ObjectId, ref: 'Chapter' },
    sectionId: { type: String },
    usedAt: { type: Date, default: Date.now }
  }],
  tags: [{ type: String, trim: true }],
  altText: { type: String },
  caption: { type: String },
}, {
  timestamps: true,
  collection: 'media'
};

// Indexes for better performance
export const mediaIndexes = [
  { projectId: 1, type: 1 },
  { uploadedBy: 1 },
  { filename: 1 },
  { createdAt: -1 }
];
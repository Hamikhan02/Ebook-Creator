import { ObjectId } from 'mongodb';

export interface ExportDocument {
  _id: string;
  projectId: ObjectId; // Reference to Project
  requestedBy: ObjectId; // Reference to User
  format: 'pdf' | 'epub' | 'docx' | 'html';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  options: {
    includeImages: boolean;
    includeTableOfContents: boolean;
    includePageNumbers: boolean;
    customCss?: string;
    watermark?: string;
    chapters?: string[]; // Array of chapter IDs to include
  };
  output: {
    filename?: string;
    url?: string;
    size?: number;
    pages?: number;
  };
  error?: {
    message: string;
    code: string;
    details?: any;
  };
  downloadCount: number;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const exportSchema = {
  projectId: { type: ObjectId, ref: 'Project', required: true },
  requestedBy: { type: ObjectId, ref: 'User', required: true },
  format: { type: String, enum: ['pdf', 'epub', 'docx', 'html'], required: true },
  status: { type: String, enum: ['pending', 'processing', 'completed', 'failed'], default: 'pending' },
  options: {
    includeImages: { type: Boolean, default: true },
    includeTableOfContents: { type: Boolean, default: true },
    includePageNumbers: { type: Boolean, default: true },
    customCss: { type: String },
    watermark: { type: String },
    chapters: [{ type: String }]
  },
  output: {
    filename: { type: String },
    url: { type: String },
    size: { type: Number },
    pages: { type: Number }
  },
  error: {
    message: { type: String },
    code: { type: String },
    details: { type: Object }
  },
  downloadCount: { type: Number, default: 0 },
  expiresAt: { type: Date, default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) } // 7 days
}, {
  timestamps: true,
  collection: 'exports'
};

// Indexes for better performance
export const exportIndexes = [
  { projectId: 1, status: 1 },
  { requestedBy: 1 },
  { expiresAt: 1 },
  { createdAt: -1 }
];
import { ObjectId } from 'mongodb';

export interface ActivityDocument {
  _id: string;
  user: ObjectId; // Reference to User
  project: ObjectId; // Reference to Project
  type: 'create' | 'edit' | 'delete' | 'comment' | 'invite' | 'export' | 'publish';
  action: string;
  details: {
    chapterId?: ObjectId;
    sectionId?: string;
    collaboratorId?: ObjectId;
    exportFormat?: string;
    changes?: {
      field: string;
      oldValue: any;
      newValue: any;
    }[];
  };
  metadata: {
    userAgent?: string;
    ipAddress?: string;
    location?: string;
  };
  createdAt: Date;
}

export const activitySchema = {
  user: { type: ObjectId, ref: 'User', required: true },
  project: { type: ObjectId, ref: 'Project', required: true },
  type: { 
    type: String, 
    enum: ['create', 'edit', 'delete', 'comment', 'invite', 'export', 'publish'], 
    required: true 
  },
  action: { type: String, required: true },
  details: {
    chapterId: { type: ObjectId, ref: 'Chapter' },
    sectionId: { type: String },
    collaboratorId: { type: ObjectId, ref: 'User' },
    exportFormat: { type: String },
    changes: [{
      field: { type: String, required: true },
      oldValue: { type: Object },
      newValue: { type: Object }
    }]
  },
  metadata: {
    userAgent: { type: String },
    ipAddress: { type: String },
    location: { type: String }
  }
}, {
  timestamps: { createdAt: true, updatedAt: false },
  collection: 'activities'
};

// Indexes for better performance
export const activityIndexes = [
  { user: 1, createdAt: -1 },
  { project: 1, createdAt: -1 },
  { type: 1, createdAt: -1 },
  { createdAt: -1 }
];
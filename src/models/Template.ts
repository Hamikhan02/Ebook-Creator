import { ObjectId } from 'mongodb';

export interface TemplateDocument {
  _id: string;
  name: string;
  description: string;
  category: 'novel' | 'textbook' | 'magazine' | 'cookbook' | 'portfolio' | 'manual' | 'other';
  thumbnail: string;
  preview: string[];
  createdBy: ObjectId; // Reference to User
  isPublic: boolean;
  isPremium: boolean;
  structure: {
    chapters: Array<{
      title: string;
      content: string;
      order: number;
      sections: Array<{
        type: 'text' | 'image' | 'video' | 'quote';
        placeholder: string;
        styles?: any;
      }>;
    }>;
  };
  settings: {
    pageSize: string;
    margins: any;
    fonts: any;
    theme: any;
  };
  usage: {
    downloadCount: number;
    rating: number;
    reviews: Array<{
      user: ObjectId;
      rating: number;
      comment: string;
      createdAt: Date;
    }>;
  };
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export const templateSchema = {
  name: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['novel', 'textbook', 'magazine', 'cookbook', 'portfolio', 'manual', 'other'], 
    required: true 
  },
  thumbnail: { type: String, required: true },
  preview: [{ type: String }],
  createdBy: { type: ObjectId, ref: 'User', required: true },
  isPublic: { type: Boolean, default: false },
  isPremium: { type: Boolean, default: false },
  structure: {
    chapters: [{
      title: { type: String, required: true },
      content: { type: String, default: '' },
      order: { type: Number, required: true },
      sections: [{
        type: { type: String, enum: ['text', 'image', 'video', 'quote'], required: true },
        placeholder: { type: String, required: true },
        styles: { type: Object }
      }]
    }]
  },
  settings: {
    pageSize: { type: String, default: 'A4' },
    margins: { type: Object },
    fonts: { type: Object },
    theme: { type: Object }
  },
  usage: {
    downloadCount: { type: Number, default: 0 },
    rating: { type: Number, default: 0 },
    reviews: [{
      user: { type: ObjectId, ref: 'User', required: true },
      rating: { type: Number, min: 1, max: 5, required: true },
      comment: { type: String },
      createdAt: { type: Date, default: Date.now }
    }]
  },
  tags: [{ type: String, trim: true }]
}, {
  timestamps: true,
  collection: 'templates'
};
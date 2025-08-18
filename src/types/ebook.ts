export interface Chapter {
  id: string;
  title: string;
  content: string;
  order: number;
  createdAt: string;
  updatedAt: string;
  status?: 'draft' | 'review' | 'published';
  wordCount?: number;
  estimatedReadTime?: number;
}

export interface Collaborator {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'editor' | 'viewer' | 'commenter' | 'reviewer';
  permissions: {
    canEdit: boolean;
    canComment: boolean;
    canExport: boolean;
    canInvite: boolean;
  };
  status: 'pending' | 'accepted' | 'declined';
  invitedAt: string;
  acceptedAt?: string;
  avatar?: string;
  isOnline?: boolean;
  user?: {
    _id: string;
    name: string;
    email: string;
  };
}

export interface EbookProject {
  id: string;
  title: string;
  description: string;
  author: string;
  createdAt: string;
  updatedAt: string;
  coverImage?: string;
  chapters: Chapter[];
  collaborators: Collaborator[];
  statistics?: {
    wordCount: number;
    pageCount: number;
    chapterCount: number;
    lastEditedAt: string;
    viewCount: number;
    exportCount: number;
  };
  _id?: string; // Original MongoDB _id for API calls
}

export interface MediaItem {
  id: string;
  name: string;
  type: 'image' | 'video' | 'audio' | 'document';
  url: string;
  size: number;
  uploadedAt: string;
  projectId: string;
}

export interface ExportOptions {
  format: 'pdf' | 'epub';
  includeImages: boolean;
  includeTableOfContents: boolean;
  customCss?: string;
}
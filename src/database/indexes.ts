// Database indexes for optimal performance

export const databaseIndexes = {
  users: [
    { email: 1 }, // Unique index for login
    { 'subscription.status': 1 },
    { createdAt: -1 },
    { lastLoginAt: -1 }
  ],

  projects: [
    { author: 1, status: 1 },
    { 'collaborators.user': 1 },
    { status: 1, visibility: 1 },
    { 'metadata.tags': 1 },
    { 'statistics.lastEditedAt': -1 },
    { createdAt: -1 },
    { updatedAt: -1 }
  ],

  chapters: [
    { projectId: 1, order: 1 }, // Compound index for chapter ordering
    { projectId: 1, status: 1 },
    { 'comments.user': 1 },
    { 'revisions.editedBy': 1 },
    { updatedAt: -1 },
    { wordCount: 1 }
  ],

  media: [
    { projectId: 1, type: 1 },
    { uploadedBy: 1 },
    { filename: 1 },
    { 'usage.chapterId': 1 },
    { createdAt: -1 },
    { size: 1 }
  ],

  exports: [
    { projectId: 1, status: 1 },
    { requestedBy: 1 },
    { expiresAt: 1 }, // TTL index for automatic cleanup
    { createdAt: -1 },
    { format: 1, status: 1 }
  ],

  templates: [
    { category: 1, isPublic: 1 },
    { createdBy: 1 },
    { isPremium: 1 },
    { 'usage.rating': -1 },
    { 'usage.downloadCount': -1 },
    { tags: 1 },
    { createdAt: -1 }
  ],

  activities: [
    { user: 1, createdAt: -1 },
    { project: 1, createdAt: -1 },
    { type: 1, createdAt: -1 },
    { createdAt: -1 } // TTL index for automatic cleanup after 90 days
  ]
};

// TTL (Time To Live) indexes for automatic document expiration
export const ttlIndexes = {
  exports: {
    expiresAt: 1 // Documents will be automatically deleted when expiresAt date is reached
  },
  activities: {
    createdAt: 1, // Documents will be automatically deleted after 90 days
    expireAfterSeconds: 90 * 24 * 60 * 60 // 90 days in seconds
  }
};
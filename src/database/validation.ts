// MongoDB validation schemas for data integrity

export const validationSchemas = {
  users: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['name', 'email', 'password'],
      properties: {
        name: {
          bsonType: 'string',
          minLength: 2,
          maxLength: 50,
          description: 'Name must be a string between 2-50 characters'
        },
        email: {
          bsonType: 'string',
          pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
          description: 'Email must be a valid email address'
        },
        password: {
          bsonType: 'string',
          minLength: 6,
          description: 'Password must be at least 6 characters'
        },
        subscription: {
          bsonType: 'object',
          properties: {
            plan: {
              enum: ['free', 'pro', 'enterprise']
            },
            status: {
              enum: ['active', 'cancelled', 'expired']
            }
          }
        }
      }
    }
  },

  projects: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['title', 'author'],
      properties: {
        title: {
          bsonType: 'string',
          minLength: 1,
          maxLength: 200,
          description: 'Title must be between 1-200 characters'
        },
        description: {
          bsonType: 'string',
          maxLength: 1000,
          description: 'Description must not exceed 1000 characters'
        },
        status: {
          enum: ['draft', 'published', 'archived']
        },
        visibility: {
          enum: ['private', 'public', 'shared']
        },
        collaborators: {
          bsonType: 'array',
          items: {
            bsonType: 'object',
            required: ['user', 'role'],
            properties: {
              role: {
                enum: ['owner', 'editor', 'viewer', 'commenter']
              },
              status: {
                enum: ['pending', 'accepted', 'declined']
              }
            }
          }
        }
      }
    }
  },

  chapters: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['projectId', 'title', 'order'],
      properties: {
        title: {
          bsonType: 'string',
          minLength: 1,
          maxLength: 200,
          description: 'Chapter title must be between 1-200 characters'
        },
        order: {
          bsonType: 'int',
          minimum: 0,
          description: 'Order must be a non-negative integer'
        },
        status: {
          enum: ['draft', 'review', 'published']
        },
        wordCount: {
          bsonType: 'int',
          minimum: 0
        },
        estimatedReadTime: {
          bsonType: 'int',
          minimum: 0
        }
      }
    }
  },

  media: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['projectId', 'uploadedBy', 'filename', 'mimeType', 'size', 'url', 'type'],
      properties: {
        filename: {
          bsonType: 'string',
          minLength: 1,
          description: 'Filename is required'
        },
        size: {
          bsonType: 'int',
          minimum: 1,
          maximum: 100000000, // 100MB limit
          description: 'File size must be between 1 byte and 100MB'
        },
        type: {
          enum: ['image', 'video', 'audio', 'document']
        },
        mimeType: {
          bsonType: 'string',
          pattern: '^[a-zA-Z0-9][a-zA-Z0-9!#$&\\-\\^_]*\/[a-zA-Z0-9][a-zA-Z0-9!#$&\\-\\^_.]*$',
          description: 'Must be a valid MIME type'
        }
      }
    }
  }
};

// Custom validation functions
export const customValidators = {
  // Validate email uniqueness
  validateUniqueEmail: async (email: string, userId?: string) => {
    // Implementation would check if email exists for different user
    return true;
  },

  // Validate project ownership for operations
  validateProjectOwnership: async (projectId: string, userId: string) => {
    // Implementation would check if user owns or has permission for project
    return true;
  },

  // Validate file upload limits based on subscription
  validateUploadLimits: async (userId: string, fileSize: number) => {
    // Implementation would check user's subscription limits
    return true;
  },

  // Validate collaboration permissions
  validateCollaborationPermission: async (projectId: string, userId: string, action: string) => {
    // Implementation would check if user has permission for specific action
    return true;
  }
};
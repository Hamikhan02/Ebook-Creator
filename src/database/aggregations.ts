// MongoDB aggregation pipelines for complex queries

export const aggregationPipelines = {
  // Get project statistics with chapter and media counts
  projectStats: (projectId: string) => [
    {
      $match: { _id: projectId }
    },
    {
      $lookup: {
        from: 'chapters',
        localField: '_id',
        foreignField: 'projectId',
        as: 'chapters'
      }
    },
    {
      $lookup: {
        from: 'media',
        localField: '_id',
        foreignField: 'projectId',
        as: 'media'
      }
    },
    {
      $addFields: {
        totalWordCount: { $sum: '$chapters.wordCount' },
        totalMediaSize: { $sum: '$media.size' },
        chapterCount: { $size: '$chapters' },
        mediaCount: { $size: '$media' }
      }
    },
    {
      $project: {
        title: 1,
        status: 1,
        totalWordCount: 1,
        totalMediaSize: 1,
        chapterCount: 1,
        mediaCount: 1,
        createdAt: 1,
        updatedAt: 1
      }
    }
  ],

  // Get user dashboard data
  userDashboard: (userId: string) => [
    {
      $match: { author: userId }
    },
    {
      $lookup: {
        from: 'chapters',
        localField: '_id',
        foreignField: 'projectId',
        as: 'chapters'
      }
    },
    {
      $lookup: {
        from: 'exports',
        localField: '_id',
        foreignField: 'projectId',
        as: 'exports'
      }
    },
    {
      $addFields: {
        totalWordCount: { $sum: '$chapters.wordCount' },
        chapterCount: { $size: '$chapters' },
        exportCount: { $size: '$exports' },
        lastActivity: { $max: '$chapters.updatedAt' }
      }
    },
    {
      $sort: { updatedAt: -1 }
    },
    {
      $project: {
        title: 1,
        status: 1,
        totalWordCount: 1,
        chapterCount: 1,
        exportCount: 1,
        lastActivity: 1,
        createdAt: 1,
        updatedAt: 1
      }
    }
  ],

  // Get collaboration activity feed
  collaborationActivity: (projectId: string) => [
    {
      $match: { project: projectId }
    },
    {
      $lookup: {
        from: 'users',
        localField: 'user',
        foreignField: '_id',
        as: 'userInfo'
      }
    },
    {
      $lookup: {
        from: 'chapters',
        localField: 'details.chapterId',
        foreignField: '_id',
        as: 'chapterInfo'
      }
    },
    {
      $unwind: '$userInfo'
    },
    {
      $sort: { createdAt: -1 }
    },
    {
      $limit: 50
    },
    {
      $project: {
        type: 1,
        action: 1,
        details: 1,
        createdAt: 1,
        'userInfo.name': 1,
        'userInfo.avatar': 1,
        'chapterInfo.title': 1
      }
    }
  ],

  // Get popular templates
  popularTemplates: () => [
    {
      $match: { isPublic: true }
    },
    {
      $addFields: {
        popularityScore: {
          $add: [
            { $multiply: ['$usage.downloadCount', 0.7] },
            { $multiply: ['$usage.rating', 20] }
          ]
        }
      }
    },
    {
      $sort: { popularityScore: -1 }
    },
    {
      $limit: 20
    },
    {
      $lookup: {
        from: 'users',
        localField: 'createdBy',
        foreignField: '_id',
        as: 'creator'
      }
    },
    {
      $unwind: '$creator'
    },
    {
      $project: {
        name: 1,
        description: 1,
        category: 1,
        thumbnail: 1,
        'usage.downloadCount': 1,
        'usage.rating': 1,
        isPremium: 1,
        tags: 1,
        'creator.name': 1,
        createdAt: 1
      }
    }
  ],

  // Get export statistics
  exportStats: (userId: string) => [
    {
      $match: { requestedBy: userId }
    },
    {
      $group: {
        _id: '$format',
        count: { $sum: 1 },
        totalSize: { $sum: '$output.size' },
        successRate: {
          $avg: {
            $cond: [{ $eq: ['$status', 'completed'] }, 1, 0]
          }
        }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]
};
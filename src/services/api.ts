import { User } from '../types/auth';
import { EbookProject, Chapter, Collaborator } from '../types/ebook';

// Static Mock Data
const mockUsers: User[] = [
  {
    id: 'user-1',
    name: 'John Doe',
    email: 'john@example.com',
    avatar: 'J',
    role: 'author',
    subscription: { plan: 'pro', startDate: '2024-01-01', endDate: '2024-12-31' },
    createdAt: '2024-01-01T00:00:00Z',
    lastLoginAt: '2024-01-20T10:00:00Z'
  },
  {
    id: 'user-2', 
    name: 'Jane Smith',
    email: 'jane@example.com',
    avatar: 'J',
    role: 'editor',
    subscription: { plan: 'free', startDate: '2024-01-01' },
    createdAt: '2024-01-15T00:00:00Z',
    lastLoginAt: '2024-01-19T15:30:00Z'
  },
  {
    id: 'user-3',
    name: 'Alice Johnson', 
    email: 'alice@example.com',
    avatar: 'A',
    role: 'collaborator',
    subscription: { plan: 'free', startDate: '2024-01-10' },
    createdAt: '2024-01-10T00:00:00Z',
    lastLoginAt: '2024-01-18T09:15:00Z'
  }
];

const mockChapters: Chapter[] = [
  {
    id: 'chapter-1',
    title: 'Introduction',
    content: '# Introduction\n\nWelcome to our story. This is where everything begins...\n\nThe morning sun cast long shadows across the peaceful village, unaware of the adventures that lay ahead. Our protagonist, a young writer with dreams as vast as the ocean, was about to embark on a journey that would change everything.\n\n## Setting the Scene\n\nThe village of Millbrook had always been a quiet place. Nestled between rolling hills and a gentle river, it was the perfect setting for contemplation and creativity. This is where our story unfolds, where imagination meets reality, and where dreams take their first tentative steps toward becoming truth.',
    order: 0,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-15T10:30:00Z',
    status: 'published',
    wordCount: 156,
    estimatedReadTime: 1
  },
  {
    id: 'chapter-2',
    title: 'The Beginning',
    content: '# The Beginning\n\nEvery great story has a beginning, and this is ours...\n\n## The Call to Adventure\n\nIt started with a letter. Not just any letter, but one that would set in motion a series of events that nobody could have predicted. The envelope was old, yellowed with age, and bore a seal that seemed to shimmer in the morning light.\n\nOur protagonist held the letter with trembling hands, knowing instinctively that opening it would change everything. The weight of possibility hung in the air like morning mist, beautiful and mysterious.\n\n"What could it be?" they wondered, tracing the ornate seal with a careful finger. Little did they know that this simple piece of parchment contained the key to an adventure beyond their wildest dreams.',
    order: 1,
    createdAt: '2024-01-02T00:00:00Z', 
    updatedAt: '2024-01-16T14:20:00Z',
    status: 'draft',
    wordCount: 178,
    estimatedReadTime: 1
  },
  {
    id: 'chapter-3',
    title: 'The Journey Unfolds',
    content: '# The Journey Unfolds\n\nWith the letter finally opened, our hero\'s journey truly begins...\n\n## Unexpected Revelations\n\nThe contents of the letter were more extraordinary than anyone could have imagined. Written in an elegant script that seemed to dance across the page, the words spoke of hidden treasures, ancient mysteries, and a destiny that had been waiting patiently for the right person to claim it.\n\n"Seek the three keys," the letter read, "and unlock the door to your true purpose."\n\nBut what were these three keys? And where could they possibly be found? The letter provided only cryptic clues, riddles wrapped in poetry that would require all of our hero\'s wit and courage to solve.\n\n## The First Clue\n\nThe first clue pointed toward the old lighthouse at the edge of town. For generations, it had stood sentinel over the harbor, its light guiding ships safely home. But perhaps it held secrets of its own, waiting to be discovered by someone brave enough to look.',
    order: 2,
    createdAt: '2024-01-03T00:00:00Z',
    updatedAt: '2024-01-17T16:45:00Z',
    status: 'draft',
    wordCount: 203,
    estimatedReadTime: 2
  }
];

const mockCollaborators: Collaborator[] = [
  {
    id: 'collab-1',
    name: 'Jane Smith',
    email: 'jane@example.com',
    role: 'editor',
    permissions: {
      canEdit: true,
      canComment: true,
      canExport: true,
      canInvite: false
    },
    status: 'active',
    invitedAt: '2024-01-05T00:00:00Z',
    acceptedAt: '2024-01-05T12:00:00Z',
    avatar: 'J',
    isOnline: true
  },
  {
    id: 'collab-2',
    name: 'Alice Johnson',
    email: 'alice@example.com', 
    role: 'viewer',
    permissions: {
      canEdit: false,
      canComment: true,
      canExport: false,
      canInvite: false
    },
    status: 'active',
    invitedAt: '2024-01-10T00:00:00Z',
    acceptedAt: '2024-01-10T09:30:00Z',
    avatar: 'A',
    isOnline: false
  }
];

const mockProjects: EbookProject[] = [
  {
    id: 'project-1',
    _id: 'project-1',
    title: 'The Great Adventure',
    description: 'An epic tale of discovery, friendship, and the power of imagination.',
    author: 'John Doe',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-20T15:30:00Z',
    chapters: ['chapter-1', 'chapter-2', 'chapter-3'],
    collaborators: mockCollaborators,
    statistics: {
      wordCount: 537,
      pageCount: 3,
      chapterCount: 3,
      lastEditedAt: '2024-01-20T15:30:00Z',
      viewCount: 45,
      exportCount: 3
    }
  },
  {
    id: 'project-2',
    _id: 'project-2', 
    title: 'My Personal Journal',
    description: 'A collection of thoughts, ideas, and daily reflections.',
    author: 'John Doe',
    createdAt: '2024-01-15T00:00:00Z',
    updatedAt: '2024-01-18T10:15:00Z',
    chapters: [],
    collaborators: [],
    statistics: {
      wordCount: 0,
      pageCount: 0,
      chapterCount: 0,
      lastEditedAt: '2024-01-18T10:15:00Z',
      viewCount: 12,
      exportCount: 0
    }
  }
];

// Current user - logged in user
let currentUser: User = mockUsers[0];

// Simulate async operations with Promise delays
const delay = (ms: number = 200) => new Promise(resolve => setTimeout(resolve, ms));

// Mock API Response wrapper
const mockResponse = <T>(data: T) => ({
  data,
  status: 200,
  statusText: 'OK',
  headers: {},
  config: {}
});

// Auth API
export const authAPI = {
  login: async (email: string, password: string) => {
    await delay();
    const user = mockUsers.find(u => u.email === email);
    if (user && password === 'password') {
      currentUser = user;
      return mockResponse({ user, token: 'mock-token-' + user.id });
    }
    throw new Error('Invalid credentials');
  },
  
  register: async (name: string, email: string, password: string) => {
    await delay();
    const newUser: User = {
      id: 'user-' + Date.now(),
      name,
      email,
      avatar: name.charAt(0).toUpperCase(),
      role: 'author',
      subscription: { plan: 'free', startDate: new Date().toISOString() },
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString()
    };
    mockUsers.push(newUser);
    currentUser = newUser;
    return mockResponse({ user: newUser, token: 'mock-token-' + newUser.id });
  },
  
  profile: async () => {
    await delay();
    return mockResponse({ user: currentUser });
  },
  
  updateProfile: async (data: Partial<User>) => {
    await delay();
    currentUser = { ...currentUser, ...data };
    return mockResponse({ user: currentUser });
  },
  
  changePassword: async (currentPassword: string, newPassword: string) => {
    await delay();
    if (currentPassword === 'password') {
      return mockResponse({ message: 'Password changed successfully' });
    }
    throw new Error('Current password is incorrect');
  },
  
  logout: async () => {
    await delay();
    return mockResponse({ message: 'Logged out successfully' });
  },
  
  verify: async () => {
    await delay();
    return mockResponse({ user: currentUser });
  },
};

// Projects API  
export const projectsAPI = {
  getAll: async (params?: any) => {
    await delay();
    return mockResponse({ projects: mockProjects });
  },
  
  getById: async (id: string) => {
    await delay();
    const project = mockProjects.find(p => p.id === id || p._id === id);
    if (!project) throw new Error('Project not found');
    return mockResponse({ project });
  },
  
  create: async (data: any) => {
    await delay();
    const newProject: EbookProject = {
      id: 'project-' + Date.now(),
      _id: 'project-' + Date.now(),
      title: data.title || 'Untitled Project',
      description: data.description || '',
      author: data.author || currentUser.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      chapters: [],
      collaborators: [],
      statistics: {
        wordCount: 0,
        pageCount: 0,
        chapterCount: 0,
        lastEditedAt: new Date().toISOString(),
        viewCount: 0,
        exportCount: 0
      }
    };
    mockProjects.push(newProject);
    return mockResponse({ project: newProject });
  },
  
  update: async (id: string, data: any) => {
    await delay();
    const projectIndex = mockProjects.findIndex(p => p.id === id || p._id === id);
    if (projectIndex === -1) throw new Error('Project not found');
    
    mockProjects[projectIndex] = {
      ...mockProjects[projectIndex],
      ...data,
      updatedAt: new Date().toISOString()
    };
    return mockResponse({ project: mockProjects[projectIndex] });
  },
  
  delete: async (id: string) => {
    await delay();
    const projectIndex = mockProjects.findIndex(p => p.id === id || p._id === id);
    if (projectIndex === -1) throw new Error('Project not found');
    
    mockProjects.splice(projectIndex, 1);
    return mockResponse({ message: 'Project deleted successfully' });
  },
  
  getStats: async (id: string) => {
    await delay();
    const project = mockProjects.find(p => p.id === id || p._id === id);
    if (!project) throw new Error('Project not found');
    return mockResponse({ statistics: project.statistics });
  },
  
  addCollaborator: async (id: string, email: string, role: string) => {
    await delay();
    const project = mockProjects.find(p => p.id === id || p._id === id);
    if (!project) throw new Error('Project not found');
    
    const user = mockUsers.find(u => u.email === email);
    if (!user) throw new Error('User not found');
    
    const newCollaborator: Collaborator = {
      id: 'collab-' + Date.now(),
      name: user.name,
      email: user.email,
      role: role as any,
      permissions: {
        canEdit: role === 'editor',
        canComment: true,
        canExport: role === 'editor',
        canInvite: false
      },
      status: 'active',
      invitedAt: new Date().toISOString(),
      acceptedAt: new Date().toISOString(),
      avatar: user.avatar,
      isOnline: false
    };
    
    project.collaborators.push(newCollaborator);
    return mockResponse({ collaborator: newCollaborator });
  },
  
  updateCollaborator: async (id: string, userId: string, role: string) => {
    await delay();
    const project = mockProjects.find(p => p.id === id || p._id === id);
    if (!project) throw new Error('Project not found');
    
    const collaborator = project.collaborators.find(c => c.id === userId);
    if (!collaborator) throw new Error('Collaborator not found');
    
    collaborator.role = role as any;
    collaborator.permissions = {
      canEdit: role === 'editor',
      canComment: true,
      canExport: role === 'editor',
      canInvite: false
    };
    
    return mockResponse({ collaborator });
  },
  
  removeCollaborator: async (id: string, userId: string) => {
    await delay();
    const project = mockProjects.find(p => p.id === id || p._id === id);
    if (!project) throw new Error('Project not found');
    
    const collaboratorIndex = project.collaborators.findIndex(c => c.id === userId);
    if (collaboratorIndex === -1) throw new Error('Collaborator not found');
    
    project.collaborators.splice(collaboratorIndex, 1);
    return mockResponse({ message: 'Collaborator removed successfully' });
  },
};

// Chapters API
export const chaptersAPI = {
  getByProject: async (projectId: string, params?: any) => {
    await delay();
    const project = mockProjects.find(p => p.id === projectId || p._id === projectId);
    if (!project) throw new Error('Project not found');
    
    const projectChapters = mockChapters.filter(c => project.chapters.includes(c.id));
    return mockResponse({ chapters: projectChapters });
  },
  
  getById: async (id: string) => {
    await delay();
    const chapter = mockChapters.find(c => c.id === id);
    if (!chapter) throw new Error('Chapter not found');
    return mockResponse({ chapter });
  },
  
  create: async (data: any) => {
    await delay();
    const newChapter: Chapter = {
      id: 'chapter-' + Date.now(),
      title: data.title || 'Untitled Chapter',
      content: data.content || '',
      order: data.order || 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: 'draft',
      wordCount: 0,
      estimatedReadTime: 0
    };
    
    mockChapters.push(newChapter);
    
    // Add chapter to project
    const project = mockProjects.find(p => p.id === data.projectId || p._id === data.projectId);
    if (project) {
      project.chapters.push(newChapter.id);
      project.statistics!.chapterCount++;
      project.updatedAt = new Date().toISOString();
    }
    
    return mockResponse({ chapter: newChapter });
  },
  
  update: async (id: string, data: any) => {
    await delay();
    const chapterIndex = mockChapters.findIndex(c => c.id === id);
    if (chapterIndex === -1) throw new Error('Chapter not found');
    
    const wordCount = data.content ? data.content.split(/\s+/).length : mockChapters[chapterIndex].wordCount;
    
    mockChapters[chapterIndex] = {
      ...mockChapters[chapterIndex],
      ...data,
      wordCount,
      estimatedReadTime: Math.ceil(wordCount / 200),
      updatedAt: new Date().toISOString()
    };
    
    return mockResponse({ chapter: mockChapters[chapterIndex] });
  },
  
  delete: async (id: string) => {
    await delay();
    const chapterIndex = mockChapters.findIndex(c => c.id === id);
    if (chapterIndex === -1) throw new Error('Chapter not found');
    
    // Remove from projects
    mockProjects.forEach(project => {
      const index = project.chapters.indexOf(id);
      if (index > -1) {
        project.chapters.splice(index, 1);
        if (project.statistics) {
          project.statistics.chapterCount--;
        }
      }
    });
    
    mockChapters.splice(chapterIndex, 1);
    return mockResponse({ message: 'Chapter deleted successfully' });
  },
  
  reorder: async (projectId: string, chapterIds: string[]) => {
    await delay();
    const project = mockProjects.find(p => p.id === projectId || p._id === projectId);
    if (!project) throw new Error('Project not found');
    
    project.chapters = chapterIds;
    return mockResponse({ message: 'Chapters reordered successfully' });
  },
  
  addComment: async (id: string, content: string, position: any) => {
    await delay();
    return mockResponse({ message: 'Comment added successfully' });
  },
  
  resolveComment: async (id: string, commentId: string) => {
    await delay();
    return mockResponse({ message: 'Comment resolved successfully' });
  },
};

// Media API
export const mediaAPI = {
  getByProject: async (projectId: string, params?: any) => {
    await delay();
    return mockResponse({ media: [] });
  },
  
  getById: async (id: string) => {
    await delay();
    throw new Error('Media not found');
  },
  
  upload: async (projectId: string, file: File, description?: string, tags?: string) => {
    await delay();
    const mockMedia = {
      id: 'media-' + Date.now(),
      filename: file.name,
      originalName: file.name,
      size: file.size,
      mimeType: file.type,
      url: URL.createObjectURL(file),
      description: description || '',
      tags: tags ? tags.split(',') : [],
      uploadedAt: new Date().toISOString()
    };
    return mockResponse({ media: mockMedia });
  },
  
  update: async (id: string, data: any) => {
    await delay();
    return mockResponse({ message: 'Media updated successfully' });
  },
  
  delete: async (id: string) => {
    await delay();
    return mockResponse({ message: 'Media deleted successfully' });
  },
  
  addUsage: async (id: string, chapterId: string) => {
    await delay();
    return mockResponse({ message: 'Media usage added successfully' });
  },
  
  getStats: async (projectId: string) => {
    await delay();
    return mockResponse({ 
      stats: {
        totalFiles: 0,
        totalSize: 0,
        imageCount: 0,
        videoCount: 0,
        documentCount: 0
      }
    });
  },
};

// Users API
export const usersAPI = {
  getAll: async (params?: any) => {
    await delay();
    return mockResponse({ users: mockUsers });
  },
  
  getById: async (id: string) => {
    await delay();
    const user = mockUsers.find(u => u.id === id);
    if (!user) throw new Error('User not found');
    return mockResponse({ user });
  },
  
  update: async (id: string, data: any) => {
    await delay();
    const userIndex = mockUsers.findIndex(u => u.id === id);
    if (userIndex === -1) throw new Error('User not found');
    
    mockUsers[userIndex] = { ...mockUsers[userIndex], ...data };
    return mockResponse({ user: mockUsers[userIndex] });
  },
  
  delete: async (id: string) => {
    await delay();
    const userIndex = mockUsers.findIndex(u => u.id === id);
    if (userIndex === -1) throw new Error('User not found');
    
    mockUsers.splice(userIndex, 1);
    return mockResponse({ message: 'User deleted successfully' });
  },
  
  search: async (query: string, limit?: number) => {
    await delay();
    const filteredUsers = mockUsers.filter(user => 
      user.name.toLowerCase().includes(query.toLowerCase()) ||
      user.email.toLowerCase().includes(query.toLowerCase())
    );
    
    const results = limit ? filteredUsers.slice(0, limit) : filteredUsers;
    return mockResponse({ users: results });
  },
  
  getDashboard: async (id: string) => {
    await delay();
    return mockResponse({
      stats: {
        projectCount: mockProjects.length,
        totalWordCount: mockProjects.reduce((sum, p) => sum + (p.statistics?.wordCount || 0), 0),
        collaborationCount: 0,
        recentActivity: []
      }
    });
  },
};

// Exports API
export const exportsAPI = {
  getByProject: async (projectId: string) => {
    await delay();
    return mockResponse({ exports: [] });
  },
  
  create: async (projectId: string, format: string, options?: any) => {
    await delay();
    const project = mockProjects.find(p => p.id === projectId || p._id === projectId);
    if (!project) throw new Error('Project not found');
    
    // Simulate export creation
    const exportData = {
      export: {
        id: 'export-' + Date.now(),
        projectId,
        format,
        status: 'completed',
        downloadUrl: `/api/exports/download-${Date.now()}.html`,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString()
      }
    };
    
    return mockResponse(exportData);
  },
  
  getStatus: async (id: string) => {
    await delay();
    return mockResponse({ 
      status: 'completed',
      progress: 100,
      downloadUrl: `/api/exports/${id}/download`
    });
  },
  
  download: async (id: string) => {
    await delay();
    // Create a simple HTML export
    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>E-Book Export</title>
    <style>
        body { font-family: Georgia, serif; line-height: 1.6; margin: 2rem; }
        h1 { color: #333; border-bottom: 2px solid #333; }
        h2 { color: #666; }
        .chapter { margin-bottom: 3rem; page-break-after: always; }
    </style>
</head>
<body>
    <h1>The Great Adventure</h1>
    <div class="chapter">
        <h2>Chapter 1: Introduction</h2>
        <p>Welcome to our story. This is where everything begins...</p>
    </div>
    <div class="chapter">
        <h2>Chapter 2: The Beginning</h2>
        <p>Every great story has a beginning, and this is ours...</p>
    </div>
</body>
</html>`;
    
    const blob = new Blob([htmlContent], { type: 'text/html' });
    return mockResponse(blob);
  },
  
  delete: async (id: string) => {
    await delay();
    return mockResponse({ message: 'Export deleted successfully' });
  },
  
  getFormats: async () => {
    await delay();
    return mockResponse({ 
      formats: [
        { id: 'html', name: 'HTML', description: 'Web page format' },
        { id: 'pdf', name: 'PDF', description: 'Portable Document Format' },
        { id: 'epub', name: 'EPUB', description: 'E-book format' }
      ]
    });
  },
};

// Default export (keeping for compatibility)
export default {
  defaults: { baseURL: 'static-data' },
  interceptors: { request: { use: () => {} }, response: { use: () => {} } }
}; 
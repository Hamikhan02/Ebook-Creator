import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { EbookProject, Chapter, Collaborator } from '../types/ebook';
import { projectsAPI, chaptersAPI, exportsAPI, usersAPI, aiAPI } from '../services/api';

// Helper function to transform API collaborator to frontend format
const transformApiCollaborator = (apiCollaborator: any): Collaborator => {
  return {
    id: apiCollaborator._id || apiCollaborator.id || 'unknown',
    name: apiCollaborator.user?.name || apiCollaborator.name || 'Unknown User',
    email: apiCollaborator.user?.email || apiCollaborator.email || '',
    role: apiCollaborator.role || 'viewer',
    permissions: apiCollaborator.permissions || {
      canEdit: false,
      canComment: true,
      canExport: false,
      canInvite: false
    },
    status: apiCollaborator.status || 'pending',
    invitedAt: apiCollaborator.invitedAt || new Date().toISOString(),
    acceptedAt: apiCollaborator.acceptedAt,
    avatar: apiCollaborator.avatar || (apiCollaborator.user?.name || apiCollaborator.name || 'U').charAt(0).toUpperCase(),
    isOnline: apiCollaborator.isOnline || false,
    user: apiCollaborator.user ? {
      _id: apiCollaborator.user._id,
      name: apiCollaborator.user.name,
      email: apiCollaborator.user.email
    } : undefined
  };
};

// Helper function to transform API project to frontend format
const transformApiProject = (apiProject: any): EbookProject => {
  return {
    id: apiProject._id,
    title: apiProject.title,
    description: apiProject.description,
    author: apiProject.author?.name || apiProject.author || 'Unknown',
    createdAt: apiProject.createdAt,
    updatedAt: apiProject.updatedAt,
    coverImage: apiProject.coverImage,
    chapters: apiProject.chapters || [],
    collaborators: Array.isArray(apiProject.collaborators) 
      ? apiProject.collaborators.map(transformApiCollaborator)
      : [],
    statistics: apiProject.statistics ? {
      wordCount: apiProject.statistics.wordCount || 0,
      pageCount: apiProject.statistics.pageCount || 0,
      chapterCount: apiProject.statistics.chapterCount || 0,
      lastEditedAt: apiProject.statistics.lastEditedAt || apiProject.updatedAt,
      viewCount: apiProject.statistics.viewCount || 0,
      exportCount: apiProject.statistics.exportCount || 0,
    } : undefined,
    // Keep the original _id for backend API calls
    _id: apiProject._id
  };
};

// Helper function to transform API chapter to frontend format
const transformApiChapter = (apiChapter: any): Chapter => {
  return {
    id: apiChapter._id,
    title: apiChapter.title,
    content: apiChapter.content,
    order: apiChapter.order,
    createdAt: apiChapter.createdAt,
    updatedAt: apiChapter.updatedAt,
    status: apiChapter.status || 'draft',
    wordCount: apiChapter.wordCount || 0,
    estimatedReadTime: apiChapter.estimatedReadTime || 0
  };
};

interface EbookStore {
  projects: EbookProject[];
  currentProject: EbookProject | null;
  currentChapter: Chapter | null;
  chapters: Chapter[];
  loading: boolean;
  error: string | null;
  
  // Actions
  createProject: () => Promise<void>;
  setCurrentProject: (projectId: string) => Promise<void>;
  updateProjectTitle: (projectId: string, title: string) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  
  addChapter: () => Promise<void>;
  setCurrentChapter: (chapterId: string) => void;
  updateChapterContent: (chapterId: string, content: string, title?: string) => Promise<void>;
  updateChapterTitle: (chapterId: string, title: string) => Promise<void>;
  deleteChapter: (chapterId: string) => Promise<void>;
  reorderChapters: (fromIndex: number, toIndex: number) => Promise<void>;
  
  saveProject: () => Promise<void>;
  exportProject: (format: 'pdf' | 'epub', options?: { includeImages?: boolean; includeTableOfContents?: boolean; customCss?: string }) => Promise<void>;
  clearError: () => void;
  loadProjects: () => Promise<void>;
  clearAllData: () => void;
  // AI helpers
  generateCover: (prompt: string) => Promise<string | null>;
  
  // Collaboration functions
  inviteCollaborator: (email: string, role: 'editor' | 'viewer' | 'commenter' | 'reviewer') => Promise<void>;
  updateCollaboratorRole: (userId: string, role: 'editor' | 'viewer' | 'commenter' | 'reviewer') => Promise<void>;
  removeCollaborator: (userId: string) => Promise<void>;
  searchUsers: (query: string) => Promise<Array<{ id: string; name: string; email: string }>>;
}

export const useEbookStore = create<EbookStore>()(
  persist(
    (set, get) => ({
      projects: [],
      currentProject: null,
      currentChapter: null,
      chapters: [],
      loading: false,
      error: null,

      createProject: async () => {
        try {
          set({ loading: true, error: null });
          console.log('Creating project...');
          
          const response = await projectsAPI.create({
            title: 'Untitled Project',
            description: '',
            author: 'Anonymous'
          });
          
          console.log('Project created:', response.data);
          // The backend returns { message: ..., project: projectData }
          const apiProject = response.data.project || response.data;
          
          // Transform API project to frontend format
          const transformedProject = transformApiProject(apiProject);
          console.log('Transformed project:', transformedProject);
          
          set((state) => ({
            projects: [...state.projects, transformedProject],
            currentProject: transformedProject,
            chapters: [],
            loading: false
          }));
          
          console.log('Project set as current:', transformedProject.id);
        } catch (error: any) {
          console.error('Create project error:', error);
          
          // Fallback mode when backend is not available
          if (error.code === 'ERR_NETWORK' || error.message.includes('Network Error')) {
            console.log('Backend not available, using fallback mode');
            const fallbackProject = {
              id: `project-${Date.now()}`,
              title: 'Untitled Project',
              description: '',
              author: 'Anonymous',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              chapters: [],
              collaborators: []
            };
            
            set((state) => ({
              projects: [...state.projects, fallbackProject],
              currentProject: fallbackProject,
              chapters: [],
              loading: false,
              error: 'Working offline - backend server not connected'
            }));
            return;
          }
          
          set({ 
            error: error.response?.data?.message || error.message || 'Failed to create project', 
            loading: false 
          });
        }
      },

      setCurrentProject: async (projectId: string) => {
        try {
          console.log('=== SET CURRENT PROJECT DEBUG ===');
          console.log('Setting current project with projectId:', projectId);
          set({ loading: true, error: null });
          
          console.log('Loading project and chapters with projectId:', projectId);
          
          const [projectResponse, chaptersResponse] = await Promise.all([
            projectsAPI.getById(projectId),
            chaptersAPI.getByProject(projectId)
          ]);
          
          console.log('Project API response:', projectResponse.data);
          console.log('Chapters API response:', chaptersResponse.data);
          
          // The backend returns { project: projectData } and { chapters: chaptersData }
          const apiProject = projectResponse.data.project || projectResponse.data;
          const apiChapters = chaptersResponse.data.chapters || chaptersResponse.data;
          
          console.log('Before transformation - apiProject:', JSON.stringify(apiProject, null, 2));
          console.log('Before transformation - apiProject._id:', apiProject._id);
          
          // Transform API data to frontend format
          const transformedProject = transformApiProject(apiProject);
          const transformedChapters = Array.isArray(apiChapters) 
            ? apiChapters.map(transformApiChapter)
            : [];
          
          console.log('After transformation - transformedProject:', JSON.stringify(transformedProject, null, 2));
          console.log('After transformation - transformedProject.id:', transformedProject.id);
          console.log('After transformation - transformedProject._id:', transformedProject._id);
          console.log('Collaborators from API:', apiProject.collaborators);
          console.log('Transformed collaborators:', transformedProject.collaborators);
          
          set({
            currentProject: transformedProject,
            chapters: transformedChapters,
            currentChapter: transformedChapters[0] || null,
            loading: false
          });
          
          console.log('Project set successfully as currentProject');
        } catch (error: any) {
          console.error('Set current project error:', error);
          console.error('Error response:', error.response?.data);
          console.error('Error status:', error.response?.status);
          
          // Fallback mode - find project locally
          const state = get();
          const localProject = state.projects.find(p => p.id === projectId);
          
          if (localProject) {
            console.log('Using local project data (offline mode)');
            console.log('Local project:', JSON.stringify(localProject, null, 2));
            set({
              currentProject: localProject,
              chapters: localProject.chapters || [],
              currentChapter: null,
              loading: false,
              error: 'Working offline - backend server not connected'
            });
            return;
          }
          
          set({ 
            error: error.response?.data?.message || error.message || 'Failed to load project', 
            loading: false 
          });
        }
      },

      updateProjectTitle: async (projectId: string, title: string) => {
        try {
          console.log('=== UPDATE PROJECT TITLE DEBUG ===');
          console.log('Updating project title for projectId:', projectId);
          console.log('Current projects:', get().projects);
          
          set({ loading: true, error: null });
          
          // Find the project to get the correct backend ID
          const state = get();
          const project = state.projects.find(p => p.id === projectId);
          if (!project) {
            throw new Error('Project not found in local state');
          }
          
          // Use the backend _id for the API call
          const backendProjectId = project._id || project.id;
          console.log('Using backend project ID:', backendProjectId);
          console.log('Project object:', JSON.stringify(project, null, 2));
          
          const response = await projectsAPI.update(backendProjectId, { title });
          console.log('Update project title response:', response.data);
          
          // The backend returns { message: ..., project: projectData }
          const apiProject = response.data.project || response.data;
          
          // Transform API project to frontend format
          const transformedProject = transformApiProject(apiProject);
          console.log('Transformed updated project:', transformedProject);
          
          set((state) => ({
            projects: state.projects.map(p => 
              p.id === projectId ? transformedProject : p
            ),
            currentProject: state.currentProject?.id === projectId
              ? transformedProject
              : state.currentProject,
            loading: false
          }));
        } catch (error: any) {
          console.error('Update project title error:', error);
          console.error('Error response:', error.response?.data);
          set({ 
            error: error.response?.data?.message || 'Failed to update project', 
            loading: false 
          });
        }
      },

      deleteProject: async (projectId: string) => {
        try {
          set({ loading: true, error: null });
          
          // Find the project to get its _id for the backend call
          const project = get().projects.find(p => p.id === projectId);
          const backendProjectId = project?._id || projectId;
          
          console.log('=== DELETE PROJECT DEBUG ===');
          console.log('Frontend projectId:', projectId);
          console.log('Backend projectId (_id):', backendProjectId);
          console.log('Project object:', project);
          
          await projectsAPI.delete(backendProjectId);
          
          set((state) => ({
            projects: state.projects.filter(p => p.id !== projectId),
            currentProject: state.currentProject?.id === projectId ? null : state.currentProject,
            chapters: state.currentProject?.id === projectId ? [] : state.chapters,
            currentChapter: state.currentProject?.id === projectId ? null : state.currentChapter,
            loading: false
          }));
        } catch (error: any) {
          console.error('Delete project error:', error);
          set({ 
            error: error.response?.data?.message || 'Failed to delete project', 
            loading: false 
          });
        }
      },

      addChapter: async () => {
        const state = get();
        console.log('Adding chapter, current project:', state.currentProject);
        
        if (!state.currentProject) {
          console.error('No current project selected');
          set({ error: 'No project selected. Please select a project first.' });
          return;
        }

        try {
          set({ loading: true, error: null });
          
          const projectId = state.currentProject._id || state.currentProject.id;
          console.log('Creating chapter for project ID:', projectId);
          console.log('Original project._id:', state.currentProject._id);
          console.log('Transformed project.id:', state.currentProject.id);
          console.log('Full currentProject object:', JSON.stringify(state.currentProject, null, 2));
          
          // Check if projectId is valid
          if (!projectId) {
            console.error('ERROR: No valid project ID found!');
            set({ 
              error: 'No valid project ID found. Please try selecting the project again.', 
              loading: false 
            });
            return;
          }
          
          const chapterData = {
            projectId: projectId,
            title: `Chapter ${state.chapters.length + 1}`,
            content: '',
            order: state.chapters.length
          };
          console.log('Chapter data being sent:', chapterData);
          console.log('ProjectId type:', typeof projectId);
          console.log('ProjectId value:', JSON.stringify(projectId));
          
          const response = await chaptersAPI.create(chapterData);
          
          console.log('Chapter created successfully:', response.data);
          // The backend returns { message: ..., chapter: chapterData }
          const apiChapter = response.data.chapter || response.data;
          
          // Transform API chapter to frontend format
          const transformedChapter = transformApiChapter(apiChapter);
          console.log('Transformed chapter:', transformedChapter);
          
          set((state) => ({
            chapters: [...state.chapters, transformedChapter],
            currentChapter: transformedChapter,
            loading: false
          }));
        } catch (error: any) {
          console.error('Add chapter error:', error);
          console.error('Error response:', error.response?.data);
          console.error('Error status:', error.response?.status);
          
          // Fallback mode when backend is not available
          if (error.code === 'ERR_NETWORK' || error.message.includes('Network Error')) {
            console.log('Backend not available, creating chapter locally');
            const fallbackChapter = {
              id: `chapter-${Date.now()}`,
              title: `Chapter ${state.chapters.length + 1}`,
              content: '',
              order: state.chapters.length,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              status: 'draft' as const,
              wordCount: 0,
              estimatedReadTime: 0
            };
            
            set((state) => ({
              chapters: [...state.chapters, fallbackChapter],
              currentChapter: fallbackChapter,
              loading: false,
              error: 'Working offline - backend server not connected'
            }));
            return;
          }
          
          set({ 
            error: error.response?.data?.message || error.message || 'Failed to create chapter', 
            loading: false 
          });
        }
      },

      setCurrentChapter: (chapterId: string) => {
        const chapter = get().chapters.find(c => c.id === chapterId);
        if (chapter) {
          set({ currentChapter: chapter });
        }
      },

      updateChapterContent: async (chapterId: string, content: string, title?: string) => {
        const state = get();
        if (!state.currentProject) return;

        try {
          console.log('=== UPDATE CHAPTER CONTENT DEBUG ===');
          console.log('Updating chapter with ID:', chapterId);
          console.log('Chapter ID type:', typeof chapterId);
          console.log('Current chapter:', state.currentChapter);
          console.log('Update data:', { content: content?.substring(0, 100) + '...', title });
          
          set({ loading: true, error: null });
          const response = await chaptersAPI.update(chapterId, { 
            content, 
            ...(title && { title }) 
          });
          
          console.log('Update response:', response.data);
          // The backend returns { message: ..., chapter: chapterData }
          const apiChapter = response.data.chapter || response.data;
          
          // Transform API chapter to frontend format
          const transformedChapter = transformApiChapter(apiChapter);
          console.log('Transformed updated chapter:', transformedChapter);
          
          set((state) => ({
            chapters: state.chapters.map(c => 
              c.id === chapterId ? transformedChapter : c
            ),
            currentChapter: state.currentChapter?.id === chapterId 
              ? transformedChapter
              : state.currentChapter,
            loading: false
          }));
        } catch (error: any) {
          console.error('Update chapter content error:', error);
          console.error('Error response:', error.response?.data);
          set({ 
            error: error.response?.data?.message || 'Failed to update chapter', 
            loading: false 
          });
        }
      },

      updateChapterTitle: async (chapterId: string, title: string) => {
        const state = get();
        if (!state.currentProject) return;

        try {
          console.log('=== UPDATE CHAPTER TITLE DEBUG ===');
          console.log('Updating chapter title with ID:', chapterId);
          console.log('Chapter ID type:', typeof chapterId);
          console.log('Current chapter:', state.currentChapter);
          console.log('Update data:', { title });
          
          set({ loading: true, error: null });
          const response = await chaptersAPI.update(chapterId, { title });
          
          console.log('Update response:', response.data);
          // The backend returns { message: ..., chapter: chapterData }
          const apiChapter = response.data.chapter || response.data;
          
          // Transform API chapter to frontend format
          const transformedChapter = transformApiChapter(apiChapter);
          console.log('Transformed updated chapter:', transformedChapter);
          
          set((state) => ({
            chapters: state.chapters.map(c => 
              c.id === chapterId ? transformedChapter : c
            ),
            currentChapter: state.currentChapter?.id === chapterId 
              ? transformedChapter
              : state.currentChapter,
            loading: false
          }));
        } catch (error: any) {
          console.error('Update chapter title error:', error);
          console.error('Error response:', error.response?.data);
          set({ 
            error: error.response?.data?.message || 'Failed to update chapter title', 
            loading: false 
          });
        }
      },

      deleteChapter: async (chapterId: string) => {
        try {
          set({ loading: true, error: null });
          await chaptersAPI.delete(chapterId);
          
          set((state) => ({
            chapters: state.chapters.filter(c => c.id !== chapterId),
            currentChapter: state.currentChapter?.id === chapterId ? null : state.currentChapter,
            loading: false
          }));
        } catch (error: any) {
          set({ 
            error: error.response?.data?.message || 'Failed to delete chapter', 
            loading: false 
          });
        }
      },

      reorderChapters: async (fromIndex: number, toIndex: number) => {
        const state = get();
        if (!state.currentProject) return;

        try {
          set({ loading: true, error: null });
          const chapters = [...state.chapters];
          const [movedChapter] = chapters.splice(fromIndex, 1);
          chapters.splice(toIndex, 0, movedChapter);

          const updatedChapters = chapters.map((chapter, index) => ({
            ...chapter,
            order: index
          }));

          // Update all chapters' order in the backend
          await Promise.all(
            updatedChapters.map(chapter => 
              chaptersAPI.update(chapter.id, { order: chapter.order })
            )
          );

          set({
            chapters: updatedChapters,
            loading: false
          });
        } catch (error: any) {
          set({ 
            error: error.response?.data?.message || 'Failed to reorder chapters', 
            loading: false 
          });
        }
      },

      saveProject: async () => {
        const state = get();
        if (!state.currentProject) return;

        try {
          console.log('=== SAVE PROJECT DEBUG ===');
          console.log('Saving project:', state.currentProject.title);
          console.log('Current chapter:', state.currentChapter);
          console.log('Current chapter ID:', state.currentChapter?.id);
          console.log('Current chapter ID type:', typeof state.currentChapter?.id);
          
          set({ loading: true, error: null });
          
          // Save project metadata
          const projectPromise = projectsAPI.update(state.currentProject.id, {
            title: state.currentProject.title,
            description: state.currentProject.description,
            author: state.currentProject.author
          });

          // Save current chapter content if there's a current chapter
          const chapterPromise = state.currentChapter
            ? chaptersAPI.update(state.currentChapter.id, {
                content: state.currentChapter.content,
                title: state.currentChapter.title
              })
            : Promise.resolve();

          // Wait for both to complete
          await Promise.all([projectPromise, chapterPromise]);
          
          console.log('Save project completed successfully');
          set({ loading: false });
        } catch (error: any) {
          console.error('Save project error:', error);
          console.error('Error response:', error.response?.data);
          set({ 
            error: error.response?.data?.message || 'Failed to save project', 
            loading: false 
          });
        }
      },

      exportProject: async (format: 'pdf' | 'epub', options?: { includeImages?: boolean; includeTableOfContents?: boolean; customCss?: string }) => {
        const state = get();
        if (!state.currentProject) return;

        try {
          set({ loading: true, error: null });
          
          // Find the project to get its _id for the backend call
          const project = state.currentProject;
          const backendProjectId = project._id || project.id;
          
          console.log('=== EXPORT PROJECT DEBUG ===');
          console.log('Frontend project:', project);
          console.log('Backend projectId (_id):', backendProjectId);
          console.log('Export format:', format);
          
          // Create export request
          const response = await exportsAPI.create(backendProjectId, format, {
            includeImages: options?.includeImages !== false,
            includeTableOfContents: options?.includeTableOfContents !== false,
            customCss: options?.customCss || undefined
          });
          
          console.log('Export created:', response.data);
          
          // Handle the export response
          const exportData = response.data;
          
          if (exportData.export) {
            const exportInfo = exportData.export;
            
            if (exportInfo.status === 'completed' && exportInfo.downloadUrl) {
              // Export is ready for download
              console.log('Export completed, downloading...', exportInfo);
              
              // Use a more reliable download method - create a temporary link with authentication
              const downloadUrl = `http://localhost:5000${exportInfo.downloadUrl}?auth=dev-token`;
              
              // Method 1: Try direct browser download (most reliable)
              try {
                const link = document.createElement('a');
                link.href = downloadUrl;
                link.download = `${project.title}_${format}.html`;
                link.target = '_blank';
                link.style.display = 'none';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                console.log('Direct download initiated successfully');
              } catch (directError) {
                console.log('Direct download failed, trying fetch method...', directError);
                
                // Method 2: Fallback to fetch if direct download fails
                const downloadResponse = await fetch(downloadUrl, {
                  method: 'GET',
                  headers: {
                    'Authorization': `Bearer dev-token`,
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
                  },
                  credentials: 'include'
                });
                
                if (downloadResponse.ok) {
                  const blob = await downloadResponse.blob();
                  const url = window.URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = `${project.title}_${format}.html`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  window.URL.revokeObjectURL(url);
                  
                  console.log('Fetch download completed successfully');
                } else {
                  const errorText = await downloadResponse.text();
                  console.error('Download response error:', errorText);
                  throw new Error(`Failed to download export file: ${downloadResponse.status} ${downloadResponse.statusText}`);
                }
              }
            } else if (exportInfo.status === 'processing') {
              // Would need to poll for completion in a real implementation
              throw new Error('Export is still processing. Please try again later.');
            } else {
              throw new Error(`Export failed or is in an unknown state: ${exportInfo.status}`);
            }
          } else {
            throw new Error('Invalid export response format');
          }
          
          set({ loading: false });
        } catch (error: any) {
          console.error('Export project error:', error);
          set({ 
            error: error.response?.data?.message || error.message || 'Failed to export project', 
            loading: false 
          });
          throw error; // Re-throw to be handled by the component
        }
      },

      clearError: () => {
        set({ error: null });
      },

      loadProjects: async () => {
        try {
          console.log('Loading projects from API...');
          set({ loading: true, error: null });
          
          const response = await projectsAPI.getAll();
          console.log('API response for projects:', response);
          console.log('Response data:', response.data);
          
          // Handle the correct API response structure
          const apiData = response.data;
          const apiProjects = apiData.projects || [];
          
          console.log('Projects from API:', apiProjects);
          console.log('Projects count:', apiProjects.length);
          console.log('Projects array check:', Array.isArray(apiProjects));
          
          // Transform API projects to frontend format
          const transformedProjects = apiProjects.map(transformApiProject);
          console.log('Transformed projects:', transformedProjects);
          
          set({ 
            projects: transformedProjects,
            loading: false 
          });
        } catch (error: any) {
          console.error('Load projects error:', error);
          console.log('API error details:', error.response?.data);
          
          // Fallback to empty array and show error
          set({ 
            projects: [],
            error: error.response?.data?.message || error.message || 'Failed to load projects',
            loading: false 
          });
        }
      },

      // Collaboration functions
      inviteCollaborator: async (email: string, role: 'editor' | 'viewer' | 'commenter' | 'reviewer') => {
        const state = get();
        if (!state.currentProject) return;

        try {
          console.log('=== INVITE COLLABORATOR DEBUG ===');
          console.log('Inviting collaborator:', email, 'with role:', role);
          console.log('Current project:', state.currentProject.title);
          
          set({ loading: true, error: null });
          
          // Get the backend project ID
          const backendProjectId = state.currentProject._id || state.currentProject.id;
          console.log('Backend project ID:', backendProjectId);
          
          // Invite collaborator via API
          const response = await projectsAPI.addCollaborator(backendProjectId, email, role);
          console.log('Invite collaborator response:', response.data);
          
          // Reload current project to get updated collaborators
          await get().setCurrentProject(state.currentProject.id);
          
          // Trigger notification refresh for the invited user
          window.dispatchEvent(new CustomEvent('refresh-notifications'));
          
          console.log('Collaborator invited successfully');
          set({ loading: false });
        } catch (error: any) {
          console.error('Invite collaborator error:', error);
          set({ 
            error: error.response?.data?.message || error.message || 'Failed to invite collaborator', 
            loading: false 
          });
          throw error;
        }
      },

      updateCollaboratorRole: async (userId: string, role: 'editor' | 'viewer' | 'commenter' | 'reviewer') => {
        const state = get();
        if (!state.currentProject) return;

        try {
          console.log('=== UPDATE COLLABORATOR ROLE DEBUG ===');
          console.log('Updating collaborator role for user:', userId, 'to role:', role);
          console.log('Current project:', state.currentProject.title);
          
          set({ loading: true, error: null });
          
          // Get the backend project ID
          const backendProjectId = state.currentProject._id || state.currentProject.id;
          console.log('Backend project ID:', backendProjectId);
          
          // Update collaborator role via API
          const response = await projectsAPI.updateCollaborator(backendProjectId, userId, role);
          console.log('Update collaborator role response:', response.data);
          
          // Reload current project to get updated collaborators
          await get().setCurrentProject(state.currentProject.id);
          
          console.log('Collaborator role updated successfully');
          set({ loading: false });
        } catch (error: any) {
          console.error('Update collaborator role error:', error);
          set({ 
            error: error.response?.data?.message || error.message || 'Failed to update collaborator role', 
            loading: false 
          });
          throw error;
        }
      },

      removeCollaborator: async (userId: string) => {
        const state = get();
        if (!state.currentProject) return;

        try {
          console.log('=== REMOVE COLLABORATOR DEBUG ===');
          console.log('Removing collaborator:', userId);
          console.log('Current project:', state.currentProject.title);
          
          set({ loading: true, error: null });
          
          // Get the backend project ID
          const backendProjectId = state.currentProject._id || state.currentProject.id;
          console.log('Backend project ID:', backendProjectId);
          
          // Remove collaborator via API
          const response = await projectsAPI.removeCollaborator(backendProjectId, userId);
          console.log('Remove collaborator response:', response.data);
          
          // Reload current project to get updated collaborators
          await get().setCurrentProject(state.currentProject.id);
          
          console.log('Collaborator removed successfully');
          set({ loading: false });
        } catch (error: any) {
          console.error('Remove collaborator error:', error);
          set({ 
            error: error.response?.data?.message || error.message || 'Failed to remove collaborator', 
            loading: false 
          });
          throw error;
        }
      },

      clearAllData: () => {
        console.log('Clearing all ebook store data');
        set({
          projects: [],
          currentProject: null,
          currentChapter: null,
          chapters: [],
          loading: false,
          error: null
        });
      },

      generateCover: async (prompt: string) => {
        const state = get();
        if (!state.currentProject) return null;
        try {
          set({ loading: true, error: null });
          const res = await aiAPI.cover(prompt);
          const imageUrl = res.data?.imageUrl as string | undefined;
          if (imageUrl) {
            const backendProjectId = state.currentProject._id || state.currentProject.id;
            const updateRes = await projectsAPI.update(backendProjectId, { coverImage: imageUrl });
            const updated = transformApiProject(updateRes.data.project || updateRes.data);
            set((s) => ({
              projects: s.projects.map(p => p.id === state.currentProject!.id ? updated : p),
              currentProject: updated,
              loading: false
            }));
            return imageUrl;
          }
          set({ loading: false });
          return null;
        } catch (e: any) {
          set({ error: e.response?.data?.message || 'Failed to generate cover', loading: false });
          return null;
        }
      },

      searchUsers: async (query: string) => {
        try {
          console.log('=== SEARCH USERS DEBUG ===');
          console.log('Searching users with query:', query);
          
          if (!query.trim()) {
            return [];
          }
          
          // Search users via API
          const response = await usersAPI.search(query, 10);
          console.log('Search users response:', response.data);
          
          // The API returns { users: [...] }
          const users = response.data.users || [];
          
          // Transform to simple format
          const transformedUsers = users.map((user: any) => ({
            id: user._id,
            name: user.name,
            email: user.email
          }));
          
          console.log('Transformed users:', transformedUsers);
          return transformedUsers;
        } catch (error: any) {
          console.error('Search users error:', error);
          throw error;
        }
      }
    }),
    {
      name: 'ebook-store',
      version: 1,
      partialize: (state) => ({
        projects: Array.isArray(state.projects) ? state.projects : [],
        currentProject: state.currentProject,
        currentChapter: state.currentChapter,
        chapters: Array.isArray(state.chapters) ? state.chapters : []
      })
    }
  )
);
import React, { useState } from 'react';
import { 
  FolderPlus, 
  FileText, 
  Image, 
  Users, 
  Download, 
  Settings,
  ChevronRight,
  Plus,
  BookOpen,
  Clock,
  Star,
  Edit3,
  Check,
  X,
  Trash2,
  Sparkles,
  Layers
} from 'lucide-react';
import { useEbookStore } from '../store/ebookStore';
import { useAuthStore } from '../store/authStore';
import Button from './Button';
import  Card  from './Card';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  onOpenMediaLibrary: () => void;
  onOpenCollaboration: () => void;
  onOpenExport: () => void;
  onOpenAuth: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onToggle,
  onOpenMediaLibrary,
  onOpenCollaboration,
  onOpenExport,
  onOpenAuth,
}) => {
  const { projects, currentProject, createProject, setCurrentProject, updateProjectTitle, deleteProject, loading, error, clearError, generateCover } = useEbookStore();
  const [showVersions, setShowVersions] = useState(false);
  const { user } = useAuthStore();

  // State for inline editing
  const [editingProject, setEditingProject] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  
  // State for delete confirmation
  const [deletingProject, setDeletingProject] = useState<string | null>(null);

  // Handle async project creation
  const handleCreateProject = async () => {
    try {
      clearError();
      await createProject();
    } catch (error) {
      console.error('Failed to create project:', error);
    }
  };

  // Handle async project selection
  const handleSetCurrentProject = async (projectId: string) => {
    try {
      console.log('=== PROJECT SELECTION DEBUG ===');
      console.log('Sidebar: handleSetCurrentProject called with projectId:', projectId);
      
      // Find the project in the list to see its details
      const project = projects.find(p => p.id === projectId);
      console.log('Sidebar: Found project in list:', project);
      console.log('Sidebar: Project _id:', project?._id);
      console.log('Sidebar: Project id:', project?.id);
      
      clearError();
      await setCurrentProject(projectId);
      
      console.log('Sidebar: setCurrentProject completed successfully');
    } catch (error) {
      console.error('Sidebar: Failed to set current project:', error);
    }
  };

  // Handle title editing
  const handleEditStart = (project: any) => {
    setEditingProject(project.id);
    setEditingTitle(project.title);
    setEditError(null);
  };

  const handleEditSave = async (projectId: string) => {
    const trimmedTitle = editingTitle.trim();
    
    if (!trimmedTitle) {
      setEditError('Project title cannot be empty');
      return;
    }

    // Check for duplicate titles
    const existingProject = projects.find(p => p.id !== projectId && p.title.toLowerCase() === trimmedTitle.toLowerCase());
    if (existingProject) {
      setEditError('A project with this title already exists');
      return;
    }

    try {
      await updateProjectTitle(projectId, trimmedTitle);
      setEditingProject(null);
      setEditingTitle('');
      setEditError(null);
    } catch (error: any) {
      setEditError(error.message || 'Failed to update project title');
    }
  };

  const handleEditCancel = () => {
    setEditingProject(null);
    setEditingTitle('');
    setEditError(null);
  };

  // Handle project deletion
  const handleDeleteStart = (projectId: string) => {
    setDeletingProject(projectId);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingProject) return;
    
    try {
      await deleteProject(deletingProject);
      setDeletingProject(null);
    } catch (error: any) {
      console.error('Failed to delete project:', error);
    }
  };

  const handleDeleteCancel = () => {
    setDeletingProject(null);
  };

  const menuItems = [
    { 
      icon: Image, 
      label: 'Media Library', 
      action: onOpenMediaLibrary,
      disabled: !currentProject
    },
    { 
      icon: Users, 
      label: 'Collaboration', 
      action: onOpenCollaboration,
      disabled: !currentProject
    },
    { 
      icon: Download, 
      label: 'Export', 
      action: onOpenExport,
      disabled: !currentProject
    },
    { 
      icon: Settings, 
      label: 'Settings', 
      action: () => {},
      disabled: false
    },
    { 
      icon: Sparkles, 
      label: 'Generate Cover', 
      action: async () => {
        if (!currentProject) return;
        const prompt = window.prompt('Describe the cover you want (e.g., "A sci-fi galaxy with neon typography")');
        if (!prompt) return;
        await generateCover(prompt);
      },
      disabled: !currentProject
    },
    {
      icon: Layers,
      label: 'Versions',
      action: () => {
        // Emit event for App to open modal via a global custom event
        window.dispatchEvent(new CustomEvent('open-versions'));
      },
      disabled: !currentProject
    },
  ];

  const recentProjects = Array.isArray(projects) ? projects.slice(0, 5) : [];

  if (!isOpen) {
    return (
      <div className="w-16 bg-gray-50 border-r border-gray-200 flex flex-col items-center py-4 space-y-4">
        <button
          onClick={onToggle}
          className="w-10 h-10 bg-white rounded-lg shadow-sm border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
        >
          <ChevronRight size={16} className="text-gray-600" />
        </button>
        
        <Button
          variant="primary"
          size="sm"
          icon={<Plus size={16} />}
          onClick={handleCreateProject}
          disabled={!user || loading}
          className="w-10 h-10 p-0"
          title={!user ? "Sign in to create projects" : "New Project"}
        >
          {""}
        </Button>
        
        {menuItems.map((item, index) => (
          <button
            key={index}
            onClick={item.action}
            disabled={item.disabled}
            className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-white transition-colors disabled:opacity-50"
            title={item.label}
          >
            <item.icon size={18} className="text-gray-600" />
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="w-80 bg-gradient-to-b from-gray-50 to-white border-r border-gray-200 flex flex-col h-full">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Projects</h2>
          <button
            onClick={onToggle}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronRight size={16} className="text-gray-600 rotate-180" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}
        
        {user ? (
          <Button
            variant="primary"
            size="md"
            icon={<FolderPlus size={18} />}
            onClick={handleCreateProject}
            loading={loading}
            className="w-full"
          >
            New Project
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="md"
            onClick={onOpenAuth}
            className="w-full"
          >
            Sign in to create projects
          </Button>
        )}
      </div>

      {/* Projects List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {user && Array.isArray(projects) && projects.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-3 flex items-center">
              <Clock size={14} className="mr-2" />
              Recent Projects
            </h3>
            <div className="space-y-2">
              {recentProjects.map((project) => (
                <Card
                  key={project.id}
                  padding="sm"
                  hover
                  className={`cursor-pointer transition-all group ${
                    currentProject?.id === project.id 
                      ? 'ring-2 ring-blue-500 bg-blue-50' 
                      : 'hover:bg-gray-50'
                  }`}
                  onClick={() => handleSetCurrentProject(project.id)}
                >
                  <div className="flex items-start space-x-3">
                    <div className="p-2 bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg">
                      {project.coverImage ? (
                        <img src={project.coverImage} alt="Cover" className="w-8 h-8 object-cover rounded" />
                      ) : (
                        <BookOpen size={16} className="text-blue-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-medium text-gray-900 truncate flex-1">
                          {editingProject === project.id ? (
                            <div className="flex items-center space-x-2">
                              <input
                                type="text"
                                value={editingTitle}
                                onChange={(e) => setEditingTitle(e.target.value)}
                                onBlur={() => handleEditSave(project.id)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    handleEditSave(project.id);
                                  } else if (e.key === 'Escape') {
                                    handleEditCancel();
                                  }
                                }}
                                className="w-full px-1 py-0.5 border border-gray-300 rounded-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                                autoFocus
                              />
                              {editError && (
                                <X size={12} className="text-red-500" />
                              )}
                            </div>
                          ) : (
                            <span
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditStart(project);
                              }}
                              className="cursor-pointer hover:text-blue-600 transition-colors"
                            >
                              {project.title}
                            </span>
                          )}
                        </h4>
                        
                        {editingProject !== project.id && (
                          <div className="flex items-center space-x-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditStart(project);
                              }}
                              className="p-1 hover:bg-gray-200 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                              title="Edit project title"
                            >
                              <Edit3 size={12} className="text-gray-400" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteStart(project.id);
                              }}
                              className="p-1 hover:bg-red-100 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                              title="Delete project"
                            >
                              <Trash2 size={12} className="text-red-400 hover:text-red-600" />
                            </button>
                          </div>
                        )}
                      </div>
                      
                      {/* Error display for editing */}
                      {editingProject === project.id && editError && (
                        <div className="mt-1 text-xs text-red-600">
                          {editError}
                        </div>
                      )}
                      
                      <p className="text-xs text-gray-500 truncate">
                        {project.statistics?.chapterCount || 0} chapters
                      </p>
                      <div className="flex items-center mt-1">
                        <div className="flex items-center text-xs text-gray-400">
                          <Clock size={12} className="mr-1" />
                          {project.updatedAt ? new Date(project.updatedAt).toLocaleDateString() : 'Just created'}
                        </div>
                      </div>
                    </div>
                    {project.id === currentProject?.id && (
                      <div className="p-1">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {user && (!Array.isArray(projects) || projects.length === 0) && (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen size={24} className="text-gray-400" />
            </div>
            <h3 className="text-sm font-medium text-gray-900 mb-2">No projects yet</h3>
            <p className="text-xs text-gray-500 mb-4">Create your first e-book project to get started</p>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <h3 className="text-sm font-medium text-gray-500 mb-3">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-2">
          {menuItems.map((item, index) => (
            <button
              key={index}
              onClick={item.action}
              disabled={item.disabled}
              className="flex flex-col items-center p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <item.icon size={18} className="text-gray-600 mb-1" />
              <span className="text-xs text-gray-600">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
      
      {/* Delete Confirmation Dialog */}
      {deletingProject && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-red-100 rounded-lg">
                <Trash2 size={20} className="text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900">Delete Project</h3>
                <p className="text-sm text-gray-500">This action cannot be undone</p>
              </div>
            </div>
            
            <p className="text-sm text-gray-700 mb-6">
              Are you sure you want to delete this project? This will permanently remove the project and all its chapters.
            </p>
            
            <div className="flex justify-end space-x-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleDeleteCancel}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleDeleteConfirm}
                loading={loading}
                className="bg-red-600 hover:bg-red-700 border-red-600"
              >
                Delete Project
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
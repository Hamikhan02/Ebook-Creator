import React, { useState, useEffect } from 'react';
import { X, Users, UserPlus, Crown, Eye, Edit3, MessageSquare, Search, Trash2, AlertCircle, Clock, FileText, Plus, MessageCircle } from 'lucide-react';
import { useEbookStore } from '../store/ebookStore';
import { projectsAPI } from '../services/api';
import { Collaborator } from '../types/ebook';
import { ProjectChat } from './ProjectChat';

interface CollaborationPanelProps {
  onClose: () => void;
}

// Mock activity data - in a real app, this would come from the backend
const mockActivityData = [
    {
      id: 1,
    user: { name: 'Sarah Johnson', avatar: 'SJ' },
    action: 'edited',
    target: 'Chapter 3: The Journey Begins',
    timestamp: '2 hours ago',
    type: 'chapter_edit'
    },
    {
      id: 2,
    user: { name: 'Alex Chen', avatar: 'AC' },
    action: 'commented on',
    target: 'Chapter 1: Introduction',
    timestamp: '4 hours ago',
    type: 'comment'
    },
    {
      id: 3,
    user: { name: 'Sarah Johnson', avatar: 'SJ' },
    action: 'added',
    target: 'Chapter 4: New Discoveries',
    timestamp: '1 day ago',
    type: 'chapter_add'
  },
  {
    id: 4,
    user: { name: 'Alex Chen', avatar: 'AC' },
    action: 'joined the project',
    target: '',
    timestamp: '2 days ago',
    type: 'join'
  }
];

export const CollaborationPanel: React.FC<CollaborationPanelProps> = ({ onClose }) => {
  const { 
    currentProject, 
    loading, 
    error, 
    clearError,
    inviteCollaborator, 
    updateCollaboratorRole, 
    removeCollaborator, 
    searchUsers 
  } = useEbookStore();

  const [inviteEmail, setInviteEmail] = useState('');
  const [selectedRole, setSelectedRole] = useState<'editor' | 'viewer' | 'commenter' | 'reviewer'>('editor');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ id: string; name: string; email: string }>>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [activeTab, setActiveTab] = useState<'collaborators' | 'activity' | 'chat'>('collaborators');
  const [activities, setActivities] = useState<any[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(false);

  // Get collaborators from current project
  const collaborators: Collaborator[] = currentProject?.collaborators || [];
  useEffect(() => {
    const loadActivity = async () => {
      if (!currentProject || activeTab !== 'activity') return;
      try {
        setLoadingActivity(true);
        const res = await projectsAPI.getActivity(currentProject._id || currentProject.id, 1, 50);
        setActivities(res.data?.activities || []);
      } catch (e) {
        console.error('Load activity failed', e);
      } finally {
        setLoadingActivity(false);
      }
    };
    loadActivity();
  }, [activeTab, currentProject]);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        clearError();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error, clearError]);

  const handleSearchUsers = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    try {
      setIsSearching(true);
      const results = await searchUsers(query);
      setSearchResults(results);
      setShowSearchResults(true);
    } catch (error) {
      console.error('Error searching users:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleInvite = async (email?: string) => {
    const emailToInvite = email || inviteEmail;
    if (!emailToInvite.trim()) return;

    try {
      await inviteCollaborator(emailToInvite, selectedRole);
      setInviteEmail('');
      setSearchQuery('');
      setSearchResults([]);
      setShowSearchResults(false);
    } catch (error) {
      console.error('Error inviting collaborator:', error);
    }
  };

  const handleRoleChange = async (userId: string, newRole: 'editor' | 'viewer' | 'commenter' | 'reviewer') => {
    try {
      await updateCollaboratorRole(userId, newRole);
    } catch (error) {
      console.error('Error updating collaborator role:', error);
    }
  };

  const handleRemoveCollaborator = async (userId: string) => {
    if (window.confirm('Are you sure you want to remove this collaborator?')) {
      try {
        await removeCollaborator(userId);
      } catch (error) {
        console.error('Error removing collaborator:', error);
      }
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'owner': return <Crown className="text-yellow-500" size={14} />;
      case 'editor': return <Edit3 className="text-blue-500" size={14} />;
      case 'viewer': return <Eye className="text-gray-500" size={14} />;
      case 'commenter': return <MessageSquare className="text-green-500" size={14} />;
      default: return <Eye className="text-gray-500" size={14} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'accepted': return 'bg-green-500';
      case 'pending': return 'bg-yellow-500';
      case 'declined': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'chapter_edit': return <Edit3 className="text-blue-500" size={16} />;
      case 'chapter_add': return <Plus className="text-green-500" size={16} />;
      case 'comment': return <MessageSquare className="text-purple-500" size={16} />;
      case 'join': return <Users className="text-blue-500" size={16} />;
      default: return <FileText className="text-gray-500" size={16} />;
    }
  };

  if (!currentProject) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl p-6 w-full max-w-md">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-800">Collaboration</h2>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
              <X size={20} />
            </button>
          </div>
          <p className="text-gray-600">Please select a project first to manage collaborators.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-full max-w-2xl h-3/4 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <Users className="text-blue-600" size={24} />
            <div>
            <h2 className="text-xl font-bold text-gray-800">Collaboration</h2>
              <p className="text-sm text-gray-600">{currentProject.title}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mx-6 mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center space-x-2">
              <AlertCircle size={16} className="text-red-500" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('collaborators')}
            className={`flex-1 py-3 px-4 text-center font-medium transition-colors ${
              activeTab === 'collaborators' 
                ? 'text-blue-600 border-b-2 border-blue-600' 
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <Users size={16} />
              <span>Collaborators ({collaborators.length})</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            className={`flex-1 py-3 px-4 text-center font-medium transition-colors ${
              activeTab === 'activity' 
                ? 'text-blue-600 border-b-2 border-blue-600' 
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <Clock size={16} />
              <span>Activity</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex-1 py-3 px-4 text-center font-medium transition-colors ${
              activeTab === 'chat' 
                ? 'text-blue-600 border-b-2 border-blue-600' 
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <MessageCircle size={16} />
              <span>Chat</span>
            </div>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {activeTab === 'collaborators' ? (
            <div className="flex flex-col h-full">
        {/* Invite Section */}
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Invite Collaborators</h3>
          
          <div className="space-y-4">
                  <div className="relative">
            <div className="flex space-x-2">
                      <div className="flex-1 relative">
              <input
                type="email"
                          placeholder="Enter email address or search users"
                          value={searchQuery || inviteEmail}
                          onChange={(e) => {
                            const value = e.target.value;
                            setSearchQuery(value);
                            setInviteEmail(value);
                            if (value) {
                              handleSearchUsers(value);
                            } else {
                              setShowSearchResults(false);
                            }
                          }}
                          className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
                        <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
                        {isSearching && (
                          <div className="absolute right-3 top-2.5">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                          </div>
                        )}
                      </div>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as any)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="viewer">Viewer</option>
                <option value="editor">Editor</option>
                        <option value="commenter">Commenter</option>
                        <option value="reviewer">Reviewer</option>
              </select>
              <button
                        onClick={() => handleInvite()}
                        disabled={loading || !inviteEmail.trim()}
                        className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                <UserPlus size={16} />
                <span>Invite</span>
              </button>
                    </div>

                    {/* Search Results */}
                    {showSearchResults && searchResults.length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-10 max-h-60 overflow-y-auto">
                        {searchResults.map((user) => (
                          <button
                            key={user.id}
                            onClick={() => handleInvite(user.email)}
                            className="w-full p-3 text-left hover:bg-gray-50 flex items-center justify-between"
                          >
                            <div>
                              <p className="font-medium text-gray-800">{user.name}</p>
                              <p className="text-sm text-gray-600">{user.email}</p>
                            </div>
                            <UserPlus size={16} className="text-blue-600" />
                          </button>
                        ))}
                      </div>
                    )}
            </div>
            
            <div className="text-sm text-gray-600">
                    <p><strong>Viewer:</strong> Can view and comment on the project</p>
                    <p><strong>Editor:</strong> Can edit content and manage chapters</p>
                    <p><strong>Commenter:</strong> Can view and add comments</p>
            </div>
          </div>
        </div>

        {/* Collaborators List */}
        <div className="flex-1 p-6 overflow-y-auto">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Current Collaborators</h3>
          
                {collaborators.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="mx-auto text-gray-400 mb-4" size={48} />
                    <p className="text-gray-600">No collaborators yet. Invite someone to start collaborating!</p>
                  </div>
                ) : (
          <div className="space-y-3">
            {collaborators.map((collaborator) => (
              <div key={collaborator.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                              <span className="text-white font-medium">
                                {collaborator.avatar || 
                                 (collaborator.user?.name || collaborator.name || 'U').charAt(0).toUpperCase()}
                              </span>
                    </div>
                            <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-white ${getStatusColor(collaborator.status)}`}></div>
                  </div>
                  
                  <div>
                            <p className="font-medium text-gray-800">
                              {collaborator.user?.name || collaborator.name || 'Unknown User'}
                            </p>
                            <p className="text-sm text-gray-500">
                              {collaborator.user?.email || collaborator.email || 'No email'}
                            </p>
                            <p className="text-xs text-gray-400 capitalize">{collaborator.status}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                          {collaborator.role === 'owner' ? (
                  <div className="flex items-center space-x-1 px-2 py-1 bg-white rounded-full">
                              {getRoleIcon(collaborator.role)}
                    <span className="text-sm capitalize">{collaborator.role}</span>
                            </div>
                          ) : (
                            <select
                              value={collaborator.role}
                              onChange={(e) => handleRoleChange(collaborator.user?._id || collaborator.id, e.target.value as any)}
                              disabled={loading}
                              className="text-sm px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="viewer">Viewer</option>
                              <option value="editor">Editor</option>
                              <option value="commenter">Commenter</option>
                            </select>
                          )}
                          
                          {collaborator.role !== 'owner' && (
                            <button
                              onClick={() => handleRemoveCollaborator(collaborator.user?._id || collaborator.id)}
                              disabled={loading}
                              className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                              title="Remove collaborator"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : activeTab === 'activity' ? (
            /* Activity Feed */
            <div className="flex-1 p-6 overflow-y-auto">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Recent Activity</h3>
              {loadingActivity ? (
                <div className="text-center py-8 text-gray-500">Loading...</div>
              ) : activities.length === 0 ? (
                <div className="text-center py-8">
                  <Clock className="mx-auto text-gray-400 mb-4" size={48} />
                  <p className="text-gray-600">No recent activity to show.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activities.map((activity) => (
                    <div key={activity._id} className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                          <span className="text-white text-sm font-medium">
                            {activity.actor?.name?.slice(0,1) || 'A'}
                          </span>
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          {getActivityIcon(activity.type)}
                          <p className="text-sm text-gray-900">
                            <span className="font-medium">{activity.actor?.name || 'User'}</span>
                            <span className="ml-1">{activity.message}</span>
                          </p>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{new Date(activity.createdAt).toLocaleString?.()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Project Chat */
            <div className="flex-1 flex flex-col">
              <ProjectChat 
                projectId={currentProject._id || currentProject.id}
                projectTitle={currentProject.title}
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              {activeTab === 'collaborators' 
                ? `${collaborators.length} collaborator${collaborators.length !== 1 ? 's' : ''}`
                : activeTab === 'activity'
                ? `${activities.length} recent activities`
                : 'Real-time project chat'
              }
            </p>
            <div className="flex space-x-2">
              <button
                onClick={onClose}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Close
            </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
import React, { useEffect, useState } from 'react';
import { Menu, Save, Users, Download, User, BookOpen, Settings, Bell, Sparkles, Check, X as XIcon } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useEbookStore } from '../store/ebookStore';
import Button from './Button';
 
import { notificationsAPI } from '../services/api';

interface HeaderProps {
  onToggleSidebar: () => void;
  onOpenAuth: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar, onOpenAuth }) => {
  const { user, logout } = useAuthStore();
  const { currentProject, saveProject, loading, loadProjects } = useEbookStore();
  const [notifs, setNotifs] = useState<any[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const loadNotifs = async () => {
    try {
      const res = await notificationsAPI.list(1, 10, true);
      setNotifs(res.data?.notifications || []);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  };

  // Load notifications on mount and when user changes
  useEffect(() => { 
    if (user) {
      loadNotifs(); 
    } else {
      setNotifs([]);
    }
  }, [user]);

  // Periodic refresh of notifications every 30 seconds
  useEffect(() => {
    if (!user) return;
    
    const interval = setInterval(loadNotifs, 30000);
    return () => clearInterval(interval);
  }, [user]);

  // Listen for custom events to refresh notifications
  useEffect(() => {
    const handleRefreshNotifications = () => {
      if (user) loadNotifs();
    };

    window.addEventListener('refresh-notifications', handleRefreshNotifications);
    return () => window.removeEventListener('refresh-notifications', handleRefreshNotifications);
  }, [user]);
  const [dyslexic, setDyslexic] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (dyslexic) {
      root.classList.add('dyslexic-mode');
    } else {
      root.classList.remove('dyslexic-mode');
    }
  }, [dyslexic]);

  return (
    <header className="header px-4 py-3 flex items-center justify-between sticky top-0 z-50">
      <div className="flex items-center space-x-4">
        <button
          onClick={onToggleSidebar}
          className="p-2 hover:bg-gray-100 rounded-lg transition-all duration-200 hover:scale-105 hover:shadow-md"
        >
          <Menu size={20} className="text-gray-600" />
        </button>
        
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-gradient-to-br from-blue-500 via-purple-600 to-indigo-700 rounded-xl shadow-lg animate-float">
            <BookOpen className="text-white" size={20} />
        </div>
          <div>
            <h1 className="text-xl font-bold text-gradient flex items-center gap-2">
              E-Book Maker
              <Sparkles size={16} className="text-yellow-500 animate-pulse" />
            </h1>
        {currentProject && (
              <p className="text-sm text-gray-500 hidden md:block font-medium">{currentProject.title}</p>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center space-x-3">
        <label className="hidden md:flex items-center space-x-2 text-sm text-gray-700 mr-2">
          <input type="checkbox" checked={dyslexic} onChange={(e) => setDyslexic(e.target.checked)} />
          <span>Dyslexic Mode</span>
        </label>
        <Button
          variant="primary"
          size="sm"
          loading={loading}
          icon={<Save size={16} />}
          onClick={saveProject}
          disabled={!currentProject}
        >
          <span className="hidden sm:inline">Save</span>
        </Button>
        
        <Button
          variant="secondary"
          size="sm"
          icon={<Users size={16} />}
          disabled={!currentProject}
        >
          <span className="hidden sm:inline">Collaborate</span>
        </Button>
        
        <Button
          variant="secondary"
          size="sm"
          icon={<Download size={16} />}
          disabled={!currentProject}
        >
          <span className="hidden sm:inline">Export</span>
        </Button>
        
        <div className="w-px h-6 bg-gray-300 mx-2"></div>
        
        {user ? (
          <div className="flex items-center space-x-3">
            <div className="relative">
              <button onClick={() => setNotifOpen(v => !v)} className="p-2 hover:bg-gray-100 rounded-lg transition-all duration-200 hover:scale-105 relative group">
                <Bell size={18} className="text-gray-600 group-hover:text-blue-600" />
                {notifs.length > 0 && <div className="absolute top-1 right-1 w-2 h-2 bg-gradient-to-r from-red-500 to-pink-500 rounded-full animate-pulse shadow-lg"></div>}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 modal-content py-2">
                  <div className="px-3 py-2 text-sm font-semibold text-gray-700">Notifications</div>
                  {notifs.length === 0 ? (
                    <div className="px-3 py-8 text-center">
                      <Bell className="mx-auto text-gray-300 mb-2" size={32} />
                      <div className="text-sm text-gray-500">No new notifications</div>
                      <div className="text-xs text-gray-400 mt-1">You're all caught up!</div>
                    </div>
                  ) : (
                    <div className="max-h-96 overflow-y-auto">
                      {notifs.map(n => (
                        <div key={n._id} className="px-3 py-3 text-sm border-t border-gray-100 flex items-start justify-between hover:bg-gray-50">
                          <div className="pr-3 flex-1">
                            <div className="text-gray-800 font-medium mb-1">{n.message}</div>
                            {n.meta?.inviter && (
                              <div className="text-xs text-gray-500 mb-1">
                                From: {n.meta.inviter.name}
                              </div>
                            )}
                            <div className="text-xs text-gray-400">{new Date(n.createdAt).toLocaleString?.()}</div>
                          </div>
                          {n.type === 'invite' ? (
                            <div className="flex gap-1 flex-shrink-0">
                              <button 
                                onClick={async () => { 
                                  try {
                                    await notificationsAPI.acceptInvite(n._id); 
                                    await notificationsAPI.markRead(n._id); 
                                    await loadProjects(); 
                                    loadNotifs();
                                    setNotifOpen(false);
                                  } catch (error) {
                                    console.error('Error accepting invite:', error);
                                  }
                                }} 
                                className="p-1 text-green-600 hover:text-green-700 hover:bg-green-50 rounded" 
                                title="Accept invitation"
                              >
                                <Check size={14} />
                              </button>
                              <button 
                                onClick={async () => { 
                                  try {
                                    await notificationsAPI.declineInvite(n._id); 
                                    await notificationsAPI.markRead(n._id); 
                                    loadNotifs(); 
                                  } catch (error) {
                                    console.error('Error declining invite:', error);
                                  }
                                }} 
                                className="p-1 text-red-600 hover:text-red-700 hover:bg-red-50 rounded" 
                                title="Decline invitation"
                              >
                                <XIcon size={14} />
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={async () => { 
                                try {
                                  await notificationsAPI.markRead(n._id); 
                                  loadNotifs(); 
                                } catch (error) {
                                  console.error('Error marking as read:', error);
                                }
                              }} 
                              className="p-1 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded text-xs" 
                              title="Mark as read"
                            >
                              ✓
                            </button>
                          )}
                        </div>
                      ))}
                      <div className="px-3 py-2 border-t border-gray-100">
                        <button 
                          onClick={loadNotifs}
                          className="w-full text-xs text-blue-600 hover:text-blue-700 py-2"
                        >
                          Refresh notifications
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
            
            <div className="relative group">
              <button className="flex items-center space-x-3 p-2 hover:bg-gray-100 rounded-lg transition-all duration-200 hover:scale-105">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 via-purple-600 to-indigo-700 rounded-full flex items-center justify-center shadow-lg ring-2 ring-white">
                  <span className="text-white text-sm font-semibold">{user.name.charAt(0).toUpperCase()}</span>
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-sm font-semibold text-gray-900">{user.name}</p>
                  <p className="text-xs text-gray-500 capitalize font-medium">
                    {user.subscription?.plan || 'free'}
                    {user.subscription?.plan === 'pro' && <span className="text-yellow-500 ml-1">✨</span>}
                  </p>
                </div>
              </button>
              
              {/* Dropdown menu */}
              <div className="absolute right-0 mt-2 w-48 modal-content py-1 invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all duration-200 transform scale-95 group-hover:scale-100">
                <button className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2 transition-all duration-200">
                  <Settings size={16} />
                  <span>Settings</span>
                </button>
                <hr className="my-1 border-gray-200" />
                <button 
                  onClick={logout}
                  className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center space-x-2 transition-all duration-200"
                >
                  <User size={16} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            icon={<User size={16} />}
            onClick={onOpenAuth}
          >
            Sign In
          </Button>
        )}
      </div>
    </header>
  );
};
import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Editor } from './components/Editor';
import { ChapterNavigation } from './components/ChapterNavigation';
import { MediaLibrary } from './components/MediaLibrary';
import { CollaborationPanel } from './components/CollaborationPanel';
import { ExportModal } from './components/ExportModal';
import { VersionsModal } from './components/VersionsModal';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useEbookStore } from './store/ebookStore';
import { useAuthStore } from './store/authStore';

function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMediaLibraryOpen, setIsMediaLibraryOpen] = useState(false);
  const [isCollaborationOpen, setIsCollaborationOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isVersionsOpen, setIsVersionsOpen] = useState(false);
  
  const { currentChapter, chapters, loadProjects } = useEbookStore();
  const { user, initializeAuth, isAuthenticated } = useAuthStore();

  // Initialize app on mount
  useEffect(() => {
    const initialize = async () => {
      try {
        await initializeAuth();
      } catch (error) {
        console.error('Failed to initialize auth:', error);
      }
    };
    
    const handleAuthLogout = () => {
      // Handle forced logout from API interceptor
      useAuthStore.getState().logout();
    };
    
    initialize();
    
    // Set up event listeners
    const open = () => setIsVersionsOpen(true);
    window.addEventListener('open-versions', open as any);
    window.addEventListener('auth-logout', handleAuthLogout);
    
    return () => {
      window.removeEventListener('open-versions', open as any);
      window.removeEventListener('auth-logout', handleAuthLogout);
    };
  }, []); // Remove initializeAuth dependency to prevent loops

  // Load projects when authenticated
  useEffect(() => {
    const loadData = async () => {
      if (isAuthenticated) {
        try {
          console.log('Loading projects for authenticated user...');
          await loadProjects();
        } catch (error) {
          console.error('Failed to load projects:', error);
        }
      }
    };
    loadData();
  }, [isAuthenticated, loadProjects]);

  return (
    <ErrorBoundary>
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
        <ErrorBoundary>
      <Sidebar 
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        onOpenMediaLibrary={() => setIsMediaLibraryOpen(true)}
        onOpenCollaboration={() => setIsCollaborationOpen(true)}
        onOpenExport={() => setIsExportModalOpen(true)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
      />
        </ErrorBoundary>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
          <ErrorBoundary>
        <Header 
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onOpenAuth={() => setIsAuthModalOpen(true)}
        />
          </ErrorBoundary>

        {/* Content Area */}
        <div className="flex-1 flex">
          {/* Chapter Navigation */}
            <ErrorBoundary>
          <ChapterNavigation 
            chapters={isAuthenticated ? chapters : []}
            currentChapter={isAuthenticated ? currentChapter : null}
            isCollapsed={!isSidebarOpen}
          />
            </ErrorBoundary>

          {/* Editor */}
          <div className="flex-1 flex flex-col">
              <ErrorBoundary>
            {isAuthenticated ? (
              <Editor />
            ) : (
              <div className="flex-1 flex items-center justify-center bg-gray-100">
                <div className="text-center">
                  <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
                    </svg>
                  </div>
                  <h2 className="text-xl font-semibold text-gray-600 mb-2">Editor Locked</h2>
                  <p className="text-gray-500 mb-4">Please sign in to access the editor</p>
                  <button 
                    onClick={() => setIsAuthModalOpen(true)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Sign In
                  </button>
                </div>
              </div>
            )}
              </ErrorBoundary>
          </div>
        </div>
      </div>

      {/* Modals and Panels */}
      {isMediaLibraryOpen && (
          <ErrorBoundary>
        <MediaLibrary onClose={() => setIsMediaLibraryOpen(false)} />
          </ErrorBoundary>
      )}
      
      {isCollaborationOpen && (
          <ErrorBoundary>
        <CollaborationPanel onClose={() => setIsCollaborationOpen(false)} />
          </ErrorBoundary>
      )}
      
      {isExportModalOpen && (
          <ErrorBoundary>
        <ExportModal onClose={() => setIsExportModalOpen(false)} />
          </ErrorBoundary>
      )}
      {isVersionsOpen && (
          <ErrorBoundary>
        <VersionsModal onClose={() => setIsVersionsOpen(false)} />
          </ErrorBoundary>
      )}
      
      {isAuthModalOpen && (
          <ErrorBoundary>
        <AuthModal onClose={() => setIsAuthModalOpen(false)} />
          </ErrorBoundary>
      )}
    </div>
    </ErrorBoundary>
  );
}

export default App;
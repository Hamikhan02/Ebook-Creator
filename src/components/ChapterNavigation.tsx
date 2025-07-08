import React, { useState } from 'react';
import {
  FileText,
  Plus,
  MoreVertical,
  Edit3,
  Trash2,
  Move,
  Eye,
  Clock,
  CheckCircle,
  AlertCircle,
  Check,
  X
} from 'lucide-react';
import { Chapter } from '../types/ebook';
import { useEbookStore } from '../store/ebookStore';
import  Button  from './Button';
import  Card  from './Card';

interface ChapterNavigationProps {
  chapters: Chapter[];
  currentChapter: Chapter | null;
  isCollapsed: boolean;
}

export const ChapterNavigation: React.FC<ChapterNavigationProps> = ({
  chapters,
  currentChapter,
  isCollapsed,
}) => {
  const { addChapter, setCurrentChapter, deleteChapter, updateChapterTitle, loading, currentProject, error } = useEbookStore();
  
  // State for inline editing
  const [editingChapter, setEditingChapter] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  // Handle add chapter with better error handling
  const handleAddChapter = async () => {
    console.log('=== ADD CHAPTER DEBUG ===');
    console.log('ChapterNavigation: handleAddChapter called');
    console.log('ChapterNavigation: currentProject:', currentProject);
    console.log('ChapterNavigation: currentProject._id:', currentProject?._id);
    console.log('ChapterNavigation: currentProject.id:', currentProject?.id);
    console.log('ChapterNavigation: chapters.length:', chapters.length);
    
    if (!currentProject) {
      console.error('ChapterNavigation: No current project selected');
      alert('Please select a project first to add chapters.');
      return;
    }
    
    try {
      console.log('ChapterNavigation: Calling addChapter()...');
      await addChapter();
      console.log('ChapterNavigation: addChapter() completed successfully');
    } catch (error) {
      console.error('ChapterNavigation: Failed to add chapter:', error);
    }
  };

  // Handle title editing
  const handleEditStart = (chapter: Chapter) => {
    setEditingChapter(chapter.id);
    setEditingTitle(chapter.title);
    setEditError(null);
  };

  const handleEditSave = async (chapterId: string) => {
    const trimmedTitle = editingTitle.trim();
    
    if (!trimmedTitle) {
      setEditError('Chapter title cannot be empty');
      return;
    }

    // Check for duplicate titles
    const existingChapter = chapters.find(c => c.id !== chapterId && c.title.toLowerCase() === trimmedTitle.toLowerCase());
    if (existingChapter) {
      setEditError('A chapter with this title already exists');
      return;
    }

    try {
      await updateChapterTitle(chapterId, trimmedTitle);
      setEditingChapter(null);
      setEditingTitle('');
      setEditError(null);
    } catch (error: any) {
      setEditError(error.message || 'Failed to update chapter title');
    }
  };

  const handleEditCancel = () => {
    setEditingChapter(null);
    setEditingTitle('');
    setEditError(null);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'published':
        return <CheckCircle size={14} className="text-green-500" />;
      case 'review':
        return <AlertCircle size={14} className="text-yellow-500" />;
      default:
        return <Edit3 size={14} className="text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'published':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'review':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-600 border-gray-200';
    }
  };

  if (isCollapsed) {
    return (
      <div className="w-16 bg-white border-r border-gray-200 flex flex-col py-4">
        <div className="flex flex-col items-center space-y-3">
          <Button
            variant="ghost"
            size="sm"
            icon={<Plus size={16} />}
            onClick={handleAddChapter}
            disabled={!currentProject || loading}
            className="w-10 h-10 p-0"
            title={!currentProject ? "Select a project first" : "Add Chapter"}
          >
            {""}
          </Button>
          {chapters.slice(0, 5).map((chapter, index) => (
            <button
              key={chapter.id}
              onClick={() => setCurrentChapter(chapter.id)}
              className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-medium transition-colors ${
                currentChapter?.id === chapter.id
                  ? 'bg-blue-100 text-blue-700 border border-blue-200'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              title={chapter.title}
            >
              {index + 1}
            </button>
          ))}
          {chapters.length > 5 && (
            <div className="w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center">
              <MoreVertical size={16} className="text-gray-400" />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col h-full">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Chapters</h2>
          <span className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded-full">
            {chapters.length}
          </span>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {!currentProject ? (
          <div className="text-center py-4">
            <p className="text-sm text-gray-500 mb-2">No project selected</p>
            <p className="text-xs text-gray-400">Select a project from the sidebar to start adding chapters</p>
          </div>
        ) : (
          <Button
            variant="primary"
            size="md"
            icon={<Plus size={18} />}
            onClick={handleAddChapter}
            loading={loading}
            className="w-full"
          >
            Add Chapter
          </Button>
        )}
      </div>

      {/* Chapters List */}
      <div className="flex-1 overflow-y-auto p-4">
        {chapters.length > 0 ? (
          <div className="space-y-3">
            {chapters
              .sort((a, b) => a.order - b.order)
              .map((chapter, index) => (
                <Card
                  key={chapter.id}
                  padding="sm"
                  hover
                  className={`cursor-pointer transition-all ${
                    currentChapter?.id === chapter.id
                      ? 'ring-2 ring-blue-500 bg-blue-50'
                      : 'hover:bg-gray-50'
                  }`}
                  onClick={() => setCurrentChapter(chapter.id)}
                >
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-medium ${
                        currentChapter?.id === chapter.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-600'
                      }`}>
                        {index + 1}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="text-sm font-medium text-gray-900 truncate">
                          {editingChapter === chapter.id ? (
                            <div className="flex items-center space-x-2">
                              <input
                                type="text"
                                value={editingTitle}
                                onChange={(e) => setEditingTitle(e.target.value)}
                                onBlur={() => handleEditSave(chapter.id)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    handleEditSave(chapter.id);
                                  } else if (e.key === 'Escape') {
                                    handleEditCancel();
                                  }
                                }}
                                className="w-full px-1 py-0.5 border border-gray-300 rounded-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                              {editError && (
                                <X size={12} className="text-red-500 ml-1" />
                              )}
                            </div>
                          ) : (
                            <span
                              onClick={() => handleEditStart(chapter)}
                              className="inline-flex items-center cursor-pointer"
                            >
                              {chapter.title}
                            </span>
                          )}
                        </h3>
                        <div className="relative group">
                          <button className="p-1 hover:bg-gray-200 rounded transition-colors">
                            <MoreVertical size={14} className="text-gray-400" />
                          </button>

                          {/* Dropdown menu */}
                          <div className="absolute right-0 top-6 w-32 bg-white rounded-lg shadow-lg border border-gray-200 py-1 invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all duration-200 z-10">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditStart(chapter);
                              }}
                              className="w-full text-left px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100 flex items-center space-x-2"
                            >
                              <Edit3 size={12} />
                              <span>Edit Title</span>
                            </button>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm('Are you sure you want to delete this chapter?')) {
                                  deleteChapter(chapter.id);
                                }
                              }}
                              className="w-full text-left px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 flex items-center space-x-2"
                            >
                              <Trash2 size={12} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Error display for editing */}
                      {editingChapter === chapter.id && editError && (
                        <div className="mt-1 text-xs text-red-600">
                          {editError}
                        </div>
                      )}

                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center space-x-2">
                          <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(chapter.status || 'draft')}`}>
                            {getStatusIcon(chapter.status || 'draft')}
                            <span className="ml-1 capitalize">{chapter.status || 'draft'}</span>
                          </div>
                          
                          <div className="text-xs text-gray-500">
                            {chapter.wordCount || 0} words
                          </div>
                        </div>

                        <div className="text-xs text-gray-400">
                          {chapter.updatedAt ? new Date(chapter.updatedAt).toLocaleDateString() : 'Never'}
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <FileText size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 mb-2">No chapters yet</p>
            <p className="text-sm text-gray-400">
              {currentProject 
                ? "Click 'Add Chapter' to create your first chapter"
                : "Select a project to start adding chapters"
              }
            </p>
          </div>
        )}
      </div>

      {/* Chapter Stats */}
      {chapters.length > 0 && (
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-lg font-semibold text-gray-900">
                {chapters.reduce((sum, ch) => sum + (ch.wordCount || 0), 0)}
              </div>
              <div className="text-xs text-gray-500">Total Words</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-gray-900">
                {chapters.reduce((sum, ch) => sum + (ch.estimatedReadTime || 0), 0)}
              </div>
              <div className="text-xs text-gray-500">Read Time (min)</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-gray-900">
                {chapters.filter(ch => ch.status === 'published').length}
              </div>
              <div className="text-xs text-gray-500">Published</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
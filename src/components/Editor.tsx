import React, { useState, useEffect, useCallback } from 'react';
import { Eye, FileText, Save, Clock } from 'lucide-react';
import { useEbookStore } from '../store/ebookStore';
import Button from './Button';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

// Custom toolbar configuration
const toolbarOptions = [
  [{ 'header': [1, 2, 3, false] }],
  ['bold', 'italic', 'underline', 'strike'],
  [{ 'list': 'ordered'}, { 'list': 'bullet' }],
  ['blockquote', 'code-block'],
  [{ 'align': [] }],
  ['link', 'image'],
  ['clean'] // remove formatting button
];

const modules = {
  toolbar: toolbarOptions,
  clipboard: {
    matchVisual: false
  }
};

const formats = [
  'header',
  'bold', 'italic', 'underline', 'strike',
  'list', 'bullet',
  'blockquote', 'code-block',
  'align',
  'link', 'image'
];

export const Editor: React.FC = () => {
  const { currentChapter, updateChapterContent, loading } = useEbookStore();
  const [content, setContent] = useState(currentChapter?.content || '');
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveTimeout, setSaveTimeout] = useState<NodeJS.Timeout | null>(null);

  // Update content when chapter changes
  useEffect(() => {
    if (currentChapter) {
      setContent(currentChapter.content || '');
      setHasUnsavedChanges(false);
    }
  }, [currentChapter]);

  // Debounced save function
  const debouncedSave = useCallback(
    (chapterId: string, newContent: string) => {
      if (saveTimeout) {
        clearTimeout(saveTimeout);
      }

      const timeout = setTimeout(async () => {
        try {
          await updateChapterContent(chapterId, newContent);
          setHasUnsavedChanges(false);
        } catch (error) {
          console.error('Failed to save chapter:', error);
        }
      }, 1000); // Save after 1 second of inactivity

      setSaveTimeout(timeout);
    },
    [updateChapterContent, saveTimeout]
  );

  // Handle content changes
  const handleContentChange = (value: string) => {
    setContent(value);
    setHasUnsavedChanges(true);
    
    if (currentChapter) {
      debouncedSave(currentChapter.id, value);
    }
  };

  // Manual save function
  const handleManualSave = async () => {
    if (currentChapter && hasUnsavedChanges) {
      try {
        await updateChapterContent(currentChapter.id, content);
        setHasUnsavedChanges(false);
      } catch (error) {
        console.error('Failed to save chapter:', error);
      }
    }
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeout) {
        clearTimeout(saveTimeout);
      }
    };
  }, [saveTimeout]);

  const getSaveStatus = () => {
    if (loading) return { text: 'Saving...', icon: <Clock size={14} className="animate-spin" /> };
    if (hasUnsavedChanges) return { text: 'Unsaved changes', icon: <Clock size={14} /> };
    return { text: 'Saved', icon: <Save size={14} /> };
  };

  const saveStatus = getSaveStatus();

  return (
    <div className="flex flex-col h-full bg-white rounded-lg border border-gray-200 overflow-hidden">
      {/* Toolbar */}
      <div className="flex justify-between items-center px-4 py-3 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center space-x-2">
          <FileText size={20} className="text-gray-500" />
          <span className="text-sm font-medium text-gray-700">
            {currentChapter?.title || 'New Chapter'}
          </span>
        </div>
        
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1 text-xs text-gray-500">
            {saveStatus.icon}
            <span>{saveStatus.text}</span>
          </div>
          
          <Button
            variant="secondary"
            size="sm"
            onClick={handleManualSave}
            disabled={!hasUnsavedChanges || loading}
            className="min-w-[70px]"
          >
            <Save size={14} />
            Save
          </Button>
          
          <Button
            variant={isPreviewMode ? "secondary" : "primary"}
            size="sm"
            onClick={() => setIsPreviewMode(!isPreviewMode)}
            className="min-w-[80px]"
          >
            <Eye size={16} />
            {isPreviewMode ? 'Edit' : 'Preview'}
          </Button>
        </div>
      </div>

      {/* Editor Content */}
      <div className="flex-1 overflow-hidden">
        {isPreviewMode ? (
          <div className="h-full overflow-y-auto p-6 prose prose-lg max-w-none">
            <div dangerouslySetInnerHTML={{ __html: content }} />
          </div>
        ) : (
          <div className="h-full">
            <ReactQuill
              value={content}
              onChange={handleContentChange}
              modules={modules}
              formats={formats}
              theme="snow"
              className="h-full"
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column'
              }}
            />
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="px-4 py-2 border-t border-gray-200 bg-gray-50">
        <div className="flex justify-between items-center text-sm text-gray-500">
          <span>
            {content.replace(/<[^>]*>/g, '').length} characters
          </span>
          <span>
            {content.replace(/<[^>]*>/g, '').split(/\s+/).filter(word => word.length > 0).length} words
          </span>
        </div>
      </div>
    </div>
  );
};
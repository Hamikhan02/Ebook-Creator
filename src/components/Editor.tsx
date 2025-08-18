import React, { useState, useEffect, useCallback } from 'react';
import { Eye, FileText, Save, Clock, Sparkles, History, RotateCcw } from 'lucide-react';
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
  const [aiBusy, setAiBusy] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [aiEdits, setAiEdits] = useState<string | null>(null);
  const [ttsSpeaking, setTtsSpeaking] = useState(false);
  const [ttsLang, setTtsLang] = useState('en-US');
  const [showHistory, setShowHistory] = useState(false);
  const [revisions, setRevisions] = useState<any[]>([]);
  const [restoring, setRestoring] = useState<string | null>(null);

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
  const openHistory = async () => {
    if (!currentChapter) return;
    try {
      setShowHistory(true);
      // Fetch full chapter including revisions
      const res = await fetch(`http://localhost:5000/api/chapters/${currentChapter.id}`, {
        headers: { 'Authorization': 'Bearer dev-token' }
      });
      const data = await res.json();
      setRevisions(data?.chapter?.revisions || []);
    } catch (e) {
      console.error('Load history failed', e);
    }
  };

  const restoreRevision = async (revisionId: string) => {
    if (!currentChapter) return;
    try {
      setRestoring(revisionId);
      await fetch(`http://localhost:5000/api/chapters/${currentChapter.id}/revisions/${revisionId}/restore`, {
        method: 'PUT',
        headers: { 'Authorization': 'Bearer dev-token' }
      });
      setRestoring(null);
      setShowHistory(false);
    } catch (e) {
      console.error('Restore failed', e);
      setRestoring(null);
    }
  };

  const summarizeChapter = async () => {
    if (!currentChapter) return;
    try {
      setAiBusy(true);
      setAiSuggestion(null);
      const plain = content.replace(/<[^>]*>/g, ' ').trim();
      const response = await fetch('http://localhost:5000/api/ai/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer dev-token' },
        body: JSON.stringify({ text: plain })
      });
      const data = await response.json();
      if (data?.summary) {
        setAiSuggestion(data.summary);
      }
    } catch (e) {
      console.error('AI summarize failed', e);
    } finally {
      setAiBusy(false);
    }
  };

  const suggestEdits = async () => {
    if (!currentChapter) return;
    try {
      setAiBusy(true);
      setAiEdits(null);
      const plain = content.replace(/<[^>]*>/g, ' ').trim();
      const response = await fetch('http://localhost:5000/api/ai/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer dev-token' },
        body: JSON.stringify({ text: plain, goals: 'clarity, tone consistency, grammar' })
      });
      const data = await response.json();
      if (Array.isArray(data?.suggestions)) {
        setAiEdits(data.suggestions.join('\n'));
      } else if (typeof data?.suggestions === 'string') {
        setAiEdits(data.suggestions);
      }
    } catch (e) {
      console.error('AI suggestions failed', e);
    } finally {
      setAiBusy(false);
    }
  };

  const speakText = () => {
    try {
      const utterance = new SpeechSynthesisUtterance();
      utterance.text = content.replace(/<[^>]*>/g, ' ').trim();
      utterance.lang = ttsLang;
      utterance.onend = () => setTtsSpeaking(false);
      setTtsSpeaking(true);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.error('TTS failed', e);
    }
  };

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
          <Button
            variant="secondary"
            size="sm"
            onClick={openHistory}
            disabled={!currentChapter}
            className="min-w-[90px]"
          >
            <History size={14} />
            History
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={summarizeChapter}
            disabled={aiBusy || !content}
            className="min-w-[110px]"
          >
            <Sparkles size={14} />
            {aiBusy ? 'Summarizing...' : 'AI Summarize'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={suggestEdits}
            disabled={aiBusy || !content}
            className="min-w-[120px]"
          >
            <Sparkles size={14} />
            {aiBusy ? 'Working...' : 'AI Suggestions'}
          </Button>
          <select
            value={ttsLang}
            onChange={(e) => setTtsLang(e.target.value)}
            className="px-2 py-1 border border-gray-300 rounded text-xs"
            title="TTS Language"
          >
            <option value="en-US">English (US)</option>
            <option value="en-GB">English (UK)</option>
            <option value="es-ES">Spanish</option>
            <option value="fr-FR">French</option>
            <option value="de-DE">German</option>
            <option value="hi-IN">Hindi</option>
          </select>
          <Button
            variant="secondary"
            size="sm"
            onClick={speakText}
            disabled={!content}
            className="min-w-[90px]"
          >
            {ttsSpeaking ? 'Speaking...' : 'Listen'}
          </Button>
        </div>
      </div>

      {/* Editor Content */}
      <div className="flex-1 flex flex-col min-h-0">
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
        {(aiSuggestion || aiEdits) && (
          <div className="p-4 border-t border-gray-200 bg-gray-50 text-sm overflow-y-auto max-h-48">
            {aiSuggestion && (
              <div className="mb-3">
                <div className="font-medium text-gray-700 mb-1">AI Summary</div>
                <div className="text-gray-600 whitespace-pre-wrap">{aiSuggestion}</div>
              </div>
            )}
            {aiEdits && (
              <div>
                <div className="font-medium text-gray-700 mb-1">AI Suggestions</div>
                <div className="text-gray-600 whitespace-pre-wrap">{aiEdits}</div>
              </div>
            )}
          </div>
        )}
      </div>
      {showHistory && (
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-lg max-h-[70vh] overflow-hidden">
            <div className="px-4 py-3 border-b flex items-center justify-between">
              <div className="flex items-center gap-2 text-gray-800 font-medium"><History size={16} /> Revision History</div>
              <button onClick={() => setShowHistory(false)} className="text-sm text-gray-500 hover:text-gray-700">Close</button>
            </div>
            <div className="p-4 overflow-y-auto" style={{ maxHeight: '60vh' }}>
              {revisions.length === 0 ? (
                <div className="text-sm text-gray-500">No revisions yet.</div>
              ) : (
                <div className="space-y-3">
                  {revisions.slice().reverse().map((rev: any) => (
                    <div key={rev.id} className="p-3 border rounded-md">
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-gray-700">{new Date(rev.createdAt || rev._id?.toString()?.substring(0,8)).toLocaleString?.() || ''}</div>
                        <button
                          disabled={restoring === rev.id}
                          onClick={() => restoreRevision(rev.id)}
                          className="text-blue-600 hover:text-blue-700 text-sm inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <RotateCcw size={14} /> {restoring === rev.id ? 'Restoring...' : 'Restore'}
                        </button>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">changes: +{rev.changes?.added || 0} / -{rev.changes?.removed || 0}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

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
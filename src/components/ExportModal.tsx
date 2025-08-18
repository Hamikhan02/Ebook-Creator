import React, { useState, useEffect } from 'react';
import { X, Download, FileText, Book, Settings, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { useEbookStore } from '../store/ebookStore';

interface ExportModalProps {
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ onClose }) => {
  const { currentProject, exportProject, loading, error, clearError } = useEbookStore();
  
  const [format, setFormat] = useState<'pdf' | 'epub'>('pdf');
  const [includeImages, setIncludeImages] = useState(true);
  const [includeTableOfContents, setIncludeTableOfContents] = useState(true);
  const [customCss, setCustomCss] = useState<string>('');
  const [exportStatus, setExportStatus] = useState<'idle' | 'exporting' | 'completed' | 'failed'>('idle');
  const [exportProgress, setExportProgress] = useState(0);

  const handleExport = async () => {
    if (!currentProject) {
      alert('Please select a project first');
      return;
    }

    try {
      clearError();
      setExportStatus('exporting');
      setExportProgress(0);
    
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setExportProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      await exportProject(format, {
        includeImages,
        includeTableOfContents,
        customCss: customCss.trim() || undefined
      });
      
      clearInterval(progressInterval);
      setExportProgress(100);
      setExportStatus('completed');
      
      // Auto-close after success
    setTimeout(() => {
      onClose();
      }, 2000);
    } catch (error) {
      setExportStatus('failed');
      setExportProgress(0);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <Download className="text-blue-600" size={24} />
            <h2 className="text-xl font-bold text-gray-800">Export E-Book</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Project Info */}
          {currentProject && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-medium text-gray-900">{currentProject.title}</h3>
              <p className="text-sm text-gray-600 mt-1">
                {currentProject.statistics?.chapterCount || 0} chapters
              </p>
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center space-x-2">
                <AlertCircle size={16} className="text-red-500" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          )}

          {/* Progress Bar */}
          {exportStatus === 'exporting' && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <Clock size={16} className="text-blue-500" />
                <p className="text-sm text-blue-700">Exporting your project...</p>
              </div>
              <div className="w-full bg-blue-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${exportProgress}%` }}
                ></div>
              </div>
              <p className="text-xs text-blue-600 mt-1">{exportProgress}% complete</p>
            </div>
          )}

          {/* Format Selection */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-3">Export Format</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setFormat('pdf')}
                className={`p-4 border rounded-lg flex flex-col items-center space-y-2 transition-colors ${
                  format === 'pdf' 
                    ? 'border-blue-500 bg-blue-50 text-blue-700' 
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <FileText size={32} />
                <span className="font-medium">PDF</span>
                <span className="text-sm text-gray-500">Print-ready format</span>
              </button>
              
              <button
                onClick={() => setFormat('epub')}
                className={`p-4 border rounded-lg flex flex-col items-center space-y-2 transition-colors ${
                  format === 'epub' 
                    ? 'border-blue-500 bg-blue-50 text-blue-700' 
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <Book size={32} />
                <span className="font-medium">EPUB</span>
                <span className="text-sm text-gray-500">E-reader format</span>
              </button>
            </div>
          </div>

          {/* Export Options */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-3">Export Options</h3>
            <div className="space-y-3">
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={includeImages}
                  onChange={(e) => setIncludeImages(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <span className="text-gray-700">Include images and media</span>
              </label>
              
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={includeTableOfContents}
                  onChange={(e) => setIncludeTableOfContents(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <span className="text-gray-700">Include table of contents</span>
              </label>
            </div>
          </div>

          {/* Advanced Settings */}
          <div>
            <div className="flex items-center space-x-2 text-gray-800 mb-2">
              <Settings size={16} />
              <span className="font-semibold">Advanced Settings</span>
            </div>
            <label className="block text-sm text-gray-700 mb-1">Custom CSS (applies to export)</label>
            <textarea
              value={customCss}
              onChange={(e) => setCustomCss(e.target.value)}
              placeholder={"/* Example:\n.chapter-title { color: #1f2937; }\nbody { font-family: Georgia; } */"}
              className="w-full h-28 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-xs"
            />
            <p className="text-xs text-gray-500 mt-1">Users can design their own eBook export style.</p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            
            <button
              onClick={handleExport}
              disabled={exportStatus === 'exporting' || loading}
              className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {exportStatus === 'exporting' ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Exporting... {exportProgress}%</span>
                </>
              ) : exportStatus === 'completed' ? (
                <>
                  <CheckCircle size={16} />
                  <span>Export Complete!</span>
                </>
              ) : exportStatus === 'failed' ? (
                <>
                  <AlertCircle size={16} />
                  <span>Export Failed</span>
                </>
              ) : (
                <>
                  <Download size={16} />
                  <span>Export {format.toUpperCase()}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
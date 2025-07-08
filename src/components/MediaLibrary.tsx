import React, { useState } from 'react';
import { X, Upload, Search, Image, Video, File, Trash2 } from 'lucide-react';

interface MediaLibraryProps {
  onClose: () => void;
}

export const MediaLibrary: React.FC<MediaLibraryProps> = ({ onClose }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'images' | 'videos' | 'files'>('all');

  const mediaItems = [
    {
      id: 1,
      name: 'cover-image.jpg',
      type: 'image',
      url: 'https://images.pexels.com/photos/1029141/pexels-photo-1029141.jpeg?auto=compress&cs=tinysrgb&w=300',
      size: '2.4 MB',
      uploadDate: '2 hours ago'
    },
    {
      id: 2,
      name: 'chapter-header.jpg',
      type: 'image',
      url: 'https://images.pexels.com/photos/1181673/pexels-photo-1181673.jpeg?auto=compress&cs=tinysrgb&w=300',
      size: '1.8 MB',
      uploadDate: '1 day ago'
    },
    {
      id: 3,
      name: 'intro-video.mp4',
      type: 'video',
      url: 'https://images.pexels.com/photos/1181673/pexels-photo-1181673.jpeg?auto=compress&cs=tinysrgb&w=300',
      size: '15.2 MB',
      uploadDate: '3 days ago'
    }
  ];

  const tabs = [
    { id: 'all', label: 'All', icon: File },
    { id: 'images', label: 'Images', icon: Image },
    { id: 'videos', label: 'Videos', icon: Video },
    { id: 'files', label: 'Files', icon: File }
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-full max-w-4xl h-3/4 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <Image className="text-blue-600" size={24} />
            <h2 className="text-xl font-bold text-gray-800">Media Library</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Toolbar */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <tab.icon size={16} />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
            
            <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              <Upload size={16} />
              <span>Upload Media</span>
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search media..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Media Grid */}
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {mediaItems.map((item) => (
              <div key={item.id} className="group relative bg-gray-50 rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                <div className="aspect-square bg-gray-200 flex items-center justify-center">
                  {item.type === 'image' ? (
                    <img 
                      src={item.url} 
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : item.type === 'video' ? (
                    <div className="w-full h-full bg-gray-300 flex items-center justify-center">
                      <Video className="text-gray-500" size={32} />
                    </div>
                  ) : (
                    <File className="text-gray-500" size={32} />
                  )}
                </div>
                
                <div className="p-3">
                  <h4 className="font-medium text-gray-800 truncate">{item.name}</h4>
                  <p className="text-sm text-gray-500">{item.size}</p>
                  <p className="text-xs text-gray-400">{item.uploadDate}</p>
                </div>
                
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="p-1 bg-white rounded-full shadow-md hover:bg-red-50 transition-colors">
                    <Trash2 className="text-red-600" size={14} />
                  </button>
                </div>
              </div>
            ))}
            
            {/* Upload Zone */}
            <div className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center hover:border-blue-400 transition-colors cursor-pointer">
              <Upload className="text-gray-400 mb-2" size={32} />
              <p className="text-gray-600 text-sm font-medium">Upload</p>
              <p className="text-gray-400 text-xs">Click or drag</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
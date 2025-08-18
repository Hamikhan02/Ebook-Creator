import React, { useEffect, useState } from 'react';
import { X, Upload, Search, Image, Video, File, Trash2, Sparkles } from 'lucide-react';
import { useEbookStore } from '../store/ebookStore';
import api, { mediaAPI, aiAPI } from '../services/api';

interface MediaLibraryProps {
  onClose: () => void;
}

export const MediaLibrary: React.FC<MediaLibraryProps> = ({ onClose }) => {
  const { currentProject } = useEbookStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'images' | 'videos' | 'files'>('all');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!currentProject) return;
    try {
      setLoading(true);
      const res = await mediaAPI.getByProject(currentProject._id || currentProject.id);
      setItems(res.data?.media || []);
    } catch (e) {
      console.error('Load media failed', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [currentProject]);

  const tabs = [
    { id: 'all', label: 'All', icon: File },
    { id: 'images', label: 'Images', icon: Image },
    { id: 'videos', label: 'Videos', icon: Video },
    { id: 'files', label: 'Files', icon: File }
  ];

  const filtered = items.filter((m) => {
    const matchesType = activeTab === 'all' ? true : (activeTab === 'images' ? m.type === 'image' : activeTab === 'videos' ? m.type === 'video' : m.type === 'document');
    const matchesSearch = !searchTerm || m.originalName?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesType && matchesSearch;
  });

  const generateAlt = async (media: any) => {
    try {
      const resp = await aiAPI.altText({ filename: media.originalName, description: media.description });
      const altText = resp.data?.altText;
      if (altText) {
        await mediaAPI.update(media._id, { altText });
        setItems((prev) => prev.map((i) => i._id === media._id ? { ...i, altText } : i));
      }
    } catch (e) {
      console.error('Alt text generation failed', e);
    }
  };

  const serverOrigin = (api.defaults.baseURL || '').replace(/\/?api\/?$/, '');
  const toAbsoluteUrl = (u: string) => {
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    return `${serverOrigin}${u.startsWith('/') ? u : `/${u}`}`;
  };

  const uploadRef = React.useRef<HTMLInputElement | null>(null);
  const onUploadClick = () => uploadRef.current?.click();
  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentProject) return;
    try {
      setLoading(true);
      await mediaAPI.upload(currentProject._id || currentProject.id, file);
      await load();
    } catch (err) {
      console.error('Upload failed', err);
    } finally {
      setLoading(false);
      if (uploadRef.current) uploadRef.current.value = '';
    }
  };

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
            
            <button onClick={onUploadClick} className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              <Upload size={16} />
              <span>Upload Media</span>
            </button>
            <input ref={uploadRef} type="file" className="hidden" onChange={onFileChange} />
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
            {loading ? (
              <div className="col-span-full text-center text-gray-500">Loading...</div>
            ) : filtered.length === 0 ? (
              <div className="col-span-full text-center text-gray-500">No media found.</div>
            ) : (
              filtered.map((item) => (
                <div key={item._id} className="group relative bg-gray-50 rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                  <div className="aspect-square bg-gray-200 flex items-center justify-center">
                    {item.type === 'image' ? (
                      <img 
                        src={toAbsoluteUrl(item.url)} 
                        alt={item.originalName}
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
                    <h4 className="font-medium text-gray-800 truncate">{item.originalName}</h4>
                    <p className="text-sm text-gray-500">{Math.round((item.size || 0)/1024)} KB</p>
                    <p className="text-xs text-gray-400">{new Date(item.createdAt).toLocaleString?.() || ''}</p>
                    {item.type === 'image' && (
                      <div className="mt-2 text-xs text-gray-600">
                        <div className="flex items-center justify-between">
                          <span className="truncate">Alt text: {item.altText || <em className="text-gray-400">none</em>}</span>
                          <button onClick={() => generateAlt(item)} className="text-blue-600 hover:text-blue-700 inline-flex items-center gap-1">
                            <Sparkles size={12} /> Generate
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="p-1 bg-white rounded-full shadow-md hover:bg-red-50 transition-colors">
                      <Trash2 className="text-red-600" size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}

            {/* Upload Zone */}
            <button onClick={onUploadClick} className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center hover:border-blue-400 transition-colors cursor-pointer">
              <Upload className="text-gray-400 mb-2" size={32} />
              <p className="text-gray-600 text-sm font-medium">Upload</p>
              <p className="text-gray-400 text-xs">Click or drag</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
import React, { useEffect, useState } from 'react';
import { X, Layers, UploadCloud, ToggleLeft, ToggleRight } from 'lucide-react';
import { versionsAPI } from '../services/api';
import { useEbookStore } from '../store/ebookStore';

interface VersionsModalProps { onClose: () => void }

export const VersionsModal: React.FC<VersionsModalProps> = ({ onClose }) => {
  const { currentProject } = useEbookStore();
  const [versions, setVersions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [tag, setTag] = useState('');
  const [changelog, setChangelog] = useState('');

  const load = async () => {
    if (!currentProject) return;
    setLoading(true);
    try {
      const res = await versionsAPI.list(currentProject._id || currentProject.id);
      setVersions(res.data?.versions || []);
    } catch (e) {
      console.error('List versions failed', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const createVersion = async () => {
    if (!currentProject || !tag.trim()) return;
    setLoading(true);
    try {
      await versionsAPI.create(currentProject._id || currentProject.id, tag.trim(), tag.trim(), changelog);
      setTag('');
      setChangelog('');
      await load();
    } catch (e) {
      console.error('Create version failed', e);
    } finally {
      setLoading(false);
    }
  };

  const togglePublish = async (v: any) => {
    if (!currentProject) return;
    const published = v.status !== 'published';
    try {
      await versionsAPI.publish(currentProject._id || currentProject.id, v.versionTag, published);
      await load();
    } catch (e) {
      console.error('Publish toggle failed', e);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-full max-w-xl">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2 text-gray-800 font-semibold"><Layers size={18} /> Versions</div>
          <button onClick={onClose}><X size={18} /></button>
        </div>

        <div className="p-4 space-y-4">
          <div className="border rounded-lg p-3">
            <div className="text-sm font-medium mb-2">Create Version</div>
            <div className="flex gap-2">
              <input value={tag} onChange={e => setTag(e.target.value)} placeholder="e.g. 1.0.0" className="flex-1 border rounded px-2 py-1 text-sm" />
              <button onClick={createVersion} disabled={loading || !tag.trim()} className="px-3 py-1 bg-blue-600 text-white rounded text-sm inline-flex items-center gap-1">
                <UploadCloud size={14} /> Create
              </button>
            </div>
            <textarea value={changelog} onChange={e => setChangelog(e.target.value)} placeholder="Changelog (optional)" className="mt-2 w-full border rounded px-2 py-1 text-sm" />
          </div>

          <div>
            <div className="text-sm font-medium mb-2">Existing Versions</div>
            {loading ? (
              <div className="text-gray-500 text-sm">Loading...</div>
            ) : versions.length === 0 ? (
              <div className="text-gray-500 text-sm">No versions yet.</div>
            ) : (
              <div className="space-y-2">
                {versions.map(v => (
                  <div key={v._id} className="border rounded p-3 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium">{v.versionTag} <span className="ml-2 text-xs px-2 py-0.5 rounded bg-gray-100">{v.status}</span></div>
                      <div className="text-xs text-gray-500">{new Date(v.createdAt).toLocaleString?.()}</div>
                    </div>
                    <button onClick={() => togglePublish(v)} className="text-sm inline-flex items-center gap-2 text-blue-600 hover:text-blue-700">
                      {v.status === 'published' ? (<><ToggleRight size={16} /> Unpublish</>) : (<><ToggleLeft size={16} /> Publish</>)}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};



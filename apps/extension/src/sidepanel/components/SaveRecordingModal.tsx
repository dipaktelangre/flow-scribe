import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../background/db';
import { CloseIcon, CheckIcon } from './icons';

interface SaveRecordingModalProps {
  onClose: () => void;
  onSave: (name: string, suiteId?: string) => void;
}

export default function SaveRecordingModal({ onClose, onSave }: SaveRecordingModalProps) {
  const [name, setName] = useState('');
  const [suiteId, setSuiteId] = useState<string>('');
  const [newSuiteName, setNewSuiteName] = useState('');
  const [isCreatingSuite, setIsCreatingSuite] = useState(false);

  const suites = useLiveQuery(() => db.suites.toArray()) || [];

  const handleSave = async () => {
    if (!name.trim()) return;

    let finalSuiteId = suiteId;
    if (isCreatingSuite && newSuiteName.trim()) {
      const id = crypto.randomUUID();
      await db.suites.put({
        id,
        name: newSuiteName.trim(),
        tags: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      finalSuiteId = id;
    }

    onSave(name.trim(), finalSuiteId || undefined);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col">
        <header className="p-4 border-b border-slate-800/60 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-200">Save Recording</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Save to history or a test suite</p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full hover:bg-slate-800 flex items-center justify-center text-slate-400 cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </header>

        <div className="p-4 space-y-4">
          <div>
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
              Recording Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Login Flow Success"
              className="w-full bg-slate-950/60 border border-slate-800/60 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50"
            />
          </div>

          <div>
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
              Test Suite (Optional)
            </label>
            {isCreatingSuite ? (
              <div className="space-y-2">
                <input
                  type="text"
                  value={newSuiteName}
                  onChange={(e) => setNewSuiteName(e.target.value)}
                  placeholder="New suite name..."
                  className="w-full bg-slate-950/60 border border-slate-800/60 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50"
                />
                <button
                  onClick={() => setIsCreatingSuite(false)}
                  className="text-[10px] text-indigo-400 hover:text-indigo-300"
                >
                  Cancel creating new suite
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <select
                  value={suiteId}
                  onChange={(e) => setSuiteId(e.target.value)}
                  className="w-full bg-slate-950/60 border border-slate-800/60 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500/50"
                >
                  <option value="">-- No Suite --</option>
                  {suites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setIsCreatingSuite(true)}
                  className="text-[10px] text-indigo-400 hover:text-indigo-300"
                >
                  + Create new suite
                </button>
              </div>
            )}
          </div>
        </div>

        <footer className="p-4 border-t border-slate-800/60 flex space-x-3">
          <button
            onClick={handleSave}
            disabled={!name.trim()}
            className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-bold rounded-xl text-white shadow shadow-indigo-600/20 cursor-pointer border border-indigo-500/30 flex items-center justify-center space-x-1.5"
          >
            <CheckIcon size={14} />
            <span>Save</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-bold rounded-xl text-slate-300 cursor-pointer border border-slate-750"
          >
            Cancel
          </button>
        </footer>
      </div>
    </div>
  );
}

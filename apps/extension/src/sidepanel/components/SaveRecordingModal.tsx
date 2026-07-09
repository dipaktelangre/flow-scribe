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
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3.5">
      <div className="w-full max-w-[280px] bg-slate-900 border border-slate-800/80 rounded-xl shadow-2xl flex flex-col animate-slide-up">
        {/* Header */}
        <header className="px-3.5 py-2.5 border-b border-slate-800/60 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-200">Save Recording</h3>
            <p className="text-[9px] text-slate-500">Save to history or a test suite</p>
          </div>
          <button
            onClick={onClose}
            title="Close"
            className="icon-btn text-slate-400 hover:text-red-400"
          >
            <CloseIcon size={12} />
          </button>
        </header>

        {/* Form Body */}
        <div className="p-3.5 space-y-3">
          <div>
            <label className="text-[8px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
              Recording Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Login Flow Success"
              className="w-full bg-slate-950/60 border border-slate-850 rounded-lg px-2.5 py-1.5 text-[10px] text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50"
            />
          </div>

          <div>
            <label className="text-[8px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
              Test Suite (Optional)
            </label>
            {isCreatingSuite ? (
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={newSuiteName}
                  onChange={(e) => setNewSuiteName(e.target.value)}
                  placeholder="New suite name..."
                  className="w-full bg-slate-950/60 border border-slate-850 rounded-lg px-2.5 py-1.5 text-[10px] text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50"
                />
                <button
                  onClick={() => setIsCreatingSuite(false)}
                  className="text-[9px] text-indigo-400 hover:text-indigo-300"
                >
                  Cancel new suite
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <select
                  value={suiteId}
                  onChange={(e) => setSuiteId(e.target.value)}
                  className="w-full bg-slate-950/60 border border-slate-850 rounded-lg px-2 py-1.5 text-[10px] text-slate-300 focus:outline-none focus:border-indigo-500/50"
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
                  className="text-[9px] text-indigo-400 hover:text-indigo-300"
                >
                  + Create new suite
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <footer className="px-3.5 py-2.5 border-t border-slate-800/60 flex space-x-2 bg-slate-900/40">
          <button
            onClick={handleSave}
            disabled={!name.trim()}
            className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-[10px] font-bold rounded-lg text-white shadow shadow-indigo-600/10 cursor-pointer border border-indigo-500/20 flex items-center justify-center space-x-1"
          >
            <CheckIcon size={10} />
            <span>Save</span>
          </button>
          <button
            onClick={onClose}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-[10px] font-bold rounded-lg text-slate-400 border border-slate-750"
          >
            Cancel
          </button>
        </footer>
      </div>
    </div>
  );
}

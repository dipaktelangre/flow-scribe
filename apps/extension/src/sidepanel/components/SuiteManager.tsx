import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../background/db';
import { DeleteIcon, NavigateIcon, CheckIcon } from './icons';

interface SuiteManagerProps {
  onLoadRecording: (workflowId: string) => void;
  onClose: () => void;
}

export default function SuiteManager({ onLoadRecording, onClose }: SuiteManagerProps) {
  const suites = useLiveQuery(() => db.suites.toArray()) || [];
  const recordings = useLiveQuery(() => db.recordings.toArray()) || [];

  const [expandedSuiteId, setExpandedSuiteId] = useState<string | null>(null);

  const handleDeleteRecording = async (workflowId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this recording?')) {
      await db.recordings.delete(workflowId);
    }
  };

  const handleDeleteSuite = async (suiteId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this suite? All associated recordings will also be deleted.')) {
      await db.recordings.where('suiteId').equals(suiteId).delete();
      await db.suites.delete(suiteId);
    }
  };

  const unassignedRecordings = recordings.filter((r) => !r.suiteId);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-950">
      <header className="p-4 border-b border-slate-800/80 bg-slate-900/40 sticky top-0 z-10 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-slate-200">Recording History</h2>
          <p className="text-[10px] text-slate-500">Manage saved workflows and suites</p>
        </div>
        <button
          onClick={onClose}
          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-[10px] font-bold rounded-lg text-white shadow"
        >
          Back to Studio
        </button>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Suites */}
        {suites.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Test Suites</h3>
            <div className="space-y-2">
              {suites.map((suite) => {
                const suiteRecordings = recordings.filter((r) => r.suiteId === suite.id);
                const isExpanded = expandedSuiteId === suite.id;

                return (
                  <div key={suite.id} className="border border-slate-800 rounded-xl bg-slate-900/50 overflow-hidden">
                    <div
                      className="p-3 flex items-center justify-between cursor-pointer hover:bg-slate-800/50"
                      onClick={() => setExpandedSuiteId(isExpanded ? null : suite.id)}
                    >
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-slate-200">{suite.name}</span>
                        <span className="text-[9px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400">
                          {suiteRecordings.length}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={(e) => handleDeleteSuite(suite.id, e)}
                          className="w-6 h-6 rounded flex items-center justify-center text-slate-500 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                          title="Delete Suite"
                        >
                          <DeleteIcon size={12} />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-slate-800 p-2 space-y-1 bg-slate-950/30">
                        {suiteRecordings.length === 0 ? (
                          <p className="text-[10px] text-slate-500 text-center py-2">No recordings in this suite</p>
                        ) : (
                          suiteRecordings.map((rec) => (
                            <div key={rec.workflowId} className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-800/40 group">
                              <div>
                                <p className="text-[11px] font-semibold text-slate-300">{rec.name}</p>
                                <p className="text-[9px] text-slate-500">{new Date(rec.createdAt).toLocaleString()}</p>
                              </div>
                              <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => onLoadRecording(rec.workflowId)}
                                  className="px-2 py-1 bg-indigo-500/20 hover:bg-indigo-500/40 text-indigo-300 rounded text-[9px] font-bold"
                                >
                                  Load
                                </button>
                                <button
                                  onClick={(e) => handleDeleteRecording(rec.workflowId, e)}
                                  className="px-2 py-1 hover:bg-red-500/20 text-red-400 rounded text-[9px] font-bold"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Unassigned Recordings */}
        <div className="space-y-3">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Unassigned Recordings</h3>
          {unassignedRecordings.length === 0 ? (
            <div className="p-6 border border-dashed border-slate-800 rounded-xl text-center">
              <NavigateIcon size={20} className="mx-auto text-slate-600 mb-2" />
              <p className="text-[10px] text-slate-500">No unassigned recordings found.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {unassignedRecordings.map((rec) => (
                <div key={rec.workflowId} className="flex items-center justify-between p-3 border border-slate-800 rounded-xl bg-slate-900/50 hover:border-slate-700 transition-colors group">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-300">{rec.name}</p>
                    <p className="text-[9px] text-slate-500">{new Date(rec.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => onLoadRecording(rec.workflowId)}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold shadow-lg flex items-center space-x-1"
                    >
                      <CheckIcon size={10} />
                      <span>Load</span>
                    </button>
                    <button
                      onClick={(e) => handleDeleteRecording(rec.workflowId, e)}
                      className="w-7 h-7 rounded-lg hover:bg-red-500/20 text-slate-500 hover:text-red-400 flex items-center justify-center transition-colors"
                    >
                      <DeleteIcon size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

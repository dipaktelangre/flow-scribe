import React, { useState, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../background/db';
import { DeleteIcon, NavigateIcon, CheckIcon, ArrowLeftIcon, DownloadIcon, UploadIcon } from './icons';
import { exportAll, exportSuite, exportRecording, importData } from '../utils/export-import';

interface SuiteManagerProps {
  onLoadRecording: (workflowId: string) => void;
  onClose: () => void;
}

export default function SuiteManager({ onLoadRecording, onClose }: SuiteManagerProps) {
  const suites = useLiveQuery(() => db.suites.toArray()) || [];
  const recordings = useLiveQuery(() => db.recordings.toArray()) || [];

  const [expandedSuiteId, setExpandedSuiteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  type ImportStatus = 'idle' | 'importing' | 'success' | 'error';
  const [importStatus, setImportStatus] = useState<ImportStatus>('idle');
  const [importError, setImportError] = useState<string | null>(null);
  const [importProgress, setImportProgress] = useState<number>(0);

  const handleExportAll = async () => {
    try {
      await exportAll();
    } catch (err) {
      alert('Failed to export all data');
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setImportStatus('importing');
    setImportProgress(0);
    setImportError(null);

    try {
      await importData(file, (progress) => {
        setImportProgress(progress);
      });
      setImportStatus('success');
      setTimeout(() => {
        setImportStatus((current) => current === 'success' ? 'idle' : current);
      }, 3000);
    } catch (err) {
      setImportStatus('error');
      setImportError((err as Error).message);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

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
    <div className="flex flex-col h-screen overflow-hidden bg-slate-950">
      {/* Compact header */}
      <header className="px-3 py-2 border-b border-slate-800/60 bg-slate-900/30 sticky top-0 z-10 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <button
            onClick={onClose}
            title="Back to Studio"
            className="icon-btn text-slate-400 hover:text-indigo-400"
          >
            <ArrowLeftIcon size={14} />
          </button>
          <div>
            <h2 className="text-xs font-bold text-slate-200 leading-tight">Library</h2>
            <p className="text-[9px] text-slate-500">Saved workflows & suites</p>
          </div>
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={handleExportAll}
            title="Export All"
            className="icon-btn text-slate-400 hover:text-indigo-400"
          >
            <DownloadIcon size={14} />
          </button>
          <button
            onClick={handleImportClick}
            title="Import Data"
            className="icon-btn text-slate-400 hover:text-indigo-400"
          >
            <UploadIcon size={14} />
          </button>
          <input
            type="file"
            accept=".json"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </header>

      {importStatus !== 'idle' && (
        <div className={`px-3 py-2 border-b text-[10px] flex items-center justify-between transition-all duration-300 ${
          importStatus === 'importing' ? 'bg-indigo-950/40 border-indigo-500/20 text-indigo-300' :
          importStatus === 'success' ? 'bg-emerald-950/40 border-emerald-500/20 text-emerald-300' :
          'bg-red-950/40 border-red-500/20 text-red-300'
        }`}>
          <div className="flex items-center space-x-2 w-full min-w-0">
            {importStatus === 'importing' && (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping flex-shrink-0"></span>
                <span className="font-semibold flex-shrink-0">Importing data... {importProgress}%</span>
                <div className="flex-1 h-1 bg-slate-800 rounded-full overflow-hidden ml-2">
                  <div className="bg-indigo-500 h-full transition-all duration-150" style={{ width: `${importProgress}%` }}></div>
                </div>
              </>
            )}
            {importStatus === 'success' && (
              <>
                <span className="text-emerald-400 font-bold flex-shrink-0">✓</span>
                <span className="font-semibold">Import completed successfully!</span>
              </>
            )}
            {importStatus === 'error' && (
              <>
                <span className="text-red-400 font-bold flex-shrink-0">✕</span>
                <span className="font-semibold truncate">Import failed: {importError}</span>
              </>
            )}
          </div>
          {importStatus !== 'importing' && (
            <button 
              onClick={() => setImportStatus('idle')}
              className="text-slate-400 hover:text-slate-200 ml-2 font-bold focus:outline-none"
              title="Dismiss"
            >
              ✕
            </button>
          )}
        </div>
      )}

      {/* Scrollable content */}
      <main className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {/* Suites */}
        {suites.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Test Suites</h3>
            <div className="space-y-1.5">
              {suites.map((suite) => {
                const suiteRecordings = recordings.filter((r) => r.suiteId === suite.id);
                const isExpanded = expandedSuiteId === suite.id;

                return (
                  <div key={suite.id} className="border border-slate-800/60 rounded-lg bg-slate-900/40 overflow-hidden">
                    <div
                      className="px-2.5 py-2 flex items-center justify-between cursor-pointer hover:bg-slate-800/40 transition-colors"
                      onClick={() => setExpandedSuiteId(isExpanded ? null : suite.id)}
                    >
                      <div className="flex items-center space-x-2">
                        <span className="text-[11px] font-semibold text-slate-300">{suite.name}</span>
                        <span className="text-[8px] bg-slate-800 px-1.5 py-px rounded text-slate-400 font-mono">
                          {suiteRecordings.length}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <button
                          onClick={async (e) => {
                            e.stopPropagation();
                            try { await exportSuite(suite.id); } catch(err) { alert('Failed to export suite'); }
                          }}
                          className="w-5 h-5 rounded flex items-center justify-center text-slate-600 hover:bg-indigo-500/20 hover:text-indigo-400 transition-colors mr-1"
                          title="Export Suite"
                        >
                          <DownloadIcon size={10} />
                        </button>
                        <button
                          onClick={(e) => handleDeleteSuite(suite.id, e)}
                          className="w-5 h-5 rounded flex items-center justify-center text-slate-600 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                          title="Delete Suite"
                        >
                          <DeleteIcon size={10} />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-slate-800/40 px-2 py-1.5 space-y-1 bg-slate-950/30">
                        {suiteRecordings.length === 0 ? (
                          <p className="text-[9px] text-slate-600 text-center py-2">Empty suite</p>
                        ) : (
                          suiteRecordings.map((rec) => (
                            <div key={rec.workflowId} className="flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-slate-800/40 group">
                              <div className="min-w-0">
                                <p className="text-[10px] font-semibold text-slate-300 truncate">{rec.name}</p>
                                <p className="text-[8px] text-slate-600">{new Date(rec.createdAt).toLocaleDateString()}</p>
                              </div>
                              <div className="flex space-x-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                                <button
                                  onClick={() => onLoadRecording(rec.workflowId)}
                                  className="icon-btn text-indigo-400 hover:bg-indigo-500/20"
                                  title="Load recording"
                                >
                                  <CheckIcon size={10} />
                                </button>
                                <button
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    try { await exportRecording(rec.workflowId); } catch (err) { alert('Failed to export recording'); }
                                  }}
                                  className="icon-btn text-slate-500 hover:text-indigo-400 hover:bg-indigo-500/15"
                                  title="Export recording"
                                >
                                  <DownloadIcon size={10} />
                                </button>
                                <button
                                  onClick={(e) => handleDeleteRecording(rec.workflowId, e)}
                                  className="icon-btn text-slate-500 hover:text-red-400 hover:bg-red-500/15"
                                  title="Delete"
                                >
                                  <DeleteIcon size={10} />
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
        <div className="space-y-2">
          <h3 className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Recordings</h3>
          {unassignedRecordings.length === 0 ? (
            <div className="p-4 border border-dashed border-slate-800/50 rounded-lg text-center">
              <NavigateIcon size={16} className="mx-auto text-slate-700 mb-1.5" />
              <p className="text-[9px] text-slate-600">No recordings saved yet.</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {unassignedRecordings.map((rec) => (
                <div key={rec.workflowId} className="flex items-center justify-between px-2.5 py-2 border border-slate-800/50 rounded-lg bg-slate-900/40 hover:border-slate-700/60 transition-colors group">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-slate-300 truncate">{rec.name}</p>
                    <p className="text-[8px] text-slate-600">{new Date(rec.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex space-x-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    <button
                      onClick={() => onLoadRecording(rec.workflowId)}
                      className="icon-btn text-indigo-400 hover:bg-indigo-500/20"
                      title="Load recording"
                    >
                      <CheckIcon size={10} />
                    </button>
                    <button
                      onClick={async (e) => {
                        e.stopPropagation();
                        try { await exportRecording(rec.workflowId); } catch (err) { alert('Failed to export recording'); }
                      }}
                      className="icon-btn text-slate-500 hover:text-indigo-400 hover:bg-indigo-500/15"
                      title="Export recording"
                    >
                      <DownloadIcon size={10} />
                    </button>
                    <button
                      onClick={(e) => handleDeleteRecording(rec.workflowId, e)}
                      className="icon-btn text-slate-500 hover:text-red-400 hover:bg-red-500/15"
                      title="Delete"
                    >
                      <DeleteIcon size={10} />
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

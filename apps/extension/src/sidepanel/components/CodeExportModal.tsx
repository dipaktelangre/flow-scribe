import React, { useState, useMemo } from 'react';
import { WorkflowRecording } from 'workflow-schema';
import { generatePlaywright, generatePuppeteer, generateCypress, generateJSON, generateCSV } from 'codegen';
import { CloseIcon, CopyIcon, CheckIcon, DownloadIcon } from './icons';

interface CodeExportModalProps {
  recording: WorkflowRecording;
  onClose: () => void;
}

type ExportFormat = 'playwright' | 'puppeteer' | 'cypress' | 'json' | 'csv';

export default function CodeExportModal({ recording, onClose }: CodeExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>('playwright');
  const [copySuccess, setCopySuccess] = useState(false);

  const generatedContent = useMemo(() => {
    try {
      switch (format) {
        case 'playwright': return generatePlaywright(recording);
        case 'puppeteer': return generatePuppeteer(recording);
        case 'cypress': return generateCypress(recording);
        case 'json': return generateJSON(recording);
        case 'csv': return generateCSV(recording);
        default: return '';
      }
    } catch (err) {
      console.error('Generation error:', err);
      return `Error generating ${format} output.`;
    }
  }, [recording, format]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedContent);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const handleDownload = () => {
    const extensions: Record<ExportFormat, string> = {
      playwright: 'spec.ts',
      puppeteer: 'test.js',
      cypress: 'spec.cy.ts',
      json: 'json',
      csv: 'csv'
    };
    
    const blob = new Blob([generatedContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${recording.name || 'workflow'}.${extensions[format]}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex flex-col h-full animate-slide-up">
        <header className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
          <div>
            <h3 className="text-sm font-bold text-slate-200">Export Workflow</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Select a framework or data format</p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full hover:bg-slate-800 flex items-center justify-center text-slate-400 cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </header>

        {/* Tabs */}
        <div className="flex border-b border-slate-800 overflow-x-auto hide-scrollbar">
          {(['playwright', 'puppeteer', 'cypress', 'json', 'csv'] as ExportFormat[]).map((f) => (
            <button
              key={f}
              onClick={() => setFormat(f)}
              className={`px-4 py-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 whitespace-nowrap ${
                format === f
                  ? 'border-indigo-500 text-indigo-400 bg-indigo-500/5'
                  : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-800/50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Code View */}
        <div className="flex-1 overflow-hidden flex flex-col bg-slate-950/80">
          <textarea
            readOnly
            value={generatedContent}
            className="flex-1 w-full p-4 font-mono text-[10px] sm:text-xs text-indigo-300 bg-transparent resize-none focus:outline-none hide-scrollbar"
            spellCheck={false}
          />
        </div>

        {/* Footer Actions */}
        <footer className="p-4 flex space-x-3 border-t border-slate-800 bg-slate-900/50">
          <button
            onClick={handleCopy}
            className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-bold rounded-xl text-white shadow shadow-indigo-600/20 cursor-pointer border border-indigo-500/30 flex items-center justify-center space-x-1.5"
          >
            {copySuccess ? (
              <>
                <CheckIcon size={14} />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <CopyIcon size={14} />
                <span>Copy to clipboard</span>
              </>
            )}
          </button>
          <button
            onClick={handleDownload}
            className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-bold rounded-xl text-slate-300 cursor-pointer border border-slate-700 flex items-center justify-center space-x-1.5"
          >
            <DownloadIcon size={14} />
            <span>Download file</span>
          </button>
        </footer>
      </div>
    </div>
  );
}

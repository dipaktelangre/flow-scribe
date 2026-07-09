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
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2.5">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800/80 rounded-xl shadow-2xl flex flex-col h-full max-h-[90vh] animate-slide-up overflow-hidden">
        {/* Header */}
        <header className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between bg-slate-900/40">
          <div>
            <h3 className="text-xs font-bold text-slate-200">Export Workflow</h3>
            <p className="text-[9px] text-slate-500">Select a framework or data format</p>
          </div>
          <button
            onClick={onClose}
            title="Close"
            className="icon-btn text-slate-400 hover:text-red-400"
          >
            <CloseIcon size={12} />
          </button>
        </header>

        {/* Tab row — compact scrollable */}
        <div className="flex border-b border-slate-800/60 bg-slate-950/20 overflow-x-auto hide-scrollbar flex-shrink-0">
          {(['playwright', 'puppeteer', 'cypress', 'json', 'csv'] as ExportFormat[]).map((f) => (
            <button
              key={f}
              onClick={() => setFormat(f)}
              className={`px-3.5 py-2 text-[9px] font-bold uppercase tracking-wider transition-colors border-b-2 whitespace-nowrap ${
                format === f
                  ? 'border-indigo-500 text-indigo-400 bg-indigo-500/5'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Code view area */}
        <div className="flex-1 overflow-hidden bg-slate-950/50 flex flex-col">
          <textarea
            readOnly
            value={generatedContent}
            className="flex-1 w-full p-3 font-mono text-[9px] text-indigo-300 bg-transparent resize-none focus:outline-none"
            spellCheck={false}
          />
        </div>

        {/* Footer */}
        <footer className="px-3.5 py-2.5 flex gap-2 border-t border-slate-800 bg-slate-900/40 flex-shrink-0">
          <button
            onClick={handleCopy}
            className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-[10px] font-bold rounded-lg text-white shadow shadow-indigo-600/10 cursor-pointer border border-indigo-500/20 flex items-center justify-center space-x-1.5"
          >
            {copySuccess ? (
              <>
                <CheckIcon size={10} />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <CopyIcon size={10} />
                <span>Copy</span>
              </>
            )}
          </button>
          <button
            onClick={handleDownload}
            className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-[10px] font-bold rounded-lg text-slate-300 cursor-pointer border border-slate-700/60 flex items-center justify-center space-x-1.5"
          >
            <DownloadIcon size={10} />
            <span>Download</span>
          </button>
        </footer>
      </div>
    </div>
  );
}

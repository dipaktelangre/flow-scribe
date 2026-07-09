import React from 'react';

/**
 * Main application component for the extension action popup.
 */
export default function App() {
  const version = '1.0.0';

  const handleOpenSidePanel = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (activeTab?.id) {
        chrome.sidePanel.open({ tabId: activeTab.id }).catch((err) => {
          console.error('Error opening side panel:', err);
        });
      }
    });
  };

  return (
    <div className="p-3.5 bg-slate-950 text-slate-100 flex flex-col justify-between h-[180px] border border-slate-900 rounded-xl font-sans select-none">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-6 h-6 rounded-md bg-gradient-to-tr from-indigo-500 via-indigo-600 to-purple-600 flex items-center justify-center shadow-md shadow-indigo-500/25">
            <span className="font-extrabold text-white text-[9px]">FS</span>
          </div>
          <div>
            <h1 className="text-xs font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent leading-none">
              FlowScribe
            </h1>
            <p className="text-[8px] text-slate-500 font-semibold mt-0.5 tracking-wider uppercase leading-none">
              v{version}
            </p>
          </div>
        </div>
        <span className="px-2 py-0.5 rounded-full text-[8px] font-bold text-indigo-400 bg-indigo-950/40 border border-indigo-900/30">
          STUDIO
        </span>
      </div>

      {/* Description */}
      <div className="p-2.5 bg-slate-900/30 border border-slate-800/40 rounded-lg">
        <p className="text-[10px] text-slate-400 leading-relaxed font-medium">
          Record browser actions, auto-generate selectors, and export clean Playwright/Puppeteer code directly from the side panel.
        </p>
      </div>

      {/* Button */}
      <button
        onClick={handleOpenSidePanel}
        className="w-full py-1.5 px-3 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-[10px] transition-all duration-150 shadow-md shadow-indigo-600/10 active:scale-95 cursor-pointer text-center border border-indigo-500/20"
      >
        Open Studio Panel
      </button>
    </div>
  );
}

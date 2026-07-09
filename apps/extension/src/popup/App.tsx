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
        // Open the native Side Panel on click
        chrome.sidePanel.open({ tabId: activeTab.id }).catch((err) => {
          console.error('Error opening side panel:', err);
        });
      }
    });
  };

  return (
    <div className="p-4 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 min-h-[220px] flex flex-col justify-between border border-slate-800 rounded-lg">
      <div className="flex items-center space-x-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/30 animate-pulse">
          <span className="font-bold text-white text-sm">FS</span>
        </div>
        <div>
          <h1 className="text-lg font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            FlowScribe
          </h1>
          <p className="text-xs text-indigo-400 font-medium">v{version}</p>
        </div>
      </div>

      <div className="my-4 p-3 bg-slate-900/60 border border-slate-800/80 rounded-lg backdrop-blur-md">
        <p className="text-xs text-slate-400 leading-relaxed">
          Open the Chrome side panel to start recording workflows, edit steps, and export test code.
        </p>
      </div>

      <button
        onClick={handleOpenSidePanel}
        className="w-full py-2 px-4 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-xs transition-all duration-200 shadow-md shadow-indigo-600/20 active:scale-[0.98] cursor-pointer text-center"
      >
        Open Side Panel Studio
      </button>
    </div>
  );
}

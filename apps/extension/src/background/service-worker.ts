/**
 * Background Service Worker for FlowScribe.
 * Manages the recording session state, database interactions, and popup/side panel actions.
 */

chrome.runtime.onInstalled.addListener(() => {
  console.log('FlowScribe Extension Installed!');
});

// Setup side panel behavior to open when extension action is clicked
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error('Error setting panel behavior:', error));

// Message Router Placeholder
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Message received in background:', message, sender);
  if (message.type === 'PING') {
    sendResponse({ status: 'PONG' });
  }
  return true;
});

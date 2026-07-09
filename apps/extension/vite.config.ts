import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { crx } from '@crxjs/vite-plugin';
/**
 * FlowScribe Chrome Extension Permissions Justification:
 * 
 * 1. activeTab: Required to intercept user interactions (clicks, inputs) on the
 *    currently active page where the user initiated the recording.
 * 2. scripting: Required to programmatically inject event capturing scripts
 *    into target tabs.
 * 3. storage: Required to persist recording logs, active sessions, and settings
 *    safely across service worker restarts.
 * 4. sidePanel: Required to provide the rich, side-by-side FlowScribe Studio
 *    UI for viewing and editing recorded workflows.
 */
import manifest from './manifest.json';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    crx({ manifest }),
  ],
  legacy: {
    skipWebSocketTokenCheck: true,
  },
  server: {
    port: 5200,
    strictPort: true,
    hmr: {
      host: 'localhost',
      port: 5200,
      clientPort: 5200,
    },
  },
});

# FlowScribe

FlowScribe captures how a real user interacts with any web application and converts that behavior into rich, replayable metadata that can drive test automation, data extraction, and workflow documentation.

## Features

- **Manifest V3 Chrome Extension**: Captures clicks, text input, form submissions, and SPA navigations.
- **Robust Selectors**: Built-in prioritized selector engine using ARIA role + accessible name, labels, test IDs, and fallback paths.
- **Privacy First**: Sensitive fields are automatically masked locally.
- **Flexible Codegen**: Export recordings into clean, runnable Playwright test cases.
- **Studio Sidepanel**: Live preview, reorder, annotate, and manage recorded steps.

## Monorepo Layout

- `apps/extension`: The Manifest V3 Chrome extension (popup, sidepanel, content script, service worker).
- `packages/workflow-schema`: Shared Zod validation schema and TypeScript types.
- `packages/codegen`: Code generators converting JSON recordings to Playwright/Puppeteer/Gherkin.
- `packages/selector-engine`: Locator prioritizer, accessible name calculator, and selector builder.
- `e2e`: Playwright E2E tests validating the extension loader and recording playback.
- `demo`: HTML mock pages simulating different testing contexts.

## Getting Started

### Prerequisites

- Node.js (v20 or higher)
- pnpm (v8 or higher)

### Setup

Since FlowScribe uses a `pnpm` monorepo workspace configuration, standard `npm install` is not supported. Please run the setup using `npx pnpm`:

```bash
npx pnpm install
```

### Development

```bash
# Build/watch extension for unpacking in Chrome
pnpm --filter extension dev
```

1. Open Chrome and go to `chrome://extensions/`.
2. Enable "Developer mode" in the top right.
3. Click "Load unpacked" and select the `apps/extension/dist` folder (once generated).

### Quality Checks

```bash
pnpm run lint        # Lint files
pnpm run typecheck   # Validate TS types
pnpm run test        # Run unit tests
```

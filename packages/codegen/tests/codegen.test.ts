import { describe, it, expect } from 'vitest';
import { generatePlaywright } from '../src/index.js';
import { WorkflowRecording } from 'workflow-schema';

describe('Codegen package tests', () => {
  const mockRecording: WorkflowRecording = {
    schemaVersion: '1.0.0',
    workflowId: 'test-uuid-workflow',
    name: 'Login & Extract Table',
    startUrl: 'https://example.com',
    createdAt: new Date().toISOString(),
    browser: {
      name: 'Chrome',
      userAgent: 'Mozilla/5.0 Chrome',
      viewport: {
        width: 1440,
        height: 900
      }
    },
    steps: [
      {
        id: 'step-1',
        order: 1,
        type: 'navigate',
        intent: 'Navigate to base page',
        timestampOffsetMs: 0,
        url: 'https://example.com/login'
      },
      {
        id: 'step-2',
        order: 2,
        type: 'fill',
        intent: 'Fill username',
        timestampOffsetMs: 1500,
        url: 'https://example.com/login',
        target: {
          tagName: 'input',
          attributes: { id: 'email', name: 'email', type: 'email' },
          boundingBox: { x: 100, y: 150, width: 200, height: 40 },
          domPath: 'input#email',
          inShadowDom: false,
          inIframe: false,
          selectors: [
            { strategy: 'css', value: '#email', confidence: 0.9, unique: true }
          ]
        },
        value: 'testuser@example.com'
      },
      {
        id: 'step-3',
        order: 3,
        type: 'fill',
        intent: 'Fill password',
        timestampOffsetMs: 3000,
        url: 'https://example.com/login',
        target: {
          tagName: 'input',
          attributes: { id: 'pass', name: 'pass', type: 'password' },
          boundingBox: { x: 100, y: 200, width: 200, height: 40 },
          domPath: 'input#pass',
          inShadowDom: false,
          inIframe: false,
          selectors: [
            { strategy: 'css', value: '#pass', confidence: 0.9, unique: true }
          ]
        },
        value: 'supersecretpassword',
        sensitive: true
      },
      {
        id: 'step-4',
        order: 4,
        type: 'click',
        intent: 'Click submit button',
        timestampOffsetMs: 4500,
        url: 'https://example.com/login',
        target: {
          tagName: 'button',
          attributes: { type: 'submit' },
          boundingBox: { x: 100, y: 250, width: 80, height: 35 },
          domPath: 'button[type="submit"]',
          inShadowDom: false,
          inIframe: false,
          selectors: [
            { strategy: 'role', value: 'role=button[name="Log In"]', confidence: 0.95, unique: true },
            { strategy: 'css', value: 'button[type="submit"]', confidence: 0.8, unique: true }
          ]
        }
      },
      {
        id: 'step-5',
        order: 5,
        type: 'scroll',
        intent: 'Scroll page content',
        timestampOffsetMs: 6000,
        url: 'https://example.com/dashboard',
        scroll: {
          fromY: 0,
          toY: 450,
          containerPath: 'window'
        }
      },
      {
        id: 'step-6',
        order: 6,
        type: 'keyboard',
        intent: 'Press Escape key',
        timestampOffsetMs: 7000,
        url: 'https://example.com/dashboard',
        key: 'Escape'
      }
    ],
    extractionTargets: [
      {
        id: 'target-1',
        name: 'user_profile',
        targetKind: 'text',
        element: {
          tagName: 'span',
          attributes: { id: 'profile-name' },
          boundingBox: { x: 800, y: 20, width: 150, height: 30 },
          domPath: 'span#profile-name',
          inShadowDom: false,
          inIframe: false,
          selectors: [
            { strategy: 'css', value: '#profile-name', confidence: 0.9, unique: true }
          ]
        },
        strategy: 'dom'
      },
      {
        id: 'target-2',
        name: 'invoice_list',
        targetKind: 'table',
        element: {
          tagName: 'table',
          attributes: { id: 'invoices' },
          boundingBox: { x: 100, y: 400, width: 800, height: 250 },
          domPath: 'table#invoices',
          inShadowDom: false,
          inIframe: false,
          selectors: [
            { strategy: 'css', value: 'table#invoices', confidence: 0.9, unique: true }
          ]
        },
        strategy: 'dom',
        schemaHint: {
          'Invoice ID': 'string',
          'Amount': 'string'
        }
      }
    ],
    networkMappings: [],
    privacy: {
      maskingRules: ['password'],
      sensitiveFieldsMasked: 1
    }
  };

  it('should compile recording steps to Playwright correctly', () => {
    const code = generatePlaywright(mockRecording);

    // Assert imports and test wrapper
    expect(code).toContain("import { test, expect } from '@playwright/test';");
    expect(code).toContain("test('Login & Extract Table', async ({ page }) => {");

    // Assert viewport
    expect(code).toContain("await page.setViewportSize({ width: 1440, height: 900 });");

    // Assert navigation step
    expect(code).toContain("await page.goto('https://example.com/login');");

    // Assert text input step
    expect(code).toContain("const step2Locator = page.locator('#email');");
    expect(code).toContain("await step2Locator.fill('testuser@example.com');");

    // Assert sensitive mask maps to environment variables
    expect(code).toContain("const step3Locator = page.locator('#pass');");
    expect(code).toContain("await step3Locator.fill(process.env.FLOWSCRIBE_SECRET_1 || '••••••••');");

    // Assert Playwright-specific role locator generator with native .or() chaining
    expect(code).toContain("const step4Locator = page.getByRole('button', { name: 'Log In', exact: true })\n    .or(page.locator('button[type=\"submit\"]'));");
    expect(code).toContain("await step4Locator.click();");

    // Assert scroll step is suppressed
    expect(code).not.toContain("window.scrollTo");
    expect(code).toContain("SCROLL (suppressed, Playwright auto-scrolls to elements)");

    // Assert keyboard press step
    expect(code).toContain("await page.keyboard.press('Escape');");
  });

  it('should compile extraction target assertions correctly', () => {
    const code = generatePlaywright(mockRecording);

    // Text extraction target assertions
    expect(code).toContain("const user_profileLocator = page.locator('#profile-name');");
    expect(code).toContain("await expect(user_profileLocator).toBeVisible({ timeout: 15000 });");
    expect(code).toContain("const user_profileText = await user_profileLocator.textContent();");
    expect(code).toContain("expect(user_profileText).toBeDefined();");

    // Table extraction target assertions
    expect(code).toContain("const invoice_listLocator = page.locator('table#invoices');");
    expect(code).toContain("await expect(invoice_listLocator).toBeVisible({ timeout: 15000 });");
    expect(code).toContain("const invoice_listRows = invoice_listLocator.locator('tr');");
    expect(code).toContain("const invoice_listData = await invoice_listRows.evaluateAll(");
    expect(code).toContain("console.log('Extracted table:', invoice_listData);");
  });
});

// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import {
  resolveRoleSelector,
  resolveLabelSelector,
  resolveTextSelector,
  resolveXPathSelector,
  findTargetElement,
  getScreenshotFilename,
} from '../src/resolver.js';
import { WorkflowStep } from 'workflow-schema';

describe('Selector Resolver & Filename Formatter tests', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  describe('Screenshot Filename Formatter', () => {
    it('should format navigation filenames using page path', () => {
      const step: WorkflowStep = {
        id: '1',
        order: 1,
        type: 'navigate',
        timestampOffsetMs: 0,
        url: 'https://github.com/trending/developers',
      };
      expect(getScreenshotFilename(step)).toBe(
        'flowscribe_step_01_navigate_github-com-trending-developers.png'
      );
    });

    it('should format click step filenames using tags and text', () => {
      const step: WorkflowStep = {
        id: '2',
        order: 5,
        type: 'click',
        timestampOffsetMs: 1200,
        url: 'https://example.com',
        target: {
          tagName: 'button',
          accessibleName: 'Save Changes',
          attributes: {},
          boundingBox: { x: 0, y: 0, width: 100, height: 30 },
          domPath: 'button',
          inShadowDom: false,
          inIframe: false,
          selectors: [],
        },
      };
      expect(getScreenshotFilename(step)).toBe(
        'flowscribe_step_05_click_button_save-changes.png'
      );
    });

    it('should truncate extremely long text in filenames', () => {
      const step: WorkflowStep = {
        id: '3',
        order: 12,
        type: 'fill',
        timestampOffsetMs: 4500,
        url: 'https://example.com',
        target: {
          tagName: 'input',
          accessibleName: 'This Is An Extremely Long Label For An Input Field',
          attributes: {},
          boundingBox: { x: 0, y: 0, width: 100, height: 30 },
          domPath: 'input',
          inShadowDom: false,
          inIframe: false,
          selectors: [],
        },
      };
      expect(getScreenshotFilename(step)).toBe(
        'flowscribe_step_12_fill_input_this-is-an-extr.png'
      );
    });
  });

  describe('Selector Resolvers', () => {
    it('should resolve by role and accessible name', () => {
      document.body.innerHTML = `
        <button id="wrong-btn" aria-label="Cancel">No</button>
        <button id="target-btn" aria-label="Submit Form">Yes</button>
      `;
      const el = resolveRoleSelector('role=button[name="Submit Form"]');
      expect(el).not.toBeNull();
      expect(el?.id).toBe('target-btn');
    });

    it('should resolve by label matching', () => {
      document.body.innerHTML = `
        <label for="username">User Login</label>
        <input id="username" type="text" />
      `;
      const el = resolveLabelSelector('User Login');
      expect(el).not.toBeNull();
      expect(el?.id).toBe('username');
    });

    it('should resolve by stable visible text', () => {
      document.body.innerHTML = `
        <a href="#" id="link-target">Click Here to Signup</a>
      `;
      const el = resolveTextSelector('Click Here to Signup');
      expect(el).not.toBeNull();
      expect(el?.id).toBe('link-target');
    });

    it('should resolve by absolute XPath expression', () => {
      document.body.innerHTML = `
        <div>
          <span>
            <p id="target-paragraph">Hello World</p>
          </span>
        </div>
      `;
      const el = resolveXPathSelector('/html/body/div/span/p');
      expect(el).not.toBeNull();
      expect(el?.id).toBe('target-paragraph');
    });

    it('should find target element scanning through selector list', () => {
      document.body.innerHTML = `
        <input id="email-field" data-testid="email-input" />
      `;
      const element = findTargetElement([
        { strategy: 'testid', value: '[data-testid="email-input"]', confidence: 1.0, unique: true },
        { strategy: 'css', value: '#email-field', confidence: 0.7, unique: true },
      ]);
      expect(element).not.toBeNull();
      expect(element?.id).toBe('email-field');
    });
  });
});

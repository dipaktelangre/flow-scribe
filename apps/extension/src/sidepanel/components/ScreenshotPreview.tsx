import React, { useState, useEffect } from 'react';
import { db } from '../../background/db';
import { CameraIcon, CloseIcon, DownloadIcon } from './icons';
import { WorkflowStep } from 'workflow-schema';

/**
 * Generates a descriptive filename for a step screenshot.
 */
export function getScreenshotFilename(step: WorkflowStep): string {
  const sanitize = (str: string) => str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  
  let descriptor = '';
  if (step.type === 'navigate' && step.url) {
    try {
      const parsed = new URL(step.url);
      descriptor = sanitize(parsed.hostname + parsed.pathname);
    } catch {
      descriptor = sanitize(step.url);
    }
  } else if (step.target?.tagName) {
    descriptor = sanitize(step.target.tagName);
    const targetText = step.target.accessibleName || step.target.label || step.target.text;
    if (targetText) {
      const cleanText = sanitize(targetText).substring(0, 15);
      if (cleanText) {
        descriptor += `_${cleanText}`;
      }
    }
  }

  const paddedOrder = String(step.order).padStart(2, '0');
  const cleanType = sanitize(step.type);
  const suffix = descriptor ? `_${descriptor}` : '';
  
  return `flowscribe_step_${paddedOrder}_${cleanType}${suffix}.png`;
}

/**
 * Props for the ScreenshotPreview component.
 */
interface ScreenshotPreviewProps {
  /** The workflow step record. */
  step: WorkflowStep;
}

/**
 * Thumbnail preview for a step screenshot.
 * Loads the image from IndexedDB and shows a lightbox on click.
 */
export default function ScreenshotPreview({ step }: ScreenshotPreviewProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [showLightbox, setShowLightbox] = useState(false);
  const screenshotRef = step.screenshotRef;

  useEffect(() => {
    if (!screenshotRef) return;

    db.screenshots.get(screenshotRef).then((record) => {
      if (record) {
        setDataUrl(record.dataUrl);
      }
    }).catch((err) => {
      console.warn('Failed to load screenshot:', err);
    });
  }, [screenshotRef]);

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!dataUrl) return;

    const filename = getScreenshotFilename(step);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!screenshotRef) {
    return null;
  }

  if (!dataUrl) {
    return (
      <div className="mt-1.5 flex items-center space-x-1 text-[9px] text-slate-500">
        <CameraIcon size={10} />
        <span>Loading screenshot...</span>
      </div>
    );
  }

  return (
    <>
      <button
        onClick={() => setShowLightbox(true)}
        className="mt-1.5 block w-full cursor-pointer group/ss"
        title="Click to view full screenshot"
      >
        <div className="relative overflow-hidden rounded-md border border-slate-800/40 hover:border-indigo-500/40 transition-colors">
          <img
            src={dataUrl}
            alt={`Screenshot of step ${step.order}`}
            className="w-full h-16 object-cover object-top opacity-70 group-hover/ss:opacity-100 transition-opacity"
          />
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-slate-950/80 to-transparent px-1.5 py-0.5 flex justify-between items-center">
            <span className="text-[8px] text-slate-400 flex items-center space-x-1">
              <CameraIcon size={8} />
              <span>Screenshot</span>
            </span>
            <button
              onClick={handleDownload}
              title="Download screenshot"
              className="text-slate-400 hover:text-indigo-400 p-0.5 rounded hover:bg-slate-900/60 transition-colors z-10 cursor-pointer"
            >
              <DownloadIcon size={10} />
            </button>
          </div>
        </div>
      </button>

      {/* Lightbox overlay */}
      {showLightbox && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setShowLightbox(false)}
        >
          <div className="relative max-w-3xl max-h-[90vh] w-full" onClick={(e) => e.stopPropagation()}>
            <div className="absolute -top-3 -right-3 flex space-x-1.5 z-10">
              <button
                onClick={handleDownload}
                title="Download screenshot"
                className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:text-indigo-400 flex items-center justify-center text-slate-350 cursor-pointer shadow-lg transition-colors"
              >
                <DownloadIcon size={14} />
              </button>
              <button
                onClick={() => setShowLightbox(false)}
                className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 hover:bg-slate-700 flex items-center justify-center text-slate-355 cursor-pointer shadow-lg"
              >
                <CloseIcon size={14} />
              </button>
            </div>
            <img
              src={dataUrl}
              alt={`Full screenshot of step ${step.order}`}
              className="w-full h-auto rounded-xl border border-slate-800 shadow-2xl"
            />
            <p className="text-center text-[10px] text-slate-500 mt-2 font-medium">
              Step {step.order} — Click outside to close
            </p>
          </div>
        </div>
      )}
    </>
  );
}

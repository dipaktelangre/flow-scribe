import React, { useState, useEffect } from 'react';
import { db } from '../../background/db';
import { CameraIcon, CloseIcon } from './icons';

/**
 * Props for the ScreenshotPreview component.
 */
interface ScreenshotPreviewProps {
  /** The screenshot reference ID stored on the step. */
  screenshotRef?: string;
  /** Step order number for display. */
  stepOrder: number;
}

/**
 * Thumbnail preview for a step screenshot.
 * Loads the image from IndexedDB and shows a lightbox on click.
 */
export default function ScreenshotPreview({ screenshotRef, stepOrder }: ScreenshotPreviewProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [showLightbox, setShowLightbox] = useState(false);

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
            alt={`Screenshot of step ${stepOrder}`}
            className="w-full h-16 object-cover object-top opacity-70 group-hover/ss:opacity-100 transition-opacity"
          />
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-slate-950/80 to-transparent px-1.5 py-0.5">
            <span className="text-[8px] text-slate-400 flex items-center space-x-1">
              <CameraIcon size={8} />
              <span>Screenshot</span>
            </span>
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
            <button
              onClick={() => setShowLightbox(false)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-slate-800 border border-slate-700 hover:bg-slate-700 flex items-center justify-center text-slate-300 cursor-pointer z-10 shadow-lg"
            >
              <CloseIcon size={14} />
            </button>
            <img
              src={dataUrl}
              alt={`Full screenshot of step ${stepOrder}`}
              className="w-full h-auto rounded-xl border border-slate-800 shadow-2xl"
            />
            <p className="text-center text-[10px] text-slate-500 mt-2 font-medium">
              Step {stepOrder} — Click outside to close
            </p>
          </div>
        </div>
      )}
    </>
  );
}

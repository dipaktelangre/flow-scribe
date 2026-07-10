import { db, SuiteRecord, RecordingRecord, ScreenshotRecord } from '../../background/db';

export interface ExportData {
  version: 1;
  type: 'flowscribe-export';
  suites: SuiteRecord[];
  recordings: RecordingRecord[];
  screenshots: ScreenshotRecord[];
}

export async function exportAll(): Promise<void> {
  const suites = await db.suites.toArray();
  const recordings = await db.recordings.toArray();
  const screenshots = await db.screenshots.toArray();
  downloadJson('flowscribe-export-all.json', { version: 1, type: 'flowscribe-export', suites, recordings, screenshots });
}

export async function exportSuite(suiteId: string): Promise<void> {
  const suite = await db.suites.get(suiteId);
  if (!suite) return;
  const recordings = await db.recordings.where('suiteId').equals(suiteId).toArray();
  const workflowIds = recordings.map(r => r.workflowId);
  const screenshots = await db.screenshots.where('workflowId').anyOf(workflowIds).toArray();
  
  downloadJson(`flowscribe-suite-${suite.name}.json`, {
    version: 1,
    type: 'flowscribe-export',
    suites: [suite],
    recordings,
    screenshots
  });
}

export async function exportRecording(workflowId: string): Promise<void> {
  const recording = await db.recordings.get(workflowId);
  if (!recording) return;
  const screenshots = await db.screenshots.where('workflowId').equals(workflowId).toArray();
  
  downloadJson(`flowscribe-recording-${recording.name}.json`, {
    version: 1,
    type: 'flowscribe-export',
    suites: [],
    recordings: [recording],
    screenshots
  });
}

function downloadJson(filename: string, data: ExportData) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function importData(
  file: File,
  onProgress?: (progress: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        const percent = Math.round((e.loaded / e.total) * 100);
        onProgress(Math.min(99, percent));
      }
    };

    reader.onload = async (e) => {
      try {
        const content = e.target?.result as string;
        const data: ExportData = JSON.parse(content);
        
        if (data.type !== 'flowscribe-export' || data.version !== 1) {
          throw new Error('Invalid export file format');
        }
        
        if (data.suites && data.suites.length > 0) {
          await db.suites.bulkPut(data.suites);
        }
        if (data.recordings && data.recordings.length > 0) {
          await db.recordings.bulkPut(data.recordings);
        }
        if (data.screenshots && data.screenshots.length > 0) {
          await db.screenshots.bulkPut(data.screenshots);
        }
        
        if (onProgress) {
          onProgress(100);
        }
        resolve();
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const TEN_MINUTES = 10 * 60 * 1000;

/**
 * Schedules deletion of all temp files for a job 10 minutes after it completes.
 * This gives the user time to download the video before it is removed from
 * public/tmp/. The database record is NOT deleted — only the files on disk.
 */
export function scheduleCleanup(jobId: string, publicDir: string): void {
  setTimeout(() => {
    const tmpDir = os.tmpdir();
    const filesToDelete = [
      path.join(tmpDir, `audio-${jobId}.mp3`),
      path.join(publicDir, `${jobId}.mp4`),
    ];

    // Also clean up any footage clips
    try {
      const tmpFiles = fs.readdirSync(tmpDir);
      for (const f of tmpFiles) {
        if (f.startsWith(`clip-${jobId}-`)) {
          filesToDelete.push(path.join(tmpDir, f));
        }
      }
    } catch { /* ignore */ }

    for (const f of filesToDelete) {
      try {
        if (fs.existsSync(f)) fs.unlinkSync(f);
      } catch { /* ignore */ }
    }
  }, TEN_MINUTES);
}

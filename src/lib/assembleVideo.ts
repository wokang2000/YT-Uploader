import ffmpeg from 'fluent-ffmpeg';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { FootageClip } from '@/types/pipeline';
import { updateJob } from './jobStore';

// Use the binaries specified in .env.local; falls back to whatever is on $PATH.
if (process.env.FFMPEG_PATH) ffmpeg.setFfmpegPath(process.env.FFMPEG_PATH);
if (process.env.FFPROBE_PATH) ffmpeg.setFfprobePath(process.env.FFPROBE_PATH);

function getActualAudioDuration(audioPath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(audioPath, (err, metadata) => {
      if (err) return reject(err);
      resolve(metadata.format.duration || 30);
    });
  });
}

/**
 * Builds an ffconcat playlist file that lists footage clips in order.
 * If the total clip duration is shorter than the audio, the clip list is
 * repeated (looped) until it covers targetDuration seconds.
 */
function buildConcatFile(clips: FootageClip[], concatPath: string, targetDuration: number): void {
  let lines = 'ffconcat version 1.0\n';
  let total = 0;

  while (total < targetDuration) {
    for (const clip of clips) {
      if (total >= targetDuration) break;
      lines += `file '${clip.path}'\n`;
      total += clip.duration;
    }
  }

  fs.writeFileSync(concatPath, lines);
}

export async function assembleVideo(
  audioPath: string,
  clips: FootageClip[],
  jobId: string,
  outputDir: string
): Promise<string> {
  const tmpDir = os.tmpdir();
  const concatPath = path.join(tmpDir, `concat-${jobId}.txt`);
  const rawVideoPath = path.join(tmpDir, `video-raw-${jobId}.mp4`);
  const finalPath = path.join(outputDir, `${jobId}.mp4`);

  // Get actual audio duration
  const audioDuration = await getActualAudioDuration(audioPath);
  updateJob(jobId, { progress: 10, status: 'processing', message: 'Building video...' });

  // Build ffconcat file
  buildConcatFile(clips, concatPath, audioDuration + 2);

  // Pass 1: Concatenate + crop to 9:16 vertical
  await new Promise<void>((resolve, reject) => {
    ffmpeg()
      .input(concatPath)
      .inputOptions(['-f', 'concat', '-safe', '0'])
      // Scale so the shortest side fills the 9:16 frame (preserving aspect ratio),
      // then center-crop to exactly 1080×1920. Using force_original_aspect_ratio=increase
      // guarantees the frame is never smaller than the crop target, avoiding negative
      // crop offsets that would cause FFmpeg to abort (exit code 234).
      .videoFilters([
        'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920',
        'setsar=1',
      ])
      .outputOptions(['-t', String(audioDuration), '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '23'])
      .output(rawVideoPath)
      .on('progress', (p) => {
        const prog = Math.min(50, Math.round((p.percent || 0) * 0.4));
        updateJob(jobId, { progress: 10 + prog });
      })
      .on('end', () => resolve())
      .on('error', (err, _stdout, stderr) => {
        console.error('Pass 1 stderr:', stderr);
        reject(new Error(`Pass 1 failed: ${err.message}`));
      })
      .run();
  });

  updateJob(jobId, { progress: 60, message: 'Adding audio...' });

  // Pass 2: Overlay audio
  await new Promise<void>((resolve, reject) => {
    ffmpeg()
      .input(rawVideoPath)
      .input(audioPath)
      .outputOptions([
        '-c:v', 'copy',
        '-c:a', 'aac',
        '-shortest',
        '-movflags', '+faststart',
      ])
      .output(finalPath)
      .on('progress', (p) => {
        const prog = Math.min(35, Math.round((p.percent || 0) * 0.35));
        updateJob(jobId, { progress: 60 + prog });
      })
      .on('end', () => resolve())
      .on('error', (err) => reject(new Error(`Pass 2 failed: ${err.message}`)))
      .run();
  });

  // Cleanup temp files
  for (const f of [concatPath, rawVideoPath]) {
    try { fs.unlinkSync(f); } catch { /* ignore */ }
  }

  return finalPath;
}

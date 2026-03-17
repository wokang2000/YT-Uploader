import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { FootageClip } from '@/types/pipeline';

interface PexelsVideo {
  id: number;
  duration: number;
  video_files: Array<{
    id: number;
    quality: string;
    file_type: string;
    width: number;
    height: number;
    link: string;
  }>;
}

interface PexelsResponse {
  videos: PexelsVideo[];
}

async function searchPexelsVideos(keyword: string, perPage = 3): Promise<PexelsVideo[]> {
  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey) throw new Error('PEXELS_API_KEY is not set');

  const response = await axios.get<PexelsResponse>('https://api.pexels.com/videos/search', {
    params: { query: keyword, per_page: perPage, orientation: 'portrait' },
    headers: { Authorization: apiKey },
    timeout: 15000,
  });

  return response.data.videos || [];
}

function getBestVideoFile(video: PexelsVideo): string | null {
  // Prefer HD portrait video
  const files = video.video_files.filter(
    (f) => f.file_type === 'video/mp4' && f.height >= 720
  );
  if (files.length === 0) {
    const anyMp4 = video.video_files.find((f) => f.file_type === 'video/mp4');
    return anyMp4?.link || null;
  }
  // Pick lowest resolution HD to save bandwidth
  files.sort((a, b) => a.height - b.height);
  return files[0].link;
}

async function downloadClip(url: string, destPath: string): Promise<void> {
  const response = await axios.get(url, { responseType: 'stream', timeout: 60000 });
  await new Promise<void>((resolve, reject) => {
    const writer = fs.createWriteStream(destPath);
    response.data.pipe(writer);
    writer.on('finish', resolve);
    writer.on('error', reject);
  });
}

/**
 * Searches Pexels for portrait-oriented video clips matching each keyword
 * and downloads them to the system temp directory until the total clip
 * duration covers targetDuration seconds (audio length + 2s buffer).
 * Keywords are tried in order; individual download failures are silently
 * skipped so a single bad clip doesn't abort the whole pipeline.
 */
export async function fetchFootage(
  keywords: string[],
  targetDuration: number,
  jobId: string
): Promise<FootageClip[]> {
  const clips: FootageClip[] = [];
  let totalDuration = 0;
  const needed = targetDuration + 2; // 2s buffer

  for (const keyword of keywords) {
    if (totalDuration >= needed) break;

    let videos: PexelsVideo[] = [];
    try {
      videos = await searchPexelsVideos(keyword, 3);
    } catch {
      continue;
    }

    for (const video of videos) {
      if (totalDuration >= needed) break;

      const fileUrl = getBestVideoFile(video);
      if (!fileUrl) continue;

      const clipPath = path.join(os.tmpdir(), `clip-${jobId}-${clips.length}.mp4`);
      try {
        await downloadClip(fileUrl, clipPath);
        clips.push({ path: clipPath, duration: video.duration });
        totalDuration += video.duration;
      } catch {
        // Skip failed downloads
      }
    }
  }

  if (clips.length === 0) {
    throw new Error('Could not fetch any footage clips from Pexels.');
  }

  return clips;
}

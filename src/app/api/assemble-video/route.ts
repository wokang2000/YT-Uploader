import { NextRequest, NextResponse } from 'next/server';
import * as path from 'path';
import { assembleVideo } from '@/lib/assembleVideo';
import { createJob, updateJob } from '@/lib/jobStore';
import { scheduleCleanup } from '@/lib/cleanup';
import { FootageClip } from '@/types/pipeline';
import { updateVideoComplete, updateVideoError } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { audioPath, clips, jobId } = await req.json() as {
      audioPath: string;
      clips: FootageClip[];
      jobId: string;
    };

    if (!audioPath || !clips || !jobId) {
      return NextResponse.json({ error: 'audioPath, clips, and jobId are required' }, { status: 400 });
    }

    const publicTmpDir = path.join(process.cwd(), 'public', 'tmp');
    createJob(jobId);

    // Fire and forget — don't await
    (async () => {
      try {
        updateJob(jobId, { status: 'processing', progress: 5, message: 'Starting assembly...' });
        await assembleVideo(audioPath, clips, jobId, publicTmpDir);
        const videoUrl = `/tmp/${jobId}.mp4`;
        updateJob(jobId, {
          status: 'done',
          progress: 100,
          videoUrl,
          message: 'Video ready!',
        });
        updateVideoComplete(jobId, videoUrl);
        scheduleCleanup(jobId, publicTmpDir);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Assembly failed';
        updateJob(jobId, { status: 'error', progress: 0, message });
        updateVideoError(jobId);
      }
    })();

    return NextResponse.json({ jobId });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to start assembly';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

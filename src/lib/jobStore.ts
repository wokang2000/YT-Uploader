import { JobState } from '@/types/pipeline';

/**
 * In-memory store for tracking async FFmpeg assembly jobs.
 * Keyed by jobId (UUID). State is lost on server restart, which is fine
 * because assembly jobs are short-lived (under a minute). Persistent results
 * are written to SQLite via db.ts once the job completes.
 */
const jobStore = new Map<string, JobState>();

export function createJob(jobId: string): void {
  jobStore.set(jobId, { status: 'pending', progress: 0 });
}

export function updateJob(jobId: string, update: Partial<JobState>): void {
  const current = jobStore.get(jobId);
  if (current) {
    jobStore.set(jobId, { ...current, ...update });
  }
}

export function getJob(jobId: string): JobState | undefined {
  return jobStore.get(jobId);
}

export function deleteJob(jobId: string): void {
  jobStore.delete(jobId);
}

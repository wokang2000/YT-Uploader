export interface ScriptResult {
  script: string;
  keywords: string[];
  hook: string;
  keyFacts: string;
  cta: string;
}

export interface AudioResult {
  audioPath: string;
  audioDuration: number;
}

export interface FootageClip {
  path: string;
  duration: number;
}

export interface FootageResult {
  clips: FootageClip[];
}

export type JobStatus = 'pending' | 'processing' | 'done' | 'error';

export interface JobState {
  status: JobStatus;
  progress: number;
  videoUrl?: string;
  message?: string;
}

export type PipelineStep =
  | 'idle'
  | 'extracting'
  | 'scripting'
  | 'audio'
  | 'footage'
  | 'assembling'
  | 'done'
  | 'error';

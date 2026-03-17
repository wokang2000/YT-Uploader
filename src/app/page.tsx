'use client';

import { useState, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import InputForm from '@/components/InputForm';
import PipelineProgress from '@/components/PipelineProgress';
import ScriptDisplay from '@/components/ScriptDisplay';
import VideoOutput from '@/components/VideoOutput';
import { ScriptResult, PipelineStep } from '@/types/pipeline';

export default function Home() {
  const [step, setStep] = useState<PipelineStep>('idle');
  const [message, setMessage] = useState('');
  const [script, setScript] = useState<ScriptResult | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  const runPipeline = async (input: { type: 'text' | 'url'; value: string }) => {
    setError(null);
    setScript(null);
    setVideoUrl(null);
    stopPolling();

    const jobId = uuidv4();

    try {
      // Step 1: Extract article (only for URL input)
      let articleText = input.value;

      if (input.type === 'url') {
        setStep('extracting');
        setMessage('Extracting article from URL...');
        const res = await fetch('/api/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: input.value }),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Failed to extract article');
        }
        const data = await res.json();
        articleText = data.articleText;
      }

      // Step 2: Generate script
      setStep('scripting');
      setMessage('Generating script with Claude AI...');
      const scriptRes = await fetch('/api/generate-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleText, jobId }),
      });
      if (!scriptRes.ok) {
        const data = await scriptRes.json();
        throw new Error(data.error || 'Failed to generate script');
      }
      const scriptData: ScriptResult = await scriptRes.json();
      setScript(scriptData);

      // Step 3: Generate audio
      setStep('audio');
      setMessage('Converting script to speech...');
      const audioRes = await fetch('/api/generate-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script: scriptData.script, jobId }),
      });
      if (!audioRes.ok) {
        const data = await audioRes.json();
        throw new Error(data.error || 'Failed to generate audio');
      }
      const { audioPath, audioDuration } = await audioRes.json();

      // Step 4: Fetch footage
      setStep('footage');
      setMessage('Finding stock footage...');
      const footageRes = await fetch('/api/fetch-footage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keywords: scriptData.keywords, audioDuration, jobId }),
      });
      if (!footageRes.ok) {
        const data = await footageRes.json();
        throw new Error(data.error || 'Failed to fetch footage');
      }
      const { clips } = await footageRes.json();

      // Step 5: Assemble video (async job)
      setStep('assembling');
      setMessage('Assembling video...');
      const assembleRes = await fetch('/api/assemble-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioPath, clips, jobId }),
      });
      if (!assembleRes.ok) {
        const data = await assembleRes.json();
        throw new Error(data.error || 'Failed to start assembly');
      }

      // Poll for job status
      pollRef.current = setInterval(async () => {
        try {
          const statusRes = await fetch(`/api/job-status?jobId=${jobId}`);
          if (!statusRes.ok) return;
          const status = await statusRes.json();

          if (status.message) setMessage(status.message);

          if (status.status === 'done') {
            stopPolling();
            setVideoUrl(status.videoUrl);
            setStep('done');
            setMessage('');
          } else if (status.status === 'error') {
            stopPolling();
            throw new Error(status.message || 'Video assembly failed');
          }
        } catch (pollErr) {
          stopPolling();
          setError(pollErr instanceof Error ? pollErr.message : 'Polling failed');
          setStep('error');
        }
      }, 2000);
    } catch (err) {
      stopPolling();
      const msg = err instanceof Error ? err.message : 'Something went wrong';
      setError(msg);
      setStep('error');
      setMessage(msg);
    }
  };

  const isRunning = ['extracting', 'scripting', 'audio', 'footage', 'assembling'].includes(step);

  return (
    <main className="min-h-screen bg-gray-950 py-12 px-4">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-gray-100">YouTube Shorts Generator</h1>
          <p className="text-gray-400">Turn any news article into a vertical short-form video</p>
        </div>

        {/* Input form */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <InputForm onSubmit={runPipeline} disabled={isRunning} />
        </div>

        {/* Pipeline progress */}
        {step !== 'idle' && step !== 'done' && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
            <PipelineProgress step={step} message={message} />
          </div>
        )}

        {/* Error */}
        {error && step === 'error' && (
          <div className="bg-red-950 border border-red-800 rounded-2xl p-4">
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        )}

        {/* Script display */}
        {script && <ScriptDisplay script={script} />}

        {/* Video output */}
        {videoUrl && <VideoOutput videoUrl={videoUrl} />}
      </div>
    </main>
  );
}

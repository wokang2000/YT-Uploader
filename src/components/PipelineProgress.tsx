'use client';

import { PipelineStep } from '@/types/pipeline';

const STEPS: { id: PipelineStep; label: string }[] = [
  { id: 'extracting', label: 'Extract' },
  { id: 'scripting', label: 'Script' },
  { id: 'audio', label: 'Audio' },
  { id: 'footage', label: 'Footage' },
  { id: 'assembling', label: 'Assemble' },
];

const STEP_ORDER: PipelineStep[] = ['extracting', 'scripting', 'audio', 'footage', 'assembling', 'done'];

function getStepState(stepId: PipelineStep, currentStep: PipelineStep): 'complete' | 'active' | 'pending' {
  const currentIdx = STEP_ORDER.indexOf(currentStep);
  const stepIdx = STEP_ORDER.indexOf(stepId);
  if (stepIdx < currentIdx) return 'complete';
  if (stepIdx === currentIdx) return 'active';
  return 'pending';
}

interface PipelineProgressProps {
  step: PipelineStep;
  message?: string;
}

export default function PipelineProgress({ step, message }: PipelineProgressProps) {
  if (step === 'idle') return null;

  return (
    <div className="space-y-4">
      {/* Step indicators */}
      <div className="flex items-center justify-between">
        {STEPS.map((s, i) => {
          const state = getStepState(s.id, step);
          return (
            <div key={s.id} className="flex items-center flex-1">
              <div className="flex flex-col items-center flex-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    state === 'complete'
                      ? 'bg-green-500 text-white'
                      : state === 'active'
                      ? 'bg-blue-500 text-white animate-pulse'
                      : 'bg-gray-700 text-gray-500'
                  }`}
                >
                  {state === 'complete' ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </div>
                <span
                  className={`mt-1 text-xs ${
                    state === 'active' ? 'text-blue-400' : state === 'complete' ? 'text-green-400' : 'text-gray-600'
                  }`}
                >
                  {s.label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className={`h-0.5 flex-1 mx-1 transition-colors ${
                    STEP_ORDER.indexOf(s.id) < STEP_ORDER.indexOf(step) ? 'bg-green-500' : 'bg-gray-700'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Status message */}
      {message && (
        <p className="text-center text-sm text-gray-400 animate-pulse">{message}</p>
      )}

      {step === 'error' && (
        <p className="text-center text-sm text-red-400">{message || 'An error occurred'}</p>
      )}
    </div>
  );
}

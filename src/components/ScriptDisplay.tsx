'use client';

import { ScriptResult } from '@/types/pipeline';

interface ScriptDisplayProps {
  script: ScriptResult;
}

export default function ScriptDisplay({ script }: ScriptDisplayProps) {
  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-5 space-y-4">
      <h2 className="text-lg font-semibold text-gray-100">Generated Script</h2>

      <div className="space-y-3">
        {script.hook && (
          <div className="bg-gray-900 rounded-lg p-3">
            <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider block mb-1">Hook</span>
            <p className="text-gray-200 text-sm leading-relaxed">{script.hook}</p>
          </div>
        )}

        {script.keyFacts && (
          <div className="bg-gray-900 rounded-lg p-3">
            <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider block mb-1">Key Facts</span>
            <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-line">{script.keyFacts}</p>
          </div>
        )}

        {script.cta && (
          <div className="bg-gray-900 rounded-lg p-3">
            <span className="text-xs font-semibold text-green-400 uppercase tracking-wider block mb-1">Call to Action</span>
            <p className="text-gray-200 text-sm leading-relaxed">{script.cta}</p>
          </div>
        )}
      </div>

      {script.keywords.length > 0 && (
        <div className="pt-2 border-t border-gray-700">
          <span className="text-xs text-gray-500">Keywords: </span>
          <span className="text-xs text-gray-400">{script.keywords.join(', ')}</span>
        </div>
      )}
    </div>
  );
}

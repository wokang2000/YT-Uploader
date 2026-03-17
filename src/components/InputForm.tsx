'use client';

import { useState } from 'react';

interface InputFormProps {
  onSubmit: (input: { type: 'text' | 'url'; value: string }) => void;
  disabled?: boolean;
}

export default function InputForm({ onSubmit, disabled }: InputFormProps) {
  const [activeTab, setActiveTab] = useState<'text' | 'url'>('text');
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = activeTab === 'text' ? text.trim() : url.trim();
    if (!value) return;
    onSubmit({ type: activeTab, value });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Tabs */}
      <div className="flex rounded-lg overflow-hidden border border-gray-700">
        <button
          type="button"
          onClick={() => setActiveTab('text')}
          className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
            activeTab === 'text'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-800 text-gray-400 hover:text-gray-200'
          }`}
        >
          Paste Article
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('url')}
          className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
            activeTab === 'url'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-800 text-gray-400 hover:text-gray-200'
          }`}
        >
          Enter URL
        </button>
      </div>

      {/* Input */}
      {activeTab === 'text' ? (
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your article text here..."
          rows={8}
          disabled={disabled}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none disabled:opacity-50"
        />
      ) : (
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com/article"
          disabled={disabled}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50"
        />
      )}

      <button
        type="submit"
        disabled={disabled || (activeTab === 'text' ? !text.trim() : !url.trim())}
        className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white font-semibold py-3 rounded-lg transition-colors"
      >
        Generate YouTube Short
      </button>
    </form>
  );
}

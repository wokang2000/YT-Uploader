'use client';

interface VideoOutputProps {
  videoUrl: string;
}

export default function VideoOutput({ videoUrl }: VideoOutputProps) {
  const filename = videoUrl.split('/').pop() || 'youtube-short.mp4';

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-5 space-y-4">
      <h2 className="text-lg font-semibold text-gray-100">Your YouTube Short</h2>

      <div className="flex justify-center">
        <div className="relative" style={{ maxWidth: 270 }}>
          <video
            src={videoUrl}
            controls
            playsInline
            className="rounded-lg w-full"
            style={{ aspectRatio: '9/16' }}
          />
        </div>
      </div>

      <a
        href={videoUrl}
        download={filename}
        className="block w-full text-center bg-green-600 hover:bg-green-500 text-white font-semibold py-3 rounded-lg transition-colors"
      >
        Download MP4
      </a>
    </div>
  );
}

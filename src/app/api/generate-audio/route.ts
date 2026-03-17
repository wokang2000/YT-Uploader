import { NextRequest, NextResponse } from 'next/server';
import { generateAudio } from '@/lib/generateAudio';

export async function POST(req: NextRequest) {
  try {
    const { script, jobId } = await req.json();
    if (!script || !jobId) {
      return NextResponse.json({ error: 'script and jobId are required' }, { status: 400 });
    }

    const result = await generateAudio(script, jobId);
    return NextResponse.json(result);
  } catch (err) {
    // Log full error details to backend console for debugging
    if (err && typeof err === 'object' && 'response' in err) {
      const axiosErr = err as { response?: { status?: number; data?: unknown } };
      console.error('ElevenLabs error status:', axiosErr.response?.status);
      console.error('ElevenLabs error body:', JSON.stringify(axiosErr.response?.data));
    } else {
      console.error('Audio error:', err);
    }
    const message = err instanceof Error ? err.message : 'Failed to generate audio';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

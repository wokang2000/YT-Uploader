import { NextRequest, NextResponse } from 'next/server';
import { fetchFootage } from '@/lib/fetchFootage';

export async function POST(req: NextRequest) {
  try {
    const { keywords, audioDuration, jobId } = await req.json();
    if (!keywords || !jobId) {
      return NextResponse.json({ error: 'keywords and jobId are required' }, { status: 400 });
    }

    const clips = await fetchFootage(keywords, audioDuration || 30, jobId);
    return NextResponse.json({ clips });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch footage';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

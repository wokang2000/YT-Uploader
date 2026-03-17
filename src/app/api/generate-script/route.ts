import { NextRequest, NextResponse } from 'next/server';
import { generateScript } from '@/lib/generateScript';
import { insertVideo } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { articleText, jobId } = await req.json();
    if (!articleText || typeof articleText !== 'string') {
      return NextResponse.json({ error: 'articleText is required' }, { status: 400 });
    }

    const result = await generateScript(articleText);

    if (jobId) {
      insertVideo({
        id: jobId,
        script: result.script,
        hook: result.hook,
        keyFacts: result.keyFacts,
        cta: result.cta,
        keywords: result.keywords,
      });
    }

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate script';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

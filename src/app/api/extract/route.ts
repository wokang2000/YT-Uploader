import { NextRequest, NextResponse } from 'next/server';
import { extractArticle } from '@/lib/extractArticle';

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'url is required' }, { status: 400 });
    }

    const articleText = await extractArticle(url);
    return NextResponse.json({ articleText });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to extract article';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

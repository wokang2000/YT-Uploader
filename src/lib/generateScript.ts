import Anthropic from '@anthropic-ai/sdk';
import { ScriptResult } from '@/types/pipeline';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are a YouTube Shorts scriptwriter. Create concise, engaging scripts for vertical short-form videos.

Return ONLY valid JSON in this exact format:
{
  "script": "HOOK: <attention-grabbing opening sentence>\\nKEY FACTS: <2-4 key facts from the article, one per line>\\nCTA: <call to action>",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"]
}

Rules:
- Write only what the article warrants. Do not pad or repeat to fill time.
- A minor story may need only 20 seconds of content. A complex story may approach 60 seconds. Never exceed 60 seconds.
- Do not add filler phrases like "today we're talking about" or repeat information.
- Keywords should be concrete, visual, and suitable for searching stock footage (e.g. "cityscape", "technology", "protest crowd").
- Script must be natural spoken language, not bullet points.`;

/**
 * Sends article text to Claude and parses the structured JSON response.
 * Returns the script split into hook / key facts / CTA sections, plus a
 * list of keywords for searching Pexels stock footage.
 */
export async function generateScript(articleText: string): Promise<ScriptResult> {
  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Create a YouTube Shorts script for this article:\n\n${articleText}`,
      },
    ],
  });

  const raw = message.content[0].type === 'text' ? message.content[0].text : '';

  let parsed: { script: string; keywords: string[] };

  try {
    parsed = JSON.parse(raw);
  } catch {
    // Fallback: extract JSON with regex
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('Failed to parse script JSON from Claude response');
    parsed = JSON.parse(match[0]);
  }

  const { script, keywords } = parsed;

  // Parse sections from script
  const hookMatch = script.match(/HOOK:\s*([\s\S]+?)(?:\n(?:KEY FACTS:|CTA:)|$)/);
  const keyFactsMatch = script.match(/KEY FACTS:\s*([\s\S]+?)(?:\nCTA:|$)/);
  const ctaMatch = script.match(/CTA:\s*([\s\S]+)$/);

  return {
    script,
    keywords: keywords || [],
    hook: hookMatch?.[1]?.trim() || '',
    keyFacts: keyFactsMatch?.[1]?.trim() || '',
    cta: ctaMatch?.[1]?.trim() || '',
  };
}

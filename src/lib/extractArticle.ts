import axios from 'axios';
import * as cheerio from 'cheerio';

/**
 * Fetches a URL and extracts the main article body text using cheerio.
 * Tries common article container selectors first; falls back to collecting
 * all <p> tags if none match. Strips nav/ads/footer noise before extracting.
 *
 * Limitation: Paywalled sites (NYT, WSJ) and JS-rendered pages will fail or
 * return minimal text. In those cases, paste the article text directly.
 *
 * Future improvement: Replace with a headless browser (Playwright) or a
 * dedicated extraction service to handle JS-rendered and paywalled content.
 */
export async function extractArticle(url: string): Promise<string> {
  const response = await axios.get(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    },
    timeout: 15000,
  });

  const $ = cheerio.load(response.data);

  // Remove noise elements
  $('script, style, nav, footer, aside, header, [role="navigation"], [role="banner"], [role="complementary"], .ad, .ads, .advertisement, .sidebar, .menu').remove();

  // Try to find main article content
  let text = '';

  const selectors = ['article', 'main', '[role="main"]', '.article-body', '.post-content', '.entry-content', '.story-body'];

  for (const selector of selectors) {
    const content = $(selector).text();
    if (content.trim().length > 200) {
      text = content;
      break;
    }
  }

  // Fallback: extract all paragraphs
  if (!text) {
    const paragraphs: string[] = [];
    $('p').each((_, el) => {
      const t = $(el).text().trim();
      if (t.length > 40) paragraphs.push(t);
    });
    text = paragraphs.join(' ');
  }

  // Normalize whitespace and trim to ~3000 chars
  text = text.replace(/\s+/g, ' ').trim();
  if (text.length > 3000) {
    text = text.slice(0, 3000);
    // Don't cut mid-word
    const lastSpace = text.lastIndexOf(' ');
    if (lastSpace > 2500) text = text.slice(0, lastSpace);
  }

  if (text.length < 100) {
    throw new Error('Could not extract meaningful article text from the URL.');
  }

  return text;
}

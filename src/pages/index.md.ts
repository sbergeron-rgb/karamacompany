import { allArticles } from '../lib/site';
import { homeTwin, markdownResponse } from './_markdown';

// Markdown twin of the home page, served at /index.md.
export async function GET() {
  return markdownResponse(homeTwin(await allArticles()));
}

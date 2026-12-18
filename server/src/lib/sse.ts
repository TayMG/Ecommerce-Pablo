import type { ContentSnapshot } from '../domain/contentService.js';

export function formatContentEvent(snapshot: ContentSnapshot): string {
  return `event: content\ndata: ${JSON.stringify(snapshot)}\n\n`;
}

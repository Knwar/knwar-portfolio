/** Shared helpers for the article reading experience (TOC anchors, etc.). */

export interface Heading {
  id: string;
  text: string;
  level: 2 | 3;
}

/** Turn a heading string into a stable URL-safe anchor id. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/** Flatten a PortableText block's spans into plain text. */
export function blockText(block: any): string {
  if (!block?.children) return '';
  return block.children.map((c: any) => c.text || '').join('');
}

/** Extract h2/h3 headings from a PortableText body for the table of contents. */
export function extractHeadings(body: any[] = []): Heading[] {
  return body
    .filter((b) => b?._type === 'block' && (b.style === 'h2' || b.style === 'h3'))
    .map((b) => {
      const text = blockText(b);
      return { id: slugify(text), text, level: b.style === 'h2' ? 2 : 3 } as Heading;
    })
    .filter((h) => h.text.length > 0);
}

import { createContext, useContext, useEffect } from 'react';

export const BASE_URL = 'https://knwar.com';
/** Share image used when a page passes no ogImage of its own. */
const DEFAULT_OG_IMAGE = `${BASE_URL}/og-default.png`;

/**
 * Build-time only: the prerenderer provides a holder here; SEOHead writes its
 * props into it during the server render, and `renderHeadTags` turns them into
 * the <title>/<meta>/<link> tags that go into the static HTML.
 */
export const SEOCollectorContext = createContext<{ seo: SEOHeadProps | null } | null>(null);

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function renderHeadTags(p: SEOHeadProps): string {
  const fullTitle = p.title.includes('Knwar') ? p.title : `${p.title} | Knwar`;
  const url = `${BASE_URL}${p.canonicalPath ?? '/'}`;
  const description = p.description;
  const image = p.ogImage || DEFAULT_OG_IMAGE;
  const tags = [
    `<title>${esc(fullTitle)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<meta name="robots" content="${p.noIndex ? 'noindex, nofollow' : 'index, follow'}" />`,
    // No canonical on noindex pages (e.g. 404): it would point at the home page.
    ...(p.noIndex ? [] : [`<link rel="canonical" href="${esc(url)}" />`]),
    `<meta property="og:title" content="${esc(fullTitle)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:type" content="${p.ogType ?? 'website'}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta name="twitter:card" content="${p.twitterCard ?? 'summary_large_image'}" />`,
    `<meta name="twitter:title" content="${esc(fullTitle)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:url" content="${esc(url)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
  ];
  return tags.join('\n    ');
}

export interface SEOHeadProps {
  title: string;
  description: string;
  canonicalPath?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  twitterCard?: 'summary' | 'summary_large_image';
  noIndex?: boolean;
}

/**
 * Dynamically updates <head> meta tags for SEO and social sharing.
 * Since this is a Vite SPA (client-side rendered), these updates
 * are primarily for social media crawlers that execute JavaScript
 * (Twitter, LinkedIn, Facebook) and for the browser tab title.
 */
export function SEOHead({
  title,
  description,
  canonicalPath = '/',
  ogImage,
  ogType = 'website',
  twitterCard = 'summary_large_image',
  noIndex = false,
}: SEOHeadProps) {
  const collector = useContext(SEOCollectorContext);
  if (collector) {
    collector.seo = { title, description, canonicalPath, ogImage, ogType, twitterCard, noIndex };
  }

  useEffect(() => {
    const fullTitle = title.includes('Knwar') ? title : `${title} | Knwar`;
    const canonicalUrl = `${BASE_URL}${canonicalPath}`;

    // Title
    document.title = fullTitle;

    // Helper to set or create a meta tag
    const setMeta = (attr: string, key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    // Primary meta tags
    setMeta('name', 'description', description);
    setMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');

    // Open Graph
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('property', 'og:type', ogType);
    const image = ogImage || DEFAULT_OG_IMAGE;
    setMeta('property', 'og:image', image);

    // Twitter Card
    setMeta('name', 'twitter:card', twitterCard);
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:url', canonicalUrl);
    setMeta('name', 'twitter:image', image);

    // Canonical URL
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (noIndex) {
      // No canonical on noindex pages (e.g. 404).
      canonical?.remove();
    } else {
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', canonicalUrl);
    }

    // Cleanup: reset to defaults when component unmounts
    return () => {
      document.title = 'Knwar — I Ship Apps | Flutter & AI Developer';
    };
  }, [title, description, canonicalPath, ogImage, ogType, twitterCard, noIndex]);

  return null;
}

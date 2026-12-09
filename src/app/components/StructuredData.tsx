interface StructuredDataProps {
  data: Record<string, any>;
}

/**
 * Renders a JSON-LD structured data script tag for SEO.
 * Pass any schema.org-compatible data object.
 */
export function StructuredData({ data }: StructuredDataProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

// Pre-built schema for the homepage (Person + WebSite)
export const homepageSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person',
      name: 'Knwar',
      url: 'https://knwar.com',
      jobTitle: 'Mobile Developer & Engineer',
      description:
        'Mobile developer with 12+ years of experience shipping Flutter, Swift, Node.js and full-stack projects.',
      knowsAbout: ['Flutter', 'Dart', 'Swift', 'Node.js', 'Python', 'React', 'AWS', 'Firebase'],
      sameAs: [
        'https://github.com/knwar',
        'https://www.linkedin.com/in/knwar',
        'https://x.com/knwar_dev',
        'https://instagram.com/knwar.dev',
        'https://youtube.com/@Knwar_dev',
      ],
    },
    {
      '@type': 'WebSite',
      name: 'Knwar Portfolio',
      url: 'https://knwar.com',
      description:
        'Portfolio showcasing 12+ years of shipped mobile and full-stack projects.',
    },
  ],
};

// Builder for article/log pages
export function buildArticleSchema(params: {
  title: string;
  description: string;
  url: string;
  datePublished: string;
  dateModified?: string;
  image?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: params.title,
    description: params.description,
    url: params.url,
    datePublished: params.datePublished,
    dateModified: params.dateModified || params.datePublished,
    ...(params.image && { image: params.image }),
    author: {
      '@type': 'Person',
      name: 'Knwar',
      url: 'https://knwar.com',
    },
    publisher: {
      '@type': 'Person',
      name: 'Knwar',
      url: 'https://knwar.com',
    },
  };
}

/**
 * One ld+json script holding one object. `<` is escaped so a CMS string
 * containing "</script>" cannot close the tag early.
 */
function JsonLd({ data }: StructuredDataProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

const CREATOR = { '@type': 'Person', name: 'Knwar', url: 'https://knwar.com' };

// Project/case study pages: one SoftwareApplication per page.
export function SoftwareAppLd(props: {
  name: string;
  description: string;
  url: string;
  operatingSystem?: string;
  image?: string;
  datePublished?: string;
}) {
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: props.name,
        description: props.description,
        applicationCategory: 'MobileApplication',
        ...(props.operatingSystem && { operatingSystem: props.operatingSystem }),
        url: props.url,
        ...(props.image && { image: props.image }),
        ...(props.datePublished && { datePublished: props.datePublished }),
        creator: CREATOR,
      }}
    />
  );
}

export interface LdLink {
  name: string;
  url: string;
}

// Breadcrumb trail, first item first (Home > Section > Page).
export function BreadcrumbLd({ items }: { items: LdLink[] }) {
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((it, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: it.name,
          item: it.url,
        })),
      }}
    />
  );
}

// List pages (/projects, /logs). Renders nothing when the list is empty.
export function CollectionLd(props: { name: string; url: string; items: LdLink[] }) {
  if (props.items.length === 0) return null;
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: props.name,
        url: props.url,
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: props.items.map((it, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: it.url,
            name: it.name,
          })),
        },
      }}
    />
  );
}

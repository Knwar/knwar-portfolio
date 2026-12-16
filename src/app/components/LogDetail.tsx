import { useParams, Link } from 'react-router-dom';
import { urlFor, sanityImg, imgLoading } from '../../sanity/client';
import { useSanityQuery } from '../../sanity/useSanityQuery';
import { formatLongDate } from '../../sanity/format';
import { POST_BY_SLUG_QUERY, POSTS_QUERY } from '../../sanity/queries';
import { Navigation } from './Navigation';
import { Footer } from './Footer';
import { PortableText } from '@portabletext/react';
import { ArrowLeft, Twitter, Linkedin, Copy } from 'lucide-react';
import { SEOHead, BASE_URL } from './SEOHead';
import { StructuredData, buildArticleSchema, BreadcrumbLd } from './StructuredData';
import { Tag } from './Tag';
import { ReadingProgress } from './ReadingProgress';
import { TableOfContents } from './TableOfContents';
import { ShareRail } from './ShareRail';
import { AuthorCard } from './AuthorCard';
import { CodeBlock } from './CodeBlock';
import { ArticleNav, NavEntry } from './ArticleNav';
import { SidebarPosts } from './SidebarPosts';
import { extractHeadings, slugify, blockText } from './articleUtils';

interface RelatedPost {
  _id: string;
  title: string;
  slug: string;
  publishedAt: string;
}

interface LogDetailData {
  _id: string;
  title: string;
  slug: string;
  type: string;
  excerpt: string;
  body: any[];
  mainImage: any;
  author: string;
  category: string;
  publishedAt: string;
  readTime: string;
  externalLink: string;
  relatedPosts: RelatedPost[];
  seoTitle?: string;
  metaDescription?: string;
  keywords?: string[]; // Note: schema has 'focusKeyword' string, array not yet in query/schema fully
}

// The article column is max-w-[720px].
const ARTICLE_SIZES = '(min-width: 768px) 720px, 100vw';

const ptComponents = {
  types: {
    image: ({ value }: any) => {
      if (!value?.asset?._ref) {
        return null;
      }
      return (
        <figure className="my-8 breakout not-prose">
          <img
            {...sanityImg(value, { widths: [400, 800, 1200] })}
            sizes={ARTICLE_SIZES}
            alt={value.alt || 'Log image'}
            className="w-full h-auto border border-hairline"
            {...imgLoading(false)}
          />
          {value.caption && (
            <figcaption className="mt-2.5 text-center font-mono text-[11px] tracking-wider uppercase text-ink-faint">
              {value.caption}
            </figcaption>
          )}
        </figure>
      );
    },
    code: ({ value }: any) => <CodeBlock code={value.code} language={value.language} />,
  },
  block: {
    h2: ({ children, value }: any) => (
      <h2 id={slugify(blockText(value))} className="anchor-offset">{children}</h2>
    ),
    h3: ({ children, value }: any) => (
      <h3 id={slugify(blockText(value))} className="anchor-offset">{children}</h3>
    ),
  }
};

export function LogDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data: logData, loading } = useSanityQuery<LogDetailData | null>(
    POST_BY_SLUG_QUERY,
    { slug },
    !!slug,
  );
  const log = logData ?? null;
  // Date-ordered (newest-first) post list, reused for sidebar + prev/next.
  const { data: postsData } = useSanityQuery<any[]>(POSTS_QUERY);
  const allPosts = postsData ?? [];
  const i = allPosts.findIndex((p) => p.slug === slug);
  const next: NavEntry | null =
    i > 0 ? { title: allPosts[i - 1].title, slug: allPosts[i - 1].slug } : null;
  const prev: NavEntry | null =
    i !== -1 && i < allPosts.length - 1 ? { title: allPosts[i + 1].title, slug: allPosts[i + 1].slug } : null;

  if (loading) return <div className="min-h-screen bg-paper text-ink flex items-center justify-center font-mono">Loading...</div>;
  if (!log) return <div className="min-h-screen bg-paper text-ink flex items-center justify-center font-mono">Log not found.</div>;

  const logImageUrl = log.mainImage ? urlFor(log.mainImage).width(1200).height(675).url() : undefined;
  const headings = extractHeadings(log.body);

  // Similar posts: prefer same category, fall back to most recent.
  const otherPosts = allPosts.filter((p) => p.slug !== slug);
  const sameCategory = log.category
    ? otherPosts.filter((p) => p.category === log.category)
    : [];
  const similar = (sameCategory.length > 0 ? sameCategory : otherPosts).slice(0, 5);
  const similarLabel = sameCategory.length > 0 ? `More in ${log.category}` : 'More logs';

  return (
    <>
      <SEOHead
        title={log.seoTitle || log.title}
        description={log.metaDescription || log.excerpt || `Read ${log.title} by Knwar`}
        canonicalPath={`/log/${slug}`}
        ogImage={logImageUrl}
        ogType="article"
      />
      <StructuredData
        data={buildArticleSchema({
          title: log.seoTitle || log.title,
          description: log.metaDescription || log.excerpt || `Read ${log.title} by Knwar`,
          url: `https://knwar.com/log/${slug}`,
          datePublished: log.publishedAt,
          image: logImageUrl,
        })}
      />
      <BreadcrumbLd
        items={[
          { name: 'Home', url: `${BASE_URL}/` },
          { name: 'Logs', url: `${BASE_URL}/logs` },
          { name: log.title, url: `${BASE_URL}/log/${slug}` },
        ]}
      />
      <header>
        <Navigation />
      </header>
      <ReadingProgress />
      <article className="min-h-screen bg-paper text-ink pt-24 pb-16">
        <div className="container-page">
          {/* Full-width title header */}
          <div className="mx-auto max-w-[720px] xl:max-w-[1180px] mb-10">
            <Link to="/logs" className="inline-flex items-center gap-2 text-xs tracking-wider text-ink-muted hover:text-ink transition-colors mb-6 font-mono">
              <ArrowLeft size={14} />
              INDEX / LOGS
            </Link>

            <div className="flex flex-wrap gap-3 items-center mb-5 text-xs font-mono text-ink-muted">
              <span>{formatLongDate(log.publishedAt)}</span>
              {log.readTime && (
                <>
                  <span>//</span>
                  <span>{log.readTime}</span>
                </>
              )}
              {log.author && (
                <>
                  <span>//</span>
                  <span className="uppercase">BY {log.author}</span>
                </>
              )}
              {log.type && (
                <Tag variant={log.type.toUpperCase() === 'VIDEO' ? 'video' : 'default'}>{log.type}</Tag>
              )}
            </div>

            <h1 className="font-display uppercase text-[clamp(30px,5.5vw,64px)] mb-6 leading-[0.95] tracking-tight">
              {log.title}
            </h1>

            {log.excerpt && (
              <p className="font-sans text-lg text-ink-muted leading-relaxed max-w-3xl">
                {log.excerpt}
              </p>
            )}
          </div>

          {/* Full-width cover */}
          {log.mainImage && (
            <div className="mx-auto max-w-[720px] xl:max-w-[1180px] mb-12">
              <img
                {...sanityImg(log.mainImage, { widths: [400, 800, 1200], ratio: 16 / 9 })}
                sizes={ARTICLE_SIZES}
                alt={log.title}
                className="w-full h-auto aspect-video object-cover border border-hairline"
                {...imgLoading(true)}
              />
            </div>
          )}

          {/* Three-zone row: left section | article content | right section */}
          <div className="xl:grid xl:grid-cols-[180px_minmax(0,720px)_200px] xl:gap-x-10 xl:justify-center">
            {/* Left section — sticky table of contents */}
            <aside className="hidden xl:block">
              <div className="sticky top-24">
                <TableOfContents headings={headings} />
              </div>
            </aside>

            {/* Article content */}
            <div className="w-full max-w-[720px] mx-auto xl:mx-0 xl:max-w-none">
              {/* Mobile TOC */}
              {headings.length > 0 && (
                <details className="xl:hidden mb-10 border border-hairline group">
                  <summary className="cursor-pointer list-none px-4 py-3 font-mono text-[11px] tracking-[0.15em] uppercase text-ink-muted flex items-center justify-between">
                    On this page
                    <span className="transition-transform group-open:rotate-180">▾</span>
                  </summary>
                  <div className="px-4 pb-4">
                    <TableOfContents headings={headings} />
                  </div>
                </details>
              )}

              {/* Content */}
              <div className="prose prose-invert prose-lg max-w-none mb-12 font-sans prose-headings:font-mono prose-headings:uppercase prose-headings:tracking-tight prose-a:text-brand prose-a:no-underline hover:prose-a:underline prose-strong:text-ink prose-code:text-ink prose-code:before:content-none prose-code:after:content-none prose-blockquote:border-brand prose-blockquote:text-ink-muted prose-img:my-0">
                <PortableText value={log.body} components={ptComponents} />
              </div>

              {/* Mobile / fallback share row */}
              <div className="xl:hidden border-t border-hairline pt-6 flex justify-between items-center">
                <div className="font-mono text-xs tracking-[0.1em] text-ink-muted uppercase">
                  Share this log
                </div>
                <div className="flex gap-4">
                  <button
                    className="p-2 hover:bg-paper-2 hover:text-brand transition-colors"
                    onClick={() => {
                      const url = encodeURIComponent(window.location.href);
                      const text = encodeURIComponent(log.title);
                      window.open(`https://twitter.com/intent/tweet?url=${url}&text=${text}`, '_blank', 'noopener,noreferrer');
                    }}
                    aria-label="Share on Twitter"
                  >
                    <Twitter size={20} />
                  </button>
                  <button
                    className="p-2 hover:bg-paper-2 hover:text-brand transition-colors"
                    onClick={() => {
                      const url = encodeURIComponent(window.location.href);
                      window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}`, '_blank', 'noopener,noreferrer');
                    }}
                    aria-label="Share on LinkedIn"
                  >
                    <Linkedin size={20} />
                  </button>
                  <button
                    className="p-2 hover:bg-paper-2 hover:text-brand transition-colors"
                    onClick={() => {
                      navigator.clipboard.writeText(window.location.href).then(() => {
                        alert('Link copied to clipboard!');
                      });
                    }}
                    aria-label="Copy link"
                  >
                    <Copy size={20} />
                  </button>
                </div>
              </div>

              {/* Author bio */}
              <AuthorCard />

              {/* Prev / Next */}
              <ArticleNav prev={prev} next={next} />

              {/* Related Logs */}
              {log.relatedPosts && log.relatedPosts.length > 0 && (
                <div className="mt-12 border-t border-hairline pt-8">
                  <h3 className="font-mono font-bold text-lg mb-5">
                    <span className="text-ink-faint">// </span>RELATED LOGS
                  </h3>
                  <div className="border-t border-hairline">
                    {log.relatedPosts.map((post) => (
                      <Link key={post._id} to={`/log/${post.slug}`} className="block group border-b border-hairline py-3">
                        <div className="flex justify-between items-baseline gap-4">
                          <h4 className="font-sans text-base group-hover:text-brand transition-colors">{post.title}</h4>
                          <span className="font-mono text-xs text-ink-muted flex-shrink-0">{formatLongDate(post.publishedAt)}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right section — sticky share rail + similar articles */}
            <aside className="hidden xl:block">
              <div className="sticky top-24 space-y-10">
                <ShareRail title={log.title} />
                <SidebarPosts label={similarLabel} posts={similar} />
              </div>
            </aside>
          </div>
        </div>
      </article>
      <Footer />
    </>
  );
}

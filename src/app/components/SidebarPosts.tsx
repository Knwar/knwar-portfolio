import { Link } from 'react-router-dom';

export interface SidebarPost {
  _id: string;
  title: string;
  slug: string;
  publishedAt?: string;
}

/** Compact list of related/recent posts for the article sidebar. */
export function SidebarPosts({ label, posts }: { label: string; posts: SidebarPost[] }) {
  if (posts.length === 0) return null;

  return (
    <nav aria-label={label}>
      <p className="font-mono text-[10px] tracking-[0.15em] uppercase text-ink-faint border-t border-hairline pt-3 mb-4">
        {label}
      </p>
      <ul className="space-y-4">
        {posts.map((p) => (
          <li key={p._id}>
            <Link to={`/log/${p.slug}`} className="group block">
              {p.publishedAt && (
                <span className="font-mono text-[10px] tracking-wider text-ink-faint">
                  {new Date(p.publishedAt).toLocaleDateString()}
                </span>
              )}
              <span className="block font-sans text-sm leading-snug text-ink-muted group-hover:text-brand transition-colors mt-1">
                {p.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

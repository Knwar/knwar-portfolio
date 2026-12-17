import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export interface NavEntry {
  title: string;
  slug: string;
}

/** Previous / next sequential article navigation. */
export function ArticleNav({ prev, next }: { prev?: NavEntry | null; next?: NavEntry | null }) {
  if (!prev && !next) return null;

  return (
    <nav
      aria-label="More logs"
      className="mt-12 grid grid-cols-1 sm:grid-cols-2 gap-px bg-hairline border border-hairline"
    >
      {prev ? (
        <Link to={`/log/${prev.slug}`} className="group bg-paper p-5 hover:bg-paper-2 transition-colors">
          <span className="flex items-center gap-2 font-mono text-[10px] tracking-[0.15em] uppercase text-ink-faint mb-2">
            <ArrowLeft size={12} /> Previous
          </span>
          <span className="font-sans text-base leading-snug group-hover:text-brand transition-colors line-clamp-2">
            {prev.title}
          </span>
        </Link>
      ) : (
        <span className="hidden sm:block bg-paper" />
      )}

      {next && (
        <Link
          to={`/log/${next.slug}`}
          className="group bg-paper p-5 hover:bg-paper-2 transition-colors sm:text-right"
        >
          <span className="flex items-center gap-2 sm:justify-end font-mono text-[10px] tracking-[0.15em] uppercase text-ink-faint mb-2">
            Next <ArrowRight size={12} />
          </span>
          <span className="font-sans text-base leading-snug group-hover:text-brand transition-colors line-clamp-2">
            {next.title}
          </span>
        </Link>
      )}
    </nav>
  );
}

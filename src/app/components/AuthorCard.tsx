import { Link } from 'react-router-dom';
import { YouTubeCTA } from './YouTubeCTA';

/** End-of-article author block — credibility + a quiet path to working together. */
export function AuthorCard() {
  return (
    <div className="mt-14 border border-hairline bg-paper-2/40 p-6 md:p-8">
      <div className="flex flex-col sm:flex-row gap-6">
        <img
          src="/about-portrait.jpg"
          alt="Knwar"
          className="w-20 h-20 object-cover border border-hairline grayscale flex-shrink-0"
        />
        <div className="flex-1">
          <p className="font-mono text-[10px] tracking-[0.15em] uppercase text-ink-faint mb-2">
            Written by
          </p>
          <h3 className="font-display uppercase tracking-tight text-2xl leading-none mb-3">
            Knwar
          </h3>
          <p className="font-sans text-sm text-ink-muted leading-relaxed mb-5">
            Mobile &amp; full-stack developer, ten years deep — Flutter, Swift, AI
            and the backend to back it up. I build products end-to-end and write
            down exactly how. Currently taking on new projects and select roles.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              to="/about"
              className="font-mono text-xs tracking-wider uppercase hover:text-brand transition-colors"
            >
              About me →
            </Link>
            <Link
              to="/projects"
              className="font-mono text-xs tracking-wider uppercase hover:text-brand transition-colors"
            >
              View work →
            </Link>
            <a
              href="mailto:contact@knwar.com"
              className="font-mono text-xs tracking-wider uppercase text-brand hover:underline"
            >
              Get in touch ↗
            </a>
            <YouTubeCTA size="sm" />
          </div>
        </div>
      </div>
    </div>
  );
}

import { SectionHeader } from './SectionHeader';
import { techIcons as stack } from './techIcons';

// Icons are inline SVGs in their brand colours (see techIcons.ts), so the
// section makes no requests to an icon CDN.
export function TechStack() {
  return (
    <section id="tech-stack" className="py-8 md:py-12 bg-paper text-ink">
      <div className="container-page">
        <SectionHeader index="04" label="Stack" count={stack.length} />

        {/* Logo grid — 7 per row / 2 rows on desktop, borderless */}
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-y-10 gap-x-4">
          {stack.map((tech) => (
            <div
              key={tech.name}
              className="group flex flex-col items-center justify-center gap-3"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                width={64}
                height={64}
                fill={tech.color}
                aria-hidden="true"
                focusable="false"
                className="w-12 h-12 md:w-16 md:h-16 transition-transform duration-300 group-hover:scale-110"
              >
                <path d={tech.path} />
              </svg>
              <span className="font-mono font-bold text-[11px] tracking-wider uppercase text-ink-muted group-hover:text-ink transition-colors text-center">
                {tech.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

import { SectionHeader } from './SectionHeader';

// Brand icons are SVG files served from the site (public/icons/tech, see the
// README there), not an icon CDN. Files rather than inline SVG so their path
// data (about 22 KB) stays out of the home page's JavaScript.
const stack = [
  { name: 'Flutter', icon: 'flutter' },
  { name: 'Dart', icon: 'dart' },
  { name: 'Swift', icon: 'swift' },
  { name: 'Node.js', icon: 'node-js' },
  { name: 'Express', icon: 'express' },
  { name: 'MySQL', icon: 'mysql' },
  { name: 'PostgreSQL', icon: 'postgresql' },
  { name: 'MongoDB', icon: 'mongodb' },
  { name: 'Firebase', icon: 'firebase' },
  { name: 'Supabase', icon: 'supabase' },
  { name: 'React', icon: 'react' },
  { name: 'Vue', icon: 'vue' },
  { name: 'AWS', icon: 'aws' },
  { name: 'Google Cloud', icon: 'google-cloud' },
];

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
              <img
                src={`/icons/tech/${tech.icon}.svg`}
                alt=""
                aria-hidden
                width={64}
                height={64}
                loading="lazy"
                decoding="async"
                className="w-12 h-12 md:w-16 md:h-16 transition-transform duration-300 group-hover:scale-110"
              />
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

import { SectionHeader } from './SectionHeader';

// Brand icons are SVG files served from the site (public/icons/tech, see the
// README there), not an icon CDN. Files rather than inline SVG so their path
// data (about 22 KB) stays out of the home page's JavaScript.
const stack = [
  { name: 'Flutter', icon: 'flutter' },
  { name: 'Node.js', icon: 'node-js' },
  { name: 'Swift', icon: 'swift' },
  { name: 'React', icon: 'react' },
  { name: 'MongoDB', icon: 'mongodb' },
  { name: 'MySQL', icon: 'mysql' },
];

export function TechStack() {
  return (
    <section id="tech-stack" className="py-8 md:py-12 bg-paper text-ink">
      <div className="container-page">
        <SectionHeader index="04" label="Stack" count={stack.length} />

        {/* Logo row — single line at every width, borderless */}
        <div className="grid grid-cols-6 gap-x-2 md:gap-x-4">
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
                className="w-8 h-8 sm:w-12 sm:h-12 md:w-16 md:h-16 transition-transform duration-300 group-hover:scale-110"
              />
              <span className="font-mono font-bold text-[9px] sm:text-[11px] tracking-wider uppercase text-ink-muted group-hover:text-ink transition-colors text-center">
                {tech.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

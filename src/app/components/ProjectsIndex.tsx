import { Navigation } from './Navigation';
import { Footer } from './Footer';
import { useSanityQuery } from '../../sanity/useSanityQuery';
import { PROJECTS_QUERY } from '../../sanity/queries';
import { SEOHead, BASE_URL } from './SEOHead';
import { CollectionLd } from './StructuredData';
import { ProjectCard, Project } from './ProjectGrid';

const PAGE_TITLE = 'Projects — Shipped Apps & Case Studies | Knwar';

export function ProjectsIndex() {
  const { data, loading } = useSanityQuery<Project[]>(PROJECTS_QUERY);
  const projects = data ?? [];

  return (
    <>
      <SEOHead
        title={PAGE_TITLE}
        description="All shipped projects and case studies — Flutter, Swift and full-stack apps built by Knwar."
        canonicalPath="/projects"
      />
      <CollectionLd
        name={PAGE_TITLE}
        url={`${BASE_URL}/projects`}
        items={projects.map((p) => ({ name: p.title, url: `${BASE_URL}/project/${p.slug}` }))}
      />
      <header>
        <Navigation />
      </header>
      <main className="bg-paper text-ink min-h-screen pt-24 pb-16">
        <div className="container-page">
          {/* Header */}
          <div className="mb-8">
            <p className="font-mono text-[11px] tracking-[0.15em] uppercase text-ink-muted border-t-2 border-ink pt-3 mb-3">
              Index{projects.length > 0 && ` / (${String(projects.length).padStart(2, '0')})`}
            </p>
            <h1 className="font-display uppercase tracking-tight leading-[0.95] text-[clamp(28px,4.5vw,56px)] mb-4">
              Projects
            </h1>
            <p className="font-sans text-sm text-ink-muted">
              Shipped apps and case studies — some live in users' hands, others in active development.
            </p>
          </div>

          {loading ? (
            <p className="font-mono">Loading projects...</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {projects.map((project, i) => (
                <ProjectCard
                  key={project._id}
                  project={project}
                  index={i}
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  priority={i === 0}
                />
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

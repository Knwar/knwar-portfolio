import { Routes, Route, useLocation, matchRoutes } from 'react-router-dom';
import { useEffect, Suspense } from 'react';
import { lazyWithPreload } from './lazyWithPreload';
import { Navigation } from './components/Navigation';
import { Hero } from './components/Hero';
import { ProjectGrid } from './components/ProjectGrid';
import { Logs } from './components/Logs';
import { About } from './components/About';
import { TechStack } from './components/TechStack';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { MiniKnwarLoader } from './components/mini/MiniKnwarLoader';
// Non-home routes are code-split so the homepage bundle stays small.
// lazyRoute() (see lazyWithPreload.tsx) lets prerendering and hydration load a
// route's code before React renders it.
const lazyRoute = lazyWithPreload;

// The project page also needs its gallery chunk (embla carousel); fetch both in
// parallel and have the gallery ready before the page renders or hydrates.
const CaseStudy = lazyRoute(() =>
  Promise.all([import('./components/CaseStudy'), import('./components/ProjectGallery')]).then(
    async ([m]) => {
      await m.ProjectGallery.preload();
      return m.CaseStudy;
    },
  ),
);
const LogDetail = lazyRoute(() => import('./components/LogDetail').then((m) => m.LogDetail));
const LogsIndex = lazyRoute(() => import('./components/LogsIndex').then((m) => m.LogsIndex));
const AboutPage = lazyRoute(() => import('./components/AboutPage').then((m) => m.AboutPage));
const NotFound = lazyRoute(() => import('./components/NotFound').then((m) => m.NotFound));
const ProjectsIndex = lazyRoute(() => import('./components/ProjectsIndex').then((m) => m.ProjectsIndex));
const ProjectLegalPage = lazyRoute(() => import('./components/ProjectLegalPage').then((m) => m.ProjectLegalPage));

// Single source of truth for URL -> page, shared by <Routes> and preloadRoute().
const ROUTES: { path: string; Page: React.ComponentType & { preload?: () => Promise<unknown> } }[] = [
  { path: '/', Page: HomePage },
  { path: '/projects', Page: ProjectsIndex },
  { path: '/project/:slug', Page: CaseStudy },
  { path: '/project/:slug/:pageType', Page: ProjectLegalPage },
  { path: '/log/:slug', Page: LogDetail },
  { path: '/logs', Page: LogsIndex },
  { path: '/about', Page: AboutPage },
  { path: '*', Page: NotFound },
];

/** Load the code for the page at `pathname` before rendering/hydrating it. */
export async function preloadRoute(pathname: string) {
  const match = matchRoutes(ROUTES, pathname)?.[0]?.route as (typeof ROUTES)[number] | undefined;
  await match?.Page.preload?.();
}
import { SEOHead } from './components/SEOHead';
import { StructuredData, homepageSchema } from './components/StructuredData';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function HomePage() {
  return (
    <>
      <SEOHead
        title="Knwar — I Ship Apps | Flutter & AI Developer"
        description="12+ years of shipping Flutter, Swift & full-stack apps — built in public, broken down with zero fluff. Case studies, dev logs and engineering that ships."
        canonicalPath="/"
      />
      <StructuredData data={homepageSchema} />
      <header>
        <Navigation />
      </header>
      <main>
        <Hero />
        <ProjectGrid />
        <Logs />
        <About />
        <TechStack />
        <Contact />
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<div className="min-h-screen bg-paper" />}>
      <Routes>
        {ROUTES.map(({ path, Page }) => (
          <Route key={path} path={path} element={<Page />} />
        ))}
      </Routes>
      </Suspense>
      <MiniKnwarLoader />
    </>
  );
}

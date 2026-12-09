import { Routes, Route, useLocation, matchRoutes } from 'react-router-dom';
import { useEffect, lazy, Suspense } from 'react';
import { Navigation } from './components/Navigation';
import { Hero } from './components/Hero';
import { ProjectGrid } from './components/ProjectGrid';
import { Logs } from './components/Logs';
import { About } from './components/About';
import { TechStack } from './components/TechStack';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
// Non-home routes are code-split so the homepage bundle stays small.
//
// lazyRoute() is React.lazy plus a preload() hook. Prerendering and hydration
// both need the route's code to be loaded *before* React renders it (otherwise
// the server would emit only the Suspense fallback, and the browser would
// hydrate against a fallback). Once preload() has resolved, the wrapper
// renders the real component directly, with no Suspense in between.
function lazyRoute<P extends object>(load: () => Promise<React.ComponentType<P>>) {
  let Loaded: React.ComponentType<P> | null = null;
  let pending: Promise<unknown> | null = null;
  const preload = () => (pending ??= load().then((c) => { Loaded = c; }));
  const Lazy = lazy(() => preload().then(() => ({ default: Loaded! })));
  const Route = (props: P) => (Loaded ? <Loaded {...props} /> : <Lazy {...(props as any)} />);
  Route.preload = preload;
  return Route;
}

const CaseStudy = lazyRoute(() => import('./components/CaseStudy').then((m) => m.CaseStudy));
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
        description="Ten years of shipping Flutter, Swift & full-stack apps — built in public, broken down with zero fluff. Case studies, dev logs and engineering that ships."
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
    </>
  );
}

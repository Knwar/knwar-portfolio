import { Routes, Route, useLocation } from 'react-router-dom';
import { useEffect, lazy, Suspense } from 'react';
import { Navigation } from './components/Navigation';
import { Hero } from './components/Hero';
import { ProjectGrid } from './components/ProjectGrid';
import { Logs } from './components/Logs';
import { About } from './components/About';
import { TechStack } from './components/TechStack';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
// Non-home routes are code-split so the homepage bundle stays small
const CaseStudy = lazy(() => import('./components/CaseStudy').then((m) => ({ default: m.CaseStudy })));
const LogDetail = lazy(() => import('./components/LogDetail').then((m) => ({ default: m.LogDetail })));
const LogsIndex = lazy(() => import('./components/LogsIndex').then((m) => ({ default: m.LogsIndex })));
const AboutPage = lazy(() => import('./components/AboutPage').then((m) => ({ default: m.AboutPage })));
const NotFound = lazy(() => import('./components/NotFound').then((m) => ({ default: m.NotFound })));
const ProjectsIndex = lazy(() => import('./components/ProjectsIndex').then((m) => ({ default: m.ProjectsIndex })));
const ProjectLegalPage = lazy(() => import('./components/ProjectLegalPage').then((m) => ({ default: m.ProjectLegalPage })));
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
        <Route path="/" element={<HomePage />} />
        <Route path="/projects" element={<ProjectsIndex />} />
        <Route path="/project/:slug" element={<CaseStudy />} />
        <Route path="/project/:slug/:pageType" element={<ProjectLegalPage />} />
        <Route path="/log/:slug" element={<LogDetail />} />
        <Route path="/logs" element={<LogsIndex />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </>
  );
}

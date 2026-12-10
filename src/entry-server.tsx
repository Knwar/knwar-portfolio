import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App, { preloadRoute } from './app/App.tsx';
import { SEOCollectorContext, renderHeadTags, type SEOHeadProps } from './app/components/SEOHead';
import { seedStore, resetStore, startTracking, stopTracking } from './sanity/useSanityQuery';
import { client } from './sanity/client';
import {
  PROJECTS_QUERY,
  POSTS_QUERY,
  PROJECT_BY_SLUG_QUERY,
  POST_BY_SLUG_QUERY,
  PROJECT_LEGAL_QUERY,
} from './sanity/queries';

// Everything the build script (scripts/prerender.mjs) needs from the app.
export { client, seedStore, resetStore };
export const queries = {
  PROJECTS_QUERY,
  POSTS_QUERY,
  PROJECT_BY_SLUG_QUERY,
  POST_BY_SLUG_QUERY,
  PROJECT_LEGAL_QUERY,
};

export function queryKeyFor(query: string, params?: Record<string, unknown>) {
  return `${query}::${params ? JSON.stringify(params) : ''}`;
}

/** Render one route to HTML. The Sanity cache must already be seeded. */
export async function renderRoute(url: string) {
  await preloadRoute(url);
  const collector: { seo: SEOHeadProps | null } = { seo: null };
  startTracking();
  let html: string;
  try {
    html = renderToString(
      <StrictMode>
        <SEOCollectorContext.Provider value={collector}>
          <StaticRouter location={url}>
            <App />
          </StaticRouter>
        </SEOCollectorContext.Provider>
      </StrictMode>,
    );
  } catch (err) {
    stopTracking();
    throw err;
  }
  const data = stopTracking();
  return {
    html,
    head: collector.seo ? renderHeadTags(collector.seo) : '',
    data,
    seo: collector.seo,
  };
}

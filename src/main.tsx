import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App, { preloadRoute } from './app/App.tsx';
import { seedStore } from './sanity/useSanityQuery';
import './styles/index.css';

const container = document.getElementById('root')!;

// Prerendered pages embed the Sanity results they were built from.
const dataEl = document.getElementById('__SANITY_DATA__');
if (dataEl?.textContent) {
  try {
    seedStore(JSON.parse(dataEl.textContent));
  } catch (err) {
    console.error('Could not read embedded page data', err);
  }
}

const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

const normalize = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);

// Only hydrate when the HTML in the page was prerendered for this exact URL.
// If the host served a fallback page (e.g. the home page for an address that
// was not prerendered), render from scratch instead of "hydrating" mismatched markup.
const prerenderedFor = container.getAttribute('data-prerendered-path');
if (prerenderedFor !== null && normalize(prerenderedFor) === normalize(window.location.pathname)) {
  // The page's code must be loaded before hydrating, otherwise the lazy route
  // would show its Suspense fallback and not match the prerendered markup.
  preloadRoute(window.location.pathname)
    .catch(() => {})
    .finally(() => hydrateRoot(container, app));
} else {
  container.innerHTML = '';
  createRoot(container).render(app);
}

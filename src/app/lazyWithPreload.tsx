import { lazy } from 'react';

// React.lazy plus a preload() hook. Prerendering and hydration both need the
// component's code to be loaded *before* React renders it (otherwise the server
// would emit only the Suspense fallback, and the browser would hydrate against
// a fallback). Once preload() has resolved, the wrapper renders the real
// component directly, with no suspension.
export function lazyWithPreload<P extends object>(load: () => Promise<React.ComponentType<P>>) {
  let Loaded: React.ComponentType<P> | null = null;
  let pending: Promise<unknown> | null = null;
  const preload = () => (pending ??= load().then((c) => { Loaded = c; }));
  const Lazy = lazy(() => preload().then(() => ({ default: Loaded! })));
  const Component = (props: P) => (Loaded ? <Loaded {...props} /> : <Lazy {...(props as any)} />);
  Component.preload = preload;
  return Component;
}

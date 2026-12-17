import { useEffect, useState, type ComponentType } from 'react';

/**
 * Loads Mini Knwar in the browser only, once the page is idle. Keeps it out of
 * the prerendered HTML (no hydration mismatch) and out of the main bundle.
 */
export function MiniKnwarLoader() {
  const [Mini, setMini] = useState<ComponentType | null>(null);

  useEffect(() => {
    const load = () => import('./MiniKnwar').then((m) => setMini(() => m.default));
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(load);
    else window.setTimeout(load, 1200);
  }, []);

  return Mini ? <Mini /> : null;
}

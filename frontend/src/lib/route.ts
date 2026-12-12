import { useEffect, useState } from 'react';

const current = () => window.location.hash.replace(/^#\/?/, '') || 'dashboard';

/** The screen named in the address after `#/`. No library needed for a flat list of screens. */
export function useRoute(): string {
  const [route, setRoute] = useState(current);
  useEffect(() => {
    const onChange = () => setRoute(current());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

export interface ListState<T> {
  items: T[] | null;
  error: string | null;
  reload: () => void;
  patch: (match: (item: T) => boolean, change: Partial<T>) => void;
}

/** Loads `{ items }` from the admin backend and lets a screen update one row without reloading. */
export function useList<T>(path: string | null): ListState<T> {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (path === null) return;
    let live = true;
    api<{ items: T[] }>(path)
      .then((data) => {
        if (!live) return;
        setError(null);
        setItems(data.items);
      })
      .catch((e: unknown) => {
        if (live) setError(e instanceof Error ? e.message : 'Could not load this list.');
      });
    return () => {
      live = false;
    };
  }, [path, tick]);

  const reload = useCallback(() => setTick((n) => n + 1), []);
  const patch = useCallback<ListState<T>['patch']>((match, change) => {
    setItems((list) => list?.map((item) => (match(item) ? { ...item, ...change } : item)) ?? list);
  }, []);
  return { items, error, reload, patch };
}

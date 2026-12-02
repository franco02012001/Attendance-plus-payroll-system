'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, apiSend, errorText } from '@/lib/api';
import { useSession } from '@/lib/session';
import type { Page } from '@/lib/types';

function withPage(path: string, limit: number, cursor?: string): string {
  const [base, query = ''] = path.split('?');
  const params = new URLSearchParams(query);
  params.set('limit', String(limit));
  if (cursor) params.set('cursor', cursor);
  return `${base}?${params.toString()}`;
}

export function usePagedList<T>(path: string | null, limit = 20) {
  const { session, signOut } = useSession();
  const token = session?.accessToken;
  const [items, setItems] = useState<T[]>([]);
  const [nextCursor, setNextCursor] = useState<string>();
  const [loading, setLoading] = useState(path !== null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string>();
  const generation = useRef(0);

  const load = useCallback(
    async (cursor?: string) => {
      const request = ++generation.current;
      if (!path || !token) {
        setItems([]);
        setNextCursor(undefined);
        setLoading(false);
        return;
      }
      const more = Boolean(cursor);
      if (more) setLoadingMore(true);
      else setLoading(true);
      setError(undefined);
      try {
        const page = await apiSend<Page<T>>(withPage(path, limit, cursor), { token });
        if (generation.current !== request) return;
        setItems((current) => (more ? [...current, ...page.items] : page.items));
        setNextCursor(page.nextCursor);
      } catch (caught) {
        if (generation.current !== request) return;
        if (caught instanceof ApiError && caught.status === 401) {
          signOut();
          return;
        }
        setError(errorText(caught));
        if (!more) setItems([]);
      } finally {
        if (generation.current === request) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [path, token, limit, signOut],
  );

  useEffect(() => {
    void load();
  }, [load]);

  return {
    items,
    nextCursor,
    loading,
    loadingMore,
    error,
    reload: () => load(),
    loadMore: () => {
      if (nextCursor) void load(nextCursor);
    },
  };
}

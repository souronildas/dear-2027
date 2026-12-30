import { useCallback, useEffect, useState } from 'react';
import type { RoutePath } from '../types/index.ts';

export interface ParsedRoute {
  path: RoutePath;
  param: string | null;
  recipientName: string | null;
  rawPath: string;
}

const STATIC_ROUTES: RoutePath[] = [
  '/',
  '/letter',
  '/reflect',
  '/explore',
  '/future-letter',
  '/constellation',
  '/secrets',
  '/journeys',
  '/midnight',
  '/memory-card',
];

function parseLocation(): ParsedRoute {
  const rawPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const toParam = params.get('to')?.trim();
  const recipientName = toParam ? toParam.slice(0, 60) : null;

  if (rawPath.startsWith('/future-letter/')) {
    const token = rawPath.slice('/future-letter/'.length).trim();
    return { path: '/future-letter', param: token || null, recipientName, rawPath };
  }

  if (rawPath.startsWith('/secret/')) {
    const code = rawPath.slice('/secret/'.length).trim();
    return { path: '/secrets', param: code || null, recipientName, rawPath };
  }

  const matched = STATIC_ROUTES.find((r) => r === rawPath) ?? '/';
  return { path: matched, param: null, recipientName, rawPath };
}

export function useRouter() {
  const [route, setRoute] = useState<ParsedRoute>(() => parseLocation());

  useEffect(() => {
    const onPopState = () => setRoute(parseLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    if (window.location.pathname + window.location.search !== to) {
      window.history.pushState({}, '', to);
    }
    setRoute(parseLocation());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return { route, navigate };
}

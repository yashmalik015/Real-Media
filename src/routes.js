// Single source of truth for public URL routing. App.jsx (syncRoute, requestPage)
// reads from this table. Order of matching in syncRoute:
//   1. course deep links (?courseId / ?page=learning)  2. other ?page=  3. "/"
//   4. /services/:slug  5. exact paths and aliases below  6. academy text fallback  7. 404
// New paths must not contain "watch", "lesson", "video" or "course" (see step 6).

export const ROUTES = [
  { pageKey: 'home', path: '/' },
  { pageKey: 'solutions', path: '/solutions', queryAliases: ['solutions'] },
  { pageKey: 'software-solutions', path: '/software-solutions', queryAliases: ['software-solutions'] },
  { pageKey: 'hardware-technology', path: '/hardware-technology', queryAliases: ['hardware-technology'] },
  { pageKey: 'creative-technology', path: '/creative-technology', queryAliases: ['creative-technology'] },
  { pageKey: 'products', path: '/products', queryAliases: ['products'] },
  { pageKey: 'learning', path: '/academy', aliases: ['/learning', '/courses'], queryAliases: ['academy'] },
  { pageKey: 'portfolio', path: '/work', aliases: ['/portfolio'], queryAliases: ['work', 'portfolio'] },
  { pageKey: 'industries', path: '/industries', queryAliases: ['industries'] },
  { pageKey: 'about', path: '/about', queryAliases: ['about'] },
  // /start-project and /contact render the same inquiry page (Q2). The URL the visitor used is kept.
  { pageKey: 'contact', path: '/contact', aliases: ['/start-project'], queryAliases: ['contact', 'start-project'] },
  { pageKey: 'pricing', path: '/pricing', queryAliases: ['pricing'] },
  { pageKey: 'services', path: '/services', queryAliases: ['services'] },
  { pageKey: 'process', path: '/process', aliases: ['/pipeline'], queryAliases: ['process', 'pipeline'] },
  { pageKey: 'testimonials', path: '/testimonials', aliases: ['/reviews'], queryAliases: ['testimonials', 'reviews'] },
];

// /login renders Home and opens the existing login modal (Q7).
export const LOGIN_PATH = '/login';

const PAGE_ALIASES = { academy: 'learning', work: 'portfolio' };

export const normalizePageKey = (key) => PAGE_ALIASES[key] || key;

export function pageKeyForPath(path) {
  const route = ROUTES.find((r) => r.path === path || (r.aliases || []).includes(path));
  return route ? route.pageKey : null;
}

export function pageKeyForQuery(name) {
  if (!name) return null;
  const route = ROUTES.find((r) => (r.queryAliases || []).includes(name));
  return route ? route.pageKey : null;
}

export function pathForPageKey(key) {
  const route = ROUTES.find((r) => r.pageKey === normalizePageKey(key));
  return route ? route.path : null;
}

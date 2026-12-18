// Canonical client routes for Assets Weber Technology Ecosystem.
// Primary nav: Home, Software Technology, Hardware Technology, Creative Technology, Work, Academy, About.

export const LOGIN_PATH = '/login';

export const ROUTES = [
  {
    path: '/',
    pageKey: 'home',
    aliases: ['/home'],
    queryAliases: ['home'],
  },
  {
    path: '/software-technology',
    pageKey: 'software-technology',
    aliases: ['/software-tech', '/software-solutions', '/solutions', '/software', '/ai-automation'],
    queryAliases: ['software-technology', 'software-tech', 'software-solutions', 'software', 'solutions', 'ai', 'ai-automation'],
  },
  {
    path: '/hardware-technology',
    pageKey: 'hardware-technology',
    aliases: ['/hardware-tech', '/hardware'],
    queryAliases: ['hardware-technology', 'hardware-tech', 'hardware'],
  },
  {
    path: '/creative-technology',
    pageKey: 'creative-technology',
    aliases: ['/creative-tech', '/creative', '/studio'],
    queryAliases: ['creative-technology', 'creative-tech', 'creative', 'studio'],
  },
  {
    path: '/creative-workspace',
    pageKey: 'creative-workspace',
    aliases: ['/workspace'],
    queryAliases: ['creative-workspace', 'workspace'],
  },
  {
    path: '/work',
    pageKey: 'work',
    aliases: ['/portfolio', '/projects', '/case-studies'],
    queryAliases: ['work', 'portfolio', 'case-studies'],
  },
  {
    path: '/products',
    pageKey: 'products',
    aliases: ['/catalogue'],
    queryAliases: ['products'],
  },
  {
    path: '/academy',
    pageKey: 'academy',
    aliases: ['/learning', '/courses', '/learn'],
    queryAliases: ['academy', 'learning', 'courses', 'learn'],
  },
  {
    path: '/about',
    pageKey: 'about',
    aliases: ['/company', '/capabilities'],
    queryAliases: ['about', 'company'],
  },
  {
    path: '/contact',
    pageKey: 'contact',
    aliases: ['/start-project', '/quote', '/enquiry'],
    queryAliases: ['contact', 'start-project', 'quote', 'enquiry'],
  },
  {
    path: '/client-portal',
    pageKey: 'client-portal',
    aliases: ['/portal', '/client'],
    queryAliases: ['client-portal', 'portal'],
  },
  {
    path: '/profile',
    pageKey: 'profile',
    aliases: ['/student-profile', '/learner-profile'],
    queryAliases: ['profile', 'student-profile', 'learner-profile'],
  },
  {
    path: '/orders',
    pageKey: 'order-status',
    aliases: ['/order-confirmation', '/my-orders'],
    queryAliases: ['order-status', 'order-confirmation', 'my-orders'],
  },
  {
    path: '/team',
    pageKey: 'team',
    aliases: ['/admin', '/team-dashboard', '/dashboard'],
    queryAliases: ['team', 'admin', 'dashboard'],
  },
  {
    path: '/verify',
    pageKey: 'verify-certificate',
    aliases: ['/verify-certificate', '/certificates'],
    queryAliases: ['verify', 'verify-certificate'],
  },
];

export function normalizePageKey(pageKey) {
  if (!pageKey) return 'home';
  const k = String(pageKey).toLowerCase().trim();
  const route = ROUTES.find((r) => r.pageKey === k || (r.queryAliases || []).includes(k));
  return route ? route.pageKey : k;
}

export function pageKeyForPath(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (clean.startsWith('/products/') && clean.length > '/products/'.length) return 'product-detail';
  if (clean.startsWith('/orders/') && clean.length > '/orders/'.length) return 'order-status';
  if (clean.startsWith('/work/') && clean.length > '/work/'.length) return 'work-detail';
  if (clean.startsWith('/verify/') && clean.length > '/verify/'.length) return 'verify-certificate';
  const route = ROUTES.find((r) => r.path === clean || (r.aliases || []).includes(clean));
  return route ? route.pageKey : null;
}

export function pageKeyForQuery(name) {
  const k = String(name || '').toLowerCase().trim();
  const route = ROUTES.find((r) => (r.queryAliases || []).includes(k));
  return route ? route.pageKey : null;
}

export function pathForPageKey(key) {
  const norm = normalizePageKey(key);
  const route = ROUTES.find((r) => r.pageKey === norm);
  return route ? route.path : '/';
}

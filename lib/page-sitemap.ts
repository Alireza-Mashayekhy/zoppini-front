import { isBlackFridayLandingHref } from '@/lib/retired-links';
import type { PageSeoResponse } from '@/services/features/seo/types';

/**
 * مسیرهای ثابت سایت که همیشه در page-sitemap.xml منتشر می‌شوند.
 *
 * چرا این فهرست وجود دارد؟ رکوردهای پنل سئو (`/api/seo/pages`) در حال حاضر
 * ۱۳ مسیرِ ثابت هستند که **همگی** `includeInPageSitemap: false` دارند؛ بنابراین
 * تکیه بر آن فلگ به‌تنهایی باعث می‌شد page-sitemap کاملاً خالی شود و پوششِ
 * فعلیِ سایت (۱۳ صفحه) از دست برود. این فهرست همان ۱۳ مسیرِ فعلی را حفظ
 * می‌کند و مدیر سئو می‌تواند با فعال کردنِ فلگ، مسیرهای تازه‌ای اضافه کند.
 */
export const STATIC_PAGES = [
  '/',
  '/about-us',
  '/b2bsale',
  '/blog',
  '/branches',
  '/contact',
  '/digital-catalog',
  '/discounted-products',
  '/events',
  '/frequently-asked-questions',
  '/products',
  '/return-and-exchange-conditions',
  '/shopping_guide',
];

/**
 * پیشوندهایی که در خود کد متای `noindex` دارند و هرگز نباید در نقشه سایت بیایند
 * (حتی اگر در پنل سئو به اشتباه `includeInPageSitemap: true` خورده باشند).
 */
const CODE_NOINDEX_PREFIXES = [
  '/login',
  '/login-with-pass',
  '/sign-up',
  '/forgot-pass',
  '/compare',
  '/checkout',
  '/dashboard',
  '/admin',
];

/** فقط مسیرهای داخلیِ امن (نه پروتکل-نسبی و نه بک‌اسلش). */
export function isSafeInternalPath(path: string): boolean {
  return (
    path.startsWith('/') && !path.startsWith('//') && !path.includes('\\')
  );
}

function isCodeNoindexPath(path: string): boolean {
  if (isBlackFridayLandingHref(path)) return true;

  const normalized = path.replace(/\/+$/, '').toLowerCase() || '/';

  return CODE_NOINDEX_PREFIXES.some(
    prefix => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

export function resolvePageSitemapPaths(
  seoEntries: PageSeoResponse[],
): string[] {
  const seoByPath = new Map(seoEntries.map(entry => [entry.path, entry]));

  return Array.from(
    new Set([
      ...STATIC_PAGES,
      ...seoEntries
        .filter(entry => entry.includeInPageSitemap)
        .map(entry => entry.path),
    ]),
  ).filter(path => {
    if (!isSafeInternalPath(path) || isCodeNoindexPath(path)) return false;

    const seo = seoByPath.get(path);

    // مسیرهای noindex یا دارای ریدایرکت نباید در نقشه سایت باشند.
    return seo?.indexable !== false && !seo?.redirectTo;
  });
}

const SITE_HOSTS = new Set(['zoppinico.com', 'www.zoppinico.com']);

function normalizePathname(rawPath: string): string {
  let decoded = rawPath;

  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    // اگر percent-encoding ناقص بود، همان مسیر خام نرمال می‌شود.
  }

  return decoded.replace(/\/+$/, '').toLowerCase() || '/';
}

/**
 * آیا یک آدرس (نسبی یا مطلقِ همین دامنه) به صفحه‌ی `/landing/blackfriday`
 * یا زیرمسیرهای آن اشاره می‌کند؟
 */
export function isBlackFridayLandingHref(href?: string | null): boolean {
  const value = href?.trim();
  if (!value) return false;

  if (/^(#|mailto:|tel:|javascript:|data:|blob:)/i.test(value)) {
    return false;
  }

  let pathname: string;

  if (value.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(value)) {
    try {
      const parsed = new URL(
        value.startsWith('//') ? `https:${value}` : value,
      );

      if (!SITE_HOSTS.has(parsed.hostname.toLowerCase())) {
        return false;
      }

      pathname = parsed.pathname;
    } catch {
      return false;
    }
  } else {
    const pathOnly = value.split(/[?#]/, 1)[0] ?? '';
    pathname = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
  }

  const normalized = normalizePathname(pathname);

  return (
    normalized === '/landing/blackfriday' ||
    normalized.startsWith('/landing/blackfriday/')
  );
}

/**
 * تگ‌های `<a>` که به `/landing/blackfriday` لینک می‌دهند را از HTML حذف می‌کند
 * ولی متن یا تگ‌های درونی آن را نگه می‌دارد تا محتوای متنی خراب نشود.
 */
export function stripBlackFridayLandingLinks(html?: string | null): string {
  if (!html) return '';
  if (!/blackfriday|%/i.test(html)) return html;

  return html.replace(
    /<a\b([^>]*?)\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))([^>]*)>((?:(?!<\/?a\b)[\s\S])*?)<\/a>/gi,
    (
      match,
      _before: string,
      dqHref?: string,
      sqHref?: string,
      bareHref?: string,
      _after?: string,
      inner?: string,
    ) => {
      const href = dqHref ?? sqHref ?? bareHref ?? '';

      return isBlackFridayLandingHref(href) ? (inner ?? '') : match;
    },
  );
}

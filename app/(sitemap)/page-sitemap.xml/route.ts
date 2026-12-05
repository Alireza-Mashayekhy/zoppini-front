import { NextResponse } from 'next/server';

import { resolvePageSitemapPaths } from '@/lib/page-sitemap';
import {
  renderSitemapUrlset,
  SITEMAP_XML_CONTENT_TYPE,
  toSitemapLoc,
} from '@/lib/sitemap-xml';
import { getAllPageSeo } from '@/services/features/seo/server.api';
import { PageSeoResponse } from '@/services/features/seo/types';

/**
 * زمانِ واقعیِ تغییرِ یک صفحه‌ی ثابت.
 *
 * تنها زمانی که برای این صفحات در دسترس است، زمانِ تغییرِ رکوردِ پنل سئوست.
 * اما رکوردهای فعلی همگی در یک زمان (زمانِ seed) ساخته شده‌اند و ویرایش
 * نشده‌اند؛ منتشر کردنِ آن زمان برای همه‌ی صفحات، معادل همان تاریخِ مصنوعی‌ای
 * است که در نسخه‌ی قبلی نقشه سایت بود و باید حذف می‌شد.
 *
 * قاعده: اگر رکورد بعد از ایجاد، واقعاً ویرایش شده باشد (`updatedAt` با
 * `createdAt` فرق داشته باشد) آن زمان منتشر می‌شود؛ در غیر این صورت تگ
 * `<lastmod>` چاپ نمی‌شود (هرگز زمانِ درخواست جایگزین نمی‌شود).
 */
function pageLastModified(entry?: PageSeoResponse): string | null {
  if (!entry?.updatedAt) return null;
  if (entry.createdAt && entry.updatedAt === entry.createdAt) return null;

  return entry.updatedAt;
}

export async function GET() {
  const seoEntries = await getAllPageSeo();
  const seoByPath = new Map(seoEntries.map(entry => [entry.path, entry]));
  const sitemapPaths = resolvePageSitemapPaths(seoEntries);

  const xml = renderSitemapUrlset(
    sitemapPaths.map(path => ({
      loc: toSitemapLoc(path),
      lastModified: pageLastModified(seoByPath.get(path)),
      changeFrequency: 'weekly',
      priority: 0.7,
    })),
  );

  return new NextResponse(xml, {
    headers: {
      'Content-Type': SITEMAP_XML_CONTENT_TYPE,
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}

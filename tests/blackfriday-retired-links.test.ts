import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';

import { cleanCategoryDescription } from '../lib/category-description';
import { resolveHtmlMedia } from '../lib/media';
import { resolvePageSitemapPaths } from '../lib/page-sitemap';
import {
  isBlackFridayLandingHref,
  stripBlackFridayLandingLinks,
} from '../lib/retired-links';

const FRONT_ROOT = join(import.meta.dirname, '..');

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];

  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);

    if (stat.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry)) {
      results.push(full);
    }
  }

  return results;
}

describe('isBlackFridayLandingHref', () => {
  it('matches relative and zoppinico.com absolute URLs to /landing/blackfriday', () => {
    for (const url of [
      '/landing/blackfriday',
      '/landing/blackfriday/',
      'landing/blackfriday',
      '/Landing/BlackFriday',
      '/landing/blackfriday?utm_source=banner#collection',
      '/landing/blackfriday/products',
      'https://zoppinico.com/landing/blackfriday',
      'https://www.zoppinico.com/landing/blackfriday/',
      'http://zoppinico.com/landing/blackfriday?ref=nav',
      '//zoppinico.com/landing/blackfriday',
    ]) {
      assert.equal(
        isBlackFridayLandingHref(url),
        true,
        `expected ${url} to be detected`,
      );
    }
  });

  it('does not match other pages, categories, anchors or external hosts', () => {
    for (const url of [
      null,
      undefined,
      '',
      '   ',
      '/',
      '/products',
      '/discounted-products',
      '/product-category/zoppini-black-friday',
      '/landing/other',
      '/landing/blackfriday-2',
      '#collection',
      'tel:02166745521',
      'mailto:info@zoppinico.com',
      'https://example.com/landing/blackfriday',
    ]) {
      assert.equal(
        isBlackFridayLandingHref(url),
        false,
        `expected ${String(url)} not to be detected`,
      );
    }
  });
});

describe('stripBlackFridayLandingLinks', () => {
  it('unwraps links to /landing/blackfriday while preserving inner content and other links', () => {
    const input =
      '<p>مشاهده <a href="/products">همه محصولات</a> و <a href="/landing/blackfriday" class="cta"><strong>بلک فرایدی</strong></a> یا <a href="https://zoppinico.com/landing/blackfriday/">جشنواره</a>.</p>';

    const actual = stripBlackFridayLandingLinks(input);

    assert.equal(
      actual,
      '<p>مشاهده <a href="/products">همه محصولات</a> و <strong>بلک فرایدی</strong> یا جشنواره.</p>',
    );
  });

  it('strips /landing/blackfriday links inside resolveHtmlMedia and cleanCategoryDescription', () => {
    const html =
      '<p>خرید از <a href="/landing/blackfriday">لندینگ بلک فرایدی</a> و <a href="/discounted-products">فروش ویژه</a></p>';

    assert.equal(
      resolveHtmlMedia(html),
      '<p>خرید از لندینگ بلک فرایدی و <a href="/discounted-products">فروش ویژه</a></p>',
    );
    assert.equal(
      cleanCategoryDescription(html),
      '<p>خرید از لندینگ بلک فرایدی و <a href="/discounted-products">فروش ویژه</a></p>',
    );
  });
});

describe('page-sitemap exclusion', () => {
  it('never includes /landing/blackfriday even if enabled in SEO panel records', () => {
    const paths = resolvePageSitemapPaths([
      {
        id: 1,
        path: '/landing/blackfriday',
        label: 'بلک فرایدی',
        metaTitle: 'BLACK FRIDAY',
        metaDescription: '',
        indexable: true,
        followable: true,
        redirectTo: null,
        includeInPageSitemap: true,
        createdAt: '2026-11-20T00:00:00.000Z',
        updatedAt: '2026-11-20T00:00:00.000Z',
      },
      {
        id: 2,
        path: '/informations',
        label: 'اطلاعات شعب',
        metaTitle: 'اطلاعات شعب',
        metaDescription: '',
        indexable: true,
        followable: true,
        redirectTo: null,
        includeInPageSitemap: true,
        createdAt: '2026-11-20T00:00:00.000Z',
        updatedAt: '2026-11-21T00:00:00.000Z',
      },
    ]);

    assert.equal(paths.includes('/landing/blackfriday'), false);
    assert.equal(paths.includes('/informations'), true);
    assert.equal(paths.includes('/'), true);
  });
});

describe('codebase link audit', () => {
  it('contains no href or Link pointing to /landing/blackfriday in app/ or components/', () => {
    const files = [
      ...collectSourceFiles(join(FRONT_ROOT, 'app')),
      ...collectSourceFiles(join(FRONT_ROOT, 'components')),
    ];

    for (const file of files) {
      const rel = relative(FRONT_ROOT, file).replace(/\\/g, '/');
      const content = readFileSync(file, 'utf8');

      assert.doesNotMatch(
        content,
        /href\s*=\s*[{"'`][^"'`}]*\/landing\/blackfriday/i,
        `unexpected link to /landing/blackfriday in ${rel}`,
      );
    }
  });
});

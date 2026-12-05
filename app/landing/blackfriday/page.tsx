import type { Metadata } from 'next';
import { connection } from 'next/server';

import Footer from '@/components/layout/public/footer';
import { BiggestDiscounts } from '@/components/pages/blackfriday/biggest-discounts';
import { BlackFridaySeo } from '@/components/pages/blackfriday/black-friday-seo';
import { CampaignScroll } from '@/components/pages/blackfriday/campaign-scroll';
import { CategoryGrid } from '@/components/pages/blackfriday/category-grid';
import { Countdown } from '@/components/pages/blackfriday/countdown';
import { ProductCollection } from '@/components/pages/blackfriday/product-collection';
import { ScrollHint } from '@/components/pages/blackfriday/scroll-hint';
import CompareBar from '@/components/shared/compare-bar';
import { resolveBlackFridaySubcategories } from '@/lib/blackfriday/campaign';
import { getBlackFridayCollectionData } from '@/lib/blackfriday/collection-source';
import { selectBiggestDiscounts } from '@/lib/blackfriday/products';

import styles from './blackfriday.module.css';

/**
 * لندینگ بلک فرایدی — داخل پوستهٔ واقعی فروشگاه.
 *
 * هدر/فوتر/ناوبری و همهٔ داده‌ها از خود فروشگاه می‌آیند؛ محصولات از دستهٔ
 * بلک فرایدی (۷۰٪) و محصولات تخفیف‌دار ۲۰٪ خوانده می‌شوند و به‌صورت
 * متوازن درهم‌تنیده به فهرست می‌روند. کارت‌ها همان کارت مشترک محصول‌اند.
 */

export const metadata: Metadata = {
  title: 'BLACK FRIDAY | زوپینی',
  description:
    'بلک فرایدی زوپینی؛ تا ۷۰٪ تخفیف پوشاک مردانه. مهلت کمپین: ۱۳ آذر ۱۴۰۵.',
  robots: {
    index: false,
    follow: false,
  },
  alternates: { canonical: '/landing/blackfriday' },
  openGraph: {
    title: 'BLACK FRIDAY | زوپینی',
    description: 'بلک فرایدی زوپینی؛ تا ۷۰٪ تخفیف پوشاک مردانه.',
    url: '/landing/blackfriday',
    type: 'website',
    locale: 'fa_IR',
    images: [
      {
        url: '/campaign/blackfriday/og-blackfriday.jpg',
        width: 1200,
        height: 630,
        alt: 'پوستر بلک‌فرایدی زوپینی؛ تا ۷۰٪ تخفیف پوشاک مردانهٔ کلاسیک',
      },
    ],
  },
};

export default async function BlackFridayPage() {
  /**
   * رندر در هر درخواست: زمان و موجودی/قیمت‌ها نباید در build یا کشِ CDN
   * قفل شوند. این همان الگوی صفحهٔ قبلیِ لندینگ است.
   */
  await connection();

  /**
   * داده‌ها از snapshotِ مشترکِ سرور خوانده می‌شوند (`collection-source`):
   * درخواست‌های هم‌زمان یک اسکن مشترک دارند، snapshot تا ۶۰ ثانیه تازه
   * است و اگر بازخوانی ناموفق باشد آخرین دادهٔ سالم جایگزینِ «۰ محصول»
   * می‌شود. قواعد واجدیت (۷۰٪ عضو دسته + ۲۰٪ کل فروشگاه) دست‌نخورده‌اند.
   */
  const collection = await getBlackFridayCollectionData();

  const topCategories = collection.topCategories;
  // شش محصول با بالاترین تخفیف واقعیِ کل دسته؛ انتخاب در هر درخواست تازه
  // می‌تواند عوض شود ولی HTMLِ سرور و hydration کلاینت یکی است.
  const biggestDiscounts = selectBiggestDiscounts(
    collection.campaignProducts,
    6,
  );

  return (
    <div className="flex-1 pb-[var(--zp-mobile-nav-h)] lg:pb-0">
      <main className={styles.campaign} dir="rtl">
        <CampaignScroll />
        {/* h1 نامرئی برای ساختار صفحه/سئو (بنر هیرو حذف شده است) */}
        <h1 className={styles.visuallyHidden}>
          بلک‌فرایدی زوپینی؛ تا ۷۰٪ تخفیف پوشاک مردانهٔ کلاسیک
        </h1>
        {/* میان‌بر کیبورد برای رفتن مستقیم به فهرست محصولات */}
        <a className={styles.skipLink} href="#collection">
          پرش به فهرست محصولات
        </a>
        <BiggestDiscounts products={biggestDiscounts} />
        <Countdown />
        <CategoryGrid
          categories={topCategories}
          desktopCategories={resolveBlackFridaySubcategories(
            collection.categories,
          )}
        />
        <ProductCollection
          products={collection.eligibleProducts}
          categories={collection.collectionCategories}
          topCategories={topCategories}
          unavailable={collection.unavailable}
        />
        <BlackFridaySeo />
        <ScrollHint />
      </main>
      <Footer />
      {/*
        نوار مقایسهٔ مشترک فروشگاه: کارت محصول دکمهٔ مقایسه دارد، پس مثل
        بقیهٔ صفحه‌ها نوار هم باید در دسترس باشد (لِی‌اوت این مسیر فقط هدر
        را می‌آورد).
      */}
      <CompareBar />
    </div>
  );
}

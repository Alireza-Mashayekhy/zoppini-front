'use client';

import { ArrowLeft, RotateCcw, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import ReturnStatusBadge from '@/components/returns/return-status-badge';
import CustomPagination from '@/components/shared/custom-pagination';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice, toPersianDateTime } from '@/lib/utils';
import { useCustomerReturns } from '@/services/features/returns/hooks';

export default function CustomerReturnsListPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch } = useCustomerReturns(page, 10);

  if (isLoading) {
    return (
      <div dir="rtl" className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-28 w-full rounded-lg" />
        <Skeleton className="h-28 w-full rounded-lg" />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        dir="rtl"
        className="rounded-lg border border-border bg-white p-10 text-center"
      >
        <p className="text-sm text-neutral-600">
          خطا در دریافت لیست مرجوعی‌ها.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={() => refetch()}
        >
          تلاش مجدد
        </Button>
      </div>
    );
  }

  const rows = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <div dir="rtl" className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-light tracking-wide">مرجوعی‌های من</h1>
        <p className="text-sm text-gray-500">
          پیگیری وضعیت درخواست‌های مرجوعی و بازگشت وجه به کیف پول زوپینی
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-white p-14 text-center">
          <RotateCcw className="mb-2 h-12 w-12 stroke-1 text-gray-300" />
          <h2 className="text-lg font-light">
            تاکنون درخواست مرجوعی ثبت نکرده‌اید
          </h2>
          <p className="text-xs text-gray-500 sm:text-sm">
            برای ثبت درخواست مرجوعی (تا ۷ روز پس از ثبت سفارش) به بخش سفارشات من
            مراجعه فرمایید.
          </p>
          <Button asChild variant="dark" size="sm" className="mt-3">
            <Link href="/dashboard/orders">مشاهده سفارشات من</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map(ret => (
            <div
              key={ret.id}
              className="rounded-xl border border-border bg-white p-4 shadow-2xs transition hover:shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    dir="ltr"
                    className="font-mono text-sm font-bold text-neutral-900"
                  >
                    {ret.trackingCode}
                  </span>
                  <ReturnStatusBadge status={ret.status} />
                </div>
                <span className="text-xs text-neutral-500">
                  {toPersianDateTime(ret.timestamps.createdAt)}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3 text-xs sm:text-sm">
                <div className="space-y-1 text-neutral-600">
                  <p>
                    سفارش مرتبط:{' '}
                    <span dir="ltr" className="font-mono text-neutral-800">
                      {ret.orderNumber}
                    </span>{' '}
                    • تعداد ردیف: {ret.items.length}
                  </p>
                  {ret.walletRefundCompleted && ret.refundedAmount > 0 && (
                    <p className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                      <Wallet className="h-3.5 w-3.5" />
                      مبلغ {formatPrice(ret.refundedAmount)} تومان به کیف پول
                      واریز شد
                    </p>
                  )}
                </div>

                <Button asChild variant="outline" size="sm">
                  <Link href={`/dashboard/returns/${ret.id}`}>
                    مشاهده جزئیات
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          ))}

          {pagination && pagination.totalPages > 1 && (
            <CustomPagination
              totalPages={pagination.totalPages}
              currentPage={page}
              onPageChange={setPage}
            />
          )}
        </div>
      )}
    </div>
  );
}

'use client';

import { Check, CheckCircle2, Copy, ExternalLink, Store } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

import ReturnStatusBadge from '@/components/returns/return-status-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toPersianDateTime } from '@/lib/utils';
import { useCustomerReturnDetail } from '@/services/features/returns/hooks';

export default function ReturnConfirmationPage() {
  const params = useParams<{ id: string }>();
  const { data: detail, isLoading, isError } = useCustomerReturnDetail(
    params.id,
  );
  const [copied, setCopied] = useState(false);

  if (isLoading) {
    return (
      <div dir="rtl" className="mx-auto max-w-2xl space-y-4">
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !detail) {
    return (
      <div
        dir="rtl"
        className="mx-auto max-w-xl rounded-xl border border-border bg-white p-10 text-center"
      >
        <p className="text-sm text-neutral-600">
          اطلاعات درخواست مرجوعی یافت نشد.
        </p>
        <Button asChild variant="dark" size="sm" className="mt-4">
          <Link href="/dashboard/returns">مشاهده لیست مرجوعی‌ها</Link>
        </Button>
      </div>
    );
  }

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(detail.trackingCode);
      setCopied(true);
      toast.success('کد پیگیری مرجوعی کپی شد.');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error('امکان کپی خودکار وجود ندارد؛ کد را دستی کپی کنید.');
    }
  };

  return (
    <div dir="rtl" className="mx-auto max-w-2xl py-4">
      <div className="space-y-6 rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-xs sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-9 w-9" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-semibold text-neutral-900 sm:text-2xl">
            درخواست مرجوعی شما با موفقیت ثبت شد
          </h1>
          <p className="mx-auto max-w-lg text-xs leading-6 text-neutral-600 sm:text-sm">
            درخواست شما توسط کارشناسان پشتیبانی زوپینی بررسی می‌شود و نتیجه از
            طریق پیامک و پنل کاربری به اطلاع شما خواهد رسید. لطفاً کد پیگیری زیر
            را نزد خود نگه دارید.
          </p>
        </div>

        {/* کارت برجسته کد پیگیری مرجوعی */}
        <div className="mx-auto max-w-md rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 p-4">
          <p className="text-xs text-neutral-500">کد پیگیری مرجوعی زوپینی</p>
          <div className="mt-2 flex items-center justify-center gap-3">
            <span
              dir="ltr"
              className="font-mono text-lg font-bold tracking-wider text-neutral-900 sm:text-xl"
            >
              {detail.trackingCode}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleCopyCode()}
              className="h-8 gap-1.5 px-3 text-xs"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  کپی شد
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  کپی کد
                </>
              )}
            </Button>
          </div>
        </div>

        {/* خلاصه مشخصات ثبت */}
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-neutral-100 bg-neutral-50/70 p-4 text-xs sm:grid-cols-3 sm:text-sm">
          <div className="space-y-1">
            <span className="text-neutral-500">شماره سفارش</span>
            <p dir="ltr" className="font-mono font-semibold text-neutral-900">
              {detail.orderNumber}
            </p>
          </div>
          <div className="space-y-1">
            <span className="text-neutral-500">تاریخ ثبت درخواست</span>
            <p className="font-medium text-neutral-900">
              {toPersianDateTime(detail.timestamps.createdAt)}
            </p>
          </div>
          <div className="space-y-1">
            <span className="text-neutral-500">وضعیت فعلی</span>
            <div className="flex justify-center">
              <ReturnStatusBadge status={detail.status} compact />
            </div>
          </div>
        </div>

        {/* دکمه‌های هدایت */}
        <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
          <Button asChild variant="dark" className="w-full gap-2 sm:w-auto">
            <Link href="/">
              <Store className="h-4 w-4" />
              بازگشت به فروشگاه
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full gap-2 sm:w-auto">
            <Link href={`/dashboard/returns/${detail.id}`}>
              <span>مشاهده جزئیات مرجوعی</span>
              <ExternalLink className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

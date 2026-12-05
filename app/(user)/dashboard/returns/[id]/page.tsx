'use client';

import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Copy,
  MapPin,
  Wallet,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

import {
  PrivateReturnImage,
  ReturnImageLightbox,
} from '@/components/returns/private-return-image';
import ReturnStatusBadge from '@/components/returns/return-status-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getReturnStatusMeta } from '@/lib/return-eligibility';
import { formatPrice, toPersianDateTime } from '@/lib/utils';
import { useCustomerReturnDetail } from '@/services/features/returns/hooks';
import { UploadedReturnImage } from '@/services/features/returns/types';

export default function CustomerReturnDetailPage() {
  const params = useParams<{ id: string }>();
  const {
    data: detail,
    isLoading,
    isError,
  } = useCustomerReturnDetail(params.id);

  const [copiedCode, setCopiedCode] = useState(false);
  const [lightboxState, setLightboxState] = useState<{
    images: UploadedReturnImage[];
    index: number;
  } | null>(null);

  if (isLoading) {
    return (
      <div dir="rtl" className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !detail) {
    return (
      <div
        dir="rtl"
        className="rounded-xl border border-border bg-white p-10 text-center"
      >
        <p className="text-sm text-neutral-600">
          جزئیات درخواست مرجوعی یافت نشد.
        </p>
        <Button asChild variant="dark" size="sm" className="mt-4">
          <Link href="/dashboard/returns">بازگشت به مرجوعی‌ها</Link>
        </Button>
      </div>
    );
  }

  const statusMeta = getReturnStatusMeta(detail.status);

  const copyTracking = async () => {
    try {
      await navigator.clipboard.writeText(detail.trackingCode);
      setCopiedCode(true);
      toast.success('کد پیگیری مرجوعی کپی شد.');
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      toast.error('کپی خودکار انجام نشد.');
    }
  };

  return (
    <div dir="rtl" className="space-y-6 pb-8">
      {/* هدر */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-medium text-neutral-900">
              جزئیات درخواست مرجوعی
            </h1>
            <ReturnStatusBadge status={detail.status} />
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-600 sm:text-sm">
            <span>
              کد پیگیری:{' '}
              <strong dir="ltr" className="font-mono text-neutral-900">
                {detail.trackingCode}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => void copyTracking()}
              className="inline-flex items-center gap-1 text-xs text-neutral-700 underline underline-offset-4 hover:text-neutral-950"
            >
              {copiedCode ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              کپی کد
            </button>
            <span>•</span>
            <Link
              href={`/dashboard/orders?order=${detail.orderId}`}
              className="underline underline-offset-4 hover:text-neutral-950"
            >
              سفارش {detail.orderNumber}
            </Link>
          </div>
        </div>

        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/returns">
            <ArrowRight className="h-4 w-4" />
            مرجوعی‌های من
          </Link>
        </Button>
      </div>

      {/* بنر واریز موفق به کیف پول زوپینی */}
      {detail.walletRefundCompleted && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/90 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
              <Wallet className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-emerald-950 sm:text-base">
                بازگشت وجه به کیف پول زوپینی انجام شد
              </h2>
              <p className="text-xs leading-6 text-emerald-900 sm:text-sm">
                {detail.walletStatusMessage ||
                  `مبلغ ${formatPrice(detail.refundedAmount)} تومان با موفقیت به کیف پول زوپینی شما واریز شد.`}
              </p>
              {detail.refund && (
                <p className="text-xs text-emerald-800">
                  موجودی پس از واریز:{' '}
                  <strong>{formatPrice(detail.refund.balanceAfter)} تومان</strong>{' '}
                  • شناسه تراکنش:{' '}
                  <span dir="ltr" className="font-mono">
                    {detail.refund.transactionKey}
                  </span>
                </p>
              )}
            </div>
          </div>

          <Button asChild variant="dark" size="sm" className="shrink-0">
            <Link href="/dashboard/wallet">مشاهده کیف پول</Link>
          </Button>
        </div>
      )}

      {/* بنر علت رد در صورت رد درخواست */}
      {detail.status === 'RETURN_REJECTED' && detail.rejectionReason && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div className="space-y-1 text-xs sm:text-sm">
            <p className="font-semibold">علت عدم تأیید درخواست مرجوعی:</p>
            <p className="leading-6">{detail.rejectionReason}</p>
          </div>
        </div>
      )}

      {/* توضیح وضعیت فعلی */}
      <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs leading-6 text-neutral-700 sm:text-sm">
        <p className="font-semibold text-neutral-900">{statusMeta.label}</p>
        <p>{statusMeta.description}</p>
        {detail.inspectionSummaryNote && (
          <p className="mt-1.5 border-t border-neutral-200 pt-1.5 text-neutral-800">
            <strong>یادداشت کنترل کیفی:</strong> {detail.inspectionSummaryNote}
          </p>
        )}
      </div>

      {/* مقصد ارسال و روش ارسال */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-neutral-200 bg-white p-4 sm:grid-cols-2 sm:p-5">
        <div className="space-y-1.5 text-xs sm:text-sm">
          <div className="flex items-center gap-1.5 font-semibold text-neutral-900">
            <MapPin className="h-4 w-4" />
            <span>آدرس مرکز مرجوعی زوپینی</span>
          </div>
          <p className="text-neutral-700">{detail.destination.title}</p>
          <p className="leading-6 text-neutral-600">
            {detail.destination.address}
          </p>
          <p className="font-medium text-neutral-900">
            صندوق پستی:{' '}
            <span dir="ltr" className="font-mono">
              {detail.destination.postalBox}
            </span>
          </p>
        </div>

        <div className="space-y-1.5 border-t border-neutral-100 pt-3 text-xs sm:border-t-0 sm:border-s sm:ps-5 sm:pt-0 sm:text-sm">
          <p className="font-semibold text-neutral-900">
            روش ارسال: {detail.shippingMethodTitle}
          </p>
          <p className="leading-6 text-neutral-600">
            {detail.shippingMethodDescription}
          </p>
          {detail.approvedRefundAmount > 0 && (
            <p className="pt-1 font-semibold text-emerald-700">
              مبلغ تأییدشده پس از بازرسی:{' '}
              {formatPrice(detail.approvedRefundAmount)} تومان
            </p>
          )}
        </div>
      </div>

      {/* اقلام مرجوعی */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-neutral-900">
          اقلام ثبت‌شده در این مرجوعی
        </h2>
        {detail.items.map(item => (
          <div
            key={item.id}
            className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                  <Image
                    src={
                      process.env.NEXT_PUBLIC_IMAGE_URL +
                      (item.productImage || 'placeholder.jpg')
                    }
                    alt={item.productTitle}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-neutral-900">
                    {item.productTitle}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {item.colorName} / {item.sizeName} • تعداد مرجوعی:{' '}
                    <strong>{item.requestedQuantity} عدد</strong>
                  </p>
                  <p className="text-xs text-neutral-700">
                    علت: <strong>{item.reasonLabel}</strong>
                  </p>
                  <p className="text-xs leading-6 text-neutral-600">
                    توضیحات شما: {item.description}
                  </p>
                </div>
              </div>

              <div className="text-end text-xs sm:text-sm">
                <p className="font-semibold text-neutral-900">
                  واحد پرداختی: {formatPrice(item.unitPaidPrice)} تومان
                </p>
                {item.acceptedQuantity !== null && (
                  <p className="mt-1 text-xs text-emerald-700">
                    تأییدشده در کنترل کیفی: {item.acceptedQuantity} عدد
                    {item.rejectedQuantity
                      ? ` (ردشده: ${item.rejectedQuantity} عدد)`
                      : ''}
                  </p>
                )}
                {item.approvedRefundAmount > 0 && (
                  <p className="mt-0.5 text-xs font-semibold text-emerald-800">
                    مبلغ بازگشتی ردیف: {formatPrice(item.approvedRefundAmount)}{' '}
                    تومان
                  </p>
                )}
              </div>
            </div>

            {item.inspectorNote && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-xs text-amber-950">
                <strong>توضیح کارشناس بازرسی:</strong> {item.inspectorNote}
              </div>
            )}

            {item.images.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {item.images.map((img, idx) => (
                  <div
                    key={img.id}
                    className="h-16 w-16 overflow-hidden rounded-md border border-neutral-200"
                  >
                    <PrivateReturnImage
                      imageId={img.id}
                      alt={img.originalName}
                      onClick={() =>
                        setLightboxState({ images: item.images, index: idx })
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* تایم‌لاین وضعیت‌ها */}
      <div className="space-y-3 rounded-xl border border-neutral-200 bg-white p-5">
        <div className="flex items-center gap-2 font-semibold text-neutral-900">
          <Clock className="h-4 w-4" />
          <h2 className="text-sm sm:text-base">تاریخچه پیگیری مرجوعی</h2>
        </div>

        <ol className="space-y-3 border-s-2 border-neutral-200 ps-4">
          {detail.timeline.map(entry => {
            const meta = getReturnStatusMeta(entry.toStatus);
            return (
              <li key={entry.id} className="relative space-y-1 text-xs sm:text-sm">
                <span className="absolute -start-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-neutral-900" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-neutral-900">
                    {meta.label}
                  </span>
                  <span className="text-xs text-neutral-500">
                    {toPersianDateTime(entry.createdAt)}
                  </span>
                </div>
                {entry.note && (
                  <p className="text-xs leading-6 text-neutral-600">
                    {entry.note}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <ReturnImageLightbox
        images={lightboxState?.images ?? []}
        activeIndex={lightboxState?.index ?? null}
        onClose={() => setLightboxState(null)}
        onChangeIndex={nextIdx =>
          setLightboxState(prev => (prev ? { ...prev, index: nextIdx } : null))
        }
      />
    </div>
  );
}

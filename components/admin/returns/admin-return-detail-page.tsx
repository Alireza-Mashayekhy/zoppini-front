'use client';

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  MapPin,
  MessageSquare,
  PackageCheck,
  PlayCircle,
  ShieldCheck,
  User,
  Wallet,
  XCircle,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import {
  PrivateReturnImage,
  ReturnImageLightbox,
} from '@/components/returns/private-return-image';
import ReturnStatusBadge from '@/components/returns/return-status-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  getReturnStatusMeta,
  INSPECTION_CHECKLIST_META,
  InspectionChecklistState,
} from '@/lib/return-eligibility';
import { cn, formatPrice, toPersianDateTime } from '@/lib/utils';
import {
  useAdminReturnDetail,
  useAdminSubmitInspection,
  useAdminUpdateReturnStatus,
} from '@/services/features/returns/hooks';
import { UploadedReturnImage } from '@/services/features/returns/types';

import WalletRefundModal from './wallet-refund-modal';

interface ItemInspectionFormState {
  acceptedQuantity: number;
  passed: boolean;
  checklist: InspectionChecklistState;
  inspectorNote: string;
}

const ALL_TRUE_CHECKLIST: InspectionChecklistState = {
  unusedAndUnwashed: true,
  tagsAndLabelsIntact: true,
  originalPackagingIntact: true,
  noPhysicalDamageOrOdor: true,
  matchesSubmittedPhotos: true,
  claimedReasonVerified: true,
  skuAndVariantMatch: true,
};

export default function AdminReturnDetailPage() {
  const params = useParams<{ id: string }>();
  const returnId = Number(params.id);

  const {
    data: detail,
    isLoading,
    isError,
    refetch,
  } = useAdminReturnDetail(returnId);
  const updateStatus = useAdminUpdateReturnStatus();
  const submitInspection = useAdminSubmitInspection();

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [lightboxState, setLightboxState] = useState<{
    images: UploadedReturnImage[];
    index: number;
  } | null>(null);

  const [inspectionEdits, setInspectionEdits] = useState<
    Record<number, ItemInspectionFormState>
  >({});
  const [summaryNoteOverride, setSummaryNoteOverride] = useState<string | null>(
    null,
  );

  const inspectionForms = useMemo(() => {
    const next: Record<number, ItemInspectionFormState> = {};
    if (!detail) return next;
    for (const item of detail.items) {
      next[item.id] = inspectionEdits[item.id] ?? {
        acceptedQuantity:
          item.acceptedQuantity !== null
            ? item.acceptedQuantity
            : item.requestedQuantity,
        passed: item.inspectionPassed ?? true,
        checklist: item.inspectionChecklist ?? { ...ALL_TRUE_CHECKLIST },
        inspectorNote: item.inspectorNote ?? '',
      };
    }
    return next;
  }, [detail, inspectionEdits]);

  const inspectionSummaryNote =
    summaryNoteOverride ?? detail?.inspectionSummaryNote ?? '';

  if (isLoading) {
    return (
      <div dir="rtl" className="space-y-4">
        <Skeleton className="h-12 w-80" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !detail) {
    return (
      <div dir="rtl" className="rounded-xl border bg-white p-10 text-center">
        <p className="text-sm text-neutral-600">
          اطلاعات درخواست مرجوعی دریافت نشد.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            تلاش مجدد
          </Button>
          <Button asChild variant="dark" size="sm">
            <Link href="/admin/returns">بازگشت به لیست مرجوعی‌ها</Link>
          </Button>
        </div>
      </div>
    );
  }

  const handleRejectSubmit = async () => {
    const trimmed = rejectionReason.trim();
    if (trimmed.length < 5) {
      toast.error('لطفاً علت رد درخواست مرجوعی را وارد کنید (حداقل ۵ کاراکتر).');
      return;
    }

    await updateStatus.mutateAsync({
      id: detail.id,
      status: 'RETURN_REJECTED',
      rejectionReason: trimmed,
    });
    setRejectModalOpen(false);
    setRejectionReason('');
  };

  const handleInspectionSubmit = async () => {
    for (const item of detail.items) {
      const form = inspectionForms[item.id];
      if (!form) continue;
      const rejectedQty = item.requestedQuantity - form.acceptedQuantity;
      if (rejectedQty > 0 && form.inspectorNote.trim().length < 5) {
        toast.error(
          `برای واحدهای ردشده در «${item.productTitle}» ثبت توضیح کارشناس (حداقل ۵ کاراکتر) الزامی است.`,
        );
        return;
      }
    }

    await submitInspection.mutateAsync({
      id: detail.id,
      summaryNote: inspectionSummaryNote.trim() || undefined,
      items: detail.items.map(item => {
        const form = inspectionForms[item.id]!;
        return {
          returnItemId: item.id,
          acceptedQuantity: form.acceptedQuantity,
          passed: form.acceptedQuantity > 0,
          checklist: form.checklist,
          inspectorNote: form.inspectorNote.trim() || undefined,
        };
      }),
    });
  };

  return (
    <div dir="rtl" className="space-y-6 pb-10">
      {/* Header & Workflow Action Bar */}
      <div className="flex flex-col gap-4 rounded-xl border bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin/returns"
              className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              بازگشت به لیست
            </Link>
            <span className="text-neutral-300">|</span>
            <h1
              dir="ltr"
              className="font-mono text-lg font-bold text-neutral-900"
            >
              {detail.trackingCode}
            </h1>
            <ReturnStatusBadge status={detail.status} />
          </div>
          <p className="text-xs text-neutral-500">
            شماره سفارش:{' '}
            <strong dir="ltr" className="font-mono text-neutral-800">
              {detail.orderNumber}
            </strong>{' '}
            • ثبت‌شده در: {toPersianDateTime(detail.timestamps.createdAt)}
          </p>
        </div>

        {/* دکمه‌های گام‌به‌گام چرخه مرجوعی */}
        <div className="flex flex-wrap items-center gap-2.5">
          {detail.status === 'PENDING_REVIEW' && (
            <Button
              type="button"
              variant="dark"
              loading={updateStatus.isPending}
              onClick={() =>
                updateStatus.mutate({ id: detail.id, status: 'UNDER_REVIEW' })
              }
            >
              <PlayCircle className="ml-1.5 h-4 w-4" />
              شروع بررسی کارشناس
            </Button>
          )}

          {detail.status === 'UNDER_REVIEW' && (
            <>
              <Button
                type="button"
                variant="dark"
                loading={updateStatus.isPending}
                onClick={() =>
                  updateStatus.mutate({
                    id: detail.id,
                    status: 'RETURN_APPROVED',
                  })
                }
                className="bg-indigo-700 hover:bg-indigo-800"
              >
                <CheckCircle2 className="ml-1.5 h-4 w-4" />
                تأیید اولیه مرجوعی (ارسال توسط مشتری)
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={updateStatus.isPending}
                onClick={() => setRejectModalOpen(true)}
              >
                <XCircle className="ml-1.5 h-4 w-4" />
                رد درخواست مرجوعی
              </Button>
            </>
          )}

          {detail.status === 'RETURN_APPROVED' && (
            <Button
              type="button"
              variant="dark"
              loading={updateStatus.isPending}
              onClick={() =>
                updateStatus.mutate({
                  id: detail.id,
                  status: 'RETURN_RECEIVED',
                })
              }
              className="bg-purple-700 hover:bg-purple-800"
            >
              <PackageCheck className="ml-1.5 h-4 w-4" />
              ثبت تحویل بسته در مرکز مرجوعی زوپینی
            </Button>
          )}

          {detail.status === 'RETURN_RECEIVED' && (
            <Button
              type="button"
              variant="dark"
              loading={updateStatus.isPending}
              onClick={() =>
                updateStatus.mutate({
                  id: detail.id,
                  status: 'INSPECTION_IN_PROGRESS',
                })
              }
              className="bg-violet-700 hover:bg-violet-800"
            >
              <ClipboardCheck className="ml-1.5 h-4 w-4" />
              شروع کنترل کیفی و بازرسی فیزیکی
            </Button>
          )}

          {(detail.status === 'FINAL_RETURN_APPROVED' ||
            detail.status === 'PARTIALLY_ACCEPTED') &&
            detail.canRefundToWallet && (
              <Button
                type="button"
                variant="dark"
                onClick={() => setRefundModalOpen(true)}
                className="gap-2 bg-emerald-700 px-5 hover:bg-emerald-800"
              >
                <Wallet className="h-4 w-4" />
                بازگشت وجه به کیف پول ({formatPrice(
                  detail.approvedRefundAmount,
                )}{' '}
                تومان)
              </Button>
            )}
        </div>
      </div>

      {/* رسید بازگشت وجه در صورت REFUND_COMPLETED */}
      {detail.refundReceipt && (
        <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-6 w-6 text-emerald-700" />
              <div>
                <h2 className="text-base font-bold text-emerald-950">
                  بازگشت وجه به کیف پول زوپینی با موفقیت انجام و قفل شد
                </h2>
                <p className="text-xs text-emerald-800">
                  ثبت‌شده توسط: {detail.refundReceipt.approvedByAdminName} •{' '}
                  {toPersianDateTime(detail.refundReceipt.createdAt)}
                </p>
              </div>
            </div>
            <div className="text-end">
              <p className="text-xs text-emerald-800">مبلغ واریزشده</p>
              <p className="text-lg font-bold text-emerald-900">
                {formatPrice(detail.refundReceipt.amount)} تومان
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-emerald-200 pt-3 text-xs sm:grid-cols-3">
            <p>
              کلید تراکنش دفتر کل:{' '}
              <strong dir="ltr" className="font-mono">
                {detail.refundReceipt.transactionKey}
              </strong>
            </p>
            <p>
              موجودی قبل از واریز:{' '}
              <strong>
                {formatPrice(detail.refundReceipt.balanceBefore)} تومان
              </strong>
            </p>
            <p>
              موجودی پس از واریز:{' '}
              <strong>
                {formatPrice(detail.refundReceipt.balanceAfter)} تومان
              </strong>
            </p>
          </div>
        </div>
      )}

      {/* بنر علت رد */}
      {detail.status === 'RETURN_REJECTED' && detail.rejectionReason && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="font-bold">این درخواست مرجوعی رد شده است:</p>
            <p className="mt-1">{detail.rejectionReason}</p>
          </div>
        </div>
      )}

      {/* اطلاعات مشتری، خلاصه مالی سفارش و مقصد ارسال */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-2 rounded-xl border bg-white p-4 text-xs sm:text-sm">
          <div className="flex items-center gap-2 border-b pb-2 font-bold">
            <User className="h-4 w-4" />
            <span>مشخصات مشتری</span>
          </div>
          <p>
            نام و نام خانوادگی:{' '}
            <strong>{detail.customer?.fullName || '—'}</strong>
          </p>
          <p>
            شماره موبایل:{' '}
            <strong dir="ltr">{detail.customer?.phone || '—'}</strong>
          </p>
          {detail.customer?.email && (
            <p>
              ایمیل: <span dir="ltr">{detail.customer.email}</span>
            </p>
          )}
        </div>

        <div className="space-y-2 rounded-xl border bg-white p-4 text-xs sm:text-sm">
          <div className="flex items-center gap-2 border-b pb-2 font-bold">
            <Wallet className="h-4 w-4" />
            <span>خلاصه مالی سفارش اصلی</span>
          </div>
          {detail.orderSummary ? (
            <div className="space-y-1 text-xs">
              <p>
                جمع فهرست کالاها:{' '}
                {formatPrice(detail.orderSummary.totalPrice)} تومان
              </p>
              <p>
                مجموع تخفیف‌ها: {formatPrice(detail.orderSummary.discount)}{' '}
                تومان
                {detail.orderSummary.discountCode
                  ? ` (کد: ${detail.orderSummary.discountCode})`
                  : ''}
              </p>
              <p>
                هزینه ارسال (غیرقابل استرداد):{' '}
                {formatPrice(detail.orderSummary.shippingCost)} تومان
              </p>
              <p className="font-bold text-neutral-900">
                مبلغ نهایی پرداختی سفارش:{' '}
                {formatPrice(detail.orderSummary.finalPrice)} تومان
              </p>
              <p className="text-emerald-700">
                سقف خالص قابل استرداد کالاها:{' '}
                {formatPrice(detail.refundPreview.orderNetGoodsCap)} تومان
              </p>
            </div>
          ) : (
            <p className="text-neutral-500">—</p>
          )}
        </div>

        <div className="space-y-2 rounded-xl border bg-white p-4 text-xs sm:text-sm">
          <div className="flex items-center gap-2 border-b pb-2 font-bold">
            <MapPin className="h-4 w-4" />
            <span>روش ارسال و مقصد مرجوعی</span>
          </div>
          <p>
            روش انتخابی مشتری: <strong>{detail.shippingMethodTitle}</strong>
          </p>
          <p>مقصد: {detail.destination.title}</p>
          <p className="text-xs text-neutral-600">
            {detail.destination.address} (صندوق پستی{' '}
            {detail.destination.postalBox})
          </p>
        </div>
      </div>

      {/* اقلام مرجوعی + فرم بازرسی ۷ معیاره در وضعیت INSPECTION_IN_PROGRESS */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-neutral-900">
          اقلام مرجوعی، تصاویر ارسالی مشتری و کنترل کیفی
        </h2>

        {detail.items.map(item => {
          const form = inspectionForms[item.id];
          const isInspecting = detail.canSubmitInspection && Boolean(form);

          return (
            <div
              key={item.id}
              className="space-y-4 rounded-xl border bg-white p-5"
            >
              {/* مشخصات ردیف */}
              <div className="flex flex-col gap-4 border-b border-neutral-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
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
                  <div className="space-y-1 text-xs sm:text-sm">
                    <h3 className="font-bold text-neutral-900">
                      {item.productTitle}
                    </h3>
                    <p className="text-neutral-600">
                      رنگ: {item.colorName || '—'} • سایز:{' '}
                      {item.sizeName || '—'}
                      {(item.variantSku || item.productCode) && (
                        <span dir="ltr" className="ms-2 font-mono text-xs">
                          ({item.variantSku || item.productCode})
                        </span>
                      )}
                    </p>
                    <p>
                      تعداد خریداری‌شده: {item.purchasedQuantity} •{' '}
                      <strong className="text-indigo-700">
                        تعداد درخواستی مرجوعی: {item.requestedQuantity} عدد
                      </strong>
                    </p>
                    <p>
                      علت اعلامی مشتری: <strong>{item.reasonLabel}</strong>
                    </p>
                    <p className="rounded-md bg-neutral-50 p-2 text-xs leading-6 text-neutral-700">
                      توضیح مشتری: {item.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-1 text-end text-xs">
                  <p className="text-neutral-500">
                    فی فهرست: {formatPrice(item.unitOriginalPrice)} تومان
                  </p>
                  <p className="font-bold text-neutral-900">
                    فی خالص پرداختی: {formatPrice(item.unitPaidPrice)} تومان
                  </p>
                  {item.acceptedQuantity !== null && (
                    <p className="pt-1 font-semibold text-emerald-700">
                      تأییدشده نهایی: {item.acceptedQuantity} عدد | ردشده:{' '}
                      {item.rejectedQuantity ?? 0} عدد
                    </p>
                  )}
                  {item.approvedRefundAmount > 0 && (
                    <p className="font-bold text-emerald-800">
                      سهم بازگشت وجه ردیف:{' '}
                      {formatPrice(item.approvedRefundAmount)} تومان
                    </p>
                  )}
                </div>
              </div>

              {/* گالری تصاویر خصوصی مشتری همراه با لایت‌باکس */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-neutral-700">
                  تصاویر ارسالی مشتری ({item.images.length} تصویر — کلیک برای
                  بزرگ‌نمایی):
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {item.images.map((img, idx) => (
                    <div
                      key={img.id}
                      className="h-20 w-20 overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50"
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
              </div>

              {/* فرم تعاملی بازرسی فیزیکی ۷گانه */}
              {isInspecting && form && (
                <div className="space-y-4 rounded-xl border-2 border-violet-200 bg-violet-50/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-violet-950">
                      چک‌لیست کنترل کیفی و بازرسی فیزیکی انبار
                    </h4>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() =>
                        setInspectionEdits(prev => ({
                          ...prev,
                          [item.id]: {
                            ...form,
                            checklist: { ...ALL_TRUE_CHECKLIST },
                            acceptedQuantity: item.requestedQuantity,
                            passed: true,
                          },
                        }))
                      }
                    >
                      تأیید کامل همه معیارها
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {INSPECTION_CHECKLIST_META.map(check => (
                      <label
                        key={check.key}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 bg-white p-2.5 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={form.checklist[check.key]}
                          onChange={e =>
                            setInspectionEdits(prev => ({
                              ...prev,
                              [item.id]: {
                                ...form,
                                checklist: {
                                  ...form.checklist,
                                  [check.key]: e.target.checked,
                                },
                              },
                            }))
                          }
                          className="h-4 w-4 accent-violet-700"
                        />
                        <span>{check.label}</span>
                      </label>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold">
                        تعداد تأییدشده (از {item.requestedQuantity} عدد)
                      </label>
                      <select
                        value={form.acceptedQuantity}
                        onChange={e => {
                          const acc = Number(e.target.value);
                          setInspectionEdits(prev => ({
                            ...prev,
                            [item.id]: {
                              ...form,
                              acceptedQuantity: acc,
                              passed: acc > 0,
                            },
                          }));
                        }}
                        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
                      >
                        {Array.from(
                          { length: item.requestedQuantity + 1 },
                          (_, i) => item.requestedQuantity - i,
                        ).map(val => (
                          <option key={val} value={val}>
                            {val} عدد تأیید ({item.requestedQuantity - val} عدد
                            رد)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="block text-xs font-semibold">
                        یادداشت کارشناس کنترل کیفی{' '}
                        {form.acceptedQuantity < item.requestedQuantity && (
                          <span className="text-rose-600">
                            (الزامی برای واحدهای ردشده *)
                          </span>
                        )}
                      </label>
                      <input
                        type="text"
                        value={form.inspectorNote}
                        onChange={e =>
                          setInspectionEdits(prev => ({
                            ...prev,
                            [item.id]: {
                              ...form,
                              inspectorNote: e.target.value,
                            },
                          }))
                        }
                        placeholder="نتیجه بررسی فیزیکی، علت رد جزئی یا تأیید سلامت کالا..."
                        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* نمایش نتیجه ثبت‌شده بازرسی در مراحل بعد از بازرسی */}
              {!isInspecting && item.inspectionChecklist && (
                <div className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs">
                  <p className="font-semibold text-neutral-900">
                    نتیجه ثبت‌شده کنترل کیفی انبار:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {INSPECTION_CHECKLIST_META.map(c => {
                      const ok = item.inspectionChecklist?.[c.key];
                      return (
                        <span
                          key={c.key}
                          className={cn(
                            'rounded-full border px-2.5 py-0.5 text-[11px]',
                            ok
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-rose-200 bg-rose-50 text-rose-800',
                          )}
                        >
                          {ok ? '✓ ' : '✗ '}
                          {c.label}
                        </span>
                      );
                    })}
                  </div>
                  {item.inspectorNote && (
                    <p className="pt-1 text-neutral-700">
                      <strong>نظر بازرس:</strong> {item.inspectorNote}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {detail.canSubmitInspection && (
          <div className="space-y-3 rounded-xl border-2 border-violet-300 bg-white p-5">
            <label className="block text-sm font-semibold">
              جمع‌بندی کلی کنترل کیفی این پرونده مرجوعی (اختیاری)
            </label>
            <textarea
              rows={2}
              value={inspectionSummaryNote}
              onChange={e => setSummaryNoteOverride(e.target.value)}
              placeholder="توضیح کلی بازرس انبار درباره بسته دریافتی..."
              className="w-full rounded-lg border border-neutral-300 p-2.5 text-sm"
            />
            <div className="flex justify-end">
              <Button
                type="button"
                variant="dark"
                loading={submitInspection.isPending}
                onClick={() => void handleInspectionSubmit()}
                className="bg-violet-700 px-6 hover:bg-violet-800"
              >
                <ClipboardCheck className="ml-2 h-4 w-4" />
                ثبت نهایی کنترل کیفی و تعیین وضعیت مرجوعی
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* لاگ فعالیت‌ها و لاگ پیامک‌های ارسالی */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border bg-white p-5">
          <div className="flex items-center gap-2 border-b pb-2.5 font-bold">
            <Clock className="h-4 w-4" />
            <h2 className="text-sm">تایم‌لاین ممیزی و تغییرات وضعیت</h2>
          </div>
          <ol className="space-y-3 text-xs">
            {detail.activityLog.map(log => (
              <li
                key={log.id}
                className="rounded-lg border border-neutral-100 bg-neutral-50/70 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-neutral-900">
                    {getReturnStatusMeta(log.toStatus).label}
                  </span>
                  <span className="text-neutral-500">
                    {toPersianDateTime(log.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-neutral-600">
                  انجام‌دهنده: {log.actorName || log.actorRole}
                </p>
                {log.note && (
                  <p className="mt-1 text-neutral-800">یادداشت: {log.note}</p>
                )}
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-3 rounded-xl border bg-white p-5">
          <div className="flex items-center gap-2 border-b pb-2.5 font-bold">
            <MessageSquare className="h-4 w-4" />
            <h2 className="text-sm">لاگ پیامک‌های چرخه مرجوعی (SMS)</h2>
          </div>
          {detail.notifications.length === 0 ? (
            <p className="py-6 text-center text-xs text-neutral-400">
              هنوز پیامکی ثبت نشده است.
            </p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {detail.notifications.map(n => (
                <div
                  key={n.id}
                  className="rounded-lg border border-neutral-100 bg-neutral-50/70 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span dir="ltr" className="font-mono font-semibold">
                      {n.eventType}
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[11px] font-medium',
                        n.status === 'SENT'
                          ? 'bg-emerald-100 text-emerald-800'
                          : n.status === 'FAILED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-neutral-200 text-neutral-700',
                      )}
                    >
                      {n.status}
                    </span>
                  </div>
                  <p className="mt-1.5 leading-5 text-neutral-700">
                    {n.message}
                  </p>
                  <p className="mt-1 text-[11px] text-neutral-400">
                    گیرنده: <span dir="ltr">{n.recipientPhone}</span> •{' '}
                    {toPersianDateTime(n.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* مودال ثبت دلیل رد درخواست */}
      {rejectModalOpen && (
        <div
          dir="rtl"
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setRejectModalOpen(false)}
        >
          <div
            className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-xl"
            onClick={e => e.stopPropagation()}
          >
            <h2 className="text-base font-bold text-rose-700">
              رد درخواست مرجوعی (ثبت علت الزامی)
            </h2>
            <p className="text-xs leading-6 text-neutral-600">
              با رد این درخواست، ظرفیت رزروشده اقلام آزاد شده و علت رد از طریق
              پیامک و پنل کاربری به اطلاع مشتری می‌رسد.
            </p>
            <textarea
              rows={4}
              value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)}
              placeholder="علت دقیق عدم تأیید درخواست مرجوعی را بنویسید..."
              className="w-full rounded-lg border border-neutral-300 p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectModalOpen(false)}
              >
                انصراف
              </Button>
              <Button
                type="button"
                variant="destructive"
                loading={updateStatus.isPending}
                onClick={() => void handleRejectSubmit()}
              >
                ثبت قطعی رد مرجوعی
              </Button>
            </div>
          </div>
        </div>
      )}

      <WalletRefundModal
        returnId={detail.id}
        open={refundModalOpen}
        onClose={() => setRefundModalOpen(false)}
      />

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

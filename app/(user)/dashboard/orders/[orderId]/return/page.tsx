'use client';

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bike,
  Check,
  CheckCircle2,
  ImagePlus,
  Info,
  Loader2,
  Mail,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';

import {
  PrivateReturnImage,
  ReturnImageLightbox,
} from '@/components/returns/private-return-image';
import ReturnStatusBadge from '@/components/returns/return-status-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  RETURN_EXPIRED_MESSAGE_FA,
  RETURN_REASON_OPTIONS,
  ReturnReason,
  ReturnShippingMethod,
} from '@/lib/return-eligibility';
import { cn, formatPrice } from '@/lib/utils';
import {
  deleteStagedReturnImage,
  uploadReturnImage,
} from '@/services/features/returns/api';
import {
  useCreateReturnRequest,
  useOrderReturnEligibility,
} from '@/services/features/returns/hooks';
import {
  OrderItemReturnEligibility,
  UploadedReturnImage,
} from '@/services/features/returns/types';

interface ItemDraftState {
  selected: boolean;
  quantity: number;
  reason: ReturnReason | '';
  description: string;
  images: UploadedReturnImage[];
  uploadingCount: number;
  uploadProgress: number;
}

const STEPS = [
  { id: 1, title: 'انتخاب کالا برای مرجوعی' },
  { id: 2, title: 'جزئیات مرجوعی' },
  { id: 3, title: 'روش ارسال مرجوعی' },
  { id: 4, title: 'بررسی و ثبت نهایی' },
] as const;

export default function OrderReturnWizardPage() {
  return (
    <Suspense
      fallback={
        <div dir="rtl" className="space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      }
    >
      <ReturnWizardContent />
    </Suspense>
  );
}

function ReturnWizardContent() {
  const params = useParams<{ orderId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const orderId = Number(params.orderId);
  const preselectedItemId = Number(searchParams.get('item'));

  const {
    data: eligibility,
    isLoading,
    isError,
    refetch,
  } = useOrderReturnEligibility(orderId);
  const createReturnMutation = useCreateReturnRequest();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [drafts, setDrafts] = useState<Record<number, ItemDraftState>>({});
  const [shippingMethod, setShippingMethod] = useState<
    ReturnShippingMethod | ''
  >('');
  const [stepError, setStepError] = useState<string | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    images: UploadedReturnImage[];
    index: number;
  } | null>(null);

  const idempotencyKeyRef = useRef<string>(uuidv4());
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!eligibility || initializedRef.current) return;
    initializedRef.current = true;

    const initial: Record<number, ItemDraftState> = {};
    for (const item of eligibility.items) {
      const shouldSelect =
        item.canRequestReturn &&
        Number.isFinite(preselectedItemId) &&
        preselectedItemId === item.orderItemId;

      initial[item.orderItemId] = {
        selected: shouldSelect,
        quantity: 1,
        reason: '',
        description: '',
        images: [],
        uploadingCount: 0,
        uploadProgress: 0,
      };
    }
    setDrafts(initial);
  }, [eligibility, preselectedItemId]);

  const selectedItems = useMemo(() => {
    if (!eligibility) return [];
    return eligibility.items.filter(
      item => item.canRequestReturn && drafts[item.orderItemId]?.selected,
    );
  }, [eligibility, drafts]);

  if (isLoading) {
    return (
      <div dir="rtl" className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-72 w-full rounded-lg" />
      </div>
    );
  }

  if (isError || !eligibility) {
    return (
      <div
        dir="rtl"
        className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border bg-white p-12 text-center"
      >
        <AlertCircle className="h-10 w-10 text-rose-500" />
        <h1 className="text-lg font-medium">اطلاعات سفارش یافت نشد</h1>
        <p className="text-sm text-neutral-500">
          امکان بارگذاری اطلاعات مرجوعی این سفارش وجود ندارد.
        </p>
        <div className="mt-2 flex gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            تلاش مجدد
          </Button>
          <Button asChild variant="dark" size="sm">
            <Link href="/dashboard/orders">بازگشت به سفارشات</Link>
          </Button>
        </div>
      </div>
    );
  }

  // مسدودسازی کامل در صورت اتمام مهلت ۷ روزه یا عدم واجد شرایط بودن سفارش
  if (!eligibility.isOrderStatusEligible || eligibility.window.isExpired) {
    return (
      <div
        dir="rtl"
        className="space-y-4 rounded-xl border border-amber-200 bg-amber-50/70 p-8 text-center"
      >
        <RotateCcw className="mx-auto h-10 w-10 text-amber-700" />
        <h1 className="text-lg font-semibold text-neutral-900">
          امکان ثبت درخواست مرجوعی وجود ندارد
        </h1>
        <p className="mx-auto max-w-lg text-sm leading-7 text-neutral-700">
          {!eligibility.isOrderStatusEligible
            ? 'ثبت درخواست مرجوعی فقط برای سفارش‌های پرداخت‌شده امکان‌پذیر است.'
            : eligibility.window.expiredMessageFa || RETURN_EXPIRED_MESSAGE_FA}
        </p>
        <Button asChild variant="dark" size="sm">
          <Link href={`/dashboard/orders?order=${eligibility.orderId}`}>
            بازگشت به سفارشات من
          </Link>
        </Button>
      </div>
    );
  }

  if (!eligibility.hasAnyEligibleItem) {
    return (
      <div
        dir="rtl"
        className="space-y-4 rounded-xl border border-neutral-200 bg-white p-8 text-center"
      >
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <h1 className="text-lg font-semibold text-neutral-900">
          تمامی اقلام این سفارش دارای درخواست مرجوعی ثبت‌شده هستند
        </h1>
        <p className="text-sm text-neutral-600">
          می‌توانید وضعیت درخواست‌های ثبت‌شده خود را از بخش مرجوعی‌ها پیگیری
          نمایید.
        </p>
        <div className="flex justify-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href={`/dashboard/orders?order=${eligibility.orderId}`}>
              بازگشت به سفارش
            </Link>
          </Button>
          <Button asChild variant="dark" size="sm">
            <Link href="/dashboard/returns">مشاهده مرجوعی‌های من</Link>
          </Button>
        </div>
      </div>
    );
  }

  const destination = eligibility.config?.destination;
  const shippingOptions = eligibility.config?.shippingMethods ?? [];
  const reasonOptions = eligibility.config?.reasons ?? RETURN_REASON_OPTIONS;

  const updateItemDraft = (
    orderItemId: number,
    updater: (prev: ItemDraftState) => ItemDraftState,
  ) => {
    setDrafts(prev => {
      const current = prev[orderItemId] ?? {
        selected: false,
        quantity: 1,
        reason: '',
        description: '',
        images: [],
        uploadingCount: 0,
        uploadProgress: 0,
      };
      return {
        ...prev,
        [orderItemId]: updater(current),
      };
    });
    setStepError(null);
  };

  const handleFileSelect = async (
    item: OrderItemReturnEligibility,
    fileList: FileList | null,
  ) => {
    if (!fileList || fileList.length === 0) return;

    const currentDraft = drafts[item.orderItemId];
    const existingCount = currentDraft?.images.length ?? 0;
    const files = Array.from(fileList);

    if (existingCount + files.length > 8) {
      toast.error('حداکثر ۸ تصویر برای هر کالا قابل بارگذاری است.');
      return;
    }

    for (const file of files) {
      const lowerName = file.name.toLowerCase();
      const validExt =
        lowerName.endsWith('.jpg') ||
        lowerName.endsWith('.jpeg') ||
        lowerName.endsWith('.png');
      const validMime =
        file.type === 'image/jpeg' ||
        file.type === 'image/jpg' ||
        file.type === 'image/png';

      if (!validExt || !validMime) {
        toast.error(
          `فایل «${file.name}» مجاز نیست. فقط تصاویر JPG و PNG قابل قبول هستند.`,
        );
        continue;
      }

      if (file.size > 10 * 1024 * 1024) {
        toast.error(
          `حجم فایل «${file.name}» بیش از ۱۰ مگابایت است و مجاز نیست.`,
        );
        continue;
      }

      updateItemDraft(item.orderItemId, prev => ({
        ...prev,
        uploadingCount: prev.uploadingCount + 1,
        uploadProgress: 5,
      }));

      try {
        const uploaded = await uploadReturnImage(
          file,
          { orderId: eligibility.orderId, orderItemId: item.orderItemId },
          pct => {
            updateItemDraft(item.orderItemId, prev => ({
              ...prev,
              uploadProgress: pct,
            }));
          },
        );

        updateItemDraft(item.orderItemId, prev => ({
          ...prev,
          images: [...prev.images, uploaded],
          uploadingCount: Math.max(0, prev.uploadingCount - 1),
          uploadProgress: 0,
        }));
      } catch (err: any) {
        updateItemDraft(item.orderItemId, prev => ({
          ...prev,
          uploadingCount: Math.max(0, prev.uploadingCount - 1),
          uploadProgress: 0,
        }));
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          'خطا در بارگذاری تصویر';
        toast.error(Array.isArray(msg) ? msg[0] : msg);
      }
    }
  };

  const handleRemoveImage = async (orderItemId: number, imageId: number) => {
    try {
      await deleteStagedReturnImage(imageId);
    } catch {
      // اگر روی سرور حذف شده بود، از لیست محلی هم پاک شود
    }
    updateItemDraft(orderItemId, prev => ({
      ...prev,
      images: prev.images.filter(img => img.id !== imageId),
    }));
  };

  const validateStep1 = (): boolean => {
    if (selectedItems.length === 0) {
      setStepError('لطفاً حداقل یک کالا را برای مرجوعی انتخاب کنید.');
      return false;
    }
    for (const item of selectedItems) {
      const d = drafts[item.orderItemId];
      if (
        !d ||
        !Number.isInteger(d.quantity) ||
        d.quantity < 1 ||
        d.quantity > item.remainingReturnableQuantity
      ) {
        setStepError(
          `تعداد انتخابی برای «${item.productTitle}» معتبر نیست (حداکثر ${item.remainingReturnableQuantity} عدد).`,
        );
        return false;
      }
    }
    setStepError(null);
    return true;
  };

  const validateStep2 = (): boolean => {
    for (const item of selectedItems) {
      const d = drafts[item.orderItemId];
      if (!d) return false;
      if (d.uploadingCount > 0) {
        setStepError('لطفاً تا تکمیل بارگذاری تصاویر صبر کنید.');
        return false;
      }
      if (!d.reason) {
        setStepError(
          `لطفاً علت مرجوعی برای «${item.productTitle}» را انتخاب کنید.`,
        );
        return false;
      }
      const trimmed = d.description.trim();
      if (trimmed.length < 5) {
        setStepError(
          `لطفاً توضیحات تکمیلی برای «${item.productTitle}» را وارد کنید (حداقل ۵ کاراکتر مفید).`,
        );
        return false;
      }
      if (trimmed.length > 2000) {
        setStepError(
          `توضیحات تکمیلی «${item.productTitle}» نباید بیش از ۲۰۰۰ کاراکتر باشد.`,
        );
        return false;
      }
      if (d.images.length < 1) {
        setStepError(
          `بارگذاری حداقل یک تصویر واضح برای «${item.productTitle}» الزامی است.`,
        );
        return false;
      }
    }
    setStepError(null);
    return true;
  };

  const validateStep3 = (): boolean => {
    if (!shippingMethod) {
      setStepError('لطفاً روش ارسال بسته مرجوعی را انتخاب فرمایید.');
      return false;
    }
    setStepError(null);
    return true;
  };

  const handleFinalSubmit = async () => {
    if (!validateStep1() || !validateStep2() || !validateStep3()) return;
    if (createReturnMutation.isPending) return;

    const created = await createReturnMutation.mutateAsync({
      orderId: eligibility.orderId,
      shippingMethod: shippingMethod as ReturnShippingMethod,
      destinationId: destination?.id ?? undefined,
      idempotencyKey: idempotencyKeyRef.current,
      items: selectedItems.map(item => {
        const d = drafts[item.orderItemId]!;
        return {
          orderItemId: item.orderItemId,
          quantity: d.quantity,
          reason: d.reason as ReturnReason,
          description: d.description.trim(),
          imageIds: d.images.map(img => img.id),
        };
      }),
    });

    router.push(`/dashboard/returns/${created.id}/confirmation`);
  };

  const estimatedRefundTotal = selectedItems.reduce((sum, item) => {
    const qty = drafts[item.orderItemId]?.quantity ?? 1;
    return sum + item.unitPaidPrice * qty;
  }, 0);

  return (
    <div dir="rtl" className="space-y-6 pb-8">
      {/* هدر صفحه */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-1">
          <h1 className="text-xl font-medium text-neutral-900 sm:text-2xl">
            ثبت درخواست مرجوعی کالا
          </h1>
          <p className="text-xs text-neutral-500 sm:text-sm">
            شماره سفارش:{' '}
            <span dir="ltr" className="font-mono font-medium text-neutral-800">
              {eligibility.orderNumber}
            </span>
          </p>
        </div>

        <Button asChild variant="outline" size="sm">
          <Link href={`/dashboard/orders?order=${eligibility.orderId}`}>
            <ArrowRight className="h-4 w-4" />
            بازگشت به سفارشات
          </Link>
        </Button>
      </div>

      {/* نوار مراحل ۴گانه */}
      <ol
        aria-label="مراحل ثبت مرجوعی"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
      >
        {STEPS.map(s => {
          const isCurrent = step === s.id;
          const isDone = step > s.id;
          return (
            <li
              key={s.id}
              className={cn(
                'flex items-center gap-2.5 rounded-lg border p-3 text-xs transition-colors sm:text-sm',
                isCurrent
                  ? 'border-neutral-900 bg-neutral-900 font-medium text-white'
                  : isDone
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-neutral-200 bg-white text-neutral-500',
              )}
            >
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  isCurrent
                    ? 'bg-white text-neutral-900'
                    : isDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-neutral-100 text-neutral-600',
                )}
              >
                {isDone ? <Check className="h-3.5 w-3.5" /> : s.id}
              </span>
              <span className="truncate">{s.title}</span>
            </li>
          );
        })}
      </ol>

      {stepError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{stepError}</p>
        </div>
      )}

      {/* ======================================================= */}
      {/* مرحله ۱: انتخاب کالا برای مرجوعی                         */}
      {/* ======================================================= */}
      {step === 1 && (
        <div className="space-y-5">
          {/* باکس راهنمای شرایط مرجوعی زوپینی */}
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-xs leading-6 text-sky-950 sm:text-sm">
            <div className="mb-1.5 flex items-center gap-2 font-semibold">
              <Info className="h-4 w-4 text-sky-700" />
              <span>شرایط و ضوابط مرجوعی کالا در زوپینی</span>
            </div>
            <ul className="list-inside list-disc space-y-1 text-sky-900/90">
              <li>
                مهلت ثبت درخواست مرجوعی حداکثر ۷ روز تقویمی از زمان ثبت سفارش
                است.
              </li>
              <li>
                کالا باید کاملاً نو، شسته‌نشده، بدون بوی عطر یا آثار استفاده و
                همراه با تگ، لیبل و بسته‌بندی اصلی زوپینی باشد.
              </li>
              <li>
                در مرحله بعد، ثبت علت مرجوعی، توضیحات دقیق و بارگذاری تصویر واضح
                از کالا برای هر قلم انتخابی الزامی است.
              </li>
              <li>
                پس از دریافت بسته در مرکز مرجوعی زوپینی و تأیید نهایی کنترل
                کیفی، مبلغ خالص پرداختی کالا مستقیماً به کیف پول زوپینی شما
                واریز خواهد شد.
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            {eligibility.items.map(item => {
              const draft = drafts[item.orderItemId];
              const isSelected = Boolean(draft?.selected);
              const eligibleQty = item.remainingReturnableQuantity;

              return (
                <div
                  key={item.orderItemId}
                  className={cn(
                    'rounded-xl border bg-white p-4 transition-all',
                    !item.canRequestReturn
                      ? 'border-neutral-200 bg-neutral-50/70 opacity-75'
                      : isSelected
                        ? 'border-neutral-900 ring-1 ring-neutral-900'
                        : 'border-neutral-200 hover:border-neutral-400',
                  )}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <label
                      className={cn(
                        'flex min-w-0 flex-1 items-start gap-3.5',
                        item.canRequestReturn
                          ? 'cursor-pointer'
                          : 'cursor-not-allowed',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={!item.canRequestReturn}
                        onChange={e =>
                          updateItemDraft(item.orderItemId, prev => ({
                            ...prev,
                            selected: e.target.checked,
                          }))
                        }
                        className="mt-1 h-4 w-4 rounded border-neutral-300 accent-neutral-900"
                      />

                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-neutral-100 bg-neutral-100">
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

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p className="text-sm font-semibold text-neutral-900 sm:text-base">
                          {item.productTitle}
                        </p>
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutral-600">
                          {item.colorName && <span>رنگ: {item.colorName}</span>}
                          {item.sizeName && <span>سایز: {item.sizeName}</span>}
                          {(item.variantSku || item.productCode) && (
                            <span dir="ltr" className="font-mono text-[11px]">
                              SKU: {item.variantSku || item.productCode}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-600">
                          <span>
                            قیمت واحد پرداختی:{' '}
                            <strong className="text-neutral-900">
                              {formatPrice(item.unitPaidPrice)} تومان
                            </strong>
                          </span>
                          <span>تعداد خریداری‌شده: {item.purchasedQuantity}</span>
                          {eligibleQty > 0 && (
                            <span className="text-emerald-700">
                              قابل مرجوعی: {eligibleQty} عدد
                            </span>
                          )}
                        </div>
                      </div>
                    </label>

                    {/* انتخاب تعداد مرجوعی یا وضعیت قبلی */}
                    <div className="flex items-center justify-end gap-3 border-t border-neutral-100 pt-3 sm:border-0 sm:pt-0">
                      {!item.canRequestReturn ? (
                        <div className="flex flex-col items-end gap-1">
                          {item.latestReturn && (
                            <ReturnStatusBadge
                              status={item.latestReturn.status}
                              compact
                            />
                          )}
                          <span className="text-xs text-neutral-500">
                            ظرفیت قابل مرجوعی باقی نمانده است
                          </span>
                        </div>
                      ) : eligibleQty === 1 ? (
                        <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-medium text-neutral-700">
                          تعداد مرجوعی: ۱ عدد
                        </div>
                      ) : (
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-[11px] text-neutral-500">
                            تعداد مرجوعی (۱ تا {eligibleQty})
                          </span>
                          <div className="flex items-center rounded-lg border border-neutral-300 bg-white">
                            <button
                              type="button"
                              disabled={!isSelected || (draft?.quantity ?? 1) <= 1}
                              onClick={() =>
                                updateItemDraft(item.orderItemId, prev => ({
                                  ...prev,
                                  quantity: Math.max(1, prev.quantity - 1),
                                }))
                              }
                              aria-label="کاهش تعداد"
                              className="p-2 text-neutral-700 hover:bg-neutral-100 disabled:opacity-35"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-9 text-center text-sm font-semibold">
                              {draft?.quantity ?? 1}
                            </span>
                            <button
                              type="button"
                              disabled={
                                !isSelected ||
                                (draft?.quantity ?? 1) >= eligibleQty
                              }
                              onClick={() =>
                                updateItemDraft(item.orderItemId, prev => ({
                                  ...prev,
                                  quantity: Math.min(
                                    eligibleQty,
                                    prev.quantity + 1,
                                  ),
                                }))
                              }
                              aria-label="افزایش تعداد"
                              className="p-2 text-neutral-700 hover:bg-neutral-100 disabled:opacity-35"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <Button asChild variant="outline">
              <Link href={`/dashboard/orders?order=${eligibility.orderId}`}>
                بازگشت
              </Link>
            </Button>
            <Button
              type="button"
              variant="dark"
              disabled={selectedItems.length === 0}
              onClick={() => {
                if (validateStep1()) setStep(2);
              }}
            >
              ادامه ({selectedItems.length} کالا)
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* مرحله ۲: جزئیات مرجوعی (علت + توضیحات + آپلود تصاویر)     */}
      {/* ======================================================= */}
      {step === 2 && (
        <div className="space-y-6">
          {selectedItems.map((item, idx) => {
            const draft = drafts[item.orderItemId]!;
            const trimmedLength = draft.description.trim().length;

            return (
              <div
                key={item.orderItemId}
                className="space-y-5 rounded-xl border border-neutral-200 bg-white p-5 shadow-2xs"
              >
                {/* خلاصه کالا */}
                <div className="flex items-center gap-3.5 border-b border-neutral-100 pb-4">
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
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-medium text-neutral-400">
                      کالای انتخابی {idx + 1} از {selectedItems.length}
                    </p>
                    <h2 className="text-sm font-semibold text-neutral-900 sm:text-base">
                      {item.productTitle}
                    </h2>
                    <p className="text-xs text-neutral-600">
                      {item.colorName} / {item.sizeName} • تعداد مرجوعی:{' '}
                      <strong>{draft.quantity} عدد</strong>
                    </p>
                  </div>
                </div>

                {/* ۱. علت مرجوعی (الزامی) */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-neutral-900">
                    علت مرجوعی <span className="text-rose-600">*</span>
                  </label>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {reasonOptions.map(option => {
                      const active = draft.reason === option.value;
                      return (
                        <label
                          key={option.value}
                          className={cn(
                            'flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 text-xs transition sm:text-sm',
                            active
                              ? 'border-neutral-900 bg-neutral-900/5 font-medium text-neutral-900 ring-1 ring-neutral-900'
                              : 'border-neutral-200 hover:border-neutral-400',
                          )}
                        >
                          <input
                            type="radio"
                            name={`reason-${item.orderItemId}`}
                            value={option.value}
                            checked={active}
                            onChange={() =>
                              updateItemDraft(item.orderItemId, prev => ({
                                ...prev,
                                reason: option.value,
                              }))
                            }
                            className="h-4 w-4 accent-neutral-900"
                          />
                          <span>{option.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* ۲. توضیحات تکمیلی (الزامی) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor={`desc-${item.orderItemId}`}
                      className="text-sm font-medium text-neutral-900"
                    >
                      توضیحات تکمیلی <span className="text-rose-600">*</span>
                    </label>
                    <span
                      className={cn(
                        'text-xs',
                        trimmedLength > 0 && trimmedLength < 5
                          ? 'text-rose-600'
                          : 'text-neutral-400',
                      )}
                    >
                      {trimmedLength} / ۲۰۰۰ کاراکتر
                    </span>
                  </div>
                  <textarea
                    id={`desc-${item.orderItemId}`}
                    rows={3}
                    maxLength={2000}
                    value={draft.description}
                    onChange={e =>
                      updateItemDraft(item.orderItemId, prev => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="لطفاً جزئیات دقیق مشکل، مغایرت یا علت مرجوعی کالا را بنویسید..."
                    className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm leading-6 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                  />
                  <p className="text-[11px] text-neutral-500">
                    ثبت توضیح دقیق و غیرخالی (حداقل ۵ کاراکتر) الزامی است.
                  </p>
                </div>

                {/* ۳. آپلود تصاویر کالا (الزامی - JPG/PNG تا ۱۰MB) */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-neutral-900">
                      بارگذاری تصاویر کالا{' '}
                      <span className="text-rose-600">*</span>
                    </span>
                    <span className="text-xs text-neutral-500">
                      فرمت مجاز: JPG یا PNG • حداکثر ۱۰ مگابایت برای هر تصویر
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                    {draft.images.map((img, imgIdx) => (
                      <div
                        key={img.id}
                        className="group relative aspect-square overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50"
                      >
                        <PrivateReturnImage
                          imageId={img.id}
                          alt={img.originalName}
                          onClick={() =>
                            setLightboxState({
                              images: draft.images,
                              index: imgIdx,
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveImage(item.orderItemId, img.id)
                          }
                          aria-label="حذف تصویر"
                          className="absolute top-1.5 start-1.5 rounded-full bg-rose-600 p-1 text-white shadow-xs transition hover:bg-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}

                    {draft.images.length < 8 && (
                      <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-neutral-300 bg-neutral-50/60 p-2 text-center text-xs text-neutral-600 transition hover:border-neutral-900 hover:bg-neutral-100">
                        <ImagePlus className="h-5 w-5 text-neutral-700" />
                        <span className="font-medium">
                          {draft.images.length > 0
                            ? 'افزودن تصویر'
                            : 'انتخاب تصویر'}
                        </span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                          multiple
                          className="hidden"
                          onChange={e => {
                            void handleFileSelect(item, e.target.files);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    )}
                  </div>

                  {draft.uploadingCount > 0 && (
                    <div className="space-y-1 rounded-lg border border-neutral-200 bg-neutral-50 p-2.5">
                      <div className="flex items-center justify-between text-xs text-neutral-700">
                        <span className="inline-flex items-center gap-1.5">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          در حال بارگذاری امن تصویر...
                        </span>
                        <span>{draft.uploadProgress}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
                        <div
                          className="h-full bg-neutral-900 transition-all duration-200"
                          style={{ width: `${draft.uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <div className="flex items-center justify-between border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setStepError(null);
                setStep(1);
              }}
            >
              <ArrowRight className="h-4 w-4" />
              بازگشت به انتخاب کالا
            </Button>
            <Button
              type="button"
              variant="dark"
              onClick={() => {
                if (validateStep2()) setStep(3);
              }}
            >
              ادامه به روش ارسال
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* مرحله ۳: مرکز مرجوعی زوپینی و روش ارسال بسته مرجوعی     */}
      {/* ======================================================= */}
      {step === 3 && (
        <div className="space-y-6">
          {/* کارت ثابت و غیرقابل‌ویرایش مرکز مرجوعی زوپینی */}
          {destination && (
            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-neutral-900 sm:text-base">
                مقصد ارسال بسته مرجوعی
              </h2>
              <div
                aria-readonly="true"
                className="rounded-xl border-2 border-neutral-900 bg-neutral-50/90 p-4 sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    checked
                    readOnly
                    aria-label={destination.title}
                    className="mt-1 h-4 w-4 accent-neutral-900"
                  />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <MapPin className="h-4 w-4 text-neutral-900" />
                      <span className="text-sm font-bold text-neutral-900 sm:text-base">
                        {destination.title}
                      </span>
                      <span className="rounded-full bg-neutral-900 px-2.5 py-0.5 text-[11px] text-white">
                        مقصد پیش‌فرض و ثابت
                      </span>
                    </div>
                    <p className="text-xs leading-6 text-neutral-700 sm:text-sm">
                      {destination.address}
                    </p>
                    <p className="text-xs font-medium text-neutral-800 sm:text-sm">
                      صندوق پستی:{' '}
                      <span dir="ltr" className="font-mono font-semibold">
                        {destination.postalBox}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* انتخاب روش ارسال مرجوعی (بدون هرگونه تقویم یا بازه زمانی) */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-neutral-900 sm:text-base">
              انتخاب روش ارسال بسته مرجوعی{' '}
              <span className="text-rose-600">*</span>
            </h2>

            <div className="grid grid-cols-1 gap-3.5">
              {shippingOptions.map(option => {
                const isSelected = shippingMethod === option.value;
                const isCourier = option.value === 'STANDARD_COURIER';

                return (
                  <label
                    key={option.value}
                    className={cn(
                      'flex cursor-pointer items-start gap-3.5 rounded-xl border-2 bg-white p-4 transition-all sm:p-5',
                      isSelected
                        ? 'border-neutral-900 bg-neutral-900/[0.02] shadow-sm'
                        : 'border-neutral-200 hover:border-neutral-400',
                    )}
                  >
                    <input
                      type="radio"
                      name="return-shipping-method"
                      value={option.value}
                      checked={isSelected}
                      onChange={() => {
                        setShippingMethod(option.value);
                        setStepError(null);
                      }}
                      className="mt-1.5 h-4 w-4 accent-neutral-900"
                    />

                    <div
                      className={cn(
                        'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                        isCourier
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700',
                      )}
                    >
                      {isCourier ? (
                        <Bike className="h-5 w-5" />
                      ) : (
                        <Mail className="h-5 w-5" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="text-sm font-semibold text-neutral-900 sm:text-base">
                        {option.title}
                      </p>
                      <p className="text-xs leading-6 text-neutral-600 sm:text-sm">
                        {option.description}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setStepError(null);
                setStep(2);
              }}
            >
              <ArrowRight className="h-4 w-4" />
              بازگشت به جزئیات کالاها
            </Button>
            <Button
              type="button"
              variant="dark"
              disabled={!shippingMethod}
              onClick={() => {
                if (validateStep3()) setStep(4);
              }}
            >
              بررسی و ثبت نهایی
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* مرحله ۴: خلاصه نهایی و ارسال درخواست مرجوعی              */}
      {/* ======================================================= */}
      {step === 4 && (
        <div className="space-y-6">
          <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5">
            <div className="flex items-center gap-2 border-b border-neutral-100 pb-3">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-semibold text-neutral-900">
                پیش‌نمایش نهایی درخواست مرجوعی
              </h2>
            </div>

            <div className="space-y-3">
              {selectedItems.map(item => {
                const d = drafts[item.orderItemId]!;
                const reasonLabel =
                  reasonOptions.find(r => r.value === d.reason)?.label ??
                  d.reason;

                return (
                  <div
                    key={item.orderItemId}
                    className="flex flex-col gap-3 rounded-lg border border-neutral-100 bg-neutral-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-neutral-900">
                        {item.productTitle} ({d.quantity} عدد)
                      </p>
                      <p className="text-xs text-neutral-600">
                        علت: {reasonLabel} • تصاویر ضمیمه: {d.images.length}{' '}
                        فایل
                      </p>
                      <p className="line-clamp-2 text-xs text-neutral-500">
                        توضیح: {d.description}
                      </p>
                    </div>
                    <div className="text-end text-sm font-semibold whitespace-nowrap text-neutral-900">
                      {formatPrice(item.unitPaidPrice * d.quantity)} تومان
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-neutral-100 pt-4 text-xs sm:grid-cols-2 sm:text-sm">
              <div className="space-y-1">
                <p className="text-neutral-500">مقصد ارسال:</p>
                <p className="font-medium text-neutral-900">
                  {destination?.title} (صندوق پستی {destination?.postalBox})
                </p>
                <p className="text-xs text-neutral-600">
                  {destination?.address}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-neutral-500">روش ارسال انتخابی:</p>
                <p className="font-medium text-neutral-900">
                  {
                    shippingOptions.find(s => s.value === shippingMethod)
                      ?.title
                  }
                </p>
                <p className="text-xs text-neutral-600">
                  مبلغ تخمینی اقلام انتخابی (پس از کسر تخفیف‌ها):{' '}
                  <strong className="text-neutral-900">
                    {formatPrice(estimatedRefundTotal)} تومان
                  </strong>{' '}
                  (مبلغ نهایی پس از کنترل کیفی محاسبه و به کیف پول زوپینی واریز
                  می‌شود)
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={createReturnMutation.isPending}
              onClick={() => setStep(3)}
            >
              <ArrowRight className="h-4 w-4" />
              بازگشت به روش ارسال
            </Button>
            <Button
              type="button"
              variant="dark"
              loading={createReturnMutation.isPending}
              disabled={createReturnMutation.isPending}
              onClick={() => void handleFinalSubmit()}
              className="px-6"
            >
              ثبت نهایی درخواست مرجوعی
            </Button>
          </div>
        </div>
      )}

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

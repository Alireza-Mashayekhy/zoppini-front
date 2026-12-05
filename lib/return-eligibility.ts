import { OrderStatus } from '@/services/features/orders/type';

export type ReturnStatus =
  | 'PENDING_REVIEW'
  | 'UNDER_REVIEW'
  | 'RETURN_APPROVED'
  | 'RETURN_REJECTED'
  | 'RETURN_RECEIVED'
  | 'INSPECTION_IN_PROGRESS'
  | 'FINAL_RETURN_APPROVED'
  | 'PARTIALLY_ACCEPTED'
  | 'REFUND_COMPLETED';

export type ReturnReason =
  | 'WRONG_SIZE'
  | 'DEFECT_OR_DAMAGE'
  | 'MISMATCH_WITH_SPECIFICATION'
  | 'WRONG_ITEM_SENT';

export type ReturnShippingMethod = 'STANDARD_COURIER' | 'POSTAL_DELIVERY';

export const RETURN_WINDOW_DAYS = 7;
export const RETURN_WINDOW_MS = RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;
export const RETURN_EXPIRED_MESSAGE_FA =
  'مهلت ثبت درخواست مرجوعی برای این سفارش به پایان رسیده است.';
export const RETURN_EXPIRED_MESSAGE_EN =
  'The return request period for this order has expired.';

const RETURNABLE_ORDER_STATUSES: readonly string[] = [
  OrderStatus.PAID,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
];

export function isClientOrderStatusEligibleForReturn(
  status: OrderStatus | string,
): boolean {
  return RETURNABLE_ORDER_STATUSES.includes(String(status));
}

export function evaluateClientOrderReturnWindow(
  orderCreatedAt: string | Date,
  now: Date = new Date(),
): {
  isWithinWindow: boolean;
  isExpired: boolean;
  expiresAtIso: string;
  remainingMs: number;
} {
  const createdMs = new Date(orderCreatedAt).getTime();
  const nowMs = now.getTime();

  if (!Number.isFinite(createdMs)) {
    return {
      isWithinWindow: false,
      isExpired: true,
      expiresAtIso: '',
      remainingMs: 0,
    };
  }

  const expiresAtMs = createdMs + RETURN_WINDOW_MS;
  const isWithinWindow = nowMs <= expiresAtMs;

  return {
    isWithinWindow,
    isExpired: !isWithinWindow,
    expiresAtIso: new Date(expiresAtMs).toISOString(),
    remainingMs: Math.max(0, expiresAtMs - nowMs),
  };
}

export interface ReturnStatusMeta {
  status: ReturnStatus;
  label: string;
  shortLabel: string;
  badgeClassName: string;
  description: string;
}

export const RETURN_STATUS_META: Record<ReturnStatus, ReturnStatusMeta> = {
  PENDING_REVIEW: {
    status: 'PENDING_REVIEW',
    label: 'در انتظار بررسی',
    shortLabel: 'در انتظار بررسی',
    badgeClassName: 'border-amber-200 bg-amber-50 text-amber-800',
    description:
      'درخواست مرجوعی شما ثبت شده و در صف بررسی کارشناسان زوپینی قرار دارد.',
  },
  UNDER_REVIEW: {
    status: 'UNDER_REVIEW',
    label: 'در حال بررسی کارشناس',
    shortLabel: 'در حال بررسی',
    badgeClassName: 'border-sky-200 bg-sky-50 text-sky-800',
    description:
      'اطلاعات و تصاویر ارسالی شما توسط تیم پشتیبانی زوپینی در حال بررسی است.',
  },
  RETURN_APPROVED: {
    status: 'RETURN_APPROVED',
    label: 'تأیید اولیه (در انتظار ارسال کالا)',
    shortLabel: 'تأیید اولیه مرجوعی',
    badgeClassName: 'border-indigo-200 bg-indigo-50 text-indigo-800',
    description:
      'درخواست شما تأیید اولیه شد. لطفاً بسته را همراه با کد رهگیری مرجوعی به مرکز مرجوعی زوپینی ارسال فرمایید.',
  },
  RETURN_REJECTED: {
    status: 'RETURN_REJECTED',
    label: 'رد درخواست مرجوعی',
    shortLabel: 'رد شده',
    badgeClassName: 'border-rose-200 bg-rose-50 text-rose-800',
    description: 'درخواست مرجوعی پس از بررسی، شرایط لازم را احراز نکرد.',
  },
  RETURN_RECEIVED: {
    status: 'RETURN_RECEIVED',
    label: 'تحویل‌شده به مرکز مرجوعی',
    shortLabel: 'دریافت در انبار',
    badgeClassName: 'border-purple-200 bg-purple-50 text-purple-800',
    description:
      'بسته ارسالی شما در مرکز مرجوعی زوپینی دریافت شده و آماده کنترل کیفی است.',
  },
  INSPECTION_IN_PROGRESS: {
    status: 'INSPECTION_IN_PROGRESS',
    label: 'در حال کنترل کیفی و بازرسی کالا',
    shortLabel: 'در حال بازرسی',
    badgeClassName: 'border-violet-200 bg-violet-50 text-violet-800',
    description:
      'کالای دریافتی در حال بررسی فیزیکی و کنترل کیفی توسط کارشناسان انبار است.',
  },
  FINAL_RETURN_APPROVED: {
    status: 'FINAL_RETURN_APPROVED',
    label: 'تأیید نهایی (در انتظار واریز به کیف پول)',
    shortLabel: 'تأیید نهایی',
    badgeClassName: 'border-teal-200 bg-teal-50 text-teal-800',
    description:
      'کالای مرجوعی در کنترل کیفی تأیید نهایی شد و آماده بازگشت وجه به کیف پول زوپینی است.',
  },
  PARTIALLY_ACCEPTED: {
    status: 'PARTIALLY_ACCEPTED',
    label: 'تأیید جزئی پس از بازرسی',
    shortLabel: 'تأیید جزئی',
    badgeClassName: 'border-cyan-200 bg-cyan-50 text-cyan-800',
    description:
      'بخشی از اقلام مرجوعی در بازرسی تأیید شد و مبلغ اقلام تأییدشده آماده واریز به کیف پول است.',
  },
  REFUND_COMPLETED: {
    status: 'REFUND_COMPLETED',
    label: 'مبلغ به کیف پول واریز شد',
    shortLabel: 'واریز به کیف پول انجام شد',
    badgeClassName: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    description:
      'فرآیند مرجوعی تکمیل شد و مبلغ بازگشتی به کیف پول زوپینی شما اضافه گردید.',
  },
};

export function getReturnStatusMeta(status: string): ReturnStatusMeta {
  return (
    RETURN_STATUS_META[status as ReturnStatus] ?? {
      status: 'PENDING_REVIEW',
      label: status,
      shortLabel: status,
      badgeClassName: 'border-neutral-200 bg-neutral-100 text-neutral-700',
      description: '',
    }
  );
}

export const RETURN_REASON_OPTIONS: Array<{
  value: ReturnReason;
  label: string;
}> = [
  { value: 'WRONG_SIZE', label: 'سایز نامناسب' },
  { value: 'DEFECT_OR_DAMAGE', label: 'ایراد فیزیکی یا آسیب‌دیدگی کالا' },
  {
    value: 'MISMATCH_WITH_SPECIFICATION',
    label: 'مغایرت کالا با مشخصات یا تصویر سایت',
  },
  { value: 'WRONG_ITEM_SENT', label: 'ارسال اشتباه کالا' },
];

export interface InspectionChecklistState {
  unusedAndUnwashed: boolean;
  tagsAndLabelsIntact: boolean;
  originalPackagingIntact: boolean;
  noPhysicalDamageOrOdor: boolean;
  matchesSubmittedPhotos: boolean;
  claimedReasonVerified: boolean;
  skuAndVariantMatch: boolean;
}

export const INSPECTION_CHECKLIST_META: Array<{
  key: keyof InspectionChecklistState;
  label: string;
}> = [
  {
    key: 'unusedAndUnwashed',
    label: 'کالا کاملاً بلااستفاده و شسته‌نشده است',
  },
  {
    key: 'tagsAndLabelsIntact',
    label: 'تگ، لیبل و برچسب‌های اصلی زوپینی سالم و متصل هستند',
  },
  {
    key: 'originalPackagingIntact',
    label: 'بسته‌بندی اصلی کالا سالم و بدون پارگی است',
  },
  {
    key: 'noPhysicalDamageOrOdor',
    label: 'فاقد لکه، بوی عطر/بدن یا آسیب ناشی از استفاده مشتری است',
  },
  {
    key: 'matchesSubmittedPhotos',
    label: 'وضعیت فیزیکی کالا با تصاویر ثبت‌شده توسط مشتری مطابقت دارد',
  },
  {
    key: 'claimedReasonVerified',
    label: 'دلیل مرجوعی اعلام‌شده توسط مشتری تأیید شد',
  },
  {
    key: 'skuAndVariantMatch',
    label: 'کد کالا (SKU)، رنگ و سایز با سفارش ثبت‌شده مطابقت دارد',
  },
];

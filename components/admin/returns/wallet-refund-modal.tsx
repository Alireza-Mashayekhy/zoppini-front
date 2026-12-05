'use client';

import {
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/lib/utils';
import {
  useAdminExecuteWalletRefund,
  useAdminWalletRefundPreview,
} from '@/services/features/returns/hooks';

interface WalletRefundModalProps {
  returnId: number;
  open: boolean;
  onClose: () => void;
}

export default function WalletRefundModal({
  returnId,
  open,
  onClose,
}: WalletRefundModalProps) {
  const {
    data: preview,
    isLoading,
    isError,
  } = useAdminWalletRefundPreview(returnId, open);
  const executeRefund = useAdminExecuteWalletRefund();

  const [note, setNote] = useState('');
  const idempotencyKeyRef = useRef<string>(uuidv4());

  if (!open) return null;

  const handleConfirm = async () => {
    if (!preview?.canExecuteRefund || executeRefund.isPending) return;

    await executeRefund.mutateAsync({
      id: returnId,
      idempotencyKey: idempotencyKeyRef.current,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="تأیید بازگشت وجه مرجوعی به کیف پول"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!executeRefund.isPending) onClose();
      }}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-neutral-200 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-neutral-900">
              تأیید و اجرای بازگشت وجه به کیف پول زوپینی
            </h2>
            <p className="text-xs text-neutral-500">
              این عملیات اتمیک و غیرقابل‌تکرار است و مستقیماً موجودی کیف پول
              مشتری را افزایش می‌دهد.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3 py-6">
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-32 w-full rounded-lg" />
          </div>
        ) : isError || !preview ? (
          <div className="py-8 text-center text-sm text-rose-600">
            خطا در محاسبه اطلاعات بازگشت وجه از سرور.
          </div>
        ) : (
          <div className="space-y-5 py-4">
            {!preview.canExecuteRefund && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 sm:text-sm">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{preview.blockingReason}</span>
              </div>
            )}

            {/* مشخصات مشتری، سفارش و کد مرجوعی */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs sm:grid-cols-3 sm:text-sm">
              <div>
                <span className="text-neutral-500">مشتری</span>
                <p className="mt-0.5 font-semibold text-neutral-900">
                  {preview.customer?.fullName || '—'}
                </p>
                <p dir="ltr" className="text-xs text-neutral-600">
                  {preview.customer?.phone || ''}
                </p>
              </div>
              <div>
                <span className="text-neutral-500">شماره سفارش</span>
                <p
                  dir="ltr"
                  className="mt-0.5 font-mono font-semibold text-neutral-900"
                >
                  {preview.orderNumber}
                </p>
              </div>
              <div>
                <span className="text-neutral-500">کد رهگیری مرجوعی</span>
                <p
                  dir="ltr"
                  className="mt-0.5 font-mono font-bold text-neutral-900"
                >
                  {preview.trackingCode}
                </p>
              </div>
            </div>

            {/* جدول اقلام تاییدشده در بازرسی */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-neutral-900">
                اقلام تأییدشده در کنترل کیفی و محاسبه خالص پرداختی
              </h3>
              <div className="overflow-hidden rounded-xl border border-neutral-200">
                <table className="w-full text-right text-xs sm:text-sm">
                  <thead className="bg-neutral-50 text-neutral-600">
                    <tr>
                      <th className="p-2.5 font-medium">نام کالا</th>
                      <th className="p-2.5 font-medium">تعداد تأییدشده</th>
                      <th className="p-2.5 font-medium">فی خالص پرداختی</th>
                      <th className="p-2.5 font-medium">مبلغ قابل بازگشت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {preview.acceptedItems.map(item => (
                      <tr key={item.returnItemId}>
                        <td className="p-2.5 font-medium text-neutral-900">
                          {item.productTitle}
                        </td>
                        <td className="p-2.5">{item.acceptedQuantity} عدد</td>
                        <td className="p-2.5">
                          {formatPrice(item.unitNetPaidPrice)} تومان
                        </td>
                        <td className="p-2.5 font-semibold text-emerald-700">
                          {formatPrice(item.refundAmount)} تومان
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-neutral-500">
                * مبالغ فوق به‌صورت خودکار توسط سرور بر مبنای قیمت خالص پرداختی
                مشتری (پس از کسر تخفیف‌های کالا، پروموشن و کد تخفیف و بدون هزینه
                ارسال) محاسبه شده‌اند و قابل تغییر دستی نیستند.
              </p>
            </div>

            {/* وضعیت کیف پول قبل و بعد از واریز */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-emerald-800">
                  موجودی فعلی کیف پول مشتری
                </p>
                <p className="mt-1 text-base font-semibold text-neutral-900">
                  {formatPrice(preview.currentWalletBalance)} تومان
                </p>
              </div>
              <div>
                <p className="text-xs text-emerald-800">
                  مبلغ قطعی بازگشت به کیف پول
                </p>
                <p className="mt-1 text-lg font-bold text-emerald-700">
                  + {formatPrice(preview.refundAmount)} تومان
                </p>
              </div>
              <div>
                <p className="text-xs text-emerald-800">
                  موجودی کیف پول پس از واریز
                </p>
                <p className="mt-1 text-base font-bold text-neutral-950">
                  {formatPrice(preview.walletBalanceAfterRefund)} تومان
                </p>
              </div>
            </div>

            {preview.alreadyRefundedForOrder > 0 && (
              <p className="text-xs text-neutral-500">
                جمع بازگشت‌های قبلی ثبت‌شده روی این سفارش:{' '}
                {formatPrice(preview.alreadyRefundedForOrder)} تومان (سقف خالص
                کل کالاهای سفارش: {formatPrice(preview.orderNetGoodsCap)} تومان)
              </p>
            )}

            {/* یادداشت ممیزی ادمین (اختیاری) */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-700">
                یادداشت ثبت در سند ممیزی (اختیاری)
              </label>
              <input
                type="text"
                maxLength={500}
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="مثلاً: تایید کنترل کیفی انبار مرکزی و واریز به کیف پول"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-neutral-100 p-3 text-xs text-neutral-700">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>
                شرح تراکنش در دفتر کل کیف پول:{' '}
                <strong>«بازگشت وجه سفارش به دلیل مرجوعی کالا»</strong> + ارسال
                خودکار پیامک تایید واریز به مشتری
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-neutral-200 pt-4">
          <Button
            type="button"
            variant="outline"
            disabled={executeRefund.isPending}
            onClick={onClose}
          >
            انصراف
          </Button>
          <Button
            type="button"
            variant="dark"
            loading={executeRefund.isPending}
            disabled={
              isLoading ||
              !preview?.canExecuteRefund ||
              executeRefund.isPending
            }
            onClick={() => void handleConfirm()}
            className="gap-1.5 bg-emerald-700 hover:bg-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4" />
            تأیید نهایی و واریز به کیف پول
          </Button>
        </div>
      </div>
    </div>
  );
}

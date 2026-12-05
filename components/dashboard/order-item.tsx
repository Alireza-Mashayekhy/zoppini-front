// components/dashboard/order-item.tsx
'use client';

import { ChevronDown, ChevronUp, ExternalLink, RotateCcw } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

import CancelOrderDialog from '@/components/dashboard/cancel-order-dialog';
import OrderPayment, {
  canPayOrderOnline,
} from '@/components/dashboard/order-payment';
import OrderStatusBadge from '@/components/dashboard/order-status-badge';
import ReturnStatusBadge from '@/components/returns/return-status-badge';
import { Button } from '@/components/ui/button';
import {
  canCancelOrder,
  getOrderStatusMeta,
  needsWalletConfirmation,
} from '@/lib/order-status';
import {
  evaluateClientOrderReturnWindow,
  isClientOrderStatusEligibleForReturn,
  RETURN_EXPIRED_MESSAGE_EN,
  RETURN_EXPIRED_MESSAGE_FA,
} from '@/lib/return-eligibility';
import { cn, formatPrice, toPersianDate } from '@/lib/utils';
import { useConfirmOrderFromWallet } from '@/services/features/orders/hooks';
import {
  OrderResponse,
  ShippingMethod,
} from '@/services/features/orders/type';
import { OrderReturnEligibilityPayload } from '@/services/features/returns/types';

interface OrderItemProps {
  order: OrderResponse;
  returnSummary?: OrderReturnEligibilityPayload;
  /** باز بودنِ بخش جزئیات (از صفحه کنترل می‌شود تا لینکِ مستقیم ممکن باشد) */
  expanded: boolean;
  onToggle: () => void;
}

/**
 * یک ردیفِ سفارش در صفحه‌ی «سفارشات من» همراه با دکمه و وضعیت مرجوعی هر کالا.
 */
export default function OrderItem({
  order,
  returnSummary,
  expanded,
  onToggle,
}: OrderItemProps) {
  const [cancelOpen, setCancelOpen] = useState(false);

  const confirmFromWallet = useConfirmOrderFromWallet();

  const status = getOrderStatusMeta(order.status);

  const canCancel = canCancelOrder(order);
  const canPay = canPayOrderOnline(order);
  const walletRetry = needsWalletConfirmation(order);

  const walletPaymentAmount = Number(order.walletPayment ?? 0);
  const clubCreditAmount = Number(order.clubCreditPayment ?? 0);

  const panelId = `order-details-${order.id}`;

  const clientWindow = evaluateClientOrderReturnWindow(order.createdAt);
  const isOrderStatusReturnable =
    returnSummary?.isOrderStatusEligible ??
    isClientOrderStatusEligibleForReturn(order.status);
  const isWithinReturnWindow =
    (returnSummary?.window?.isWithinWindow ?? clientWindow.isWithinWindow) &&
    clientWindow.isWithinWindow;

  const itemSummaryById = new Map(
    (returnSummary?.items ?? []).map(ri => [ri.orderItemId, ri]),
  );

  return (
    <div
      className={cn(
        'overflow-hidden rounded-lg border border-border bg-white transition-shadow',
        expanded ? 'shadow-md' : 'shadow-sm hover:shadow-md',
      )}
    >
      {/* هدر سفارش */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="flex w-full flex-col gap-3 p-4 text-start transition-colors hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-[#1A1A1A] focus-visible:outline-none sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-xs text-gray-500">شماره سفارش</span>
          <span
            dir="ltr"
            className="max-w-full break-all font-mono text-sm font-medium"
          >
            {order.orderNumber}
          </span>
          <OrderStatusBadge status={order.status} />
        </div>

        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-500">
            {toPersianDate(order.createdAt)}
          </span>
          <span className="font-semibold whitespace-nowrap">
            {formatPrice(order.finalPrice)} تومان
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full text-gray-500">
            {expanded ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
        </div>
      </button>

      {/* جزئیات سفارش (expandable) */}
      {expanded && (
        <div id={panelId} className="space-y-4 border-t border-border p-4">
          {/* وضعیت و گام بعدی */}
          <div className="rounded-md bg-neutral-50 p-3 text-xs leading-6 text-gray-600">
            <p className="font-medium text-gray-800">{status.label}</p>
            <p>{status.description}</p>
            {status.nextAction && (
              <p className="text-gray-700">{status.nextAction}</p>
            )}
          </div>

          {/* اقلام سفارش */}
          <div className="space-y-2">
            {order.items.map(item => {
              const itemReturn = itemSummaryById.get(item.id);
              const remainingQty =
                itemReturn?.remainingReturnableQuantity ?? item.quantity;
              const latestReturn = itemReturn?.latestReturn ?? null;
              const fullyCoveredByActiveOrFinalReturn =
                remainingQty <= 0 &&
                latestReturn !== null &&
                latestReturn.status !== 'RETURN_REJECTED';

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 border-b border-border py-3 last:border-0 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md bg-gray-100">
                      <Image
                        src={
                          process.env.NEXT_PUBLIC_IMAGE_URL +
                          (item.variant?.product?.image || 'placeholder.jpg')
                        }
                        alt={item.variant?.product?.title || 'محصول'}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-medium">
                        {item.variant?.product?.title}
                      </p>
                      <p className="text-xs text-gray-500">
                        {item.variant?.color?.name} / {item.variant?.size?.name}
                      </p>
                      {itemReturn &&
                        (itemReturn.returnedQuantity > 0 ||
                          itemReturn.pendingQuantity > 0) && (
                          <p className="text-[11px] text-neutral-500">
                            خریداری‌شده: {itemReturn.purchasedQuantity} عدد
                            {itemReturn.returnedQuantity > 0
                              ? ` • مرجوع‌شده: ${itemReturn.returnedQuantity}`
                              : ''}
                            {itemReturn.pendingQuantity > 0
                              ? ` • در جریان بررسی: ${itemReturn.pendingQuantity}`
                              : ''}
                            {remainingQty > 0 && isWithinReturnWindow
                              ? ` • قابل مرجوعی: ${remainingQty}`
                              : ''}
                          </p>
                        )}
                    </div>
                  </div>

                  {/* ناحیه قیمت / تعداد و اقدام مرجوعی دقیقاً زیر آن */}
                  <div className="flex flex-col items-end gap-2 text-end">
                    <div>
                      <p className="text-sm font-semibold whitespace-nowrap">
                        {formatPrice(item.price * item.quantity)} تومان
                      </p>
                      <p className="text-xs text-gray-500">
                        تعداد: {item.quantity}
                      </p>
                    </div>

                    {isOrderStatusReturnable && (
                      <div className="flex flex-col items-end gap-1.5">
                        {fullyCoveredByActiveOrFinalReturn && latestReturn ? (
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <ReturnStatusBadge
                              status={latestReturn.status}
                              compact
                            />
                            <Link
                              href={`/dashboard/returns/${latestReturn.returnRequestId}`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-900 underline underline-offset-4 hover:text-neutral-600"
                            >
                              <span>مشاهده جزئیات مرجوعی</span>
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          </div>
                        ) : isWithinReturnWindow ? (
                          <div className="flex flex-col items-end gap-1.5">
                            {latestReturn && (
                              <div className="flex flex-wrap items-center justify-end gap-1.5">
                                <ReturnStatusBadge
                                  status={latestReturn.status}
                                  compact
                                />
                                <Link
                                  href={`/dashboard/returns/${latestReturn.returnRequestId}`}
                                  className="text-[11px] text-neutral-600 underline underline-offset-4 hover:text-neutral-900"
                                >
                                  جزئیات ({latestReturn.trackingCode})
                                </Link>
                              </div>
                            )}
                            <Button
                              asChild
                              variant="outline"
                              size="sm"
                              className="h-8 gap-1.5 border-neutral-300 px-3 text-xs font-medium text-neutral-800 hover:border-neutral-900 hover:bg-neutral-900 hover:text-white"
                            >
                              <Link
                                href={`/dashboard/orders/${order.id}/return?item=${item.id}`}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                درخواست مرجوعی
                              </Link>
                            </Button>
                          </div>
                        ) : (
                          <div
                            className="flex max-w-[260px] flex-col items-end gap-1"
                            data-return-expired="true"
                            data-expired-message-en={RETURN_EXPIRED_MESSAGE_EN}
                          >
                            {latestReturn && (
                              <div className="mb-0.5 flex flex-wrap items-center justify-end gap-1.5">
                                <ReturnStatusBadge
                                  status={latestReturn.status}
                                  compact
                                />
                                <Link
                                  href={`/dashboard/returns/${latestReturn.returnRequestId}`}
                                  className="text-[11px] text-neutral-600 underline underline-offset-4 hover:text-neutral-900"
                                >
                                  جزئیات مرجوعی
                                </Link>
                              </div>
                            )}
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled
                              aria-disabled="true"
                              title={RETURN_EXPIRED_MESSAGE_EN}
                              className="h-8 gap-1.5 px-3 text-xs opacity-60"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              درخواست مرجوعی
                            </Button>
                            <p className="text-end text-[11px] leading-5 text-amber-700">
                              {returnSummary?.window?.expiredMessageFa ||
                                RETURN_EXPIRED_MESSAGE_FA}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* اطلاعات ارسال و مبالغ */}
          <div className="flex flex-wrap justify-between gap-4 border-t border-border pt-2">
            <div className="space-y-1 text-sm">
              {order.shippingMethod === ShippingMethod.PICKUP ? (
                <p>روش تحویل: تحویل حضوری در هدیش مال</p>
              ) : (
                <p className="break-words">
                  آدرس: {order.shippingAddress || 'ثبت نشده'}
                </p>
              )}
              <p>تلفن: {order.phone || 'ثبت نشده'}</p>
              {order.note && <p>توضیحات: {order.note}</p>}
            </div>

            <div className="space-y-1 text-sm">
              <p>جمع سفارش: {formatPrice(order.totalPrice)} تومان</p>
              <p>هزینه ارسال: {formatPrice(order.shippingCost)} تومان</p>
              {order.discount > 0 && (
                <p>تخفیف: {formatPrice(order.discount)} تومان</p>
              )}
              {!!order.promotionDiscount && (
                <p>
                  تخفیف پیشنهاد ویژه: {formatPrice(order.promotionDiscount)}{' '}
                  تومان
                </p>
              )}
              {!!order.promotionFreeItemValue && (
                <p>
                  کالای رایگان: {formatPrice(order.promotionFreeItemValue)}{' '}
                  تومان
                </p>
              )}
              {!!order.promotionFreeShipping && (
                <p>ارسال رایگان (پیشنهاد ویژه)</p>
              )}
              {walletPaymentAmount > 0 && (
                <p>
                  پرداخت از کیف پول: {formatPrice(walletPaymentAmount)} تومان
                </p>
              )}
              {clubCreditAmount > 0 && (
                <p>
                  پرداخت از اعتبار باشگاه: {formatPrice(clubCreditAmount)} تومان
                </p>
              )}
              <p className="text-base font-semibold">
                قابل پرداخت: {formatPrice(order.finalPrice)} تومان
              </p>
            </div>
          </div>

          {/* اقدام‌ها — فقط آن‌هایی که سرور می‌پذیرد */}
          {(walletRetry || canPay || canCancel) && (
            <div className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-end">
              {walletRetry && (
                <p className="text-xs text-gray-500 sm:me-auto">
                  این سفارش با اعتبارهای شما (کیف پول یا باشگاه) پوشش داده شده؛
                  تأیید آن را دوباره امتحان کنید.
                </p>
              )}

              {walletRetry && (
                <Button
                  size="sm"
                  variant="dark"
                  className="h-9 px-4 text-sm sm:h-8"
                  onClick={() => confirmFromWallet.mutate(order.id)}
                  loading={confirmFromWallet.isPending}
                  disabled={confirmFromWallet.isPending}
                >
                  تأیید مجدد با کیف پول
                </Button>
              )}

              {canPay && <OrderPayment order={order} />}

              {canCancel && (
                <Button
                  variant="destructive"
                  size="sm"
                  className="h-9 px-4 text-sm sm:h-8"
                  onClick={() => setCancelOpen(true)}
                >
                  لغو سفارش
                </Button>
              )}
            </div>
          )}

          {canCancel && (
            <CancelOrderDialog
              order={order}
              open={cancelOpen}
              onOpenChange={setCancelOpen}
            />
          )}

          {!canPay && !canCancel && !walletRetry && (
            <p className="border-t border-border pt-3 text-xs text-gray-500">
              {status.status === 'delivered'
                ? 'این سفارش تکمیل شده است. برای پرسش درباره‌ی آن با پشتیبانی تماس بگیرید.'
                : 'اقدامی برای این سفارش لازم نیست.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

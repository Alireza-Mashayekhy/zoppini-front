'use client';

import {
  Eye,
  MapPin,
  RefreshCcw,
  RotateCcw,
  Search,
  Settings2,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import ReturnStatusBadge from '@/components/returns/return-status-badge';
import CustomPagination from '@/components/shared/custom-pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useDebounce } from '@/hooks/use-debounce';
import { RETURN_STATUS_META, ReturnStatus } from '@/lib/return-eligibility';
import { cn, formatPrice, toPersianDateTime } from '@/lib/utils';
import {
  useAdminReturnDestinations,
  useAdminReturns,
  useAdminUpdateReturnDestination,
} from '@/services/features/returns/hooks';

const STATUS_FILTERS: Array<{ value: ReturnStatus | ''; label: string }> = [
  { value: '', label: 'همه وضعیت‌ها' },
  { value: 'PENDING_REVIEW', label: RETURN_STATUS_META.PENDING_REVIEW.shortLabel },
  { value: 'UNDER_REVIEW', label: RETURN_STATUS_META.UNDER_REVIEW.shortLabel },
  {
    value: 'RETURN_APPROVED',
    label: RETURN_STATUS_META.RETURN_APPROVED.shortLabel,
  },
  {
    value: 'RETURN_RECEIVED',
    label: RETURN_STATUS_META.RETURN_RECEIVED.shortLabel,
  },
  {
    value: 'INSPECTION_IN_PROGRESS',
    label: RETURN_STATUS_META.INSPECTION_IN_PROGRESS.shortLabel,
  },
  {
    value: 'FINAL_RETURN_APPROVED',
    label: RETURN_STATUS_META.FINAL_RETURN_APPROVED.shortLabel,
  },
  {
    value: 'PARTIALLY_ACCEPTED',
    label: RETURN_STATUS_META.PARTIALLY_ACCEPTED.shortLabel,
  },
  {
    value: 'REFUND_COMPLETED',
    label: RETURN_STATUS_META.REFUND_COMPLETED.shortLabel,
  },
  {
    value: 'RETURN_REJECTED',
    label: RETURN_STATUS_META.RETURN_REJECTED.shortLabel,
  },
];

export default function AdminReturnsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ReturnStatus | ''>('');
  const [destModalOpen, setDestModalOpen] = useState(false);

  const debouncedSearch = useDebounce(search, 400);

  const { data, isFetching, refetch } = useAdminReturns({
    page,
    limit: 15,
    search: debouncedSearch,
    status,
  });

  const stats = data?.stats ?? {};
  const awaitingReviewCount =
    (stats.PENDING_REVIEW ?? 0) + (stats.UNDER_REVIEW ?? 0);
  const inWarehouseCount =
    (stats.RETURN_RECEIVED ?? 0) + (stats.INSPECTION_IN_PROGRESS ?? 0);
  const readyForRefundCount =
    (stats.FINAL_RETURN_APPROVED ?? 0) + (stats.PARTIALLY_ACCEPTED ?? 0);
  const refundedCount = stats.REFUND_COMPLETED ?? 0;

  return (
    <div dir="rtl" className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">مدیریت مرجوعی کالا</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            بررسی درخواست‌های مرجوعی، کنترل کیفی انبار و بازگشت وجه به کیف پول
            زوپینی
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setDestModalOpen(true)}
          >
            <Settings2 className="ml-2 h-4 w-4" />
            تنظیمات مرکز مرجوعی
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCcw
              className={cn('ml-2 h-4 w-4', isFetching && 'animate-spin')}
            />
            بروزرسانی
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-lg border bg-white p-3.5">
          <p className="text-xs text-neutral-500">کل درخواست‌ها</p>
          <p className="mt-1 text-xl font-bold">{stats.TOTAL ?? 0}</p>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3.5">
          <p className="text-xs text-amber-800">در انتظار / در حال بررسی</p>
          <p className="mt-1 text-xl font-bold text-amber-900">
            {awaitingReviewCount}
          </p>
        </div>
        <div className="rounded-lg border border-purple-200 bg-purple-50/50 p-3.5">
          <p className="text-xs text-purple-800">در انبار / کنترل کیفی</p>
          <p className="mt-1 text-xl font-bold text-purple-900">
            {inWarehouseCount}
          </p>
        </div>
        <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-3.5">
          <p className="text-xs text-teal-800">آماده واریز به کیف پول</p>
          <p className="mt-1 text-xl font-bold text-teal-900">
            {readyForRefundCount}
          </p>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5">
          <p className="text-xs text-emerald-800">واریزشده به کیف پول</p>
          <p className="mt-1 text-xl font-bold text-emerald-900">
            {refundedCount}
          </p>
        </div>
      </div>

      {/* Search & Status Filters */}
      <div className="space-y-3 rounded-lg border bg-white p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-neutral-400" />
          <Input
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="جستجو بر اساس کد مرجوعی، شماره سفارش، نام یا موبایل مشتری..."
            className="bg-white ps-9"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map(f => {
            const active = status === f.value;
            const count = f.value ? stats[f.value] ?? 0 : stats.TOTAL ?? 0;
            return (
              <button
                key={f.value || 'ALL'}
                type="button"
                onClick={() => {
                  setStatus(f.value);
                  setPage(1);
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition',
                  active
                    ? 'border-neutral-900 bg-neutral-900 font-medium text-white'
                    : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400',
                )}
              >
                <span>{f.label}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 text-[11px]',
                    active ? 'bg-white/20 text-white' : 'bg-white text-neutral-600',
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border bg-white">
        <Table dir="rtl">
          <TableHeader>
            <TableRow className="bg-neutral-50 hover:bg-neutral-50">
              <TableHead>کد رهگیری مرجوعی</TableHead>
              <TableHead>شماره سفارش</TableHead>
              <TableHead>مشتری</TableHead>
              <TableHead>اقلام / تعداد</TableHead>
              <TableHead>روش ارسال</TableHead>
              <TableHead>مبلغ مرجوعی</TableHead>
              <TableHead>وضعیت</TableHead>
              <TableHead>تاریخ ثبت</TableHead>
              <TableHead className="text-left">عملیات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data?.data ?? []).length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={9}
                  className="h-36 text-center text-sm text-neutral-500"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <RotateCcw className="h-7 w-7 text-neutral-300" />
                    <span>درخواست مرجوعی مطابق فیلتر انتخابی یافت نشد.</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              (data?.data ?? []).map(row => {
                const displayAmount =
                  row.refundedAmount > 0
                    ? row.refundedAmount
                    : row.approvedRefundAmount > 0
                      ? row.approvedRefundAmount
                      : row.requestedRefundEstimate;

                return (
                  <TableRow key={row.id}>
                    <TableCell>
                      <span dir="ltr" className="font-mono text-xs font-bold">
                        {row.trackingCode}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span dir="ltr" className="font-mono text-xs">
                        {row.orderNumber}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs">
                        <p className="font-medium text-neutral-900">
                          {row.customer?.fullName || '—'}
                        </p>
                        <p dir="ltr" className="text-neutral-500">
                          {row.customer?.phone || '—'}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      {row.itemsCount} ردیف ({row.totalRequestedQuantity} عدد)
                    </TableCell>
                    <TableCell className="text-xs">
                      {row.shippingMethodTitle}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs font-semibold">
                      {formatPrice(displayAmount)} تومان
                    </TableCell>
                    <TableCell>
                      <ReturnStatusBadge status={row.status} compact />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-neutral-500">
                      {toPersianDateTime(row.createdAt)}
                    </TableCell>
                    <TableCell className="text-left">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/admin/returns/${row.id}`}>
                          <Eye className="ml-1.5 h-3.5 w-3.5" />
                          بررسی و اقدام
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {data?.pagination && data.pagination.totalPages > 1 && (
        <CustomPagination
          totalPages={data.pagination.totalPages}
          currentPage={page}
          onPageChange={setPage}
        />
      )}

      {destModalOpen && (
        <DestinationConfigModal onClose={() => setDestModalOpen(false)} />
      )}
    </div>
  );
}

function DestinationConfigModal({ onClose }: { onClose: () => void }) {
  const { data: destinations, isLoading } = useAdminReturnDestinations();
  const updateMutation = useAdminUpdateReturnDestination();
  const activeDest = destinations?.[0];

  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [postalBox, setPostalBox] = useState('');
  const [initialized, setInitialized] = useState(false);

  if (activeDest && !initialized) {
    setTitle(activeDest.title);
    setAddress(activeDest.address);
    setPostalBox(activeDest.postalBox);
    setInitialized(true);
  }

  const handleSave = async () => {
    if (!activeDest?.id) return;
    await updateMutation.mutateAsync({
      id: activeDest.id,
      payload: {
        title: title.trim(),
        address: address.trim(),
        postalBox: postalBox.trim(),
      },
    });
    onClose();
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b pb-3">
          <MapPin className="h-5 w-5 text-neutral-800" />
          <h2 className="text-base font-bold">
            پیکربندی آدرس مرکز مرجوعی زوپینی
          </h2>
        </div>

        {isLoading ? (
          <p className="py-6 text-center text-sm text-neutral-500">
            در حال بارگذاری...
          </p>
        ) : (
          <div className="space-y-3 text-sm">
            <div className="space-y-1">
              <label className="font-medium">عنوان مرکز مرجوعی</label>
              <Input value={title} onChange={e => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="font-medium">نشانی کامل پستی</label>
              <textarea
                rows={3}
                value={address}
                onChange={e => setAddress(e.target.value)}
                className="w-full rounded-md border border-neutral-300 p-2.5 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="font-medium">صندوق پستی</label>
              <Input
                dir="ltr"
                value={postalBox}
                onChange={e => setPostalBox(e.target.value)}
              />
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 border-t pt-3">
          <Button type="button" variant="outline" onClick={onClose}>
            انصراف
          </Button>
          <Button
            type="button"
            variant="dark"
            loading={updateMutation.isPending}
            disabled={
              updateMutation.isPending ||
              !title.trim() ||
              !address.trim() ||
              !postalBox.trim()
            }
            onClick={() => void handleSave()}
          >
            ذخیره تغییرات
          </Button>
        </div>
      </div>
    </div>
  );
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { InspectionChecklistState, ReturnStatus } from '@/lib/return-eligibility';

import {
  adminExecuteWalletRefund,
  adminGetReturnDestinations,
  adminGetWalletRefundPreview,
  adminSubmitInspection,
  adminUpdateReturnDestination,
  adminUpdateReturnStatus,
  createReturnRequest,
  getAdminReturnDetail,
  getAdminReturns,
  getCustomerReturnDetail,
  getCustomerReturns,
  getOrderReturnEligibility,
  getOrdersReturnSummary,
} from './api';
import { CreateReturnRequestPayload, ReturnDestinationView } from './types';

function readApiErrorMessage(error: any, fallback: string): string {
  const raw = error?.response?.data?.message;
  if (Array.isArray(raw) && raw.length > 0) {
    return String(raw[0]);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw;
  }
  if (typeof error?.message === 'string' && error.message.trim()) {
    return error.message;
  }
  return fallback;
}

export const useOrdersReturnSummary = (orderIds?: number[]) => {
  const key = orderIds?.length ? [...orderIds].sort((a, b) => a - b) : [];
  return useQuery({
    queryKey: ['returns', 'orders-summary', key],
    queryFn: () => getOrdersReturnSummary(key),
    enabled: key.length > 0,
    staleTime: 15_000,
  });
};

export const useOrderReturnEligibility = (orderId: number) => {
  return useQuery({
    queryKey: ['returns', 'eligibility', orderId],
    queryFn: () => getOrderReturnEligibility(orderId),
    enabled: Number.isFinite(orderId) && orderId > 0,
  });
};

export const useCreateReturnRequest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateReturnRequestPayload) =>
      createReturnRequest(payload),
    onSuccess: result => {
      queryClient.invalidateQueries({ queryKey: ['returns'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success(
        `درخواست مرجوعی با کد رهگیری ${result.trackingCode} با موفقیت ثبت شد.`,
      );
    },
    onError: error => {
      toast.error(readApiErrorMessage(error, 'خطا در ثبت درخواست مرجوعی'));
    },
  });
};

export const useCustomerReturns = (page = 1, limit = 10) => {
  return useQuery({
    queryKey: ['returns', 'my-list', page, limit],
    queryFn: () => getCustomerReturns(page, limit),
  });
};

export const useCustomerReturnDetail = (idOrCode: string | number) => {
  return useQuery({
    queryKey: ['returns', 'my-detail', String(idOrCode)],
    queryFn: () => getCustomerReturnDetail(idOrCode),
    enabled: Boolean(idOrCode),
  });
};

// ======================== Admin Hooks ========================

export const useAdminReturns = (params: {
  page?: number;
  limit?: number;
  search?: string;
  status?: ReturnStatus | '';
}) => {
  return useQuery({
    queryKey: ['admin-returns', 'list', params],
    queryFn: () => getAdminReturns(params),
    placeholderData: prev => prev,
  });
};

export const useAdminReturnDetail = (id: number) => {
  return useQuery({
    queryKey: ['admin-returns', 'detail', id],
    queryFn: () => getAdminReturnDetail(id),
    enabled: Number.isFinite(id) && id > 0,
  });
};

export const useAdminUpdateReturnStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      rejectionReason,
      note,
    }: {
      id: number;
      status: ReturnStatus;
      rejectionReason?: string;
      note?: string;
    }) => adminUpdateReturnStatus(id, { status, rejectionReason, note }),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin-returns'] });
      queryClient.invalidateQueries({
        queryKey: ['admin-returns', 'detail', vars.id],
      });
      toast.success('وضعیت درخواست مرجوعی به‌روزرسانی شد.');
    },
    onError: error => {
      toast.error(readApiErrorMessage(error, 'خطا در تغییر وضعیت مرجوعی'));
    },
  });
};

export const useAdminSubmitInspection = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      items,
      summaryNote,
    }: {
      id: number;
      items: Array<{
        returnItemId: number;
        acceptedQuantity: number;
        passed: boolean;
        checklist: InspectionChecklistState;
        inspectorNote?: string;
      }>;
      summaryNote?: string;
    }) => adminSubmitInspection(id, { items, summaryNote }),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin-returns'] });
      queryClient.invalidateQueries({
        queryKey: ['admin-returns', 'detail', vars.id],
      });
      toast.success('نتیجه کنترل کیفی و بازرسی کالا ثبت شد.');
    },
    onError: error => {
      toast.error(readApiErrorMessage(error, 'خطا در ثبت نتیجه بازرسی'));
    },
  });
};

export const useAdminWalletRefundPreview = (id: number, enabled: boolean) => {
  return useQuery({
    queryKey: ['admin-returns', 'refund-preview', id],
    queryFn: () => adminGetWalletRefundPreview(id),
    enabled: enabled && Number.isFinite(id) && id > 0,
  });
};

export const useAdminExecuteWalletRefund = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      idempotencyKey,
      note,
    }: {
      id: number;
      idempotencyKey?: string;
      note?: string;
    }) => adminExecuteWalletRefund(id, { idempotencyKey, note }),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin-returns'] });
      queryClient.invalidateQueries({
        queryKey: ['admin-returns', 'detail', vars.id],
      });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      toast.success(
        `مبلغ ${res.refundedAmount.toLocaleString('fa-IR')} تومان با موفقیت به کیف پول مشتری واریز شد.`,
      );
    },
    onError: error => {
      toast.error(
        readApiErrorMessage(error, 'خطا در اجرای بازگشت وجه به کیف پول'),
      );
    },
  });
};

export const useAdminReturnDestinations = () => {
  return useQuery({
    queryKey: ['admin-returns', 'destinations'],
    queryFn: adminGetReturnDestinations,
  });
};

export const useAdminUpdateReturnDestination = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: Partial<
        Pick<
          ReturnDestinationView,
          'title' | 'address' | 'postalBox' | 'isActive'
        >
      >;
    }) => adminUpdateReturnDestination(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['admin-returns', 'destinations'],
      });
      queryClient.invalidateQueries({ queryKey: ['returns'] });
      toast.success('اطلاعات مرکز مرجوعی به‌روزرسانی شد.');
    },
    onError: error => {
      toast.error(readApiErrorMessage(error, 'خطا در ذخیره مرکز مرجوعی'));
    },
  });
};

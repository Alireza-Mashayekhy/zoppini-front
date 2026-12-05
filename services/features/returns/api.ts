import { InspectionChecklistState, ReturnStatus } from '@/lib/return-eligibility';
import { api } from '@/services/api/client';
import { endpoints } from '@/services/api/endpoints';
import { ApiListResponse, ApiSingleResponse } from '@/services/api/types';

import {
  AdminReturnDetail,
  AdminReturnListItem,
  CreateReturnRequestPayload,
  CustomerReturnDetail,
  OrderReturnEligibilityPayload,
  ReturnDestinationView,
  UploadedReturnImage,
  WalletRefundPreview,
} from './types';

export const getOrdersReturnSummary = async (
  orderIds?: number[],
): Promise<Record<number, OrderReturnEligibilityPayload>> => {
  const { data } = await api.get<
    ApiSingleResponse<{ orders: Record<number, OrderReturnEligibilityPayload> }>
  >(endpoints.returns.ordersSummary, {
    params: orderIds?.length ? { orderIds: orderIds.join(',') } : undefined,
  });

  return data?.data?.orders ?? {};
};

export const getOrderReturnEligibility = async (
  orderId: number,
): Promise<OrderReturnEligibilityPayload> => {
  const { data } = await api.get<
    ApiSingleResponse<OrderReturnEligibilityPayload>
  >(endpoints.returns.orderEligibility(orderId));
  return data.data;
};

export const uploadReturnImage = async (
  file: File,
  context: { orderId?: number; orderItemId?: number },
  onProgress?: (percent: number) => void,
): Promise<UploadedReturnImage> => {
  const formData = new FormData();
  formData.append('file', file);
  if (context.orderId) {
    formData.append('orderId', String(context.orderId));
  }
  if (context.orderItemId) {
    formData.append('orderItemId', String(context.orderItemId));
  }

  const { data } = await api.post<ApiSingleResponse<UploadedReturnImage>>(
    endpoints.returns.uploadImage,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: evt => {
        if (onProgress && evt.total) {
          onProgress(Math.min(100, Math.round((evt.loaded * 100) / evt.total)));
        }
      },
    },
  );

  return data.data;
};

export const deleteStagedReturnImage = async (
  imageId: number,
): Promise<void> => {
  await api.delete(endpoints.returns.deleteStagedImage(imageId));
};

export const fetchPrivateReturnImageBlob = async (
  imageId: number,
): Promise<Blob> => {
  const { data } = await api.get<Blob>(endpoints.returns.privateImage(imageId), {
    responseType: 'blob',
  });
  return data;
};

export const createReturnRequest = async (
  payload: CreateReturnRequestPayload,
): Promise<CustomerReturnDetail> => {
  const { data } = await api.post<ApiSingleResponse<CustomerReturnDetail>>(
    endpoints.returns.create,
    payload,
    {
      headers: payload.idempotencyKey
        ? { 'Idempotency-Key': payload.idempotencyKey }
        : undefined,
    },
  );
  return data.data;
};

export const getCustomerReturns = async (
  page = 1,
  limit = 10,
): Promise<ApiListResponse<CustomerReturnDetail>> => {
  const { data } = await api.get<ApiListResponse<CustomerReturnDetail>>(
    endpoints.returns.myList,
    { params: { page, limit } },
  );
  return data;
};

export const getCustomerReturnDetail = async (
  idOrCode: number | string,
): Promise<CustomerReturnDetail> => {
  const { data } = await api.get<ApiSingleResponse<CustomerReturnDetail>>(
    endpoints.returns.myDetail(idOrCode),
  );
  return data.data;
};

// ======================== Admin ========================

export interface AdminReturnsListResponse
  extends Omit<ApiListResponse<AdminReturnListItem>, 'stats'> {
  stats?: Record<string, number>;
}

export const getAdminReturns = async (params: {
  page?: number;
  limit?: number;
  search?: string;
  status?: ReturnStatus | '';
}): Promise<AdminReturnsListResponse> => {
  const { data } = await api.get<AdminReturnsListResponse>(
    endpoints.returns.adminList,
    {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 15,
        ...(params.search ? { search: params.search } : {}),
        ...(params.status ? { status: params.status } : {}),
      },
    },
  );
  return data;
};

export const getAdminReturnDetail = async (
  id: number,
): Promise<AdminReturnDetail> => {
  const { data } = await api.get<ApiSingleResponse<AdminReturnDetail>>(
    endpoints.returns.adminDetail(id),
  );
  return data.data;
};

export const adminUpdateReturnStatus = async (
  id: number,
  payload: { status: ReturnStatus; rejectionReason?: string; note?: string },
): Promise<AdminReturnDetail> => {
  const { data } = await api.patch<ApiSingleResponse<AdminReturnDetail>>(
    endpoints.returns.adminUpdateStatus(id),
    payload,
  );
  return data.data;
};

export const adminSubmitInspection = async (
  id: number,
  payload: {
    items: Array<{
      returnItemId: number;
      acceptedQuantity: number;
      passed: boolean;
      checklist: InspectionChecklistState;
      inspectorNote?: string;
    }>;
    summaryNote?: string;
  },
): Promise<AdminReturnDetail> => {
  const { data } = await api.post<ApiSingleResponse<AdminReturnDetail>>(
    endpoints.returns.adminInspect(id),
    payload,
  );
  return data.data;
};

export const adminGetWalletRefundPreview = async (
  id: number,
): Promise<WalletRefundPreview> => {
  const { data } = await api.get<ApiSingleResponse<WalletRefundPreview>>(
    endpoints.returns.adminRefundPreview(id),
  );
  return data.data;
};

export const adminExecuteWalletRefund = async (
  id: number,
  payload: { idempotencyKey?: string; note?: string },
): Promise<AdminReturnDetail> => {
  const { data } = await api.post<ApiSingleResponse<AdminReturnDetail>>(
    endpoints.returns.adminRefundWallet(id),
    payload,
    {
      headers: payload.idempotencyKey
        ? { 'Idempotency-Key': payload.idempotencyKey }
        : undefined,
    },
  );
  return data.data;
};

export const adminGetReturnDestinations = async (): Promise<
  ReturnDestinationView[]
> => {
  const { data } = await api.get<ApiSingleResponse<ReturnDestinationView[]>>(
    endpoints.returns.adminDestinations,
  );
  return data.data;
};

export const adminUpdateReturnDestination = async (
  id: number,
  payload: Partial<Pick<ReturnDestinationView, 'title' | 'address' | 'postalBox' | 'isActive'>>,
): Promise<ReturnDestinationView> => {
  const { data } = await api.patch<ApiSingleResponse<ReturnDestinationView>>(
    endpoints.returns.adminUpdateDestination(id),
    payload,
  );
  return data.data;
};

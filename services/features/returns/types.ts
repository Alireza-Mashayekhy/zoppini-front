import {
  InspectionChecklistState,
  ReturnReason,
  ReturnShippingMethod,
  ReturnStatus,
} from '@/lib/return-eligibility';

export interface RelatedItemReturnBrief {
  returnRequestId: number;
  trackingCode: string;
  status: ReturnStatus;
  requestedQuantity: number;
  acceptedQuantity: number | null;
  rejectedQuantity: number | null;
  createdAt: string;
}

export interface OrderItemReturnEligibility {
  orderItemId: number;
  productId: number | null;
  variantId: number | null;
  productTitle: string;
  productCode: string | null;
  variantSku: string | null;
  colorName: string | null;
  colorCode: string | null;
  sizeName: string | null;
  productImage: string | null;
  unitOriginalPrice: number;
  unitPaidPrice: number;
  lineNetPaidTotal: number;
  isPromotionReward: boolean;
  purchasedQuantity: number;
  returnedQuantity: number;
  pendingQuantity: number;
  releasedRejectedQuantity: number;
  remainingReturnableQuantity: number;
  canRequestReturn: boolean;
  relatedReturns: RelatedItemReturnBrief[];
  latestReturn: RelatedItemReturnBrief | null;
}

export interface OrderReturnWindowInfo {
  isWithinWindow: boolean;
  isExpired: boolean;
  createdAtIso: string;
  expiresAtIso: string;
  remainingMs: number;
  expiredMessageFa: string | null;
  expiredMessageEn: string | null;
}

export interface ReturnDestinationView {
  id: number | null;
  code?: string;
  title: string;
  address: string;
  postalBox: string;
  isActive?: boolean;
  isDefault?: boolean;
}

export interface ReturnShippingMethodOption {
  value: ReturnShippingMethod;
  title: string;
  description: string;
}

export interface OrderReturnEligibilityPayload {
  orderId: number;
  orderNumber: string;
  orderStatus: string;
  orderCreatedAt: string;
  finalPrice: number;
  shippingCost: number;
  isOrderStatusEligible: boolean;
  window: OrderReturnWindowInfo;
  hasAnyEligibleItem: boolean;
  items: OrderItemReturnEligibility[];
  config?: {
    destination: ReturnDestinationView;
    shippingMethods: ReturnShippingMethodOption[];
    reasons: Array<{ value: ReturnReason; label: string }>;
  };
}

export interface UploadedReturnImage {
  id: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  createdAt: string;
}

export interface CreateReturnRequestPayload {
  orderId: number;
  shippingMethod: ReturnShippingMethod;
  destinationId?: number;
  idempotencyKey?: string;
  items: Array<{
    orderItemId: number;
    quantity: number;
    reason: ReturnReason;
    description: string;
    imageIds: number[];
  }>;
}

export interface ReturnRequestItemView {
  id: number;
  orderItemId: number;
  productId: number | null;
  variantId: number | null;
  productTitle: string;
  productCode: string | null;
  variantSku: string | null;
  colorName: string | null;
  colorCode: string | null;
  sizeName: string | null;
  productImage: string | null;
  purchasedQuantity: number;
  requestedQuantity: number;
  acceptedQuantity: number | null;
  rejectedQuantity: number | null;
  unitOriginalPrice: number;
  unitPaidPrice: number;
  lineNetPaidTotal: number;
  approvedRefundAmount: number;
  reason: ReturnReason;
  reasonLabel: string;
  description: string;
  inspectionChecklist?: InspectionChecklistState | null;
  inspectionPassed: boolean | null;
  inspectorNote: string | null;
  inspectedByUserId?: number | null;
  inspectedAt?: string | null;
  images: UploadedReturnImage[];
}

export interface ReturnTimelineEntry {
  id: number;
  fromStatus: ReturnStatus | null;
  toStatus: ReturnStatus;
  actorUserId?: number | null;
  actorRole: 'customer' | 'admin' | 'system';
  actorName?: string | null;
  note: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface CustomerReturnDetail {
  id: number;
  trackingCode: string;
  orderId: number;
  orderNumber: string;
  status: ReturnStatus;
  shippingMethod: ReturnShippingMethod;
  shippingMethodTitle: string;
  shippingMethodDescription: string;
  destination: ReturnDestinationView;
  rejectionReason: string | null;
  inspectionSummaryNote: string | null;
  requestedRefundEstimate: number;
  approvedRefundAmount: number;
  refundedAmount: number;
  walletRefundCompleted: boolean;
  walletStatusMessage: string | null;
  refund: {
    id: number;
    amount: number;
    balanceAfter: number;
    transactionKey: string;
    createdAt: string;
  } | null;
  items: ReturnRequestItemView[];
  timeline: ReturnTimelineEntry[];
  timestamps: {
    createdAt: string;
    updatedAt: string;
    underReviewAt: string | null;
    approvedAt: string | null;
    rejectedAt: string | null;
    receivedAt: string | null;
    inspectionStartedAt: string | null;
    inspectedAt: string | null;
    refundedAt: string | null;
  };
}

export interface AdminReturnListItem {
  id: number;
  trackingCode: string;
  orderId: number;
  orderNumber: string;
  status: ReturnStatus;
  shippingMethod: ReturnShippingMethod;
  shippingMethodTitle: string;
  customer: {
    id: number;
    fullName: string;
    phone: string;
  } | null;
  itemsCount: number;
  totalRequestedQuantity: number;
  requestedRefundEstimate: number;
  approvedRefundAmount: number;
  refundedAmount: number;
  walletRefundCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WalletRefundPreview {
  returnRequestId: number;
  trackingCode: string;
  orderId: number;
  orderNumber: string;
  status: ReturnStatus;
  canExecuteRefund: boolean;
  blockingReason: string | null;
  customer: {
    id: number;
    fullName: string;
    phone: string;
  } | null;
  orderNetGoodsCap: number;
  alreadyRefundedForOrder: number;
  remainingOrderRefundableBefore: number;
  refundAmount: number;
  currentWalletBalance: number;
  walletBalanceAfterRefund: number;
  acceptedItems: Array<{
    returnItemId: number;
    orderItemId: number;
    productTitle: string;
    acceptedQuantity: number;
    unitNetPaidPrice: number;
    refundAmount: number;
  }>;
}

export interface AdminReturnDetail extends CustomerReturnDetail {
  adminInternalNote: string | null;
  allowedManualNextStatuses: ReturnStatus[];
  canSubmitInspection: boolean;
  canRefundToWallet: boolean;
  customer: {
    id: number;
    fullName: string;
    phone: string;
    email: string | null;
  } | null;
  orderSummary: {
    id: number;
    orderNumber: string;
    status: string;
    totalPrice: number;
    shippingCost: number;
    discount: number;
    saleDiscount: number;
    promotionDiscount: number;
    firstPurchaseGiftDiscount: number;
    finalPrice: number;
    walletPayment: number;
    clubCreditPayment: number;
    discountCode: string | null;
    createdAt: string;
  } | null;
  refundPreview: WalletRefundPreview;
  refundReceipt: {
    id: number;
    amount: number;
    balanceBefore: number;
    balanceAfter: number;
    walletId: number;
    walletTransactionId: number;
    transactionKey: string;
    approvedByAdminId: number;
    approvedByAdminName: string | null;
    note: string | null;
    itemsBreakdown: Array<{
      returnItemId: number;
      orderItemId: number;
      productTitle: string;
      acceptedQuantity: number;
      unitNetPaidPrice: number;
      refundAmount: number;
    }> | null;
    createdAt: string;
  } | null;
  activityLog: ReturnTimelineEntry[];
  notifications: Array<{
    id: number;
    eventType: string;
    recipientPhone: string;
    message: string;
    status: string;
    providerMessage: string | null;
    sentAt: string | null;
    createdAt: string;
  }>;
}

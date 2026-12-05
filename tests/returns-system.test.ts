import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import {
  evaluateClientOrderReturnWindow,
  getReturnStatusMeta,
  INSPECTION_CHECKLIST_META,
  isClientOrderStatusEligibleForReturn,
  RETURN_EXPIRED_MESSAGE_EN,
  RETURN_EXPIRED_MESSAGE_FA,
  RETURN_REASON_OPTIONS,
  RETURN_STATUS_META,
  RETURN_WINDOW_MS,
} from '../lib/return-eligibility';
import { OrderStatus } from '../services/features/orders/type';

const FRONT_ROOT = path.resolve(__dirname, '..');

describe('ZOPPINI Frontend Return Management System', () => {
  it('evaluates 7-calendar-day eligibility consistently at exact boundaries', () => {
    const created = '2026-12-01T08:30:00.000Z';
    const createdMs = Date.parse(created);

    const within = evaluateClientOrderReturnWindow(
      created,
      new Date(createdMs + 6 * 24 * 60 * 60 * 1000),
    );
    assert.equal(within.isWithinWindow, true);
    assert.equal(within.isExpired, false);

    const exact = evaluateClientOrderReturnWindow(
      created,
      new Date(createdMs + RETURN_WINDOW_MS),
    );
    assert.equal(exact.isWithinWindow, true);
    assert.equal(exact.isExpired, false);

    const expired = evaluateClientOrderReturnWindow(
      created,
      new Date(createdMs + RETURN_WINDOW_MS + 1),
    );
    assert.equal(expired.isWithinWindow, false);
    assert.equal(expired.isExpired, true);
  });

  it('exposes exact required expired copy, 4 return reasons, 9 statuses, and 7 inspection criteria', () => {
    assert.equal(
      RETURN_EXPIRED_MESSAGE_EN,
      'The return request period for this order has expired.',
    );
    assert.ok(RETURN_EXPIRED_MESSAGE_FA.includes('مهلت ثبت درخواست مرجوعی'));

    assert.equal(RETURN_REASON_OPTIONS.length, 4);
    assert.equal(Object.keys(RETURN_STATUS_META).length, 9);
    assert.equal(INSPECTION_CHECKLIST_META.length, 7);

    assert.equal(isClientOrderStatusEligibleForReturn(OrderStatus.PAID), true);
    assert.equal(
      isClientOrderStatusEligibleForReturn(OrderStatus.DELIVERED),
      true,
    );
    assert.equal(
      isClientOrderStatusEligibleForReturn(OrderStatus.PENDING),
      false,
    );
    assert.equal(
      isClientOrderStatusEligibleForReturn(OrderStatus.CANCELLED),
      false,
    );

    assert.equal(
      getReturnStatusMeta('REFUND_COMPLETED').label,
      'مبلغ به کیف پول واریز شد',
    );
  });

  it('does not hardcode return destination addresses in frontend components and has no date/time pickers in shipping selection', () => {
    const wizardSource = fs.readFileSync(
      path.join(
        FRONT_ROOT,
        'app/(user)/dashboard/orders/[orderId]/return/page.tsx',
      ),
      'utf8',
    );

    // Destination comes dynamically from eligibility.config.destination, not hardcoded street text
    assert.ok(!wizardSource.includes('ارباب جمشید'));
    assert.ok(wizardSource.includes('destination.address'));
    assert.ok(wizardSource.includes('destination.postalBox'));

    // Strictly no date picker, calendar, or time slot in return shipping step
    assert.ok(!wizardSource.includes('type="date"'));
    assert.ok(!wizardSource.includes('type="time"'));
    assert.ok(!wizardSource.includes('DatePicker'));
    assert.ok(!wizardSource.includes('Calendar'));
  });

  it('wires return entry into /dashboard/orders, customer sidebar, and admin sidebar', () => {
    const orderItemSource = fs.readFileSync(
      path.join(FRONT_ROOT, 'components/dashboard/order-item.tsx'),
      'utf8',
    );
    assert.ok(orderItemSource.includes('درخواست مرجوعی'));
    assert.ok(orderItemSource.includes('RETURN_EXPIRED_MESSAGE_FA'));
    assert.ok(orderItemSource.includes('مشاهده جزئیات مرجوعی'));

    const userSidebar = fs.readFileSync(
      path.join(FRONT_ROOT, 'components/layout/dashboard/sidebar-content.tsx'),
      'utf8',
    );
    assert.ok(userSidebar.includes('/dashboard/returns'));

    const adminSidebar = fs.readFileSync(
      path.join(FRONT_ROOT, 'components/layout/admin/sidebar.tsx'),
      'utf8',
    );
    assert.ok(adminSidebar.includes('/admin/returns'));

    const walletModal = fs.readFileSync(
      path.join(
        FRONT_ROOT,
        'components/admin/returns/wallet-refund-modal.tsx',
      ),
      'utf8',
    );
    // Refund amount in admin modal is strictly read-only from backend preview (no numeric manual amount input)
    assert.ok(!walletModal.includes('type="number"'));
    assert.ok(walletModal.includes('بازگشت وجه سفارش به دلیل مرجوعی کالا'));
  });
});

'use client';

import { getReturnStatusMeta } from '@/lib/return-eligibility';
import { cn } from '@/lib/utils';

interface ReturnStatusBadgeProps {
  status: string;
  compact?: boolean;
  className?: string;
}

export default function ReturnStatusBadge({
  status,
  compact = false,
  className,
}: ReturnStatusBadgeProps) {
  const meta = getReturnStatusMeta(status);

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        meta.badgeClassName,
        className,
      )}
    >
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}

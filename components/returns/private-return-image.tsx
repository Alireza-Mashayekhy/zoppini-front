'use client';

import {
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Loader2,
  X,
  ZoomIn,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';
import { fetchPrivateReturnImageBlob } from '@/services/features/returns/api';
import { UploadedReturnImage } from '@/services/features/returns/types';

interface PrivateReturnImageProps {
  imageId: number;
  alt?: string;
  className?: string;
  onClick?: () => void;
}

export function PrivateReturnImage({
  imageId,
  alt = 'تصویر کالای مرجوعی',
  className,
  onClick,
}: PrivateReturnImageProps) {
  const [loaded, setLoaded] = useState<{
    id: number;
    url: string | null;
    error: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    let currentUrl: string | null = null;

    fetchPrivateReturnImageBlob(imageId)
      .then(blob => {
        if (!active) return;
        currentUrl = URL.createObjectURL(blob);
        setLoaded({ id: imageId, url: currentUrl, error: false });
      })
      .catch(() => {
        if (active) {
          setLoaded({ id: imageId, url: null, error: true });
        }
      });

    return () => {
      active = false;
      if (currentUrl) {
        URL.revokeObjectURL(currentUrl);
      }
    };
  }, [imageId]);

  const error = loaded?.id === imageId && loaded.error;
  const objectUrl = loaded?.id === imageId ? loaded.url : null;

  if (error) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-1 rounded-md border border-neutral-200 bg-neutral-50 p-2 text-center text-[11px] text-neutral-400',
          className,
        )}
      >
        <ImageOff className="h-4 w-4" />
        <span>عدم دسترسی</span>
      </div>
    );
  }

  if (!objectUrl) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-md border border-neutral-200 bg-neutral-50',
          className,
        )}
      >
        <Loader2 className="h-4 w-4 animate-spin text-neutral-400" />
      </div>
    );
  }

  const content = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={objectUrl}
      alt={alt}
      className={cn('h-full w-full object-cover', className)}
    />
  );

  if (!onClick) {
    return content;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative block h-full w-full overflow-hidden rounded-md focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:outline-none"
    >
      {content}
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition group-hover:bg-black/35 group-hover:opacity-100">
        <ZoomIn className="h-5 w-5 text-white" />
      </span>
    </button>
  );
}

interface ReturnImageLightboxProps {
  images: UploadedReturnImage[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

export function ReturnImageLightbox({
  images,
  activeIndex,
  onClose,
  onChangeIndex,
}: ReturnImageLightboxProps) {
  useEffect(() => {
    if (activeIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && images.length > 1) {
        onChangeIndex((activeIndex + 1) % images.length);
      }
      if (e.key === 'ArrowRight' && images.length > 1) {
        onChangeIndex((activeIndex - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeIndex, images.length, onChangeIndex, onClose]);

  if (activeIndex === null || !images[activeIndex]) {
    return null;
  }

  const activeImage = images[activeIndex];

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="بزرگ‌نمایی تصویر مرجوعی"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col items-center gap-3"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex w-full items-center justify-between text-white">
          <div className="text-xs sm:text-sm">
            <span className="font-medium">{activeImage.originalName}</span>
            <span className="ms-2 text-white/70">
              ({activeIndex + 1} از {images.length})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پیش‌نمایش"
            className="rounded-full bg-white/15 p-2 text-white transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative flex h-[72vh] w-full items-center justify-center overflow-hidden rounded-lg bg-neutral-950 p-2">
          <PrivateReturnImage
            imageId={activeImage.id}
            alt={activeImage.originalName}
            className="max-h-full max-w-full object-contain"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="تصویر قبلی"
                onClick={() =>
                  onChangeIndex(
                    (activeIndex - 1 + images.length) % images.length,
                  )
                }
                className="absolute start-3 rounded-full bg-white/15 p-2.5 text-white transition hover:bg-white/30"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="تصویر بعدی"
                onClick={() => onChangeIndex((activeIndex + 1) % images.length)}
                className="absolute end-3 rounded-full bg-white/15 p-2.5 text-white transition hover:bg-white/30"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { ApiEventImage } from '@/types/blog';

type EventGalleryProps = {
  images: ApiEventImage[];
  eventTitle: string;
};

const FALLBACK_IMAGE = 'https://placehold.co/1200x900/e9efff/0f172a?text=Event+Gallery';

function normalizeIndex(index: number, total: number) {
  if (total <= 0) {
    return 0;
  }

  const mod = index % total;
  return mod < 0 ? mod + total : mod;
}

export default function EventGallery({ images, eventTitle }: EventGalleryProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const sortedImages = useMemo(
    () => [...images].sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt)),
    [images],
  );

  const activeImage = activeIndex === null ? null : sortedImages[activeIndex] ?? null;

  useEffect(() => {
    if (activeIndex === null) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveIndex(null);
        return;
      }

      if (event.key === 'ArrowRight') {
        setActiveIndex((current) => normalizeIndex((current ?? 0) + 1, sortedImages.length));
      }

      if (event.key === 'ArrowLeft') {
        setActiveIndex((current) => normalizeIndex((current ?? 0) - 1, sortedImages.length));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, sortedImages.length]);

  if (sortedImages.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        Belum ada gambar.
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {sortedImages.map((image, index) => (
          <button
            key={image.id}
            type="button"
            onClick={() => setActiveIndex(index)}
            className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm"
          >
            <div className="relative aspect-[4/3] w-full">
              <Image
                src={image.imageUrl || FALLBACK_IMAGE}
                alt={image.caption || `${eventTitle} image ${index + 1}`}
                fill
                sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
                className="object-cover transition-transform duration-500 group-hover:scale-110"
              />
            </div>

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

            <p className="pointer-events-none absolute bottom-2 left-2 right-2 line-clamp-2 text-left text-xs font-medium text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              {image.caption || 'Lihat foto'}
            </p>
          </button>
        ))}
      </div>

      <Dialog
        open={activeIndex !== null}
        onOpenChange={(open) => {
          if (!open) {
            setActiveIndex(null);
          }
        }}
      >
        <DialogContent showCloseButton={false} className="max-w-6xl overflow-hidden border-none bg-black p-0 text-white">
          {activeImage ? (
            <div className="relative">
              <Button
                type="button"
                variant="ghost"
                className="absolute right-3 top-3 z-20 h-9 w-9 rounded-full bg-black/50 text-white hover:bg-black/70"
                onClick={() => setActiveIndex(null)}
              >
                <X className="h-5 w-5" />
              </Button>

              {sortedImages.length > 1 ? (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    className="absolute left-3 top-1/2 z-20 h-10 w-10 -translate-y-1/2 rounded-full bg-black/45 text-white hover:bg-black/70"
                    onClick={() =>
                      setActiveIndex((current) =>
                        normalizeIndex((current ?? 0) - 1, sortedImages.length),
                      )
                    }
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    className="absolute right-3 top-1/2 z-20 h-10 w-10 -translate-y-1/2 rounded-full bg-black/45 text-white hover:bg-black/70"
                    onClick={() =>
                      setActiveIndex((current) =>
                        normalizeIndex((current ?? 0) + 1, sortedImages.length),
                      )
                    }
                  >
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                </>
              ) : null}

              <div className="relative min-h-[62vh] w-full bg-black">
                <Image
                  src={activeImage.imageUrl || FALLBACK_IMAGE}
                  alt={activeImage.caption || `${eventTitle} image`}
                  fill
                  sizes="100vw"
                  className="object-contain"
                  priority
                />
              </div>

              <div className="border-t border-white/20 bg-black/70 px-4 py-3 text-sm text-white/90">
                <p className="font-semibold">{eventTitle}</p>
                <p className="mt-1 text-xs text-white/75">
                  {activeImage.caption || 'Foto event'}
                  {sortedImages.length > 1 ? ` - ${activeIndex !== null ? activeIndex + 1 : 1}/${sortedImages.length}` : ''}
                </p>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

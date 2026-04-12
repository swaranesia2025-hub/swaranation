import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import type { LucideIcon } from 'lucide-react';
import {
  AtSign,
  BriefcaseBusiness,
  Camera,
  Code2,
  Globe,
  Loader2,
} from 'lucide-react';
import { usersApi, type PublicAuthorProfile } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

type ArticleAuthorCardProps = {
  authorId: string;
  fullName: string;
  avatarUrl: string | null;
  roleLabel?: string;
};

type SocialItem = {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
};

export default function ArticleAuthorCard({
  authorId,
  fullName,
  avatarUrl,
  roleLabel = 'Author',
}: ArticleAuthorCardProps) {
  const [open, setOpen] = useState(false);
  const [authorDetail, setAuthorDetail] = useState<PublicAuthorProfile | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  const displayName = authorDetail?.fullName?.trim() || fullName;
  const displayAvatar = authorDetail?.avatarUrl ?? avatarUrl;
  const initials = displayName.slice(0, 1).toUpperCase();

  const socialItems = useMemo<SocialItem[]>(() => {
    const links = authorDetail?.socialLinks;
    if (!links) {
      return [];
    }

    const items: SocialItem[] = [];

    if (links.twitter) {
      items.push({
        key: 'twitter',
        label: 'Twitter / X',
        href: links.twitter,
        icon: AtSign,
      });
    }

    if (links.instagram) {
      items.push({
        key: 'instagram',
        label: 'Instagram',
        href: links.instagram,
        icon: Camera,
      });
    }

    if (links.linkedin) {
      items.push({
        key: 'linkedin',
        label: 'LinkedIn',
        href: links.linkedin,
        icon: BriefcaseBusiness,
      });
    }

    if (links.github) {
      items.push({
        key: 'github',
        label: 'GitHub',
        href: links.github,
        icon: Code2,
      });
    }

    if (links.website) {
      items.push({
        key: 'website',
        label: 'Website',
        href: links.website,
        icon: Globe,
      });
    }

    return items;
  }, [authorDetail?.socialLinks]);

  const loadAuthorDetail = async () => {
    if (!authorId) {
      return;
    }

    setLoadingDetail(true);
    setErrorDetail(null);

    try {
      const response = await usersApi.getPublicAuthorById(authorId);
      setAuthorDetail(response.data);
    } catch {
      setErrorDetail('Profil author gagal dimuat. Silakan coba lagi.');
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    if (!open || authorDetail || loadingDetail) {
      return;
    }

    void loadAuthorDetail();
  }, [authorDetail, loadingDetail, open]);

  return (
    <>
      <Card className="border-[#0644C0]/40 shadow-none transition-colors dark:border-blue-500/40 dark:bg-neutral-900">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full text-left"
        >
          <CardContent className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-neutral-400">Penulis</p>
            <div className="mt-3 flex items-center gap-3">
              <Avatar className="size-12 border border-slate-200 dark:border-white/10">
                <AvatarImage src={displayAvatar ?? undefined} alt={displayName} />
                <AvatarFallback className="bg-slate-100 font-semibold text-slate-600 dark:bg-neutral-800 dark:text-neutral-300">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-base font-semibold text-slate-900 dark:text-white">{displayName}</p>
                <p className="text-sm text-slate-500 dark:text-neutral-400">{roleLabel}</p>
                <p className="mt-1 text-xs font-medium text-[#0644C0]">Lihat profil author</p>
              </div>
            </div>
          </CardContent>
        </button>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-neutral-900">
          <DialogHeader>
            <DialogTitle className="text-center text-lg font-bold text-slate-900 dark:text-white">
              Profil Author
            </DialogTitle>
            <DialogDescription className="text-center text-sm text-slate-500 dark:text-neutral-400">
              Informasi singkat penulis artikel ini.
            </DialogDescription>
          </DialogHeader>

          {loadingDetail ? (
            <div className="space-y-4 py-4">
              <Skeleton className="mx-auto h-24 w-24 rounded-full" />
              <Skeleton className="mx-auto h-5 w-40" />
              <Skeleton className="mx-auto h-4 w-28" />
              <Skeleton className="h-16 w-full" />
              <div className="mx-auto flex w-fit gap-2">
                <Skeleton className="h-9 w-9 rounded-full" />
                <Skeleton className="h-9 w-9 rounded-full" />
                <Skeleton className="h-9 w-9 rounded-full" />
              </div>
            </div>
          ) : errorDetail ? (
            <div className="space-y-3 py-4 text-center">
              <p className="text-sm text-red-600 dark:text-red-400">{errorDetail}</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => void loadAuthorDetail()}
                className="inline-flex items-center gap-2"
              >
                <Loader2 className="h-4 w-4" />
                Coba Lagi
              </Button>
            </div>
          ) : (
            <div className="space-y-4 py-2">
              <div className="flex flex-col items-center text-center">
                <div className="relative h-24 w-24 overflow-hidden rounded-full border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-neutral-800">
                  {displayAvatar ? (
                    <Image
                      src={displayAvatar}
                      alt={displayName}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-slate-600 dark:text-neutral-300">
                      {initials}
                    </div>
                  )}
                </div>
                <p className="mt-4 text-xl font-bold text-slate-900 dark:text-white">{displayName}</p>
                <p className="text-sm text-slate-500 dark:text-neutral-400">{authorDetail?.role ?? roleLabel}</p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-neutral-800/70">
                <p className="text-sm leading-relaxed text-slate-700 dark:text-neutral-300">
                  {authorDetail?.bio?.trim() || 'Author belum menambahkan bio.'}
                </p>
              </div>

              {socialItems.length > 0 ? (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {socialItems.map((item) => {
                    const Icon = item.icon;

                    return (
                      <a
                        key={item.key}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={item.label}
                        title={item.label}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 text-slate-600 transition-colors hover:border-[#0644C0] hover:text-[#0644C0] dark:border-white/15 dark:text-neutral-300 dark:hover:border-blue-400 dark:hover:text-blue-300"
                      >
                        <Icon className="h-5 w-5" />
                      </a>
                    );
                  })}
                </div>
              ) : (
                <p className="text-center text-sm italic text-slate-500 dark:text-neutral-400">
                  Author belum menambahkan social media.
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

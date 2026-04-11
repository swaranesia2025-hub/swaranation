import Image from 'next/image';

type AdsCardProps = {
  title?: string;
  description?: string;
  href?: string;
  ctaLabel?: string;
  image?: string;
  imageUrl?: string;
  openInNewTab?: boolean;
};

const DEFAULT_IMAGE =
  'https://placehold.co/960x540/e6eeff/0f172a?text=Promote+Your+Campaign';

export default function AdsCard({
  title = 'Ruang Iklan urgenZ',
  description =
    'Placeholder ads siap diganti ke Google Ads, direct campaign, atau sponsorship internal.',
  href,
  ctaLabel = 'Pelajari Paket Iklan',
  image,
  imageUrl = DEFAULT_IMAGE,
  openInNewTab = true,
}: AdsCardProps) {
  const adImage = image ?? imageUrl;

  const content = (
    <>
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#e6eeff] dark:bg-neutral-800">
        <Image
          src={adImage}
          alt={title}
          fill
          sizes="(max-width: 1280px) 100vw, 320px"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      <div className="space-y-2 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0644C0] dark:text-blue-400">Sponsored</p>
        <h3 className="text-base font-bold text-slate-900 dark:text-neutral-100">{title}</h3>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-neutral-400">{description}</p>
        {href ? <p className="text-xs font-semibold text-[#0644C0] dark:text-blue-400">{ctaLabel} {'->'}</p> : null}
      </div>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target={openInNewTab ? '_blank' : undefined}
        rel={openInNewTab ? 'noopener noreferrer' : undefined}
        className="group block overflow-hidden rounded-2xl border border-[#0644C0]/20 bg-white dark:border-white/10 dark:bg-neutral-900 shadow-sm"
      >
        {content}
      </a>
    );
  }

  return (
    <div className="group block overflow-hidden rounded-2xl border border-[#0644C0]/20 bg-white dark:border-white/10 dark:bg-neutral-900 shadow-sm">
      {content}
    </div>
  );
}

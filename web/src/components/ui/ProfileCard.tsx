import Image from 'next/image';
import Link from 'next/link';
import { Mail } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';

type ProfileCardProps = {
  name: string;
  role: string;
  bio: string;
  imageSrc: string;
  imageAlt?: string;
  email?: string;
  tags?: string[];
  className?: string;
};

export default function ProfileCard({
  name,
  role,
  bio,
  imageSrc,
  imageAlt,
  email,
  tags = [],
  className,
}: ProfileCardProps) {
  return (
    <Card
      className={cn(
        'group h-full rounded-2xl border-slate-200/80 bg-white/90 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-white/10 dark:bg-neutral-900/90',
        className,
      )}
    >
      <CardContent className="flex h-full flex-col gap-4 p-6">
        <div className="flex items-center gap-4">
          <Image
            src={imageSrc}
            alt={imageAlt ?? `Foto profil ${name}`}
            width={64}
            height={64}
            className="h-16 w-16 rounded-xl border border-slate-200 object-cover dark:border-white/10"
            loading="lazy"
          />
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">{name}</h3>
            <p className="text-sm text-[#0644C0] dark:text-blue-400">{role}</p>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-slate-600 dark:text-neutral-300">{bio}</p>

        {tags.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300"
              >
                {tag}
              </li>
            ))}
          </ul>
        ) : null}

        {email ? (
          <div className="mt-auto pt-2">
            <Link
              href={`mailto:${email}`}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 transition-colors hover:text-[#0644C0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0644C0]/50 dark:text-neutral-200 dark:hover:text-blue-300"
              aria-label={`Kirim email ke ${name}`}
            >
              <Mail className="h-4 w-4" />
              <span>{email}</span>
            </Link>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

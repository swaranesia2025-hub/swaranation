import * as React from 'react';

import { cn } from '@/lib/utils';

type SectionProps = React.HTMLAttributes<HTMLElement>;

type SectionHeaderProps = React.HTMLAttributes<HTMLDivElement> & {
  title: string;
  description?: string;
  eyebrow?: string;
  align?: 'left' | 'center';
};

export function Section({ className, children, ...props }: SectionProps) {
  return (
    <section className={cn('py-12 sm:py-16', className)} {...props}>
      {children}
    </section>
  );
}

export function SectionHeader({
  title,
  description,
  eyebrow,
  align = 'left',
  className,
  ...props
}: SectionHeaderProps) {
  const isCenter = align === 'center';

  return (
    <div
      className={cn(
        'space-y-3',
        isCenter && 'mx-auto max-w-3xl text-center',
        !isCenter && 'max-w-2xl',
        className,
      )}
      {...props}
    >
      {eyebrow ? (
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0644C0] dark:text-blue-400">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
        {title}
      </h2>
      {description ? (
        <p className="text-sm leading-relaxed text-slate-600 sm:text-base dark:text-neutral-300">
          {description}
        </p>
      ) : null}
    </div>
  );
}

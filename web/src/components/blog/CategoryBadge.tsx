import Link from 'next/link';

type CategoryBadgeProps = {
  label: string;
  href?: string;
  active?: boolean;
};

export default function CategoryBadge({
  label,
  href = '#',
  active = false,
}: CategoryBadgeProps) {
  const baseClass =
    'inline-flex items-center rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors';
  const activeClass = active
    ? 'bg-[#0644C0] text-white'
    : 'bg-[#e6eeff] text-[#0644C0] hover:bg-[#dce6fc]';

  return (
    <Link href={href} className={`${baseClass} ${activeClass}`}>
      {label}
    </Link>
  );
}

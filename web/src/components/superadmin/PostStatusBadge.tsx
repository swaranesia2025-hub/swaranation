import { Badge } from '@/components/ui/badge';

type PostStatusBadgeProps = {
  status: 'DRAFT' | 'PUBLISHED';
};

export default function PostStatusBadge({ status }: PostStatusBadgeProps) {
  if (status === 'PUBLISHED') {
    return <Badge className="border-transparent bg-emerald-500/10 text-emerald-600">PUBLISHED</Badge>;
  }

  return <Badge className="border-transparent bg-amber-500/10 text-amber-600">DRAFT</Badge>;
}

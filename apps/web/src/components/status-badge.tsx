import { Badge } from '@/components/ui/badge';
import { getStatusLabel } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <Badge variant={status as any} className={className}>
      {getStatusLabel(status)}
    </Badge>
  );
}

import { Badge } from '@/components/ui/badge';
import { getPriorityLabel } from '@/lib/utils';

interface PriorityBadgeProps {
  priority: string;
  className?: string;
}

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  return (
    <Badge variant={priority as any} className={className}>
      {getPriorityLabel(priority)}
    </Badge>
  );
}

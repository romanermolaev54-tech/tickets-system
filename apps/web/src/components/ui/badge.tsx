import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary-100 text-primary-700',
        secondary: 'border-transparent bg-gray-100 text-gray-700',
        destructive: 'border-transparent bg-red-100 text-red-700',
        outline: 'text-gray-700 border-gray-300',
        // Status variants
        new: 'border-blue-200 bg-blue-100 text-blue-700',
        in_progress: 'border-amber-200 bg-amber-100 text-amber-700',
        done: 'border-green-200 bg-green-100 text-green-700',
        rejected: 'border-red-200 bg-red-100 text-red-700',
        paused: 'border-gray-200 bg-gray-100 text-gray-600',
        // Priority variants
        low: 'border-slate-200 bg-slate-100 text-slate-700',
        medium: 'border-blue-200 bg-blue-100 text-blue-700',
        high: 'border-orange-200 bg-orange-100 text-orange-700',
        critical: 'border-red-200 bg-red-100 text-red-700',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };

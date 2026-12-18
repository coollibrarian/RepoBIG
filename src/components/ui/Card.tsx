import type { ReactElement, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface CardProps {
  children: ReactNode;
  className?: string;
}

/**
 * Clean surface card with subtle border and light shadow.
 */
export function Card({ children, className }: CardProps): ReactElement {
  return (
    <div className={cn('rounded-lg border border-[#E2E8F0] bg-white shadow-xs', className)}>
      {children}
    </div>
  );
}

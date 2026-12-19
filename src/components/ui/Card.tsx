import type { ReactElement, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface CardProps {
  children: ReactNode;
  className?: string;
}

/**
 * Muted cool-slate institutional surface card without pure white glare.
 */
export function Card({ children, className }: CardProps): ReactElement {
  return (
    <div className={cn('rounded-lg border border-[#AEBFD2] bg-[#E4EBF2] shadow-xs', className)}>
      {children}
    </div>
  );
}

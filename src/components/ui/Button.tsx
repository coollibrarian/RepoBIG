import type { ButtonHTMLAttributes, ReactElement, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  icon?: ReactNode;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-[#0B4F9E] text-[#F1F5F9] hover:bg-[#094080] border border-transparent',
  secondary: 'bg-[#D0E2F7] text-[#0B4F9E] hover:bg-[#BFD7F3] border border-[#96B8E2]',
  outline: 'bg-[#E9EFF6] text-[#1E1E1E] hover:bg-[#DCE5F0] border border-[#9FB0C4]',
  ghost: 'bg-transparent text-[#334155] hover:bg-[#CFD9E5] border border-transparent',
  danger: 'bg-[#B91C1C] text-[#F8FAFC] hover:bg-[#991B1B] border border-transparent',
};

/**
 * Institutional button primitive with comfortable 38px height, high-contrast labels, and 150ms transition.
 */
export function Button({
  variant = 'primary',
  icon,
  children,
  className,
  type = 'button',
  ...props
}: ButtonProps): ReactElement {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex h-9.5 cursor-pointer items-center justify-center gap-2 rounded-md px-3.5 text-sm font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#0B4F9E] focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50',
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    >
      {icon ? (
        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">{icon}</span>
      ) : null}
      <span>{children}</span>
    </button>
  );
}

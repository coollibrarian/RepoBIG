import type { ButtonHTMLAttributes, ReactElement, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  icon?: ReactNode;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-[#1E3A8A] text-white hover:bg-[#1E40AF] border border-transparent',
  secondary: 'bg-[#EFF6FF] text-[#1E3A8A] hover:bg-[#DBEAFE] border border-transparent',
  outline: 'bg-white text-[#0F172A] hover:bg-[#F8FAFC] border border-[#E2E8F0]',
  ghost: 'bg-transparent text-[#475569] hover:bg-[#F1F5F9] border border-transparent',
  danger: 'bg-[#B91C1C] text-white hover:bg-[#991B1B] border border-transparent',
};

/**
 * Institutional button primitive with consistent 36px height and 150ms transition.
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
        'inline-flex h-9 items-center justify-center gap-2 rounded-md px-3.5 text-sm font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A] focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50',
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

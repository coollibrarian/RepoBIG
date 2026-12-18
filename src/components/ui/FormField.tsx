import { cn } from '@/utils/cn';
import type { ReactElement, ReactNode } from 'react';

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}

export const INPUT_CLASS_NAME =
  'h-9 w-full rounded-md border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] placeholder-[#94A3B8] focus:border-[#1E3A8A] focus:outline-none focus:ring-1 focus:ring-[#1E3A8A] disabled:bg-[#F8FAFC] disabled:text-[#64748B]';

export const TEXTAREA_CLASS_NAME =
  'w-full rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder-[#94A3B8] focus:border-[#1E3A8A] focus:outline-none focus:ring-1 focus:ring-[#1E3A8A] disabled:bg-[#F8FAFC] disabled:text-[#64748B]';

/**
 * Standard form field wrapper with label, required asterisk, optional hint, and validation error.
 */
export function FormField({
  label,
  htmlFor,
  required = false,
  error,
  hint,
  className,
  children,
}: FormFieldProps): ReactElement {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={htmlFor} className="block text-xs font-medium text-[#0F172A]">
        {label}
        {required ? <span className="ml-1 text-[#B91C1C]">*</span> : null}
      </label>
      {children}
      {hint && !error ? <p className="text-xs text-[#64748B]">{hint}</p> : null}
      {error ? <p className="text-xs font-medium text-[#B91C1C]">{error}</p> : null}
    </div>
  );
}

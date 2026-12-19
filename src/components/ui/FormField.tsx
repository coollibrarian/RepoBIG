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
  'h-10 w-full rounded-md border border-[#9FB0C4] bg-[#EBF0F6] px-3 text-sm text-[#1E1E1E] placeholder-[#5F6B7A] focus:border-[#0B4F9E] focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]/20 disabled:bg-[#D8E2EC] disabled:text-[#4F5D6B]';

export const TEXTAREA_CLASS_NAME =
  'w-full rounded-md border border-[#9FB0C4] bg-[#EBF0F6] px-3 py-2 text-sm text-[#1E1E1E] placeholder-[#5F6B7A] focus:border-[#0B4F9E] focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]/20 disabled:bg-[#D8E2EC] disabled:text-[#4F5D6B]';

/**
 * Standard form field wrapper with clear high-contrast label, required asterisk, hint, and validation error.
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
      <label htmlFor={htmlFor} className="block text-[13px] font-semibold text-[#1E1E1E]">
        {label}
        {required ? <span className="ml-1 text-[#B91C1C]">*</span> : null}
      </label>
      {children}
      {hint && !error ? <p className="text-xs text-[#4F5D6B]">{hint}</p> : null}
      {error ? <p className="text-xs font-medium text-[#B91C1C]">{error}</p> : null}
    </div>
  );
}

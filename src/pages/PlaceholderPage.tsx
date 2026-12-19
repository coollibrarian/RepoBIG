import { Card } from '@/components/ui/Card';
import type { ReactElement } from 'react';

export interface PlaceholderPageProps {
  title: string;
  description: string;
  phaseLabel: string;
}

/**
 * Clean placeholder view for navigation items implemented in upcoming phases.
 */
export function PlaceholderPage({
  title,
  description,
  phaseLabel,
}: PlaceholderPageProps): ReactElement {
  return (
    <div className="max-w-[960px] space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#1E1E1E]">{title}</h2>
        <p className="mt-1 text-sm text-[#4A5568]">{description}</p>
      </div>

      <Card className="p-6">
        <div className="text-sm font-semibold text-[#1E1E1E]">
          Modul ini dijadwalkan pada {phaseLabel}.
        </div>
        <p className="mt-1 text-xs text-[#5F6B7A]">
          Fondasi navigasi, basis data SQLite, dan monitor penyimpanan pada Phase 1 telah siap.
        </p>
      </Card>
    </div>
  );
}

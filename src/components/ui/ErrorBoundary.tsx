import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Top-level React error boundary preventing blank screens on unexpected runtime exceptions.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kesalahan antarmuka yang tidak terduga.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('RepoBIG UI ErrorBoundary caught error:', error, info.componentStack);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#CFD8E3] p-6">
          <div className="w-full max-w-md rounded-lg border border-[#AEBFD2] bg-[#E4EBF2] p-6 text-center shadow-xs">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FEF2F2] text-[#B91C1C]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-lg font-semibold text-[#1E1E1E]">
              Terjadi Gangguan Antarmuka
            </h1>
            <p className="mt-2 text-sm text-[#4F5D6B]">
              Aplikasi mengalami kesalahan tak terduga. Data repositori lokal Anda tetap aman.
            </p>
            <div className="mt-3 rounded-md border border-[#AEBFD2] bg-[#D5DFE9] p-2.5 font-mono text-xs text-[#3B4754]">
              {this.state.errorMessage}
            </div>
            <div className="mt-5">
              <Button
                variant="primary"
                onClick={this.handleReload}
                icon={<RotateCcw className="h-4 w-4" />}
              >
                Muat Ulang Aplikasi
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

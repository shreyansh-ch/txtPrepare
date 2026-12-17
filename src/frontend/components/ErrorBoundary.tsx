import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-fg)] flex items-center justify-center px-5">
          <div className="max-w-md w-full rounded-[12px] bg-[var(--color-surface)] border border-[var(--color-line)] p-7 space-y-4">
            <h1 className="text-[20px] font-semibold tracking-[-0.015em]">
              Something went wrong
            </h1>
            <p className="text-[15px] text-[var(--color-muted)] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center h-[44px] px-5 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] text-[14px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

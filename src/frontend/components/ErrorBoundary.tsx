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
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('txtPrepare ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let displayMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          displayMessage = `Database access error (${parsed.operationType}): ${parsed.error}`;
        }
      } catch {
        // Keep original message
      }

      return (
        <div className="min-h-screen bg-[#F7F9FC] dark:bg-[#060D1A] text-[#0B1F3A] dark:text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#DCE3EE] dark:border-[#1B2C4A] bg-white dark:bg-[#0B1628] p-8">
            <h1 className="text-lg font-bold tracking-tight mb-2 text-[#0B1F3A] dark:text-white">
              Something interrupted your session
            </h1>
            <p className="text-sm text-[#4B6382] dark:text-slate-400 leading-relaxed mb-6">
              {displayMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="px-4 py-2 text-sm font-semibold bg-[#0B1F3A] text-[#FACC15] dark:bg-[#FACC15] dark:text-[#0B1F3A] hover:bg-[#132B4D] dark:hover:bg-[#FDE047] transition-colors cursor-pointer"
            >
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

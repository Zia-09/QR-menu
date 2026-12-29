import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error.' };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App error boundary caught:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-surface p-6">
          <div className="max-w-md rounded-3xl border border-red-200 bg-white p-6 text-center shadow-sm">
            <h1 className="text-xl font-extrabold text-red-700">Something went wrong</h1>
            <p className="mt-2 text-sm text-stone-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 min-h-[48px] rounded-xl bg-stone-900 px-5 text-sm font-bold text-white"
            >
              Reload Menu
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

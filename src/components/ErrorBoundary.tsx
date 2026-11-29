import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Error inesperado en la aplicación',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0f0f12] text-[#f4f4f6] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#1a1a24] border border-white/15 rounded-2xl p-6 text-center">
            <h1 className="text-lg font-bold text-white mb-2">
              Error de sincronización
            </h1>
            <p className="text-xs text-zinc-400 mb-4 break-words font-mono bg-[#0f0f12] p-3 rounded-xl border border-white/10">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#fe2c55] text-white font-bold text-sm cursor-pointer"
            >
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

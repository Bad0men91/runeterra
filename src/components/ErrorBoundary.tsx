import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Trash2 } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in Adventures in Runeterra:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleResetApp = () => {
    try {
      localStorage.clear();
      window.location.reload();
    } catch {
      window.location.reload();
    }
  };

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#110d08] text-[#e0b578] flex items-center justify-center p-4 font-sans">
          <div className="max-w-md w-full bg-[#1b150e] border-2 border-[#b8905a] rounded-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 border-b border-[#b8905a]/40 pb-3">
              <AlertTriangle className="w-8 h-8 text-amber-500 shrink-0" />
              <div>
                <h2 className="font-display font-bold text-lg text-amber-300">
                  Arcane Interruption
                </h2>
                <p className="text-xs font-mono text-[#a89885]">
                  A temporary runtime exception occurred in Adventures in Runeterra.
                </p>
              </div>
            </div>

            {this.state.error && (
              <div className="p-3 bg-black/50 border border-amber-900/50 rounded text-xs font-mono text-red-300 max-h-36 overflow-y-auto break-words">
                {this.state.error.toString()}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-[#b8905a] hover:bg-[#e0b578] text-black font-bold font-mono text-xs rounded transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Reload Page
              </button>

              <button
                type="button"
                onClick={this.handleResetApp}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-950/60 hover:bg-red-900 border border-red-700/60 text-red-200 font-mono text-xs rounded transition-colors"
              >
                <Trash2 className="w-4 h-4 text-red-400" />
                Reset Cache & Reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

import { Component, ErrorInfo, ReactNode } from 'react';
import { loadLanguage } from '../i18n/translations';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return {
      hasError: true,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in Duitku:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      const lang = loadLanguage();
      const isEn = lang === 'en';

      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-surface-container border border-outline-variant rounded-xl p-6 space-y-4">
            <div className="w-11 h-11 rounded-xl bg-error-container/30 text-error flex items-center justify-center">
              <span className="material-symbols-outlined text-2xl">error</span>
            </div>
            <div>
              <h1 className="font-display text-lg font-semibold text-on-surface">
                {isEn ? 'Unexpected Error' : 'Ralat Tidak Dijangka'}
              </h1>
              <p className="text-xs text-on-surface-variant mt-1 break-words">
                {isEn
                  ? 'Something went wrong while rendering your data. Please reload the app.'
                  : 'Berlaku ralat semasa memproses data anda. Sila muat semula aplikasi.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-xl bg-primary-container text-on-primary-container text-sm font-semibold hover:brightness-110 transition-all"
            >
              {isEn ? 'Reload Application' : 'Muat Semula Aplikasi'}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let msg = error.message || 'Terjadi kendala pada aplikasi.';
    try {
      const parsed = JSON.parse(msg) as { error?: string };
      if (parsed.error) msg = parsed.error;
    } catch {
      // plain text error
    }
    return { hasError: true, message: msg };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F1E7] text-[#1F1B18] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-8 text-center">
            <img
              src="/assets/cropped/logo-forest.png"
              alt="Sudut Kota Coffee & Space"
              className="h-16 mx-auto mb-5 object-contain"
            />
            <h1 className="font-display text-2xl font-semibold text-[#1F1B18] mb-2">
              Halaman mengalami gangguan
            </h1>
            <p className="text-sm text-[#6B6157] mb-6 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-medium hover:bg-[#183024] transition-colors"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

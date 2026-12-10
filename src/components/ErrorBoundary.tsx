import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0D0D0F] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-[12px] bg-[#18181C] border border-white/10 p-6 text-center">
            <h2 className="font-display font-bold text-xl text-white">
              Beklenmeyen bir hata oluştu
            </h2>
            <p className="text-sm text-white/65 mt-2">
              Sayfayı yenileyerek tekrar deneyebilirsiniz.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-5 py-2.5 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] text-white text-sm font-semibold transition-colors"
            >
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

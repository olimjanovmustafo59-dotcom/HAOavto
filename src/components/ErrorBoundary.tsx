import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { FirestoreErrorInfo } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
  isPermissionError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isQuotaError: false,
      isPermissionError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error.message || 'Unexpected error';
    let isQuotaError = false;
    let isPermissionError = false;

    try {
      const parsed = JSON.parse(error.message) as Partial<FirestoreErrorInfo>;
      if (parsed && typeof parsed.error === 'string') {
        message = parsed.error;
      }
    } catch {
      // plain error message
    }

    const lower = message.toLowerCase();
    isQuotaError = lower.includes('quota') || lower.includes('resource-exhausted');
    isPermissionError = lower.includes('permission-denied') || lower.includes('insufficient permissions');

    return {
      hasError: true,
      message,
      isQuotaError,
      isPermissionError,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('App ErrorBoundary caught error:', error, info);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-red-200 rounded-2xl p-6 text-center shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-lg font-extrabold text-[#0F172A]">
              {this.state.isQuotaError
                ? 'Firebase limiti tugadi'
                : this.state.isPermissionError
                  ? "Ma'lumotlar bazasiga ruxsat xatoligi"
                  : 'Ilovada xatolik yuz berdi'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 break-words leading-relaxed">
              {this.state.isQuotaError
                ? "Bugungi bepul Firestore so'rovlar limiti tugadi. Keyinroq qayta urinib ko'ring."
                : this.state.isPermissionError
                  ? "Ushbu amalni bajarish uchun ruxsat yetarli emas. Iltimos, sahifani yangilang va qayta kiring."
                  : this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Sahifani yangilash</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

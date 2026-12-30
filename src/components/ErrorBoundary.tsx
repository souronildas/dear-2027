import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100svh] items-center justify-center bg-[#FAF4E8] px-6 text-center text-[#2E241E]">
          <div className="max-w-md space-y-5">
            <h1 className="font-display text-3xl text-[#C27364]">A Quiet Pause</h1>
            <p className="text-sm leading-relaxed text-[#6B5B51]">
              Something briefly interrupted this page. You can reload to continue your 2027 letter.
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#C27364] px-7 py-2.5 text-sm font-medium text-[#FFFDF8]"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

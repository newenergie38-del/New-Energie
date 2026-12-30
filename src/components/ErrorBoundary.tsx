import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Application error:', error, errorInfo);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#f1f9fa] px-6 text-center text-[#0f2e3a]">
          <h1 className="text-2xl font-extrabold text-[#08617a]">Une erreur est survenue</h1>
          <p className="mt-3 max-w-md text-sm text-slate-600">
            Veuillez actualiser la page ou revenir à l&apos;accueil de New Énergie.
          </p>
          <a
            href="/"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#ef6122] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#d44d12]"
          >
            Retour à l&apos;accueil
          </a>
        </div>
      );
    }

    return this.props.children;
  }
}

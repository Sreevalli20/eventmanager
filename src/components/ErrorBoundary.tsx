import { Component, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
}
interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(err: unknown): State {
    return { hasError: true, message: err instanceof Error ? err.message : 'Unknown error' };
  }

  componentDidCatch(err: unknown) {
    console.error('ErrorBoundary caught:', err);
  }

  render() {
    if (this.state.hasError) {
      const isChunkError = /dynamically imported module|loading chunk|chunkloaderror/i.test(this.state.message);
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
          <h1 className="font-display text-2xl font-bold">{isChunkError ? 'A new version is available' : 'Something went wrong'}</h1>
          <p className="max-w-md text-sm text-muted-foreground">
            {isChunkError
              ? 'The app was updated while this page was open. Reload to get the latest version — your data is safe.'
              : `${this.state.message || 'An unexpected error occurred.'} Your data is safe — try reloading.`}
          </p>
          <Button onClick={() => window.location.reload()}>Reload app</Button>
        </div>
      );
    }
    return this.props.children;
  }
}

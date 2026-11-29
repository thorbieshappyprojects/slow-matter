import { Component, type ErrorInfo, type ReactNode } from 'react';
import { t } from '../i18n';

/** A screen that fails to render shows a notice instead of blanking the app. The save is untouched. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  override render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="screen">
        <p className="notice" role="alert">
          {t('app.renderError', { reason: this.state.error.message })}
        </p>
        <button
          type="button"
          onClick={() => {
            window.location.hash = 'overview';
            window.location.reload();
          }}
        >
          {t('app.reload')}
        </button>
      </div>
    );
  }
}

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import i18n from '../../i18n';

interface State {
  error: Error | null;
}

// Ловит ошибки рендера в дочерних компонентах и показывает запасной экран вместо белой страницы
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="container empty">
          <div className="empty__icon">
            <AlertTriangle size={40} />
          </div>
          <h3>{i18n.t('common.error')}</h3>
          <p className="muted">{this.state.error.message}</p>
          <button className="btn btn--primary" onClick={() => { this.setState({ error: null }); location.reload(); }}>
            {i18n.t('common.retry')}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

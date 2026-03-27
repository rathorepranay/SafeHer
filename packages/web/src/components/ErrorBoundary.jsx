import React from 'react';

export interface AlertProps {
  message: string;
  severity?: 'error' | 'warning' | 'info' | 'success';
  onClose?: () => void;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function Alert({
  message,
  severity = 'error',
  onClose,
  action,
}: AlertProps) {
  const icons = {
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️',
    success: '✅',
  };

  return (
    <div className={`alert alert-${severity}`}>
      <span className="alert-icon">{icons[severity]}</span>
      <div className="alert-message">{message}</div>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        {action && (
          <button className="btn btn-small" onClick={action.onClick}>
            {action.label}
          </button>
        )}
        {onClose && (
          <button className="alert-close" onClick={onClose}>
            ✕
          </button>
        )}
      </div>
    </div>
  );
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Error boundary caught:', error);
    this.setState({ error });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px', textAlign: 'center' }}>
          <h1 style={{ color: 'var(--color-error)', marginBottom: '16px' }}>
            Something Went Wrong
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', marginBottom: '24px' }}>
            An unexpected error occurred. Please try again.
          </p>
          {import.meta.env.DEV && this.state.error && (
            <div
              style={{
                background: 'var(--color-error-light)',
                border: '1px solid var(--color-error)',
                borderRadius: 'var(--radius-md)',
                padding: '16px',
                marginBottom: '24px',
                textAlign: 'left',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                overflow: 'auto',
              }}
            >
              <pre style={{ margin: 0 }}>{this.state.error.message}</pre>
            </div>
          )}
          <button
            className="btn btn-primary"
            onClick={this.handleReset}
            style={{ minWidth: '120px' }}
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

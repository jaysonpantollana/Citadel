// @context: Class-based error boundary — catches render errors
// @purpose: Wraps app tree; catches uncaught errors and displays ErrorScreen with retry/go-home options
// @behavior: getDerivedStateFromError sets error state; componentDidCatch logs to console; optional fallback prop
// @dependencies: ErrorScreen, React (Component, ErrorInfo, ReactNode)

import React, { Component, ErrorInfo, ReactNode } from "react";
import ErrorScreen from "../ui/ErrorScreen";
import { reportError } from "../../lib/errorReporting";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    reportError(error, { componentStack: errorInfo.componentStack });
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <ErrorScreen
          error={this.state.error || undefined}
          onRetry={this.handleRetry}
        />
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

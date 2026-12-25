import React from "react";

/**
 * Error Boundary Component
 *
 * Catches React component errors and displays fallback UI
 * Prevents entire app from crashing on component errors
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Error caught by boundary:", error, errorInfo);
    this.setState((prevState) => ({
      ...prevState,
      errorInfo,
    }));
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="error-boundary-container">
          <div className="error-boundary-content" role="alert">
            <h1>Something went wrong</h1>
            <details className="error-details">
              <summary>Error Details</summary>
              <pre>
                {this.state.error && this.state.error.toString()}
                {this.state.errorInfo && this.state.errorInfo.componentStack}
              </pre>
            </details>
            <div className="error-boundary-actions">
              <button
                type="button"
                onClick={this.handleReset}
                className="error-boundary-button"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => (window.location.href = "/")}
                className="error-boundary-button secondary"
              >
                Go Home
              </button>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

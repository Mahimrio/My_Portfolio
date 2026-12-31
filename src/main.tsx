import { Component, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { startLiveLoops } from './lib/liveLoops'
import { startQuality } from './lib/quality'
import { followThemeChanges } from './lib/theme'
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
startQuality();
startLiveLoops();
followThemeChanges();

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem 2rem 5rem', background: '#000', color: '#fff', minHeight: '100vh', zIndex: 9999, position: 'relative' }}>
          <h1 style={{ color: '#ff4444' }}>Runtime Error</h1>
          <h3 style={{ color: '#ffaaaa' }}>{this.state.error?.toString()}</h3>
          <pre style={{ overflowX: 'auto', background: '#222', padding: '1rem', marginTop: '1rem' }}>
            {this.state.error?.stack}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

const ROOT_KEY = '__portfolioReactRoot__' as const;
type RootContainer = HTMLElement & { [ROOT_KEY]?: Root };

const container = document.getElementById('root')! as RootContainer;
const root = container[ROOT_KEY] ?? createRoot(container);
container[ROOT_KEY] = root;

root.render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
)

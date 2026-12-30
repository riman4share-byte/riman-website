import { Component, type ReactNode } from 'react';

/**
 * Error boundary for decorative motion. Animation is an enhancement, never
 * a dependency: if a lazy motion chunk fails to download (flaky mobile
 * network, stale deploy) or an effect throws on an unusual device, the
 * page must keep working with the plain fallback instead of escalating
 * to the global error screen.
 */
interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

export default class MotionBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error) {
    // Deliberately no reload and no global reporting escalation: a failed
    // decoration should be invisible to the visitor.
    console.warn('[riman] Motion enhancement disabled:', error.message);
  }

  public render() {
    if (this.state.hasError) return this.props.fallback ?? null;
    return this.props.children;
  }
}

import { Component, type ErrorInfo, type ReactNode } from "react";
import { RefreshCw, ShieldAlert } from "lucide-react";

type Props = {
  children: ReactNode;
  fallbackTitle?: string;
};

type State = {
  hasError: boolean;
  message: string;
};

/** Defensive React Error Boundary preventing blank screens on runtime faults. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: unknown): State {
    const message = error instanceof Error ? error.message : "Unexpected application error.";
    return { hasError: true, message };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error("TrackGraph ErrorBoundary caught:", error, info.componentStack);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[320px] items-center justify-center bg-[#F8FAFC] p-6">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center shadow-sm">
            <div className="mx-auto grid size-12 place-items-center rounded-full bg-[#ECFDF5] text-[#047857]">
              <ShieldAlert className="size-6" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-[#0F172A]">
              {this.props.fallbackTitle ?? "Recoverable view error"}
            </h2>
            <p className="mt-2 text-xs leading-5 text-[#475569]">
              {this.state.message || "A panel encountered an issue. Your data remains safe."}
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: "" })}
                className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
              >
                <RefreshCw className="size-3.5" />
                Retry View
              </button>
              <a
                href="/home"
                className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                Home
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

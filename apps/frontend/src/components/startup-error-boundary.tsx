import { Component, type ReactNode } from "react";

export class StartupErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main id="startup-screen" role="alert">
        <h1>Yuristim</h1>
        <p>Ilovani ochib bo‘lmadi (Y04). Qayta yuklang yoki veb-saytni oching.</p>
        <div id="startup-actions">
          <button type="button" onClick={() => window.location.reload()}>
            Qayta yuklash
          </button>
          <a href="/" target="_blank" rel="noopener noreferrer">
            Veb-saytni ochish
          </a>
        </div>
      </main>
    );
  }
}

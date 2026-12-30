import { Component } from 'react';
import * as Updates from 'expo-updates';
import { isWeb } from '../../utils/platform.js';
import { shouldReloadForChunk } from '../../utils/stale-chunk.js';
import { Button } from './button.jsx';
import { MessageScreen } from './message-screen.jsx';

async function reloadApp() {
  if (isWeb) {
    window.location.reload();
    return;
  }
  try {
    await Updates.reloadAsync();
  } catch {
    // Expo Go / dev build sin runtime de updates activo — no hay más
    // acción posible, el usuario cierra y reabre la app a mano.
  }
}

export class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    if (isWeb && shouldReloadForChunk(error, window.sessionStorage)) {
      window.location.reload();
      return;
    }
    console.error('[ErrorBoundary]', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <MessageScreen icon="alert-outline" idPrefix="error-boundary" text="Tuvimos un problema inesperado. Lo que ya guardaste no se pierde." title="Algo salió mal" tone="error">
        <Button idPrefix="error-boundary-reload-button" label="Recargar" level="primary" onPress={reloadApp} size="lg" />
      </MessageScreen>
    );
  }
}

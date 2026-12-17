// ---------------------------------------------------------------------------
// Connection configuration (single source of truth for the frontend).
// ---------------------------------------------------------------------------

// Deployed WebSocket backend (Render / Railway / ...).
// Drop in the hosted URL, e.g. 'wss://bomberman-api.onrender.com'.
// Leave empty to run the site in offline-only mode (multiplayer disabled,
// "Play vs Bots" still fully playable) - no socket is opened in that case.
export const PROD_WS_URL = '';

// Backend port used when the page is served from localhost / 127.0.0.1.
export const LOCAL_WS_PORT = 3000;

// Subtle, non-blocking status shown when no multiplayer server is available.
export const OFFLINE_STATUS = 'Offline Mode — Play vs Bots available';

// ?ws=ws://host:port always wins, handy for a different local backend or LAN play.
export function getWebSocketUrl() {
  const override = new URLSearchParams(location.search).get('ws');
  if (override) return override;

  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    return `ws://localhost:${LOCAL_WS_PORT}`;
  }

  // Static hosts (Vercel, Netlify, ...) have no WebSocket server of their own.
  return PROD_WS_URL;
}

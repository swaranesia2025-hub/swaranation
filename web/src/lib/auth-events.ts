export const AUTH_LOGOUT_EVENT = 'urgenz:auth:logout';

export function emitAuthLogoutEvent() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT));
}

export function onAuthLogoutEvent(handler: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  window.addEventListener(AUTH_LOGOUT_EVENT, handler);
  return () => {
    window.removeEventListener(AUTH_LOGOUT_EVENT, handler);
  };
}

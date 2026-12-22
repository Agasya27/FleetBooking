const listeners = new Set();

export function onSessionExpired(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emitSessionExpired() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch (err) {
      console.warn('sessionExpired listener error', err);
    }
  });
}

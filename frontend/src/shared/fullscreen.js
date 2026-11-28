function getFullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement || null;
}

export function isFullscreenSupported() {
  const el = document.documentElement;
  return (
    typeof (el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen) ===
    'function'
  );
}

export function isFullscreen() {
  return Boolean(getFullscreenElement());
}

export function isTouchDevice() {
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (coarse) return true;
  if ((navigator.maxTouchPoints || 0) <= 0) return false;
  const shortSide = Math.min(window.screen?.width || 9999, window.screen?.height || 9999);
  return shortSide <= 1024;
}

function lockLandscape() {
  try {
    if (screen.orientation && typeof screen.orientation.lock === 'function') {
      const result = screen.orientation.lock('landscape');
      if (result && typeof result.catch === 'function') result.catch(() => {});
      return;
    }
    const legacy =
      screen.lockOrientation || screen.mozLockOrientation || screen.msLockOrientation || screen.webkitLockOrientation;
    if (typeof legacy === 'function') legacy.call(screen, 'landscape');
  } catch {
    // Orientation lock is best-effort and only allowed in fullscreen on most browsers.
  }
}

export function unlockOrientation() {
  try {
    if (screen.orientation && typeof screen.orientation.unlock === 'function') {
      screen.orientation.unlock();
    } else {
      const legacy =
        screen.unlockOrientation ||
        screen.mozUnlockOrientation ||
        screen.msUnlockOrientation ||
        screen.webkitUnlockOrientation;
      if (typeof legacy === 'function') legacy.call(screen);
    }
  } catch {
    // Ignore legacy / unsupported orientation APIs.
  }
}

export async function requestGameFullscreen({ lock = true } = {}) {
  if (isFullscreen()) {
    if (lock) lockLandscape();
    return true;
  }

  const el = document.documentElement;
  const request =
    el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
  if (typeof request !== 'function') return false;

  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen({ navigationUI: 'hide' });
    } else {
      const result = request.call(el);
      if (result && typeof result.then === 'function') await result;
    }
    if (lock) lockLandscape();
    return true;
  } catch {
    return false;
  }
}

export async function exitGameFullscreen() {
  unlockOrientation();
  if (!isFullscreen()) return;

  const exit =
    document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
  if (typeof exit !== 'function') return;

  try {
    const result = exit.call(document);
    if (result && typeof result.then === 'function') await result;
  } catch {
    // Ignore exit errors.
  }
}

export async function toggleGameFullscreen() {
  if (isFullscreen()) {
    await exitGameFullscreen();
    return false;
  }
  await requestGameFullscreen();
  return isFullscreen();
}

export function onFullscreenChange(handler) {
  const notify = () => handler(isFullscreen());
  document.addEventListener('fullscreenchange', notify);
  document.addEventListener('webkitfullscreenchange', notify);
  return () => {
    document.removeEventListener('fullscreenchange', notify);
    document.removeEventListener('webkitfullscreenchange', notify);
  };
}

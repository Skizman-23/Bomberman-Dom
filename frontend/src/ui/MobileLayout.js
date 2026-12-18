const LANDSCAPE_PHONE_QUERY = '(orientation: landscape) and (max-height: 600px)';
// #game-board is 15x13 tiles at 50px + 6px border on each side.
const BOARD_WIDTH = 762;
const BOARD_HEIGHT = 662;

export function initMobileLayout(screenEl) {
  if (!screenEl) return { refresh() {} };

  const query = window.matchMedia ? window.matchMedia(LANDSCAPE_PHONE_QUERY) : null;
  const board = screenEl.querySelector('#board');
  const topBar = screenEl.querySelector('.game-top');
  let frame = 0;

  const apply = () => {
    frame = 0;
    if (!query || !query.matches || screenEl.classList.contains('hidden') || !board) {
      screenEl.style.removeProperty('--mobile-board-scale');
      screenEl.style.removeProperty('--mobile-topbar-height');
      return;
    }

    const topHeight = topBar ? topBar.getBoundingClientRect().height : 0;
    screenEl.style.setProperty('--mobile-topbar-height', `${topHeight.toFixed(1)}px`);

    const viewport = window.visualViewport;
    const vw = viewport?.width || window.innerWidth;
    const vh = viewport?.height || window.innerHeight;

    const boardAreaWidth = board.clientWidth || vw;
    const boardAreaHeight = board.clientHeight || Math.max(120, vh - topHeight - 16);

    // Leave the bottom corners free for the D-pad and action buttons.
    const sideReserve = Math.min(150, vw * 0.23);
    const widthForBoard = Math.max(150, boardAreaWidth - sideReserve * 2);

    const scale = Math.min(widthForBoard / BOARD_WIDTH, boardAreaHeight / BOARD_HEIGHT);
    screenEl.style.setProperty('--mobile-board-scale', Math.max(0.2, scale).toFixed(4));
  };

  const refresh = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(apply);
  };

  window.addEventListener('resize', refresh);
  window.addEventListener('orientationchange', refresh);
  window.visualViewport?.addEventListener('resize', refresh);
  document.addEventListener('fullscreenchange', refresh);
  document.addEventListener('webkitfullscreenchange', refresh);

  if (query) {
    if (query.addEventListener) query.addEventListener('change', refresh);
    else if (query.addListener) query.addListener(refresh);
  }

  let observer = null;
  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(refresh);
    observer.observe(screenEl);
    if (topBar) observer.observe(topBar);
  }

  return {
    refresh,
    destroy() {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('resize', refresh);
      window.removeEventListener('orientationchange', refresh);
      window.visualViewport?.removeEventListener('resize', refresh);
      document.removeEventListener('fullscreenchange', refresh);
      document.removeEventListener('webkitfullscreenchange', refresh);
      if (query) {
        if (query.removeEventListener) query.removeEventListener('change', refresh);
        else if (query.removeListener) query.removeListener(refresh);
      }
      observer?.disconnect();
    },
  };
}

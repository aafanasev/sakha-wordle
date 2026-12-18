// Whether the app runs as a home-screen app (no browser bar, so no reload
// button of its own). iOS Safari reports it with navigator.standalone.
export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

/** The Telegram Mini App bridge. `webApp` is null when the page is open in a normal browser. */
const bridge = typeof window === 'undefined' ? null : window.Telegram?.WebApp

export const webApp = bridge?.initData ? bridge : null

export function initTelegram() {
  if (!webApp) return
  webApp.ready()
  webApp.expand()
  // Stops a downward drag (scrolling, rotating the 3D figure) from closing the app.
  if (webApp.isVersionAtLeast('7.7')) webApp.disableVerticalSwipes()
}

export function paintTelegram(light) {
  if (!webApp?.isVersionAtLeast('6.1')) return
  const color = light ? '#f3f5f9' : '#0a0d13'
  webApp.setHeaderColor(color)
  webApp.setBackgroundColor(color)
}

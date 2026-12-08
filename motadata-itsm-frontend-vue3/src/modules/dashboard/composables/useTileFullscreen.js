import { ref, onBeforeUnmount } from 'vue'

/**
 * Full-screen a dashboard tile using the native Fullscreen API.
 *
 * Native rather than a modal that re-renders the chart: the element keeps its own DOM, so
 * Highcharts reflows on the resize it already listens for, and Esc works for free. One
 * approach covers chart, KPI and shortcut tiles alike.
 */
export function useTileFullscreen(elRef) {
  const isFullscreen = ref(false)

  const sync = () => {
    isFullscreen.value = document.fullscreenElement === elRef.value
  }

  document.addEventListener('fullscreenchange', sync)
  onBeforeUnmount(() => document.removeEventListener('fullscreenchange', sync))

  const toggle = () => {
    const el = elRef.value
    if (!el) return
    if (document.fullscreenElement) {
      document.exitFullscreen()
      return
    }
    // Safari/older WebKit still ships the prefixed name only
    const request = el.requestFullscreen || el.webkitRequestFullscreen
    request?.call(el)
  }

  return { isFullscreen, toggle }
}

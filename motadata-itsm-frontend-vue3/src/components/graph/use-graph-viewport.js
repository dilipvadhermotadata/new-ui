import { unref } from 'vue'

// One pan press, in canvas pixels. Shared so keyboard and button panning agree.
export const PAN_STEP = 60

/**
 * Viewport helpers for a Vue Flow canvas. `flowRef` is the template ref on
 * <VueFlow>; every call no-ops until it has mounted.
 *
 * `defaults` are merged into every fitView call, so a host that always wants
 * the same padding or floor zoom states it once.
 */
export function useGraphViewport(flowRef, defaults = {}) {
  const instance = () => unref(flowRef)

  const fitView = (options = {}) => instance()?.fitView?.({ ...defaults, ...options })

  // Deferred a frame: the canvas is often still being sized when a layout
  // change, a fullscreen flip or a resize asks to re-fit.
  const fitViewSoon = (options = {}) => requestAnimationFrame(() => fitView(options))

  // Reading the live viewport is how a host pins the scale across a fitView,
  // turning it into a pure pan.
  const getViewport = () => instance()?.getViewport?.()

  const zoomIn = (options) => instance()?.zoomIn?.(options)
  const zoomOut = (options) => instance()?.zoomOut?.(options)

  const panBy = (dx, dy) => {
    const flow = instance()
    if (!flow) return
    const vp = flow.getViewport()
    flow.setViewport({ ...vp, x: vp.x + dx, y: vp.y + dy })
  }

  return { fitView, fitViewSoon, getViewport, zoomIn, zoomOut, panBy }
}

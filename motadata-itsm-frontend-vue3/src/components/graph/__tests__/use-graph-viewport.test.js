import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useGraphViewport, PAN_STEP } from '../use-graph-viewport.js'

const fakeFlow = () => ({
  fitView: vi.fn(),
  zoomIn: vi.fn(),
  zoomOut: vi.fn(),
  getViewport: vi.fn(() => ({ x: 100, y: 50, zoom: 1.5 })),
  setViewport: vi.fn(),
})

describe('useGraphViewport', () => {
  beforeEach(() => vi.clearAllMocks())

  it('merges the host defaults into every fitView call', () => {
    const flow = fakeFlow()
    const { fitView } = useGraphViewport(ref(flow), { padding: 0.2, minZoom: 0.55 })
    fitView()
    expect(flow.fitView).toHaveBeenCalledWith({ padding: 0.2, minZoom: 0.55 })
  })

  it('lets a call-site option win over the default', () => {
    const flow = fakeFlow()
    const { fitView } = useGraphViewport(ref(flow), { padding: 0.2 })
    fitView({ padding: 0.5, duration: 300 })
    expect(flow.fitView).toHaveBeenCalledWith({ padding: 0.5, duration: 300 })
  })

  it('passes zoom options through, so a host can animate the step', () => {
    const flow = fakeFlow()
    const { zoomIn, zoomOut } = useGraphViewport(ref(flow))
    zoomIn({ duration: 150 })
    zoomOut({ duration: 150 })
    expect(flow.zoomIn).toHaveBeenCalledWith({ duration: 150 })
    expect(flow.zoomOut).toHaveBeenCalledWith({ duration: 150 })
  })

  it('pans by adding the delta to the current viewport, keeping the zoom', () => {
    const flow = fakeFlow()
    const { panBy } = useGraphViewport(ref(flow))
    panBy(PAN_STEP, -PAN_STEP)
    expect(flow.setViewport).toHaveBeenCalledWith({ x: 160, y: -10, zoom: 1.5 })
  })

  it('defers fitViewSoon by a frame, so a resizing canvas is measured once settled', async () => {
    const flow = fakeFlow()
    const { fitViewSoon } = useGraphViewport(ref(flow))
    fitViewSoon()
    expect(flow.fitView).not.toHaveBeenCalled()
    await new Promise((r) => requestAnimationFrame(r))
    expect(flow.fitView).toHaveBeenCalled()
  })

  // The ref is empty until <VueFlow> mounts, and a toolbar can be clicked first.
  it('no-ops on every helper while the canvas is unmounted', () => {
    const { fitView, zoomIn, zoomOut, panBy } = useGraphViewport(ref(null))
    expect(() => {
      fitView()
      zoomIn()
      zoomOut()
      panBy(10, 10)
    }).not.toThrow()
  })

  it('reads the instance on each call rather than capturing it', () => {
    const flowRef = ref(null)
    const { zoomIn } = useGraphViewport(flowRef)
    zoomIn()
    const flow = fakeFlow()
    flowRef.value = flow
    zoomIn()
    expect(flow.zoomIn).toHaveBeenCalledTimes(1)
  })
})

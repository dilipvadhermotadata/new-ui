import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@vue-flow/core/dist/style.css', () => ({}))
vi.mock('@vue-flow/core/dist/theme-default.css', () => ({}))

const viewport = vi.hoisted(() => ({
  fitView: vi.fn(),
  fitViewSoon: vi.fn(),
  getViewport: vi.fn(() => ({ x: 0, y: 0, zoom: 1 })),
  zoomIn: vi.fn(),
  zoomOut: vi.fn(),
  panBy: vi.fn(),
}))

vi.mock('@/components/graph/use-graph-viewport.js', () => ({
  PAN_STEP: 60,
  useGraphViewport: () => viewport,
}))

import RelationshipGraphV2 from '../relationship-graph-v2.vue'

const rel = (id, children = []) => ({
  id: `r${id}`,
  resourceId: id,
  model: 'asset',
  name: `AST-${id}`,
  relation: 'Depends On',
  children,
})
const source = { id: 1, model: 'asset', name: 'AST-001' }
const tree = [rel(2, [rel(5)]), rel(3)]

// A press on the pane itself is what marks the view as user-positioned.
const pane = { closest: (sel) => (sel === '.vue-flow' ? {} : null) }

// Bug: expand-all fitted before the new nodes were measured, and the
// follow-up fit was skipped once the user had clicked anything on the canvas.
describe('RelationshipGraphV2 re-fits once new nodes are measured', () => {
  let w
  const state = () => w.vm.$.setupState

  beforeEach(async () => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    w = mount(RelationshipGraphV2, { props: { tree, source }, attachTo: document.body })
    await flushPromises()
    viewport.fitViewSoon.mockClear()
  })
  afterEach(() => {
    w.unmount()
    vi.useRealTimers()
  })

  it('fits again after expand-all even when the user has already moved the view', () => {
    state().markUserMoved({ target: pane })
    state().toggleExpandAll()
    expect(viewport.fitViewSoon).toHaveBeenCalledTimes(1)

    state().onNodesInitialized()
    expect(viewport.fitViewSoon).toHaveBeenCalledTimes(2)
  })

  it('fits only once more — a later node mount does not re-fit a moved view', () => {
    state().markUserMoved({ target: pane })
    state().toggleExpandAll()
    state().onNodesInitialized()
    state().onNodesInitialized()
    expect(viewport.fitViewSoon).toHaveBeenCalledTimes(2)
  })

  it('drops the pending fit when no new nodes land in time', () => {
    state().markUserMoved({ target: pane })
    state().toggleExpandAll()
    vi.advanceTimersByTime(500)
    state().onNodesInitialized()
    expect(viewport.fitViewSoon).toHaveBeenCalledTimes(1)
  })

  it('keeps auto-fitting on node mounts while the user has not moved the view', () => {
    state().onNodesInitialized()
    expect(viewport.fitViewSoon).toHaveBeenCalledTimes(1)
  })
})

describe('RelationshipGraphV2 re-fits when the canvas is resized', () => {
  const observers = []
  let w

  beforeEach(async () => {
    vi.clearAllMocks()
    observers.length = 0
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb) {
          this.cb = cb
          this.observe = vi.fn()
          this.unobserve = vi.fn()
          this.disconnect = vi.fn()
          observers.push(this)
        }
      }
    )
    w = mount(RelationshipGraphV2, { props: { tree, source }, attachTo: document.body })
    await flushPromises()
    viewport.fitViewSoon.mockClear()
  })
  afterEach(() => {
    w.unmount()
    vi.unstubAllGlobals()
  })

  // Vue Flow builds observers of its own while mounting; the graph's own is
  // created last, in its own onMounted, after its children's.
  const own = () => observers[observers.length - 1]

  it('observes the canvas and fits on a resize', () => {
    expect(own().observe).toHaveBeenCalledTimes(1)
    own().cb()
    expect(viewport.fitViewSoon).toHaveBeenCalledTimes(1)
  })

  it('leaves a view the user positioned alone', () => {
    w.vm.$.setupState.markUserMoved({ target: pane })
    own().cb()
    expect(viewport.fitViewSoon).not.toHaveBeenCalled()
  })

  it('stops observing on unmount', () => {
    w.unmount()
    expect(own().disconnect).toHaveBeenCalled()
    w = mount(RelationshipGraphV2, { props: { tree, source }, attachTo: document.body })
  })
})

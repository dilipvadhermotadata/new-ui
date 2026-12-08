import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises, enableAutoUnmount } from '@vue/test-utils'

vi.mock('../../../api/superseded-api', () => ({
  getSupersededApi: vi.fn(),
  getSupersededByApi: vi.fn(),
}))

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

// Records the key handlers so tests can fire them without a real key event.
const shortcuts = vi.hoisted(() => ({ handlers: null }))
vi.mock('@/components/graph/use-graph-shortcuts.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useGraphShortcutScope: (name, handlers, ...rest) => {
      shortcuts.handlers = handlers
      return actual.useGraphShortcutScope(name, handlers, ...rest)
    },
  }
})

import { getSupersededApi, getSupersededByApi } from '../../../api/superseded-api'
import SupersededGraph from '../superseded-graph.vue'

const resource = { uuid: 'center-uuid', title: 'Center Patch', name: 'KB100' }

const item = (uuid, extra = {}) => ({ uuid, kbId: `KB-${uuid}`, title: `Title ${uuid}`, ...extra })

const mountGraph = (props = {}) => shallowMount(SupersededGraph, { props: { resource, ...props } })

const flow = (w) => w.findComponent({ name: 'VueFlow' })

// A wrapper left mounted keeps its 150ms toggle-fit timer, which then fires inside the next test.
enableAutoUnmount(afterEach)

describe('SupersededGraph', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getSupersededApi.mockResolvedValue({ items: [] })
    getSupersededByApi.mockResolvedValue({ items: [] })
  })

  it('shows the loading state before the fetch resolves', () => {
    getSupersededApi.mockReturnValue(new Promise(() => {}))
    getSupersededByApi.mockReturnValue(new Promise(() => {}))
    const w = mountGraph()
    expect(w.find('.stub-FlotoContentLoader').attributes('loading')).toBe('true')
  })

  it('fetches both directions for the resource uuid on mount', async () => {
    mountGraph()
    await flushPromises()
    expect(getSupersededApi).toHaveBeenCalledWith('center-uuid')
    expect(getSupersededByApi).toHaveBeenCalledWith('center-uuid')
  })

  it('shows the empty state when neither direction has any items', async () => {
    const w = mountGraph()
    await flushPromises()
    expect(w.find('.stub-FlotoContentLoader').attributes('loading')).toBe('false')
    expect(w.findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
    expect(flow(w).exists()).toBe(false)
  })

  it('skips fetching and goes straight to the empty state when the resource has no uuid', async () => {
    const w = mountGraph({ resource: {} })
    await flushPromises()
    expect(getSupersededApi).not.toHaveBeenCalled()
    expect(getSupersededByApi).not.toHaveBeenCalled()
    expect(w.find('.stub-FlotoContentLoader').attributes('loading')).toBe('false')
    expect(w.findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
  })

  it('builds the centre node from the resource', async () => {
    getSupersededApi.mockResolvedValue({ items: [item('a')] })
    const w = mountGraph()
    await flushPromises()
    const centre = flow(w)
      .props('nodes')
      .find((n) => n.id === 'center')
    expect(centre.type).toBe('patchCenter')
    expect(centre.data).toEqual({ title: 'Center Patch', displayId: 'KB100' })
  })

  it('builds a patchItem node and a bus label for the superseded (down) branch', async () => {
    getSupersededApi.mockResolvedValue({ items: [item('a')] })
    const w = mountGraph()
    await flushPromises()
    const nodes = flow(w).props('nodes')
    expect(nodes.find((n) => n.id === 'bus-superseded')?.type).toBe('busLabel')
    const patchNode = nodes.find((n) => n.type === 'patchItem')
    expect(patchNode.id).toBe('superseded/a')
    expect(patchNode.data.kbId).toBe('KB-a')
  })

  it('draws an edge from the centre outward for the superseded (down) branch', async () => {
    getSupersededApi.mockResolvedValue({ items: [item('a')] })
    const w = mountGraph()
    await flushPromises()
    const edge = flow(w)
      .props('edges')
      .find((e) => e.id === 'e-superseded/a')
    expect(edge).toMatchObject({ source: 'center', target: 'superseded/a', type: 'elbow' })
  })

  it('reverses the edge direction for the superseded-by (up) branch', async () => {
    getSupersededByApi.mockResolvedValue({ items: [item('b')] })
    const w = mountGraph()
    await flushPromises()
    const edge = flow(w)
      .props('edges')
      .find((e) => e.id === 'e-superseded-by/b')
    expect(edge).toMatchObject({ source: 'superseded-by/b', target: 'center' })
  })

  it('has no search row and puts the fullscreen key in the canvas controls', async () => {
    getSupersededApi.mockResolvedValue({ items: [item('a')] })
    const w = mountGraph()
    await flushPromises()
    expect(w.findComponent({ name: 'GraphSearch' }).exists()).toBe(false)
    const controls = w.findComponent({ name: 'GraphControls' })
    expect(controls.props('showFullscreen')).toBe(true)
    expect(controls.props('isFullscreen')).toBe(false)
  })

  it('shows a real child count once the probe resolves, then expands on toggle', async () => {
    getSupersededApi.mockImplementation((uuid) =>
      Promise.resolve({ items: uuid === 'center-uuid' ? [item('a')] : [item('a-child')] })
    )
    const w = mountGraph()
    await flushPromises()
    let nodes = flow(w).props('nodes')
    const parent = nodes.find((n) => n.id === 'superseded/a')
    expect(parent.data.childCount).toBe(1)

    parent.data.onToggle()
    await flushPromises()

    nodes = flow(w).props('nodes')
    expect(nodes.find((n) => n.id === 'superseded/a/a-child')).toBeTruthy()
  })

  it('animates the first fit only, so later card mounts do not snap the camera', async () => {
    getSupersededApi.mockResolvedValue({ items: [item('a')] })
    const w = mountGraph()
    await flushPromises()
    flow(w).vm.$emit('nodes-initialized')
    flow(w).vm.$emit('nodes-initialized')
    expect(viewport.fitView).toHaveBeenCalledTimes(1)
    expect(viewport.fitView).toHaveBeenCalledWith({ duration: 300 })
  })

  it('puts the keyboard help key in the canvas controls under its own scope', async () => {
    getSupersededApi.mockResolvedValue({ items: [item('a')] })
    const w = mountGraph()
    await flushPromises()
    expect(w.findComponent({ name: 'GraphControls' }).props('helpScope')).toBe('superseded-graph')
  })

  it('animates the zoom buttons', async () => {
    getSupersededApi.mockResolvedValue({ items: [item('a')] })
    const w = mountGraph()
    await flushPromises()
    const controls = w.findComponent({ name: 'GraphControls' })
    controls.vm.$emit('zoom-in')
    controls.vm.$emit('zoom-out')
    expect(viewport.zoomIn).toHaveBeenCalledWith({ duration: 150 })
    expect(viewport.zoomOut).toHaveBeenCalledWith({ duration: 150 })
  })

  const BRANCH_FIT = { padding: 0.35, minZoom: 0.6, maxZoom: 1.15, duration: 500 }

  it('glides onto the opened card and its children, then onto the card alone on collapse', async () => {
    vi.useFakeTimers()
    try {
      getSupersededApi.mockImplementation((uuid) =>
        Promise.resolve({ items: uuid === 'center-uuid' ? [item('a')] : [item('a-child')] })
      )
      const w = mountGraph()
      await flushPromises()
      const toggle = () =>
        flow(w)
          .props('nodes')
          .find((n) => n.id === 'superseded/a')
          .data.onToggle()

      toggle()
      await flushPromises()
      expect(viewport.fitView).not.toHaveBeenCalled()
      vi.advanceTimersByTime(150)
      expect(viewport.fitView).toHaveBeenCalledWith({
        nodes: ['superseded/a', 'superseded/a/a-child'],
        ...BRANCH_FIT,
      })

      viewport.fitView.mockClear()
      toggle()
      await flushPromises()
      vi.advanceTimersByTime(150)
      expect(viewport.fitView).toHaveBeenCalledWith({ nodes: ['superseded/a'], ...BRANCH_FIT })
    } finally {
      vi.useRealTimers()
    }
  })

  describe('card click', () => {
    const children = (uuid) =>
      uuid === 'center-uuid' ? [item('a'), item('leaf')] : uuid === 'a' ? [item('a-child')] : []
    const nodeById = (w, id) =>
      flow(w)
        .props('nodes')
        .find((n) => n.id === id)

    beforeEach(() => {
      getSupersededApi.mockImplementation((uuid) => Promise.resolve({ items: children(uuid) }))
    })

    it('expands a collapsed branch instead of zooming to it', async () => {
      vi.useFakeTimers()
      try {
        const w = mountGraph()
        await flushPromises()
        nodeById(w, 'superseded/a').data.onCardClick()
        await flushPromises()
        expect(nodeById(w, 'superseded/a/a-child')).toBeTruthy()
        vi.advanceTimersByTime(150)
        expect(viewport.fitView).toHaveBeenCalledWith(
          expect.objectContaining({ nodes: ['superseded/a', 'superseded/a/a-child'] })
        )
      } finally {
        vi.useRealTimers()
      }
    })

    it('glides the camera onto a leaf at a readable zoom', async () => {
      const w = mountGraph()
      await flushPromises()
      nodeById(w, 'superseded/leaf').data.onCardClick()
      expect(viewport.fitView).toHaveBeenCalledWith({
        nodes: ['superseded/leaf'],
        padding: 0.35,
        minZoom: 0.85,
        maxZoom: 1.15,
        duration: 500,
      })
    })

    it('frames an expanded branch with its children rather than collapsing it', async () => {
      const w = mountGraph()
      await flushPromises()
      nodeById(w, 'superseded/a').data.onToggle()
      await flushPromises()
      viewport.fitView.mockClear()
      nodeById(w, 'superseded/a').data.onCardClick()
      expect(nodeById(w, 'superseded/a/a-child')).toBeTruthy()
      expect(viewport.fitView).toHaveBeenCalledWith(
        expect.objectContaining({ nodes: ['superseded/a', 'superseded/a/a-child'], duration: 500 })
      )
    })
  })

  describe('hover', () => {
    it('lifts the hovered card and clears it on leave', async () => {
      getSupersededApi.mockResolvedValue({ items: [item('a'), item('b')] })
      const w = mountGraph()
      await flushPromises()
      const find = (id) =>
        flow(w)
          .props('nodes')
          .find((n) => n.id === id)

      flow(w).vm.$emit('node-mouse-enter', { node: { id: 'superseded/a' } })
      await flushPromises()
      expect(find('superseded/a').data.hovered).toBe(true)
      expect(find('superseded/a').zIndex).toBe(1000)
      expect(find('superseded/b').data.hovered).toBe(false)

      flow(w).vm.$emit('node-mouse-leave')
      await flushPromises()
      expect(find('superseded/a').data.hovered).toBe(false)
      expect(find('superseded/a').zIndex).toBeUndefined()
    })
  })

  describe('keyboard shortcuts', () => {
    beforeEach(async () => {
      getSupersededApi.mockImplementation((uuid) =>
        Promise.resolve({ items: uuid === 'center-uuid' ? [item('a')] : [item('a-child')] })
      )
    })

    it('+ zooms in and - zooms out, both animated', async () => {
      mountGraph()
      await flushPromises()
      shortcuts.handlers.zoom_in_out(0)
      expect(viewport.zoomIn).toHaveBeenCalledWith({ duration: 150 })
      shortcuts.handlers.zoom_in_out(1)
      expect(viewport.zoomOut).toHaveBeenCalledWith({ duration: 150 })
    })

    it('f re-centres the nodes with the fit animation', async () => {
      mountGraph()
      await flushPromises()
      shortcuts.handlers.fit_center_nodes()
      expect(viewport.fitViewSoon).toHaveBeenCalledWith({ duration: 300 })
    })

    it('arrow keys pan by one step in the matching direction', async () => {
      mountGraph()
      await flushPromises()
      shortcuts.handlers.pan_graph(2)
      expect(viewport.panBy).toHaveBeenCalledWith(60, 0)
    })

    it('r collapses every expanded card and refits', async () => {
      const w = mountGraph()
      await flushPromises()
      const nodes = () => flow(w).props('nodes')
      nodes()
        .find((n) => n.id === 'superseded/a')
        .data.onToggle()
      await flushPromises()
      expect(nodes().some((n) => n.id === 'superseded/a/a-child')).toBe(true)

      shortcuts.handlers.reset_layout()
      await flushPromises()
      expect(nodes().some((n) => n.id === 'superseded/a/a-child')).toBe(false)
      expect(viewport.fitViewSoon).toHaveBeenCalledWith({ duration: 300 })
    })
  })
})

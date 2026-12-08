import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { slotStub } from '@tests/helpers/slot-stub'

vi.mock('@vue-flow/core/dist/style.css', () => ({}))
vi.mock('@vue-flow/core/dist/theme-default.css', () => ({}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const viewport = vi.hoisted(() => ({
  fitView: vi.fn(),
  fitViewSoon: vi.fn(),
  getViewport: vi.fn(),
  zoomIn: vi.fn(),
  zoomOut: vi.fn(),
  panBy: vi.fn(),
}))
vi.mock('@/components/graph/use-graph-viewport.js', () => ({
  PAN_STEP: 60,
  useGraphViewport: () => viewport,
}))

const scope = vi.hoisted(() => ({ handlers: null, blurWithin: vi.fn() }))
vi.mock('@/components/graph/use-graph-shortcuts.js', () => ({
  useGraphShortcutScope: (_name, handlers) => {
    scope.handlers = handlers
    return { canvasListeners: {}, blurWithin: scope.blurWithin }
  },
}))

import { usePreferenceStore } from '@/state/preference/preferenceStore'
import { GRAPH_CONFIG_DEFAULTS } from '../graph-config.js'
import RelationshipGraphV2 from '../relationship-graph-v2.vue'

const rel = (id, extra = {}) => ({
  id: `r${id}`,
  resourceId: id,
  model: 'asset',
  name: `AST-${id}`,
  displayName: `Asset ${id}`,
  relation: 'Depends On',
  ...extra,
})
const source = { id: 1, model: 'asset', name: 'AST-001', displayName: 'Centre' }
const tree = [
  rel(2, { children: [rel(5, { relation: 'Hosts' })] }),
  rel(3, { relation: 'Hosts' }),
  rel(4),
]

const searchFocus = vi.fn()
const SearchStub = defineComponent({
  name: 'GraphSearch',
  props: ['modelValue', 'placeholder', 'iconSize'],
  emits: ['update:modelValue'],
  setup(_, { expose }) {
    expose({ focus: searchFocus })
    return () => h('div', { class: 'search' })
  },
})

let wrappers = []
let save
const mountGraph = (props = {}, slots = {}) => {
  const wrapper = mount(RelationshipGraphV2, {
    props: { tree, source, moduleName: 'asset_hardware', ...props },
    slots,
    attachTo: document.body,
    global: { stubs: { MTooltip: slotStub('MTooltip'), GraphSearch: SearchStub } },
  })
  wrappers.push(wrapper)
  return wrapper
}
const state = (w) => w.vm.$.setupState
const flow = (w) => w.findComponent({ name: 'VueFlow' })
const nodeData = (w, id) => state(w).nodes.find((n) => n.id === id)
const clickIcon = async (w, name) => {
  w.find(`[name="${name}"]`).element.closest('.stub-MButton').click()
  await flushPromises()
}
const click = (w, id) => flow(w).vm.$emit('node-click', { node: nodeData(w, id) })

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  viewport.getViewport.mockReturnValue({ x: 0, y: 0, zoom: 1.5 })
  vi.stubGlobal('requestAnimationFrame', (cb) => {
    cb()
    return 0
  })
  vi.stubGlobal(
    'DOMMatrixReadOnly',
    class {
      m22 = 1
    }
  )
  window.DOMMatrixReadOnly = globalThis.DOMMatrixReadOnly
  setActivePinia(createPinia())
  save = vi.spyOn(usePreferenceStore(), 'updateModulePreference').mockResolvedValue()
  Element.prototype.getBoundingClientRect = vi.fn(() => ({
    width: 800,
    height: 600,
    top: 0,
    left: 0,
    right: 800,
    bottom: 600,
    x: 0,
    y: 0,
  }))
  if (!SVGElement.prototype.getBBox) {
    SVGElement.prototype.getBBox = vi.fn(() => ({ x: 0, y: 0, width: 40, height: 12 }))
  }
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('view modes', () => {
  it.each([
    ['tree_view', 'tree'],
    ['list_view', 'list'],
    ['graph_view', 'radial'],
  ])('%s switches the layout to %s and re-fits', async (label, mode) => {
    const w = mountGraph()
    if (mode === 'radial') await clickIcon(w, 'list')
    viewport.fitViewSoon.mockClear()
    w.find(`[aria-label="${label}"]`).element.click()
    await flushPromises()
    expect(state(w).layout).toBe(mode)
    expect(viewport.fitViewSoon).toHaveBeenCalled()
    expect(w.find(`[aria-label="${label}"]`).attributes('aria-pressed')).toBe('true')
  })

  it('choosing the active mode again does nothing', async () => {
    const w = mountGraph()
    viewport.fitViewSoon.mockClear()
    w.find('[aria-label="graph_view"]').element.click()
    await flushPromises()
    expect(viewport.fitViewSoon).not.toHaveBeenCalled()
  })

  it('list view swaps the canvas for the host list slot', async () => {
    const w = mountGraph({}, { 'list-view': '<p class="rows">rows</p>' })
    expect(w.find('.rows').exists()).toBe(false)
    w.find('[aria-label="list_view"]').element.click()
    await flushPromises()
    expect(w.find('.rows').exists()).toBe(true)
    expect(w.find('.vue-flow').exists()).toBe(false)
  })

  it('renders host toolbar slots', () => {
    const w = mountGraph(
      {},
      { 'toolbar-lead': '<i class="lead" />', 'toolbar-extra': '<i class="extra" />' }
    )
    expect(w.find('.lead').exists()).toBe(true)
    expect(w.find('.extra').exists()).toBe(true)
  })
})

describe('expand, collapse and refresh', () => {
  it('expand-all opens every parent, flips the icon, and collapse-all undoes it', async () => {
    const w = mountGraph()
    expect(state(w).nodes).toHaveLength(4)
    viewport.fitViewSoon.mockClear()
    await clickIcon(w, 'chevrons-up-down')
    expect([...state(w).expandedIds]).toEqual(['asset:2'])
    expect(state(w).nodes).toHaveLength(5)
    expect(viewport.fitViewSoon).toHaveBeenCalled()
    expect(w.text()).toContain('collapse_all')
    await clickIcon(w, 'chevrons-down-up')
    expect(state(w).expandedIds.size).toBe(0)
    expect(w.text()).toContain('expand_all')
  })

  it('refresh collapses everything and re-fits', async () => {
    const w = mountGraph()
    await clickIcon(w, 'chevrons-up-down')
    viewport.fitViewSoon.mockClear()
    await clickIcon(w, 'refresh-cw')
    expect(state(w).expandedIds.size).toBe(0)
    expect(viewport.fitViewSoon).toHaveBeenCalled()
  })

  it('expand-all survives a relation cycle', async () => {
    const a = rel(2, { children: [] })
    a.children.push(rel(2, { children: [a] }))
    const w = mountGraph({ tree: [a] })
    await clickIcon(w, 'chevrons-up-down')
    expect(state(w).expandedIds.size).toBeGreaterThan(0)
  })
})

describe('node clicks', () => {
  it('ignores the centre node entirely', async () => {
    const w = mountGraph()
    click(w, 'asset:1')
    await flushPromises()
    expect(w.emitted('node-click')).toBeUndefined()
    expect(state(w).expandedIds.size).toBe(0)
  })

  it('reports a leaf click to the host without expanding anything', async () => {
    const w = mountGraph()
    click(w, 'asset:3')
    await flushPromises()
    expect(w.emitted('node-click')[0][0]).toMatchObject({ resourceId: 3 })
    expect(state(w).expandedIds.size).toBe(0)
  })

  it('expands a parent and pans so its children are in view at the current zoom', async () => {
    const w = mountGraph()
    click(w, 'asset:2')
    await flushPromises()
    expect(state(w).expandedIds.has('asset:2')).toBe(true)
    expect(viewport.fitView).toHaveBeenCalledWith(
      expect.objectContaining({ nodes: ['asset:2', 'asset:5'], minZoom: 1.5, maxZoom: 1.5 })
    )
  })

  it('does not pan when the viewport is not ready', async () => {
    viewport.getViewport.mockReturnValue(null)
    const w = mountGraph()
    click(w, 'asset:2')
    await flushPromises()
    expect(state(w).expandedIds.has('asset:2')).toBe(true)
    expect(viewport.fitView).not.toHaveBeenCalled()
  })

  it('collapses an open parent on the second click and re-fits', async () => {
    const w = mountGraph()
    click(w, 'asset:2')
    await flushPromises()
    viewport.fitViewSoon.mockClear()
    click(w, 'asset:2')
    await flushPromises()
    expect(state(w).expandedIds.size).toBe(0)
    expect(viewport.fitViewSoon).toHaveBeenCalled()
  })

  it('opens a node whose children are still to be fetched', async () => {
    const w = mountGraph({ tree: [rel(7, { expandable: true })] })
    click(w, 'asset:7')
    await flushPromises()
    expect(state(w).expandedIds.has('asset:7')).toBe(true)
  })
})

describe('hover focus and filtering', () => {
  const edgeOf = (w, to) => state(w).edges.find((e) => e.data.to === to)

  it('hovering a node dims unrelated nodes and labels its edges; leaving restores', async () => {
    const w = mountGraph()
    flow(w).vm.$emit('node-mouse-enter', { node: { id: 'asset:2' } })
    await flushPromises()
    expect(nodeData(w, 'asset:2').data.hovered).toBe(true)
    expect(nodeData(w, 'asset:2').zIndex).toBe(1000)
    expect(nodeData(w, 'asset:3').data.dimmed).toBe(true)
    expect(edgeOf(w, 'asset:2').label).toBe('Depends On')
    expect(edgeOf(w, 'asset:3').style.opacity).toBe(0.12)
    flow(w).vm.$emit('node-mouse-leave')
    await flushPromises()
    expect(nodeData(w, 'asset:3').data.dimmed).toBe(false)
    expect(edgeOf(w, 'asset:3').label).toBeUndefined()
    expect(edgeOf(w, 'asset:3').style.opacity).toBe(1)
  })

  it('hover and search narrow together', async () => {
    const w = mountGraph()
    state(w).search = 'Asset 3'
    flow(w).vm.$emit('node-mouse-enter', { node: { id: 'asset:2' } })
    await flushPromises()
    expect(nodeData(w, 'asset:2').data.dimmed).toBe(true)
  })

  it('search alone dims non-matching nodes', async () => {
    const w = mountGraph()
    await w.findComponent({ name: 'GraphSearch' }).vm.$emit('update:modelValue', 'Asset 3')
    await flushPromises()
    expect(nodeData(w, 'asset:3').data.dimmed).toBe(false)
    expect(nodeData(w, 'asset:2').data.dimmed).toBe(true)
  })

  it('the filter feeds its choices to the matcher and lists distinct relation types', async () => {
    const w = mountGraph()
    const filter = w.findComponent({ name: 'RelationshipFilter' })
    expect(filter.props('relationTypes')).toEqual(['Depends On', 'Hosts'])
    filter.vm.$emit('update:modelValue', { models: [], relations: ['Hosts'], activeIssues: false })
    await flushPromises()
    expect(nodeData(w, 'asset:3').data.dimmed).toBe(false)
    expect(nodeData(w, 'asset:4').data.dimmed).toBe(true)
  })

  it('only the centre may add relations, and not while fullscreen', async () => {
    const w = mountGraph({ canAddRelation: true })
    expect(nodeData(w, 'asset:1').data.canAddRelation).toBe(true)
    expect(nodeData(w, 'asset:2').data.canAddRelation).toBe(false)
    w.find('[name="maximize-2"]').element.closest('.stub-MButton').click()
    await flushPromises()
    expect(nodeData(w, 'asset:1').data.canAddRelation).toBe(false)
    expect(mountGraph().vm.$.setupState.nodes[0].data.canAddRelation).toBe(false)
  })
})

describe('settings and fullscreen', () => {
  it('hides display settings for read-only hosts', () => {
    expect(mountGraph().findComponent({ name: 'RelationshipSettings' }).exists()).toBe(true)
    expect(
      mountGraph({ disabled: true }).findComponent({ name: 'RelationshipSettings' }).exists()
    ).toBe(false)
  })

  it('saves settings emitted by the panel and sizes labels from them', async () => {
    const w = mountGraph()
    const next = { ...GRAPH_CONFIG_DEFAULTS, labelWidth: 222 }
    w.findComponent({ name: 'RelationshipSettings' }).vm.$emit('update:model-value', next)
    await flushPromises()
    expect(save).toHaveBeenCalledWith({ moduleName: 'asset_hardware', graphViewSetting: next })
    expect(w.find('.relationship-canvas').element.getAttribute('style')).toContain(
      '--relationship-label-width: 222px'
    )
  })

  it('popups render in the page normally and inside the canvas when fullscreen', async () => {
    const w = mountGraph()
    const container = () =>
      w.findComponent({ name: 'RelationshipFilter' }).props('getPopupContainer')()
    expect(container()).toBe(document.body)
    w.find('[name="maximize-2"]').element.closest('.stub-MButton').click()
    await flushPromises()
    expect(state(w).isFullscreen).toBe(true)
    expect(container()).not.toBe(document.body)
    expect(container().nodeType).toBe(1)
  })

  it('fullscreen toggles back and the icon follows', async () => {
    const w = mountGraph()
    w.find('[name="maximize-2"]').element.closest('.stub-MButton').click()
    await flushPromises()
    document.querySelector('[name="minimize-2"]').closest('.stub-MButton').click()
    await flushPromises()
    expect(state(w).isFullscreen).toBe(false)
  })
})

describe('keyboard shortcuts', () => {
  it('pan and zoom keys drive the viewport', () => {
    mountGraph()
    scope.handlers.pan_graph(0)
    scope.handlers.pan_graph(3)
    expect(viewport.panBy.mock.calls).toEqual([
      [0, 60],
      [-60, 0],
    ])
    scope.handlers.zoom_in_out(0)
    scope.handlers.zoom_in_out(1)
    expect(viewport.zoomIn).toHaveBeenCalledTimes(1)
    expect(viewport.zoomOut).toHaveBeenCalledTimes(1)
    scope.handlers.fit_center_nodes()
    expect(viewport.fitViewSoon).toHaveBeenCalled()
  })

  it.each([
    [0, 'radial'],
    [1, 'tree'],
    [2, 'list'],
  ])('view key %i selects %s', async (i, mode) => {
    const w = mountGraph()
    if (mode === 'radial') state(w).layout = 'tree'
    scope.handlers.graph_tree_list_view(i)
    await flushPromises()
    expect(state(w).layout).toBe(mode)
  })

  it('panels toggle independently and fullscreen toggles', async () => {
    const w = mountGraph()
    scope.handlers.toggle_minimap()
    scope.handlers.toggle_legend()
    expect(state(w).showMinimap).toBe(false)
    expect(state(w).showLegend).toBe(true)
    scope.handlers.toggle_fullscreen()
    expect(state(w).isFullscreen).toBe(true)
  })

  it('reset clears search, filters and expansion', async () => {
    const w = mountGraph()
    click(w, 'asset:2')
    state(w).search = 'x'
    state(w).filters = { models: ['asset'], relations: ['Hosts'], activeIssues: true }
    scope.handlers.reset_layout()
    await flushPromises()
    expect(state(w).expandedIds.size).toBe(0)
    expect(state(w).search).toBe('')
    expect(state(w).filters).toEqual({ models: [], relations: [], activeIssues: false })
  })

  it('focus and escape act on the search box', async () => {
    const w = mountGraph()
    scope.handlers.focus_search()
    expect(searchFocus).toHaveBeenCalled()
    state(w).search = 'abc'
    scope.handlers.clear_search_deselect()
    expect(state(w).search).toBe('')
    expect(scope.blurWithin).toHaveBeenCalled()
  })
})

describe('canvas resize observer', () => {
  let observers
  let disconnected
  beforeEach(() => {
    observers = []
    disconnected = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb) {
          this.cb = cb
        }
        observe(el) {
          observers.push({ cb: this.cb, el })
        }
        unobserve() {}
        disconnect() {
          disconnected.push(this)
        }
      }
    )
  })
  const own = () => observers.find((o) => o.el.classList?.contains('relationship-canvas'))

  it('re-fits on resize until the user moves the view, and disconnects on unmount', () => {
    const w = mountGraph()
    viewport.fitViewSoon.mockClear()
    own().cb()
    expect(viewport.fitViewSoon).toHaveBeenCalledTimes(1)
    w.find('.vue-flow').element.dispatchEvent(new Event('wheel', { bubbles: true }))
    own().cb()
    expect(viewport.fitViewSoon).toHaveBeenCalledTimes(1)
    w.unmount()
    wrappers = []
    expect(disconnected.length).toBeGreaterThan(0)
  })
})

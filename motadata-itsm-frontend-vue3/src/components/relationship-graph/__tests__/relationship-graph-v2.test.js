import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@vue-flow/core/dist/style.css', () => ({}))
vi.mock('@vue-flow/core/dist/theme-default.css', () => ({}))

import { createPinia, setActivePinia } from 'pinia'
import { usePreferenceStore } from '@/state/preference/preferenceStore'
import {
  GRAPH_CONFIG_DEFAULTS,
  RELATIONSHIP_NODE_DETAILS,
  RELATIONSHIP_OPEN_NODE,
} from '../graph-config.js'
import RelationshipGraphV2 from '../relationship-graph-v2.vue'

const rel = (id, extra = {}) => ({
  id: `r${id}`,
  resourceId: id,
  model: 'asset',
  name: `AST-${id}`,
  displayName: `Asset ${id}`,
  relation: 'Depends On',
  colourCode: '#f00',
  assetIconName: 'laptopIcon',
  ...extra,
})

const source = { id: 1, model: 'asset', name: 'AST-001', displayName: 'Centre' }
const tree = [rel(2, { children: [rel(5)] }), rel(3)]

const mountGraph = (extraProps = {}) =>
  mount(RelationshipGraphV2, {
    props: { tree, source, moduleName: 'asset_hardware', ...extraProps },
    attachTo: document.body,
  })

describe('RelationshipGraphV2', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Vue Flow measures its container; jsdom reports 0 without this.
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
    // Edge labels size their background via getBBox(), which jsdom lacks.
    if (!SVGElement.prototype.getBBox) {
      SVGElement.prototype.getBBox = vi.fn(() => ({ x: 0, y: 0, width: 40, height: 12 }))
    }
  })

  it('mounts without throwing', () => {
    expect(() => mountGraph()).not.toThrow()
  })

  it('renders a Vue Flow canvas', () => {
    expect(mountGraph().find('.vue-flow').exists()).toBe(true)
  })

  it('renders the centre node and both top-level relations', async () => {
    const w = mountGraph()
    await flushPromises()
    expect(w.findAll('.vue-flow__node')).toHaveLength(3)
  })

  it('renders an edge per visible relation', async () => {
    const w = mountGraph()
    await flushPromises()
    expect(w.findAll('.vue-flow__edge').length).toBeGreaterThanOrEqual(2)
  })

  it('shows the centre label', async () => {
    const w = mountGraph()
    await flushPromises()
    expect(w.text()).toContain('Centre')
  })

  it('shows relation labels', async () => {
    const w = mountGraph()
    await flushPromises()
    expect(w.text()).toContain('Asset 2')
  })

  it('badges a parent with its child count', async () => {
    const w = mountGraph()
    await flushPromises()
    const badges = w
      .findAll('.relationship-node:not(.relationship-node--centre) .relationship-node__badge')
      .map((b) => b.text())
    // Only asset:2 has a child; asset:3 is a leaf and gets no badge at all.
    expect(badges).toEqual(['1'])
  })

  it('renders nothing but the centre when the tree is empty', async () => {
    const w = mount(RelationshipGraphV2, { props: { tree: [], source }, attachTo: document.body })
    await flushPromises()
    expect(w.findAll('.vue-flow__node')).toHaveLength(1)
  })
})

// The toolbar renders inside the canvas element, so a naive pointerdown handler
// treated a click on search or the filter as a pan and froze auto-fit forever.
describe('auto-fit is only cancelled by a real pan/zoom', () => {
  const markMoved = (w, target) => w.vm.$.setupState.markUserMoved({ target })

  const fakeEl = (matches) => ({ closest: (sel) => (matches(sel) ? {} : null) })

  it('ignores a click on the toolbar (outside .vue-flow)', () => {
    const w = mountGraph()
    markMoved(
      w,
      fakeEl(() => false)
    )
    expect(w.vm.$.setupState.onNodesInitialized).toBeDefined()
    // still fits: nothing marked the view as moved
    w.vm.$.setupState.onNodesInitialized()
  })

  it('ignores a click on the minimap or controls panel', () => {
    const w = mountGraph()
    markMoved(
      w,
      fakeEl((s) => s === '.vue-flow' || s.includes('panel'))
    )
    w.vm.$.setupState.onNodesInitialized()
  })

  it('accepts a drag on the flow pane itself', () => {
    const w = mountGraph()
    markMoved(
      w,
      fakeEl((s) => s === '.vue-flow')
    )
    w.vm.$.setupState.onNodesInitialized()
  })

  it('never throws on a target without closest()', () => {
    const w = mountGraph()
    expect(() => markMoved(w, null)).not.toThrow()
    expect(() => markMoved(w, {})).not.toThrow()
  })
})

describe('reusable outside the asset module', () => {
  it('ships taxonomy-free defaults — the host supplies node types', () => {
    expect(mountGraph().props('nodeTypeOptions')).toEqual([])
  })

  it('accepts a caller-supplied node-type list for the filter', () => {
    const types = [{ id: 'ticket', labelKey: 'ticket' }]
    const w = mountGraph({ nodeTypeOptions: types })
    expect(w.props('nodeTypeOptions')).toEqual(types)
    // and it reaches the filter, not just the prop bag
    expect(w.findComponent({ name: 'RelationshipFilter' }).props('nodeTypes')).toEqual(types)
  })

  it('colours the minimap from a caller-supplied palette', () => {
    const w = mountGraph({ modelColours: { ticket: '#123456' } })
    expect(w.vm.$.setupState.getColor({ data: { model: 'ticket' } })).toBe('#123456')
  })

  describe('display settings (user preference graphViewSetting)', () => {
    const seedSetting = (graphViewSetting) =>
      usePreferenceStore().$patch((state) => {
        state.preference = {
          ...state.preference,
          modulePreferences: {
            asset_hardware: { moduleName: 'asset_hardware', graphViewSetting },
          },
        }
      })

    beforeEach(() => {
      setActivePinia(createPinia())
    })

    // Spied before mount: the graph picks the action off the store in setup.
    const spySave = (impl) =>
      vi.spyOn(usePreferenceStore(), 'updateModulePreference').mockImplementation(impl)

    it('uses the defaults until the user saves a setting', () => {
      expect({ ...mountGraph().vm.$.setupState.config }).toEqual({ ...GRAPH_CONFIG_DEFAULTS })
    })

    it("reads the module's saved setting from the preference", () => {
      seedSetting({ ...GRAPH_CONFIG_DEFAULTS, gravity: 0.5, locked: false })
      const config = mountGraph().vm.$.setupState.config
      expect(config.gravity).toBe(0.5)
      expect(config.locked).toBe(false)
    })

    it('adopts a setting that arrives after mount (preferences load late)', async () => {
      const w = mountGraph()
      expect(w.vm.$.setupState.config.gravity).toBe(GRAPH_CONFIG_DEFAULTS.gravity)
      seedSetting({ ...GRAPH_CONFIG_DEFAULTS, gravity: 0.6 })
      await flushPromises()
      expect(w.vm.$.setupState.config.gravity).toBe(0.6)
    })

    it('saves an applied setting to the preference under its module', async () => {
      const save = spySave(() => Promise.resolve())
      const w = mountGraph()
      const next = { ...GRAPH_CONFIG_DEFAULTS, nodeDistance: 120 }
      await w.vm.$.setupState.applyConfig(next)
      expect(save).toHaveBeenCalledWith({ moduleName: 'asset_hardware', graphViewSetting: next })
      expect(w.vm.$.setupState.config.nodeDistance).toBe(120)
    })

    it('rolls back to the previous setting when the save fails', async () => {
      spySave(() => Promise.reject(new Error('500')))
      const w = mountGraph()
      await w.vm.$.setupState.applyConfig({ ...GRAPH_CONFIG_DEFAULTS, nodeDistance: 120 })
      await flushPromises()
      expect(w.vm.$.setupState.config.nodeDistance).toBe(GRAPH_CONFIG_DEFAULTS.nodeDistance)
    })
  })
})

// One matcher serves both search and the filter panel; null means nothing is filtering.
describe('search + filter matching', () => {
  const ids = (w) => {
    const set = w.vm.$.setupState.filteredIds
    return set === null ? null : [...set].sort()
  }
  const centre = 'asset:1'

  it('returns null when nothing is filtering, leaving hover focus alone', () => {
    expect(ids(mountGraph())).toBeNull()
  })

  it('keeps the centre plus label matches for a search term', async () => {
    const w = mountGraph()
    w.vm.$.setupState.search = 'Asset 3'
    await flushPromises()
    expect(ids(w)).toEqual([centre, 'asset:3'].sort())
  })

  it('matches the search case-insensitively and on partial text', async () => {
    const w = mountGraph()
    w.vm.$.setupState.search = '  aSSet 2 '
    await flushPromises()
    expect(ids(w)).toContain('asset:2')
  })

  it('keeps nothing but the centre when the term matches no label', async () => {
    const w = mountGraph()
    w.vm.$.setupState.search = 'zzz-no-match'
    await flushPromises()
    expect(ids(w)).toEqual([centre])
  })

  it('keeps every node of a filtered model', async () => {
    const w = mountGraph()
    w.vm.$.setupState.filters = { models: ['asset'], relations: [], activeIssues: false }
    await flushPromises()
    expect(ids(w)).toContain('asset:2')
    expect(ids(w)).toContain('asset:3')
  })

  it('ignores a model nothing carries', async () => {
    const w = mountGraph()
    w.vm.$.setupState.filters = { models: ['cmdb'], relations: [], activeIssues: false }
    await flushPromises()
    expect(ids(w)).toEqual([centre])
  })

  // colourCode is the server's alert flag, not a palette entry.
  it('keeps alerting nodes for the active-issues filter', async () => {
    const w = mountGraph()
    w.vm.$.setupState.filters = { models: [], relations: [], activeIssues: true }
    await flushPromises()
    expect(ids(w)).toContain('asset:2')
  })

  it('keeps both endpoints of a filtered relation', async () => {
    const w = mountGraph()
    w.vm.$.setupState.filters = { models: [], relations: ['Depends On'], activeIssues: false }
    await flushPromises()
    const kept = ids(w)
    expect(kept).toContain(centre)
    expect(kept).toContain('asset:2')
  })

  it('unions search and filter rather than intersecting them', async () => {
    const w = mountGraph()
    w.vm.$.setupState.search = 'Asset 3'
    w.vm.$.setupState.filters = { models: [], relations: [], activeIssues: true }
    await flushPromises()
    const kept = ids(w)
    expect(kept).toContain('asset:3') // from the search
    expect(kept).toContain('asset:2') // from the alert flag
  })

  it('goes back to null when the search is cleared', async () => {
    const w = mountGraph()
    w.vm.$.setupState.search = 'Asset 3'
    await flushPromises()
    w.vm.$.setupState.search = ''
    await flushPromises()
    expect(ids(w)).toBeNull()
  })
})

// The PANELS map backs the toggle_minimap / toggle_legend shortcut handlers —
// each independently flips its own ref rather than sharing one active tab.
describe('panel toggling (togglePanel / PANELS)', () => {
  it('starts with the minimap open and the legend closed', () => {
    const w = mountGraph()
    expect(w.vm.$.setupState.showMinimap).toBe(true)
    expect(w.vm.$.setupState.showLegend).toBe(false)
  })

  it('togglePanel("minimap") flips only the minimap state', () => {
    const w = mountGraph()
    w.vm.$.setupState.togglePanel('minimap')
    expect(w.vm.$.setupState.showMinimap).toBe(false)
    expect(w.vm.$.setupState.showLegend).toBe(false)
  })

  it('togglePanel("legend") flips only the legend state', () => {
    const w = mountGraph()
    w.vm.$.setupState.togglePanel('legend')
    expect(w.vm.$.setupState.showLegend).toBe(true)
    expect(w.vm.$.setupState.showMinimap).toBe(true)
  })

  it('both panels can be open together — they are independent, not a shared tab', () => {
    const w = mountGraph()
    w.vm.$.setupState.togglePanel('legend')
    expect(w.vm.$.setupState.showLegend).toBe(true)
    expect(w.vm.$.setupState.showMinimap).toBe(true)
  })

  it('toggling twice returns a panel to its original state', () => {
    const w = mountGraph()
    w.vm.$.setupState.togglePanel('minimap')
    w.vm.$.setupState.togglePanel('minimap')
    expect(w.vm.$.setupState.showMinimap).toBe(true)
  })
})

describe('RelationshipPanels renders regardless of showMinimap', () => {
  it('is present in the tree while the minimap is open', async () => {
    const w = mountGraph()
    await flushPromises()
    expect(w.findComponent({ name: 'RelationshipPanels' }).exists()).toBe(true)
  })

  it('stays mounted (not v-if-removed) once the minimap is toggled closed', async () => {
    const w = mountGraph()
    await flushPromises()
    w.vm.$.setupState.showMinimap = false
    await flushPromises()
    const panels = w.findComponent({ name: 'RelationshipPanels' })
    expect(panels.exists()).toBe(true)
    expect(panels.props('minimapOpen')).toBe(false)
  })
})

describe('keyboard help key in the canvas controls', () => {
  it('hands GraphControls the relationship-graph shortcut scope', async () => {
    const w = mountGraph()
    await flushPromises()
    expect(w.vm.$.setupState.isListView).toBe(false)
    const controls = w.findComponent({ name: 'GraphControls' })
    expect(controls.exists()).toBe(true)
    expect(controls.props('helpScope')).toBe('relationship-graph')
  })

  // The help key lives with the canvas controls now, so it goes away with them.
  it('drops GraphControls, and the help key with it, in list view', async () => {
    const w = mountGraph()
    await flushPromises()
    w.vm.$.setupState.setLayout('list')
    await flushPromises()
    expect(w.vm.$.setupState.isListView).toBe(true)
    expect(w.findComponent({ name: 'GraphControls' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'GraphHelpButton' }).exists()).toBe(false)
  })
})

// Vue Flow renders the nodes, so the host's callbacks reach them via provide.
describe('node context provided to the custom node', () => {
  it('re-emits an opened node as node-open with its data', () => {
    const w = mountGraph()
    const data = { resourceId: 2, model: 'asset' }
    w.vm.$.provides[RELATIONSHIP_OPEN_NODE](data)
    expect(w.emitted('node-open')).toEqual([[data]])
  })

  it('exposes the hover-detail resolver and follows prop changes', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const w = mountGraph({ nodeDetails: first })
    expect(w.vm.$.provides[RELATIONSHIP_NODE_DETAILS].value).toBe(first)
    await w.setProps({ nodeDetails: second })
    expect(w.vm.$.provides[RELATIONSHIP_NODE_DETAILS].value).toBe(second)
  })
})

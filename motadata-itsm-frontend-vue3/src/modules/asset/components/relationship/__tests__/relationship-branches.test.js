import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

const ctx = await vi.hoisted(async () => {
  const { reactive } = await import('vue')
  return {
    reactive: reactive({
      tenant: {},
      assetTypes: [],
      ciTypes: [],
      assetStatus: [],
      cmdbStatus: [],
      impacts: [],
      departments: [],
    }),
    levelApi: vi.fn(),
    createApi: vi.fn(),
    downloadApi: vi.fn(),
    getApi: vi.fn(),
    fetchCachedUser: vi.fn(),
    resolve: vi.fn(),
    getModuleRoute: vi.fn(),
    transformSearch: vi.fn(),
    throttle: vi.fn(),
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k), tc: (k) => `tc:${k}` }),
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ resolve: ctx.resolve }) }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: ctx.getModuleRoute }),
}))
vi.mock('@/state/preference/helpers', async () => {
  const { computed } = await import('vue')
  return {
    usePreferenceComputed: () => ({ tenantPrefrences: computed(() => ctx.reactive.tenant) }),
  }
})
vi.mock('@/state/asset-type/helpers', async () => {
  const { computed } = await import('vue')
  return { useAssetTypeComputed: () => ({ assetTypes: computed(() => ctx.reactive.assetTypes) }) }
})
vi.mock('@/state/ci-type/helpers', async () => {
  const { computed } = await import('vue')
  return { useCiTypeComputed: () => ({ ciTypes: computed(() => ctx.reactive.ciTypes) }) }
})
vi.mock('@/state/status/helpers', async () => {
  const { computed } = await import('vue')
  return {
    useStatusComputed: () => ({
      assetStatus: computed(() => ctx.reactive.assetStatus),
      cmdbStatus: computed(() => ctx.reactive.cmdbStatus),
    }),
  }
})
vi.mock('@/state/impact/helpers', async () => {
  const { computed } = await import('vue')
  return { useImpactComputed: () => ({ impacts: computed(() => ctx.reactive.impacts) }) }
})
vi.mock('@/state/department/helpers', async () => {
  const { computed } = await import('vue')
  return {
    useDepartmentComputed: () => ({ departments: computed(() => ctx.reactive.departments) }),
  }
})
vi.mock('@/state/user/helpers', () => ({
  useUserCacheMethods: () => ({ fetchCachedUser: ctx.fetchCachedUser }),
}))
vi.mock('@utils/password', () => ({ getEncryptedPassword: (v) => `enc(${v})` }))
vi.mock('@data/search', () => ({ transformSearchCriteriasForServer: ctx.transformSearch }))
vi.mock('lodash/throttle', () => ({
  default: (fn, wait, opts) => {
    ctx.throttle(wait, opts)
    return fn
  },
}))
vi.mock('../../../asset-api', () => ({
  getApi: ctx.getApi,
  getAssetRelationshipsAsLevelApi: ctx.levelApi,
  createAssetRelationshipBulkApi: ctx.createApi,
  downloadAssetRelationApi: ctx.downloadApi,
}))

vi.mock('@/modules/reports/components/export-button.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      name: 'ExportButton',
      props: ['downloadFn', 'fileName', 'options'],
      render: () => h('div', { class: 'export' }),
    },
  }
})
vi.mock('../add-relationship-form.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      name: 'AddRelationshipForm',
      props: ['createFn', 'resource', 'excludedIdsMap', 'moduleName'],
      emits: ['hide', 'target-type-changed'],
      render: () => h('div', { class: 'add-form' }),
    },
  }
})
vi.mock('../relationship-provider.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      name: 'RelationshipProvider',
      render() {
        return h('div', this.$slots.default?.())
      },
    },
  }
})
vi.mock('../relationship-auto-refresh-provider.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      name: 'AutoRefreshProvider',
      props: ['interval'],
      emits: ['refresh', 'timer-count-change'],
      render() {
        return h('div', this.$slots.default?.())
      },
    },
  }
})
vi.mock('../relationship-list.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      name: 'RelationshipList',
      props: ['source', 'moduleName'],
      emits: ['remove'],
      render: () => h('div', { class: 'rel-list' }),
    },
  }
})
vi.mock('../relationship-graph.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      name: 'RelationshipGraph',
      props: ['moduleName', 'disabled', 'relations', 'source', 'canAddRelation', 'nodeDetails'],
      emits: ['add-relation', 'node-click', 'node-open'],
      render() {
        return h('div', [
          this.$slots['toolbar-lead']?.(),
          this.$slots['toolbar-extra']?.(),
          this.$slots['list-view']?.(),
        ])
      },
    },
  }
})
vi.mock('@components/call-timer.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      name: 'CallTimer',
      props: ['startTime', 'type'],
      render: () => h('i', { class: 'timer' }),
    },
  }
})

import Relationship from '../relationship.vue'

const rel = (model, id, extra = {}) => ({
  id: `rel-${model}-${id}`,
  resourceId: id,
  model,
  name: `${model}${id}`,
  displayName: `D${id}`,
  assetTypeId: 7,
  ...extra,
})
const key = (model, id) => `${model}-${id}`

// Per-node adjacency the fake level API answers from; unknown nodes are reported "missing".
let graph
let sources
const answerFromGraph = (model, ids) => {
  const relationsById = {}
  const sourceDataById = {}
  const missing = []
  ids.forEach((id) => {
    const k = key(model, id)
    if (k in graph) {
      relationsById[id] = graph[k]
      sourceDataById[id] = sources[k] || {}
    } else missing.push(id)
  })
  return Promise.resolve({ relationsById, sourceDataById, missing })
}

const stubs = {
  FlotoContentLoader: {
    name: 'FlotoContentLoader',
    props: ['loading'],
    render() {
      return h('div', this.loading ? this.$slots.waiting?.() : this.$slots.default?.())
    },
  },
  MRow: {
    render() {
      return h('div', this.$slots.default?.())
    },
  },
  MCol: {
    render() {
      return h('div', this.$slots.default?.())
    },
  },
  MTooltip: {
    name: 'MTooltip',
    render() {
      return [this.$slots.trigger?.(), this.$slots.default?.()]
    },
  },
  MButton: {
    name: 'MButton',
    emits: ['click'],
    render() {
      return h('button', { onClick: () => this.$emit('click') }, this.$slots.default?.())
    },
  },
  MIcon: { name: 'MIcon', props: ['name'], render: () => null },
  FlotoUserDrawer: {
    name: 'FlotoUserDrawer',
    props: ['userId'],
    render() {
      return this.$slots.default?.({ open: () => {} })
    },
  },
}

const ROOT = {
  id: 1,
  name: 'Root',
  displayName: 'Root D',
  assetTypeId: 7,
  ciName: 'CiRoot',
  ciDisplayName: 'CiRoot D',
  ciTypeId: 8,
}

const mounted = []
const mountRel = async (props = {}) => {
  const w = mount(Relationship, {
    props: { resource: ROOT, moduleName: 'asset', subModuleName: 'asset_hardware', ...props },
    global: { stubs },
  })
  mounted.push(w)
  await flushPromises()
  return w
}
const graphCmp = (w) => w.findComponent({ name: 'RelationshipGraph' })
const relations = (w) => graphCmp(w).props('relations')
const click = (w, model, resourceId, extra = {}) =>
  graphCmp(w).vm.$emit('node-click', {
    model,
    resourceId,
    label: `L${resourceId}`,
    subLabel: `S${resourceId}`,
    ...extra,
  })
const calls = (model) => ctx.levelApi.mock.calls.filter((c) => c[0] === model).map((c) => c[1])

beforeEach(() => {
  vi.clearAllMocks()
  Object.assign(ctx.reactive, {
    tenant: {},
    assetTypes: [{ id: 7, name: 'Laptop', systemName: 'Hardware (Asset)' }],
    ciTypes: [{ id: 7, name: 'Server' }],
    assetStatus: [],
    cmdbStatus: [],
    impacts: [],
    departments: [],
  })
  graph = { [key('asset_hardware', 1)]: [] }
  sources = {}
  ctx.levelApi.mockImplementation(answerFromGraph)
  ctx.createApi.mockResolvedValue({})
  ctx.downloadApi.mockResolvedValue({ ok: 1 })
  ctx.getApi.mockResolvedValue({})
  ctx.fetchCachedUser.mockResolvedValue({})
  ctx.resolve.mockReturnValue({ href: '/resolved' })
  ctx.getModuleRoute.mockImplementation((...a) => ({ a }))
  ctx.transformSearch.mockImplementation((m, q) => ({ m, q }))
  vi.spyOn(window, 'open').mockImplementation(() => null)
})
afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  vi.restoreAllMocks()
})

describe('relationship load-all mode (flag off)', () => {
  it('crawls wave by wave, batching per model, and nests every level expanded', async () => {
    graph = {
      [key('asset_hardware', 1)]: [
        rel('asset_hardware', 2),
        rel('user', 3),
        rel('asset_hardware', 5),
      ],
      [key('asset_hardware', 2)]: [rel('asset_software', 4)],
      [key('user', 3)]: [],
      [key('asset_hardware', 5)]: [],
      [key('asset_software', 4)]: [],
    }
    sources[key('asset_hardware', 1)] = {
      colourCode: 'red',
      mainNodeId: 1,
      mainNodeModel: 'asset_hardware',
    }
    const w = await mountRel()

    expect(ctx.levelApi.mock.calls[0]).toEqual(['asset_hardware', [1], 'asset'])
    expect(calls('asset_hardware')).toEqual([[1], [2, 5]])
    expect(calls('user')).toEqual([[3]])
    expect(calls('asset_software')).toEqual([[4]])

    const [first] = relations(w)
    expect(first).toMatchObject({
      resourceId: 2,
      expanded: true,
      expandable: false,
      assetTypeName: 'Laptop',
    })
    expect(first.children).toHaveLength(1)
    expect(first.children[0]).toMatchObject({ resourceId: 4, model: 'asset_software' })
    expect(graphCmp(w).props('source')).toMatchObject({
      colourCode: 'red',
      mainNodeId: 1,
      mainNodeModel: 'asset_hardware',
      model: 'asset_hardware',
      expanded: true,
      expandable: false,
      name: 'Root',
    })
    expect(w.find('.add-form').exists()).toBe(false)
  })

  it('does not re-request a relation that points back up the chain', async () => {
    graph = {
      [key('asset_hardware', 1)]: [rel('asset_hardware', 2)],
      [key('asset_hardware', 2)]: [rel('asset_hardware', 1)],
    }
    const w = await mountRel()
    expect(calls('asset_hardware')).toEqual([[1], [2]])
    const child = relations(w)[0]
    expect(child.children[0]).toMatchObject({ resourceId: 1, expanded: true })
    expect(child.children[0].children).toBeUndefined()
  })

  it('stops at the node cap, keeping what was found, and warns', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    graph = {
      [key('asset_hardware', 1)]: Array.from({ length: 600 }, (_, i) => rel('department', 100 + i)),
    }
    const w = await mountRel()
    expect(calls('department').flat()).toHaveLength(499)
    expect(calls('department')).toHaveLength(10)
    expect(relations(w)).toHaveLength(600)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('graph crawl stopped at 500 nodes'))
  })

  it('stops at the depth cap and warns', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    ctx.levelApi.mockImplementation((model, ids) => {
      const id = ids[0]
      graph[key(model, id)] = [rel('asset_hardware', id + 1)]
      return answerFromGraph(model, ids)
    })
    await mountRel()
    expect(ctx.levelApi).toHaveBeenCalledTimes(15)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('depth 15'))
  })

  it('a failing API leaves an empty graph, stops the loader and does not throw', async () => {
    ctx.levelApi.mockRejectedValue(new Error('boom'))
    const w = await mountRel()
    expect(relations(w)).toEqual([])
    expect(w.findComponent({ name: 'FlotoContentLoader' }).props('loading')).toBe(false)
  })

  it('treats ids the server skipped as failed, not as relation-less leaves', async () => {
    graph = { [key('asset_hardware', 1)]: [rel('asset_hardware', 2)] }
    const w = await mountRel()
    expect(relations(w)[0]).toMatchObject({ resourceId: 2, expanded: false })
  })

  it('clicking a node only selects it and never fetches', async () => {
    graph = {
      [key('asset_hardware', 1)]: [rel('asset_hardware', 2)],
      [key('asset_hardware', 2)]: [],
    }
    const w = await mountRel()
    ctx.levelApi.mockClear()
    click(w, 'asset_hardware', 2)
    await flushPromises()
    expect(ctx.levelApi).not.toHaveBeenCalled()
    expect(relations(w)[0].expanded).toBe(true)
  })

  it('shows the loader skeleton until the first level has landed', async () => {
    let release
    ctx.levelApi.mockImplementation(
      (...a) => new Promise((r) => (release = () => r(answerFromGraph(...a))))
    )
    const w = mount(Relationship, {
      props: { resource: ROOT, moduleName: 'asset', subModuleName: 'asset_hardware' },
      global: { stubs },
    })
    mounted.push(w)
    await flushPromises()
    expect(w.findComponent({ name: 'FlotoContentLoader' }).props('loading')).toBe(true)
    expect(w.findComponent({ name: 'RelationshipGraph' }).exists()).toBe(false)
    release()
    await flushPromises()
    expect(w.findComponent({ name: 'FlotoContentLoader' }).props('loading')).toBe(false)
    expect(w.findComponent({ name: 'RelationshipGraph' }).exists()).toBe(true)
  })

  it('shows an inline spinner while the crawl is still running', async () => {
    let release
    graph = {
      [key('asset_hardware', 1)]: [rel('asset_hardware', 2)],
      [key('asset_hardware', 2)]: [],
    }
    ctx.levelApi.mockImplementation((...a) =>
      a[1][0] === 2
        ? new Promise((r) => (release = () => r(answerFromGraph(...a))))
        : answerFromGraph(...a)
    )
    const w = await mountRel()
    expect(w.text()).toContain('loading...')
    release()
    await flushPromises()
    expect(w.text()).not.toContain('loading...')
  })
})

describe('relationship load-one-level mode (flag on)', () => {
  it.each([
    ['plain boolean', true],
    ['wrapped preference', { value: true }],
  ])('flag as %s fetches only the root on mount', async (_n, flag) => {
    ctx.reactive.tenant = { onlyImmediateAssetRelation: flag }
    graph = { [key('asset_hardware', 1)]: [rel('asset_hardware', 2)] }
    const w = await mountRel()
    expect(ctx.levelApi).toHaveBeenCalledTimes(1)
    expect(relations(w)[0]).toMatchObject({ resourceId: 2, expanded: false, expandable: true })
  })

  it.each([
    [{ onlyImmediateAssetRelation: false }],
    [{ onlyImmediateAssetRelation: { value: false } }],
    [{}],
  ])('flag %j keeps load-all behaviour', async (tenant) => {
    ctx.reactive.tenant = tenant
    graph = {
      [key('asset_hardware', 1)]: [rel('asset_hardware', 2)],
      [key('asset_hardware', 2)]: [],
    }
    await mountRel()
    expect(ctx.levelApi).toHaveBeenCalledTimes(2)
  })

  describe('expanding and collapsing', () => {
    let w
    beforeEach(async () => {
      ctx.reactive.tenant = { onlyImmediateAssetRelation: true }
      graph = {
        [key('asset_hardware', 1)]: [rel('asset_hardware', 2), rel('asset_hardware', 3)],
        [key('asset_hardware', 2)]: [rel('asset_hardware', 4), rel('asset_hardware', 1)],
        [key('asset_hardware', 3)]: [],
      }
      w = await mountRel()
      ctx.levelApi.mockClear()
    })

    it('first click fetches and expands; second collapses; third re-expands without a request', async () => {
      click(w, 'asset_hardware', 2)
      await flushPromises()
      expect(ctx.levelApi).toHaveBeenCalledTimes(1)
      expect(relations(w)[0].expanded).toBe(true)
      expect(relations(w)[0].children.map((c) => c.resourceId)).toEqual([4, 1])

      click(w, 'asset_hardware', 2)
      await flushPromises()
      expect(relations(w)[0].expanded).toBe(false)
      expect(relations(w)[0].children).toBeUndefined()

      click(w, 'asset_hardware', 2)
      await flushPromises()
      expect(ctx.levelApi).toHaveBeenCalledTimes(1)
      expect(relations(w)[0].expanded).toBe(true)
    })

    it('a relation pointing at an ancestor is not offered for expansion', async () => {
      click(w, 'asset_hardware', 2)
      await flushPromises()
      const [unknown, back] = relations(w)[0].children
      expect(unknown.expandable).toBe(true)
      expect(back.expandable).toBe(false)
    })

    it('a node with no relations becomes a leaf and is never expanded', async () => {
      click(w, 'asset_hardware', 3)
      await flushPromises()
      expect(relations(w)[1]).toMatchObject({ expanded: false, expandable: false })
      click(w, 'asset_hardware', 3)
      await flushPromises()
      expect(ctx.levelApi).toHaveBeenCalledTimes(1)
      expect(relations(w)[1].expanded).toBe(false)
    })

    it('clicking the root never collapses it or fetches', async () => {
      click(w, 'asset_hardware', 1)
      await flushPromises()
      expect(ctx.levelApi).not.toHaveBeenCalled()
    })

    it('a node the server did not answer for stays expandable and is retried on the next click', async () => {
      graph[key('asset_hardware', 2)] = undefined
      delete graph[key('asset_hardware', 2)]
      click(w, 'asset_hardware', 2)
      await flushPromises()
      expect(relations(w)[0]).toMatchObject({ expanded: false, expandable: true })
      graph[key('asset_hardware', 2)] = [rel('asset_hardware', 4)]
      click(w, 'asset_hardware', 2)
      await flushPromises()
      expect(ctx.levelApi).toHaveBeenCalledTimes(2)
      expect(relations(w)[0].expanded).toBe(true)
    })

    it('a request failure also stays retryable', async () => {
      ctx.levelApi.mockRejectedValueOnce(new Error('x'))
      click(w, 'asset_hardware', 2)
      await flushPromises()
      expect(relations(w)[0]).toMatchObject({ expanded: false, expandable: true })
      click(w, 'asset_hardware', 2)
      await flushPromises()
      expect(relations(w)[0].expanded).toBe(true)
    })

    it('de-duplicates clicks while a request for that node is in flight', async () => {
      let release
      ctx.levelApi.mockImplementation(
        (...a) => new Promise((r) => (release = () => r(answerFromGraph(...a))))
      )
      click(w, 'asset_hardware', 2)
      click(w, 'asset_hardware', 2)
      await flushPromises()
      expect(ctx.levelApi).toHaveBeenCalledTimes(1)
      release()
      await flushPromises()
      expect(relations(w)[0].expanded).toBe(true)
    })

    it('only flags a node as loading after the spinner delay', async () => {
      vi.useFakeTimers()
      try {
        let release
        ctx.levelApi.mockImplementation(
          (...a) => new Promise((r) => (release = () => r(answerFromGraph(...a))))
        )
        click(w, 'asset_hardware', 2)
        await vi.advanceTimersByTimeAsync(249)
        expect(relations(w)[0].loading).toBe(false)
        await vi.advanceTimersByTimeAsync(2)
        expect(relations(w)[0].loading).toBe(true)
        release()
        await vi.advanceTimersByTimeAsync(0)
        expect(relations(w)[0].loading).toBe(false)
      } finally {
        vi.useRealTimers()
      }
    })

    it('flipping the tenant flag resets the graph and reloads in the other mode', async () => {
      click(w, 'asset_hardware', 2)
      await flushPromises()
      ctx.levelApi.mockClear()
      ctx.reactive.tenant = { onlyImmediateAssetRelation: false }
      await flushPromises()
      expect(calls('asset_hardware')[0]).toEqual([1])
      expect(relations(w)[0]).toMatchObject({ resourceId: 2, expanded: true })
    })
  })
})

describe('relationship selection, toolbar and navigation', () => {
  let w
  beforeEach(async () => {
    graph = {
      [key('asset_hardware', 1)]: [
        rel('asset_hardware', 2, { name: 'Server A', displayName: 'Server A D', assetTypeId: 9 }),
        rel('user', 3),
        rel('department', 4),
        rel('cmdb', 5),
      ],
      [key('asset_hardware', 2)]: [],
      [key('user', 3)]: [],
      [key('department', 4)]: [],
      [key('cmdb', 5)]: [],
    }
    w = await mountRel()
  })

  it('the opened asset itself offers no "view" action and can take new relations', () => {
    expect(w.findAllComponents({ name: 'MTooltip' })).toHaveLength(0)
    expect(graphCmp(w).props('canAddRelation')).toBe(true)
  })

  it.each([
    ['asset_hardware', 2, 'view_name'],
    ['cmdb', 5, 'view_name'],
  ])('selecting %s node %i shows a view-in-new-tab action', async (model, id) => {
    click(w, model, id)
    await flushPromises()
    expect(w.findAllComponents({ name: 'MTooltip' })).toHaveLength(1)
    expect(w.findComponent({ name: 'FlotoUserDrawer' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'MIcon' }).props('name')).toBe('external-link')
  })

  it('selecting a user shows the user drawer action instead', async () => {
    click(w, 'user', 3)
    await flushPromises()
    expect(w.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(3)
    expect(w.findAllComponents({ name: 'MIcon' }).map((i) => i.props('name'))).toEqual(['user'])
  })

  it('a department can be selected but has nothing to view or add to', async () => {
    click(w, 'department', 4)
    await flushPromises()
    expect(w.findAllComponents({ name: 'MTooltip' })).toHaveLength(0)
    expect(graphCmp(w).props('canAddRelation')).toBe(false)
  })

  it('selection takes names from the relation record, falling back to the graph labels', async () => {
    click(w, 'asset_hardware', 2)
    w.findComponent({ name: 'MButton' })
    graphCmp(w).vm.$emit('add-relation')
    await flushPromises()
    expect(w.findComponent({ name: 'AddRelationshipForm' }).props('resource')).toMatchObject({
      resourceId: 2,
      model: 'asset_hardware',
      name: 'Server A',
      displayName: 'Server A D',
      assetTypeId: 9,
    })
    graphCmp(w).vm.$emit('node-click', {
      model: 'asset_hardware',
      resourceId: 99,
      label: 'Lbl',
      subLabel: 'Sub',
    })
    await flushPromises()
    expect(w.findComponent({ name: 'AddRelationshipForm' }).props('resource')).toMatchObject({
      name: 'Sub',
      displayName: 'Lbl',
    })
  })

  it('canAddRelation is off when the tab is disabled', async () => {
    const d = await mountRel({ disabled: true })
    expect(graphCmp(d).props('canAddRelation')).toBe(false)
  })

  it.each([
    ['asset_hardware', 'asset', 'view', { params: { id: 2, assetType: 'asset_hardware' } }],
    ['asset_software', 'asset', 'view', { params: { id: 2, assetType: 'asset_software' } }],
    ['asset_non_it', 'asset', 'view', { params: { id: 2, assetType: 'asset_non_it' } }],
    ['asset_consumable', 'asset', 'view', { params: { id: 2, assetType: 'asset_consumable' } }],
    ['cmdb', 'cmdb', 'view', { params: { id: 2, ciType: 'cmdb' } }],
  ])('opening a %s node resolves the %s %s route in a new tab', (model, mod, view, opts) => {
    graphCmp(w).vm.$emit('node-open', { model, resourceId: 2 })
    expect(ctx.getModuleRoute).toHaveBeenCalledWith(mod, view, opts)
    expect(ctx.resolve).toHaveBeenCalledTimes(1)
    expect(window.open).toHaveBeenCalledWith('/resolved', '_blank')
  })

  it.each(['user', 'department', 'user_group'])('opening a %s node does nothing', (model) => {
    graphCmp(w).vm.$emit('node-open', { model, resourceId: 2 })
    expect(window.open).not.toHaveBeenCalled()
  })

  it('the view button opens the selected node', async () => {
    click(w, 'asset_hardware', 2)
    await flushPromises()
    w.findComponent({ name: 'MButton' }).vm.$emit('click')
    expect(window.open).toHaveBeenCalledWith('/resolved', '_blank')
    expect(ctx.getModuleRoute).toHaveBeenCalledWith('asset', 'view', {
      params: { id: 2, assetType: 'asset_hardware' },
    })
  })
})

describe('relationship add form', () => {
  it('excludes what the selected node is already related to, and rebuilds when selection changes', async () => {
    graph = {
      [key('asset_hardware', 1)]: [rel('asset_hardware', 2), rel('user', 3)],
      [key('asset_hardware', 2)]: [rel('asset_software', 8)],
    }
    ctx.reactive.tenant = { onlyImmediateAssetRelation: true }
    const w = await mountRel()
    graphCmp(w).vm.$emit('add-relation')
    await flushPromises()
    expect(w.findComponent({ name: 'AddRelationshipForm' }).props('excludedIdsMap')).toMatchObject({
      asset_hardware: [2],
      user: [3],
      asset_software: [],
    })

    click(w, 'asset_hardware', 2)
    await flushPromises()
    expect(w.findComponent({ name: 'AddRelationshipForm' }).props('excludedIdsMap')).toMatchObject({
      asset_hardware: [],
      user: [],
      asset_software: [8],
    })
  })

  it('closes on hide', async () => {
    const w = await mountRel()
    graphCmp(w).vm.$emit('add-relation')
    await flushPromises()
    w.findComponent({ name: 'AddRelationshipForm' }).vm.$emit('hide')
    await flushPromises()
    expect(w.findComponent({ name: 'AddRelationshipForm' }).exists()).toBe(false)
  })

  it.each([
    ['asset_hardware', true],
    ['cmdb', false],
    ['user', false],
    ['department', false],
  ])('target type %s excludes the selected node itself: %s', async (target, excluded) => {
    const w = await mountRel()
    graphCmp(w).vm.$emit('add-relation')
    await flushPromises()
    w.findComponent({ name: 'AddRelationshipForm' }).vm.$emit('target-type-changed', target)
    await flushPromises()
    const map = w.findComponent({ name: 'AddRelationshipForm' }).props('excludedIdsMap')
    expect((map[target] || []).includes(1)).toBe(excluded)
  })

  it('creating a relation posts from the selected node, then re-reads that level', async () => {
    graph = { [key('asset_hardware', 1)]: [] }
    const w = await mountRel()
    graphCmp(w).vm.$emit('add-relation')
    await flushPromises()
    ctx.levelApi.mockClear()
    graph[key('asset_hardware', 1)] = [rel('asset_hardware', 2)]
    graph[key('asset_hardware', 2)] = []
    const p = w.findComponent({ name: 'AddRelationshipForm' }).props('createFn')({
      destinationId: [2],
      destinationModel: 'asset_hardware',
    })
    await expect(p).resolves.toEqual({})
    await flushPromises()
    expect(ctx.createApi).toHaveBeenCalledWith(
      {
        destinationId: [2],
        destinationModel: 'asset_hardware',
        sourceId: 1,
        sourceModel: 'asset_hardware',
      },
      'asset'
    )
    expect(calls('asset_hardware')[0]).toEqual([1])
    expect(relations(w).map((r) => r.resourceId)).toEqual([2])
  })

  it('in one-level mode a created relation refreshes only that level', async () => {
    ctx.reactive.tenant = { onlyImmediateAssetRelation: true }
    const w = await mountRel()
    ctx.levelApi.mockClear()
    graph[key('asset_hardware', 1)] = [rel('asset_hardware', 2)]
    graphCmp(w).vm.$emit('add-relation')
    await flushPromises()
    await w.findComponent({ name: 'AddRelationshipForm' }).props('createFn')({ destinationId: [2] })
    await flushPromises()
    expect(ctx.levelApi).toHaveBeenCalledTimes(1)
    expect(relations(w)).toHaveLength(1)
  })

  it('removing a relation from the list refreshes the opened asset level', async () => {
    const w = await mountRel()
    ctx.levelApi.mockClear()
    graph[key('asset_hardware', 1)] = [rel('asset_hardware', 2)]
    graph[key('asset_hardware', 2)] = []
    const list = w.findComponent({ name: 'RelationshipList' })
    expect(list.props('source')).toMatchObject({
      resourceId: 1,
      model: 'asset_hardware',
      name: 'Root',
      displayName: 'Root D',
      assetTypeId: 7,
    })
    list.vm.$emit('remove')
    await flushPromises()
    expect(relations(w)).toHaveLength(1)
  })

  it('CMDB records are described by their CI fields', async () => {
    graph = { [key('cmdb', 1)]: [] }
    const w = await mountRel({ moduleName: 'cmdb', subModuleName: 'cmdb' })
    expect(w.findComponent({ name: 'RelationshipList' }).props('source')).toMatchObject({
      name: 'CiRoot',
      displayName: 'CiRoot D',
      assetTypeId: 8,
    })
    expect(ctx.levelApi.mock.calls[0]).toEqual(['cmdb', [1], 'cmdb'])
  })
})

describe('relationship icon', () => {
  it.each([
    ['named type', [{ id: 7, systemName: 'Hardware (Asset)-X' }], 'hardwareassetxIcon'],
    [
      'type with icon source',
      [{ id: 7, systemName: 'Hardware', iconSrc: '/img/icon.svg' }],
      '/img/icon.svg',
    ],
    ['unknown type', [], 'otherIcon'],
  ])('asset %s -> %s', async (_n, types, expected) => {
    ctx.reactive.assetTypes = types
    const w = await mountRel()
    expect(graphCmp(w).props('source').assetIconName).toBe(expected)
  })

  it('CMDB reads the CI type list by ciTypeId', async () => {
    ctx.reactive.ciTypes = [{ id: 8, systemName: 'Server Box' }]
    graph = { [key('cmdb', 1)]: [] }
    const w = await mountRel({
      moduleName: 'cmdb',
      subModuleName: 'cmdb',
      resource: { ...ROOT, ciTypeId: 8 },
    })
    expect(graphCmp(w).props('source').assetIconName).toBe('serverboxIcon')
  })
})

describe('relationship download', () => {
  const download = (w, data) => w.findComponent({ name: 'ExportButton' }).props('downloadFn')(data)

  it('is offered only when relations exist', async () => {
    expect((await mountRel()).findComponent({ name: 'ExportButton' }).exists()).toBe(false)
    graph[key('asset_hardware', 1)] = [rel('asset_hardware', 2)]
    graph[key('asset_hardware', 2)] = []
    expect((await mountRel()).findComponent({ name: 'ExportButton' }).exists()).toBe(true)
  })

  describe('payload', () => {
    let w
    beforeEach(async () => {
      graph[key('asset_hardware', 1)] = [rel('asset_hardware', 2)]
      graph[key('asset_hardware', 2)] = []
    })

    it('exports the opened asset by id and encrypts a protected password only when enabled', async () => {
      w = await mountRel()
      const res = await download(w, { exportFormat: 'pdf', enabled: true, protectedPassword: 'pw' })
      expect(res).toEqual({ ok: 1 })
      const [model, body] = ctx.downloadApi.mock.calls[0]
      expect(model).toBe('asset_hardware')
      expect(body).toMatchObject({
        model: 'asset_hardware',
        exportFormat: 'pdf',
        enabled: true,
        attachmentPassword: 'enc(pw)',
        columns: [],
        type: 'ExportGridDataRest',
      })
      expect(ctx.transformSearch.mock.calls[0][1]).toEqual([
        { operator: { value: 'in' }, paramName: 'id', value: [1], valueType: 'long' },
      ])
    })

    it.each([[{ enabled: false, protectedPassword: 'pw' }], [{ enabled: true }]])(
      'no password is sent for %j',
      async (data) => {
        w = await mountRel()
        await download(w, { exportFormat: 'csv', ...data })
        expect(ctx.downloadApi.mock.calls[0][1].attachmentPassword).toBe('')
      }
    )

    it('an archived asset also qualifies on the removed flag', async () => {
      w = await mountRel({ resource: { ...ROOT, archived: true } })
      await download(w, { exportFormat: 'csv' })
      expect(ctx.transformSearch.mock.calls[0][1].map((q) => q.paramName)).toEqual([
        'id',
        'removed',
        'removed',
      ])
    })

    it('a failed download resolves with the error instead of throwing', async () => {
      const err = new Error('fail')
      ctx.downloadApi.mockRejectedValue(err)
      w = await mountRel()
      await expect(download(w, { exportFormat: 'csv' })).resolves.toBe(err)
    })
  })
})

describe('relationship auto refresh', () => {
  it.each([
    [{ assetRelationshipAutoRefreshInterval: { value: 30 } }, 30],
    [{ assetRelationshipAutoRefreshInterval: {} }, 0],
    [{}, 0],
  ])('tenant %j gives interval %i', async (tenant, interval) => {
    ctx.reactive.tenant = tenant
    const w = await mountRel()
    expect(w.findComponent({ name: 'AutoRefreshProvider' }).props('interval')).toBe(interval)
  })

  it('throttles refreshes to one per second, leading edge only', async () => {
    await mountRel()
    expect(ctx.throttle).toHaveBeenCalledWith(1000, { leading: true, trailing: false })
  })

  it('shows the countdown only while the provider reports a timer', async () => {
    const w = await mountRel()
    expect(w.find('.timer').exists()).toBe(false)
    w.findComponent({ name: 'AutoRefreshProvider' }).vm.$emit('timer-count-change', 20)
    await flushPromises()
    expect(w.find('.timer').exists()).toBe(true)
    expect(w.findComponent({ name: 'CallTimer' }).props()).toMatchObject({
      startTime: 20,
      type: 'decrement',
    })
    expect(w.text()).toContain('tc:auto_refresh_timer')
  })

  it('load-all refresh re-crawls the tree', async () => {
    graph[key('asset_hardware', 1)] = [rel('asset_hardware', 2)]
    graph[key('asset_hardware', 2)] = []
    const w = await mountRel()
    ctx.levelApi.mockClear()
    graph[key('asset_hardware', 2)] = [rel('asset_hardware', 6)]
    graph[key('asset_hardware', 6)] = []
    w.findComponent({ name: 'AutoRefreshProvider' }).vm.$emit('refresh')
    await flushPromises()
    expect(calls('asset_hardware').flat()).toEqual([1, 2, 6])
    expect(relations(w)[0].children).toHaveLength(1)
  })

  it('one-level refresh re-reads the root and every open branch in batched requests, not collapsed ones', async () => {
    ctx.reactive.tenant = { onlyImmediateAssetRelation: true }
    graph = {
      [key('asset_hardware', 1)]: [
        rel('asset_hardware', 2),
        rel('asset_hardware', 3),
        rel('user', 9),
      ],
      [key('asset_hardware', 2)]: [rel('asset_hardware', 4)],
      [key('asset_hardware', 3)]: [rel('asset_hardware', 5)],
      [key('user', 9)]: [rel('asset_hardware', 6)],
      [key('asset_hardware', 4)]: [],
    }
    const w = await mountRel()
    click(w, 'asset_hardware', 2)
    click(w, 'asset_hardware', 3)
    click(w, 'user', 9)
    await flushPromises()
    click(w, 'asset_hardware', 3)
    await flushPromises()
    ctx.levelApi.mockClear()

    graph[key('asset_hardware', 1)] = [
      rel('asset_hardware', 2),
      rel('asset_hardware', 3),
      rel('user', 9),
      rel('asset_hardware', 7),
    ]
    w.findComponent({ name: 'AutoRefreshProvider' }).vm.$emit('refresh')
    await flushPromises()
    expect(calls('asset_hardware')).toEqual([[1, 2]])
    expect(calls('user')).toEqual([[9]])
    expect(relations(w)).toHaveLength(4)
  })
})

describe('relationship hover details', () => {
  const details = (w, node) => graphCmp(w).props('nodeDetails')(node)

  it.each(['department', 'user_group', 'technician'])('%s has no detail record', async (model) => {
    const w = await mountRel()
    await expect(details(w, { model, resourceId: 1 })).resolves.toEqual([])
    expect(ctx.getApi).not.toHaveBeenCalled()
    expect(ctx.fetchCachedUser).not.toHaveBeenCalled()
  })

  it('hardware shows status, manager and impact', async () => {
    ctx.reactive.assetStatus = [{ key: 3, text: 'In use', color: 'green' }]
    ctx.reactive.impacts = [{ id: 5, name: 'High', color: 'red' }]
    ctx.getApi.mockResolvedValue({ statusId: 3, impactId: 5, managedById: 12 })
    const w = await mountRel()
    const rows = await details(w, { model: 'asset_hardware', resourceId: 2 })
    expect(ctx.getApi).toHaveBeenCalledWith('asset_hardware', 2, {}, false)
    expect(rows).toEqual([
      { key: 'status', label: 'status', value: 'In use', color: 'green' },
      { key: 'managed_by', label: 'tc:managed_by', userId: 12 },
      { key: 'impact', label: 'impact', value: 'High', color: 'red' },
    ])
  })

  it('unknown status/impact are skipped and an unmanaged asset reads "unassigned"', async () => {
    ctx.getApi.mockResolvedValue({ statusId: 99, impactId: 99 })
    const w = await mountRel()
    const rows = await details(w, { model: 'asset_hardware', resourceId: 2 })
    expect(rows).toEqual([{ key: 'managed_by', label: 'tc:managed_by', value: 'unassigned' }])
  })

  it.each([
    [{ version: '2.1' }, [{ key: 'version', label: 'version', value: '2.1' }]],
    [{}, []],
  ])('software %j', async (record, rows) => {
    ctx.getApi.mockResolvedValue(record)
    const w = await mountRel()
    expect(await details(w, { model: 'asset_software', resourceId: 2 })).toEqual(rows)
  })

  it('non-it assets show only status', async () => {
    ctx.reactive.assetStatus = [{ key: 1, text: 'S', color: 'c' }]
    ctx.getApi.mockResolvedValue({ statusId: 1 })
    const w = await mountRel()
    expect(await details(w, { model: 'asset_non_it', resourceId: 2 })).toEqual([
      { key: 'status', label: 'status', value: 'S', color: 'c' },
    ])
  })

  it('CIs use the CI status list, show IP only when present and always the manager', async () => {
    ctx.reactive.cmdbStatus = [{ key: 4, text: 'CI up', color: 'g' }]
    ctx.getApi.mockResolvedValue({ ciStatusId: 4, ipAddress: '10.0.0.1', managedById: 3 })
    const w = await mountRel()
    expect(await details(w, { model: 'cmdb', resourceId: 2 })).toEqual([
      { key: 'status', label: 'status', value: 'CI up', color: 'g' },
      { key: 'ip', label: 'ip_address', value: '10.0.0.1' },
      { key: 'managed_by', label: 'tc:managed_by', userId: 3 },
    ])
    ctx.getApi.mockResolvedValue({})
    const rows = await details(w, { model: 'cmdb', resourceId: 3 })
    expect(rows.map((r) => r.key)).toEqual(['managed_by'])
  })

  it.each([
    [{ blocked: true, departmentId: 1, vip: true }, ['tc:blocked', 'Eng', 'tc:yes']],
    [{ blocked: false, departmentId: 99 }, ['active', undefined, 'tc:no']],
  ])('user %j', async (user, [status, dept, vip]) => {
    ctx.reactive.departments = [{ id: 1, name: 'Eng' }]
    ctx.fetchCachedUser.mockResolvedValue(user)
    const w = await mountRel()
    const rows = await details(w, { model: 'user', resourceId: 6 })
    expect(ctx.fetchCachedUser).toHaveBeenCalledWith(6)
    expect(rows.find((r) => r.key === 'status').value).toBe(status)
    expect(rows.find((r) => r.key === 'department')?.value).toBe(dept)
    expect(rows.find((r) => r.key === 'vip').value).toBe(vip)
  })

  it('caches per node, drops failed lookups, and clears on refresh', async () => {
    ctx.getApi.mockResolvedValue({ version: '1' })
    const w = await mountRel()
    const node = { model: 'asset_software', resourceId: 2 }
    await details(w, node)
    await details(w, node)
    expect(ctx.getApi).toHaveBeenCalledTimes(1)

    ctx.getApi.mockRejectedValueOnce(new Error('x'))
    const other = { model: 'asset_software', resourceId: 3 }
    expect(await details(w, other)).toEqual([])
    await details(w, other)
    expect(ctx.getApi).toHaveBeenCalledTimes(3)

    w.findComponent({ name: 'AutoRefreshProvider' }).vm.$emit('refresh')
    await flushPromises()
    await details(w, node)
    expect(ctx.getApi).toHaveBeenCalledTimes(4)
  })
})

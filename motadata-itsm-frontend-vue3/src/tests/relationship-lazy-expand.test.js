import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest'
import { ref, computed, defineComponent, watch, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'

// ---------------------------------------------------------------------------
// API under test. Every level call is recorded so we can assert exactly how
// many requests an expand/collapse costs.
// ---------------------------------------------------------------------------
const levelCalls = []
const treeCalls = []
// ids queued here reject once, to simulate the server failing on a big level
const failOnce = new Set()
// mirrors the tenant preference `onlyImmediateAssetRelation`
const onlyImmediate = ref(false)
// 'wrapped' = came from the preferences[] array as { value }, 'plain' = a
// top-level boolean on the response. Both shapes must work.
const flagShape = ref('wrapped')
// ids the mock server simply omits from its keyed response
const unansweredIds = ref(new Set())

const RELATIONS_BY_ID = {
  // root (asset 1) -> B(2), C(3)
  1: [
    {
      id: 11,
      resourceId: 2,
      model: 'asset_hardware',
      name: 'B',
      relation: 'connected to',
    },
    {
      id: 12,
      resourceId: 3,
      model: 'asset_hardware',
      name: 'C',
      relation: 'connected to',
    },
  ],
  // B(2) -> D(4)
  2: [
    {
      id: 21,
      resourceId: 4,
      model: 'asset_hardware',
      name: 'D',
      relation: 'depends on',
    },
  ],
  // C(3) is a leaf
  3: [],
}

vi.mock('@/modules/asset/asset-api', () => ({
  // one POST, many ids
  getAssetRelationshipsAsLevelApi: vi.fn((model, ids, moduleName) => {
    const idList = Array.isArray(ids) ? ids : [ids]
    levelCalls.push({ model, ids: idList, moduleName })
    if (idList.some((id) => failOnce.has(id))) {
      idList.forEach((id) => failOnce.delete(id))
      return Promise.reject(new Error('payload too large'))
    }
    // mirrors the real contract: a map keyed by requested id, already
    // attributed by the server
    const relationsById = {}
    const sourceDataById = {}
    const missing = []
    idList.forEach((id) => {
      if (unansweredIds.value.has(id)) {
        missing.push(id)
        return
      }
      relationsById[id] = (RELATIONS_BY_ID[id] || []).map((r) => ({ ...r }))
      sourceDataById[id] = { colourCode: null, mainNodeId: id }
    })
    return Promise.resolve({ relationsById, sourceDataById, missing })
  }),
  // legacy whole-tree call: root's relations with the next level nested inside
  getAssetRelationshipsAsTreeApi: vi.fn((model, id, moduleName) => {
    treeCalls.push({ model, id, moduleName })
    return Promise.resolve({
      relationData: (RELATIONS_BY_ID[id] || []).map((r) => ({
        ...r,
        children: (RELATIONS_BY_ID[r.resourceId] || []).map((c) => ({ ...c })),
      })),
      sourceData: { colourCode: null },
    })
  }),
  getApi: vi.fn(() => Promise.resolve({})),
  createAssetRelationshipBulkApi: vi.fn(() => Promise.resolve({})),
  downloadAssetRelationApi: vi.fn(() => Promise.resolve({})),
}))

// ---------------------------------------------------------------------------
// The graph stub records every distinct `relations` value it is handed. The
// real component answers each change with destroyChart() + makeGraph(), so this
// counter is a direct measure of how many full graph rebuilds an action costs.
// ---------------------------------------------------------------------------
const relationsSeen = []

const RelationshipGraphStub = defineComponent({
  name: 'RelationshipGraph',
  props: {
    fullscreen: { type: Boolean, default: false },
    relations: { type: Array, default: () => [] },
    source: { type: Object, required: true },
    moduleName: { type: String, default: undefined },
    canAddRelation: { type: Boolean, default: false },
  },
  emits: ['open', 'node-click', 'add-relation'],
  // The graph owns the toolbar now, so the host's node actions (view node, view
  // relationships) arrive as slots — render them or they never mount.
  setup(props, { slots }) {
    relationsSeen.push(props.relations)
    watch(
      () => props.relations,
      (value) => relationsSeen.push(value)
    )
    return () =>
      h('div', { class: 'graph-stub' }, [slots['toolbar-lead']?.(), slots['toolbar-extra']?.()])
  },
})

const passthrough = (name) =>
  defineComponent({
    name,
    setup:
      (p, { slots }) =>
      () =>
        h('div', slots.default?.()),
  })

vi.mock('@/modules/asset/components/relationship/relationship-graph.vue', () => ({
  default: RelationshipGraphStub,
}))
vi.mock('@/modules/asset/components/relationship/relationship-provider.vue', () => ({
  default: passthrough('RelationshipProvider'),
}))
vi.mock('@/modules/asset/components/relationship/relationship-auto-refresh-provider.vue', () => ({
  default: passthrough('AutoRefreshProvider'),
}))
vi.mock('@/modules/asset/components/relationship/add-relationship-form.vue', () => ({
  default: passthrough('AddRelationshipForm'),
}))
vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: passthrough('ExportButton'),
}))
vi.mock('@components/call-timer.vue', () => ({
  default: passthrough('CallTimer'),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: computed(() => ({
      onlyImmediateAssetRelation:
        flagShape.value === 'plain' ? onlyImmediate.value : { value: onlyImmediate.value },
    })),
  }),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({ assetTypes: ref([]) }),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({ ciTypes: ref([]) }),
}))
// Real stores only feed hover-card labels here; mocking them keeps the cold import light.
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({ assetStatus: ref([]), cmdbStatus: ref([]) }),
}))
vi.mock('@/state/impact/helpers', () => ({
  useImpactComputed: () => ({ impacts: ref([]) }),
}))
vi.mock('@/state/department/helpers', () => ({
  useDepartmentComputed: () => ({ departments: ref([]) }),
}))
vi.mock('@/state/user/helpers', () => ({
  useUserCacheMethods: () => ({ fetchCachedUser: vi.fn(() => Promise.resolve({})) }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: () => ({}) }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ resolve: () => ({ href: '' }) }),
}))
vi.mock('@utils/password', () => ({ getEncryptedPassword: () => '' }))
vi.mock('@data/search', () => ({ transformSearchCriteriasForServer: () => [] }))
vi.mock('@src/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: () => 'asset',
}))

// Records every instantiation so we can tell a remount from a re-render: the
// drawer is keyed on the selected user, and reusing it across users would keep
// the previous user's loaded state on screen.
const drawerMounts = []

const UserDrawerStub = defineComponent({
  name: 'FlotoUserDrawer',
  props: { userId: { type: [Number, String], default: null } },
  setup(props, { slots }) {
    drawerMounts.push(props.userId)
    return () => h('div', { class: 'user-drawer' }, slots.default?.({ open: () => {} }))
  },
})

const stubs = {
  FlotoContentLoader: passthrough('FlotoContentLoader'),
  MRow: passthrough('MRow'),
  MCol: passthrough('MCol'),
  MButton: passthrough('MButton'),
  MTooltip: passthrough('MTooltip'),
  FlotoUserDrawer: UserDrawerStub,
  MIcon: defineComponent({ name: 'MIcon', setup: () => () => h('i') }),
}

// Every mounted instance watches the shared tenant flag, so leaving one alive
// across tests would make it react to the next test's flag flip.
const mounted = []

let RelationShip

const mountRelationship = async () => {
  const wrapper = mount(RelationShip, {
    props: {
      resource: { id: 1, name: 'A', displayName: 'Asset A', assetTypeId: 7 },
      moduleName: 'asset',
      subModuleName: 'asset_hardware',
    },
    global: { stubs },
  })
  mounted.push(wrapper)
  await flushPromises()
  return wrapper
}

const graphRelations = (wrapper) => wrapper.findComponent(RelationshipGraphStub).props('relations')

const clickNode = async (wrapper, node) => {
  wrapper.findComponent(RelationshipGraphStub).vm.$emit('node-click', node)
  await flushPromises()
}

describe('relationship graph lazy expand', () => {
  // The cold transform of relationship.vue is slow on a loaded run; doing it inside
  // the first test timed it out and leaked its root fetch into the next test.
  beforeAll(async () => {
    RelationShip = (await import('@/modules/asset/components/relationship/relationship.vue'))
      .default
  }, 30000)

  beforeEach(() => {
    levelCalls.length = 0
    treeCalls.length = 0
    relationsSeen.length = 0
    failOnce.clear()
    drawerMounts.length = 0
    // the whole feature is gated on the tenant preference
    onlyImmediate.value = true
    flagShape.value = 'wrapped'
    unansweredIds.value = new Set()
  })

  // Let any crawl still in flight land before unmount, so it can't write into the next test's counters.
  afterEach(async () => {
    await flushPromises()
    mounted.splice(0).forEach((wrapper) => wrapper.unmount())
  })

  it('fetches only the root level on mount', async () => {
    const wrapper = await mountRelationship()

    // proves the vi.mock actually intercepted — a wrong path would leave this at 0
    expect(levelCalls).toEqual([{ model: 'asset_hardware', ids: [1], moduleName: 'asset' }])
    expect(treeCalls).toHaveLength(0)

    const relations = graphRelations(wrapper)
    expect(relations.map((r) => r.name)).toEqual(['B', 'C'])
    // depth 1 only: no grandchildren came down with the first response
    expect(relations.every((r) => r.children === undefined)).toBe(true)
  })

  it('fetches exactly one more level when a node is clicked', async () => {
    const wrapper = await mountRelationship()
    const nodeB = graphRelations(wrapper)[0]

    await clickNode(wrapper, nodeB)

    expect(levelCalls).toHaveLength(2)
    expect(levelCalls[1]).toEqual({
      model: 'asset_hardware',
      ids: [2],
      moduleName: 'asset',
    })

    const relations = graphRelations(wrapper)
    expect(relations[0].expanded).toBe(true)
    expect(relations[0].children.map((c) => c.name)).toEqual(['D'])
    // the sibling stays untouched
    expect(relations[1].children).toBeUndefined()
  })

  it('costs a single graph rebuild per expand', async () => {
    const wrapper = await mountRelationship()
    const before = relationsSeen.length

    await clickNode(wrapper, graphRelations(wrapper)[0])

    // one new `relations` identity => one destroyChart()/makeGraph() cycle.
    // Before batching the writes this was 3 (spinner on, data, spinner off).
    expect(relationsSeen.length - before).toBe(1)
  })

  it('collapses without a request and re-expands from cache', async () => {
    const wrapper = await mountRelationship()

    await clickNode(wrapper, graphRelations(wrapper)[0])
    expect(levelCalls).toHaveLength(2)

    // second click collapses
    await clickNode(wrapper, graphRelations(wrapper)[0])
    expect(levelCalls).toHaveLength(2)
    expect(graphRelations(wrapper)[0].children).toBeUndefined()
    expect(graphRelations(wrapper)[0].expanded).toBe(false)

    // third click re-expands from the cache, still no new request
    await clickNode(wrapper, graphRelations(wrapper)[0])
    expect(levelCalls).toHaveLength(2)
    expect(graphRelations(wrapper)[0].children.map((c) => c.name)).toEqual(['D'])
  })

  it('marks a node with no relations as a leaf and never re-requests it', async () => {
    const wrapper = await mountRelationship()
    const nodeC = graphRelations(wrapper)[1]

    await clickNode(wrapper, nodeC)
    expect(levelCalls).toHaveLength(2)

    const relations = graphRelations(wrapper)
    expect(relations[1].expandable).toBe(false)
    expect(relations[1].expanded).toBe(false)

    await clickNode(wrapper, relations[1])
    expect(levelCalls).toHaveLength(2)
  })

  it('a failed level is not mistaken for an empty one, and retries on the next click', async () => {
    const wrapper = await mountRelationship()
    failOnce.add(2)

    await clickNode(wrapper, graphRelations(wrapper)[0])
    expect(levelCalls).toHaveLength(2)

    // must NOT be marked a leaf — that would drop the chevron and make the
    // miss permanent, showing a related asset as having no relations
    let nodeB = graphRelations(wrapper)[0]
    expect(nodeB.expandable).toBe(true)
    expect(nodeB.expanded).toBe(false)
    expect(nodeB.children).toBeUndefined()

    // clicking again retries and succeeds
    await clickNode(wrapper, nodeB)
    expect(levelCalls).toHaveLength(3)
    nodeB = graphRelations(wrapper)[0]
    expect(nodeB.expanded).toBe(true)
    expect(nodeB.children.map((c) => c.name)).toEqual(['D'])
  })

  it('a failed refresh leaves the already-loaded branch intact', async () => {
    const wrapper = await mountRelationship()
    await clickNode(wrapper, graphRelations(wrapper)[0])

    failOnce.add(2)
    wrapper.vm.handleRefresh?.()
    await flushPromises()

    const nodeB = graphRelations(wrapper)[0]
    expect(nodeB.expanded).toBe(true)
    expect(nodeB.children.map((c) => c.name)).toEqual(['D'])
  })

  describe('with onlyImmediateAssetRelation off (or absent)', () => {
    beforeEach(() => {
      onlyImmediate.value = false
    })

    it('crawls the graph level by level instead of one whole-tree call', async () => {
      const wrapper = await mountRelationship()

      // the call the backend cannot complete on large graphs is never made
      expect(treeCalls).toHaveLength(0)
      // root, then its two children, then D — one small request each
      expect(levelCalls.flatMap((c) => c.ids).sort()).toEqual([1, 2, 3, 4])

      // everything drawn, and no expand affordance on any node
      const relations = graphRelations(wrapper)
      expect(relations.map((r) => r.name)).toEqual(['B', 'C'])
      expect(relations[0].children.map((c) => c.name)).toEqual(['D'])
      expect(relations.every((r) => r.expandable === false)).toBe(true)
    })

    it('batches a whole wave into one request per model', async () => {
      await mountRelationship()

      // root alone, then B+C together in one POST, then D — 3 requests for 4
      // nodes, not 4. The batched call carries both ids.
      expect(levelCalls).toHaveLength(3)
      expect(levelCalls[1]).toEqual({
        model: 'asset_hardware',
        ids: [2, 3],
        moduleName: 'asset',
      })
    })

    it('splits a mixed-model wave into one request per model', async () => {
      RELATIONS_BY_ID[1] = [
        { id: 11, resourceId: 2, model: 'asset_hardware', name: 'B', relation: 'r' },
        { id: 13, resourceId: 9, model: 'user', name: 'U', relation: 'used by' },
      ]
      try {
        await mountRelationship()

        const wave = levelCalls.slice(1, 3)
        expect(wave.map((c) => c.model).sort()).toEqual(['asset_hardware', 'user'])
        expect(wave.find((c) => c.model === 'user').ids).toEqual([9])
      } finally {
        RELATIONS_BY_ID[1] = [
          { id: 11, resourceId: 2, model: 'asset_hardware', name: 'B', relation: 'connected to' },
          { id: 12, resourceId: 3, model: 'asset_hardware', name: 'C', relation: 'connected to' },
        ]
      }
    })

    // an id the server does not answer for is not a node without relations
    it('does not treat an unanswered id as a leaf', async () => {
      unansweredIds.value = new Set([2])
      const wrapper = await mountRelationship()

      const nodeB = graphRelations(wrapper)[0]
      expect(nodeB.name).toBe('B')
      expect(nodeB.children).toBeUndefined()
      // C still crawled fine alongside it
      expect(graphRelations(wrapper)[1].children).toEqual([])
    })

    it('draws each level as it lands, keeping what is already on screen', async () => {
      const before = relationsSeen.length
      const wrapper = await mountRelationship()

      const drawn = relationsSeen.slice(before).filter((r) => r.length > 0)
      // level 1 (B, C with no children yet), then level 2 (D under B)
      expect(drawn.length).toBeGreaterThan(1)
      expect(drawn[0].map((r) => r.name)).toEqual(['B', 'C'])
      expect(drawn[0][0].children).toBeUndefined()
      // nothing already drawn disappears as the next level arrives
      drawn.forEach((snapshot) => expect(snapshot.map((r) => r.name)).toEqual(['B', 'C']))
      expect(graphRelations(wrapper)[0].children.map((c) => c.name)).toEqual(['D'])
    })

    it('a level that fails does not abort the rest of the crawl', async () => {
      failOnce.add(2)
      const wrapper = await mountRelationship()

      const relations = graphRelations(wrapper)
      expect(relations.map((r) => r.name)).toEqual(['B', 'C'])
      // B's own relations are missing, but C and the rest still loaded
      expect(relations[0].children).toBeUndefined()
      expect(levelCalls.flatMap((c) => c.ids)).toContain(3)
    })

    it('a node click only selects — it does not expand or collapse', async () => {
      const wrapper = await mountRelationship()
      const callsAfterCrawl = levelCalls.length
      const before = JSON.stringify(graphRelations(wrapper))

      await clickNode(wrapper, graphRelations(wrapper)[0])

      expect(levelCalls).toHaveLength(callsAfterCrawl)
      // the drawn graph is untouched — nothing collapsed under the click
      expect(JSON.stringify(graphRelations(wrapper))).toBe(before)
    })

    // tenant preferences are fetched without the router awaiting them, so the
    // flag can land after this tab has already mounted and fetched
    it('reloads through the other path when the flag arrives late', async () => {
      const wrapper = await mountRelationship()
      expect(graphRelations(wrapper)[0].children).toBeDefined()
      levelCalls.length = 0

      onlyImmediate.value = true
      await flushPromises()

      // reloads to a single level rather than going blank
      expect(levelCalls).toEqual([{ model: 'asset_hardware', ids: [1], moduleName: 'asset' }])
      const relations = graphRelations(wrapper)
      expect(relations.map((r) => r.name)).toEqual(['B', 'C'])
      expect(relations.every((r) => r.children === undefined)).toBe(true)
    })

    it('refresh re-crawls the graph, still without a whole-tree call', async () => {
      const wrapper = await mountRelationship()
      const callsAfterCrawl = levelCalls.length

      wrapper.vm.handleRefresh?.()
      await flushPromises()

      expect(treeCalls).toHaveLength(0)
      expect(levelCalls).toHaveLength(callsAfterCrawl * 2)
    })
  })

  // the backend may deliver the flag as a top-level boolean instead of a
  // preferences[] entry — the feature must turn on either way
  it('honours the flag when it arrives as a plain boolean', async () => {
    flagShape.value = 'plain'
    const wrapper = await mountRelationship()

    expect(treeCalls).toHaveLength(0)
    expect(levelCalls).toEqual([{ model: 'asset_hardware', ids: [1], moduleName: 'asset' }])

    await clickNode(wrapper, graphRelations(wrapper)[0])
    expect(levelCalls).toHaveLength(2)
    expect(graphRelations(wrapper)[0].children.map((c) => c.name)).toEqual(['D'])
  })

  it('reloads through the whole-tree path if the flag is turned off live', async () => {
    const wrapper = await mountRelationship()
    await clickNode(wrapper, graphRelations(wrapper)[0])
    expect(levelCalls).toHaveLength(2)

    onlyImmediate.value = false
    await flushPromises()

    expect(treeCalls).toHaveLength(0)
    const relations = graphRelations(wrapper)
    expect(relations.map((r) => r.name)).toEqual(['B', 'C'])
    // fully crawled, not the stale single level
    expect(relations[0].children.map((c) => c.name)).toEqual(['D'])
    expect(relations[0].expandable).toBe(false)
  })

  it('does not offer a chevron on a relation that points back up its own chain', async () => {
    const wrapper = await mountRelationship()
    // D(4) relates back to B(2), which is already an ancestor once B is open
    RELATIONS_BY_ID[4] = [
      { id: 41, resourceId: 2, model: 'asset_hardware', name: 'B', relation: 'used by' },
    ]
    try {
      await clickNode(wrapper, graphRelations(wrapper)[0])
      const nodeD = graphRelations(wrapper)[0].children[0]
      await clickNode(wrapper, nodeD)

      const loopedB = graphRelations(wrapper)[0].children[0].children[0]
      expect(loopedB.name).toBe('B')
      expect(loopedB.expandable).toBe(false)
    } finally {
      delete RELATIONS_BY_ID[4]
    }
  })

  // The drawer used to be keyed on an undefined `index`. That was harmless
  // while activeNode never changed; now that a click updates it, a stale key
  // would keep showing the previously selected user's drawer state.
  it('gives each selected user their own drawer instance', async () => {
    const users = [
      { id: 31, resourceId: 91, model: 'user', name: 'Alice', relation: 'used by' },
      { id: 32, resourceId: 92, model: 'user', name: 'Bob', relation: 'used by' },
    ]
    const original = RELATIONS_BY_ID[1]
    RELATIONS_BY_ID[1] = [...original, ...users]
    try {
      const wrapper = await mountRelationship()
      const nodeFor = (resourceId) =>
        graphRelations(wrapper).find((r) => r.resourceId === resourceId)

      // no user selected yet, so the drawer is not rendered at all
      expect(drawerMounts).toEqual([])

      await clickNode(wrapper, nodeFor(91))
      expect(drawerMounts).toEqual([91])

      await clickNode(wrapper, nodeFor(92))
      // a fresh instance for the second user, not the first one re-rendered
      expect(drawerMounts).toEqual([91, 92])
    } finally {
      RELATIONS_BY_ID[1] = original
    }
  })

  it('re-reads only the branches that are open on refresh', async () => {
    const wrapper = await mountRelationship()
    await clickNode(wrapper, graphRelations(wrapper)[0])
    levelCalls.length = 0

    wrapper.vm.handleRefresh?.()
    await flushPromises()

    // root + the one open branch (B), never the collapsed sibling C
    expect(levelCalls.flatMap((c) => c.ids).sort()).toEqual([1, 2])
  })
})

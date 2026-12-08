import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const { mk, ctl, spies, CardsStub } = await vi.hoisted(async () => {
  const { defineComponent, h, ref } = await import('vue')
  const spies = { refresh: vi.fn(), stick: vi.fn(), unstick: vi.fn() }
  const ctl = { items: [{ id: 1, relationId: 11, relationType: 'parent' }], allowed: ref([]) }
  const mk = (name) =>
    defineComponent({
      name,
      props: [
        'moduleName',
        'fetchFn',
        'scrollable',
        'hasActions',
        'showNoData',
        'hiddenColumns',
        'internalLink',
        'linkable',
        'useDynamicColumns',
        'skipInit',
      ],
      setup(_, { slots, expose }) {
        expose({ refresh: spies.refresh })
        return () =>
          h(
            'div',
            { class: 'list' },
            ctl.items.map((item) =>
              h(
                'div',
                { class: 'row' },
                slots.action?.({ item, stickAction: spies.stick, unstickAction: spies.unstick })
              )
            )
          )
      },
    })
  const CardsStub = defineComponent({
    name: 'RelationCardsV2',
    props: ['fetchFn', 'moduleName', 'disabled'],
    emits: ['remove'],
    setup(_, { expose }) {
      expose({ refresh: spies.refresh })
      return () => h('div', { class: 'cards' })
    },
  })
  return { mk, ctl, spies, CardsStub }
})

const api = vi.hoisted(() => ({
  getRelationsApi: vi.fn(),
  deleteRelationApi: vi.fn(),
  unmergedRelationApi: vi.fn(),
}))
vi.mock('../relation-api', () => api)
vi.mock('@/data/ticket', () => ({ transformTicketForList: (e) => ({ ...e, via: 'ticket' }) }))
vi.mock('@/data/knowledge', () => ({ transformKnowledge: (e) => ({ ...e, via: 'knowledge' }) }))
vi.mock('@/data/asset', () => ({ transformAssetForList: (e) => ({ ...e, via: 'asset' }) }))
vi.mock('@/data/contract', () => ({ transformContract: (e) => ({ ...e, via: 'contract' }) }))
vi.mock('@/data/purchase', () => ({ transformPurchaseForList: (e) => ({ ...e, via: 'purchase' }) }))
vi.mock('@/data/project', () => ({ transformProjectForList: (e) => ({ ...e, via: 'project' }) }))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: ctl.allowed }),
}))

const init = vi.hoisted(() => ({ initModule: vi.fn(), initTicketModule: vi.fn() }))
vi.mock('@/modules/ticket/composables/useInitTicketModule', () => ({
  useInitTicketModule: () => init.initTicketModule,
}))
vi.mock('@/composables/useItemSelectionList', () => ({
  useItemSelectionList: () => ({ initModule: init.initModule }),
}))

vi.mock('../relation-cards-v2.vue', () => ({ __esModule: true, default: CardsStub }))
vi.mock('../relationship-quick-view-drawer.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'RelationshipQuickViewDrawer',
      props: ['item', 'moduleName'],
      emits: ['hide'],
      setup: () => () => h('div', { class: 'quick' }),
    }),
  }
})
vi.mock('@/components/item-selection-list/ticket-list.vue', () => ({
  __esModule: true,
  default: mk('TicketSelectionList'),
}))
vi.mock('@/components/item-selection-list/knowledge-list.vue', () => ({
  __esModule: true,
  default: mk('KnowledgeSelectionList'),
}))
vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  __esModule: true,
  default: mk('AssetSelectionList'),
}))
vi.mock('@/components/item-selection-list/contract-list.vue', () => ({
  __esModule: true,
  default: mk('ContractSelectionList'),
}))
vi.mock('@/components/item-selection-list/purchase-list.vue', () => ({
  __esModule: true,
  default: mk('PurchaseSelectionList'),
}))
vi.mock('@/components/item-selection-list/project-list.vue', () => ({
  __esModule: true,
  default: mk('ProjectSelectionList'),
}))

import RelationContent from '../relation-content.vue'

const DeleteBtnStub = defineComponent({
  name: 'FlotoDeleteBtn',
  props: ['message'],
  emits: ['trigger', 'cancel', 'confirm'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'del' }, slots.default?.()),
})

let wrappers = []
const mountIt = (props = {}, { v2 = false } = {}) => {
  const wrapper = mount(RelationContent, {
    props: {
      sourceModuleName: 'request',
      destinationModuleName: 'request',
      sourceId: 5,
      title: 'Related',
      ...props,
    },
    global: {
      provide: { ticketDetailV2: v2 },
      stubs: { MTooltip: slotStub('MTooltip'), FlotoDeleteBtn: DeleteBtnStub },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}
const list = (w, name) => w.findComponent({ name })

beforeEach(() => {
  vi.clearAllMocks()
  ctl.items = [{ id: 1, relationId: 11, relationType: 'parent' }]
  ctl.allowed.value = []
  api.getRelationsApi.mockResolvedValue({ items: [{ id: 1 }, { id: 2 }], total: 2 })
  api.deleteRelationApi.mockResolvedValue({})
  api.unmergedRelationApi.mockResolvedValue({})
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
})

describe('list selection per destination module', () => {
  it.each([
    ['request', 'TicketSelectionList'],
    ['problem', 'TicketSelectionList'],
    ['change', 'TicketSelectionList'],
    ['release', 'TicketSelectionList'],
    ['knowledge', 'KnowledgeSelectionList'],
    ['asset', 'AssetSelectionList'],
    ['cmdb', 'AssetSelectionList'],
    ['contract', 'ContractSelectionList'],
    ['purchase', 'PurchaseSelectionList'],
    ['project', 'ProjectSelectionList'],
  ])('%s uses %s', (dest, name) => {
    const w = mountIt({ destinationModuleName: dest })
    expect(list(w, name).exists()).toBe(true)
    expect(list(w, name).props()).toMatchObject({
      moduleName: dest,
      scrollable: false,
      showNoData: true,
      useDynamicColumns: false,
    })
  })

  it('falls back to a plain element for an unknown module', () => {
    const w = mountIt({ destinationModuleName: 'task' })
    expect(w.findComponent({ name: 'TicketSelectionList' }).exists()).toBe(false)
  })

  it.each([
    ['request', 'child', ['due_by']],
    ['request', 'parent', ['due_by', 'requesterId']],
    ['problem', undefined, ['due_by', 'requesterId']],
    ['change', 'child', undefined],
    ['asset', undefined, ['ipAddress', 'hostName']],
    ['cmdb', undefined, undefined],
    ['knowledge', undefined, undefined],
  ])('%s/%s hides %j', (dest, relationType, hidden) => {
    const w = mountIt({ destinationModuleName: dest, relationType })
    const comp = w.findComponent('.list')
    expect(comp.props('hiddenColumns')).toEqual(hidden)
  })

  it('read-only mode drops the links and the action column', () => {
    const w = mountIt({ disabled: true })
    expect(list(w, 'TicketSelectionList').props()).toMatchObject({
      internalLink: false,
      linkable: false,
      hasActions: false,
    })
    expect(mountIt({}).findComponent({ name: 'TicketSelectionList' }).props()).toMatchObject({
      internalLink: true,
      linkable: true,
      hasActions: true,
    })
  })

  it('shows the heading in the classic layout only', () => {
    expect(mountIt().find('h6').text()).toBe('Related')
    const v2 = mountIt({}, { v2: true })
    expect(v2.find('h6').exists()).toBe(false)
    expect(v2.findComponent(CardsStub).exists()).toBe(true)
    expect(v2.findComponent({ name: 'TicketSelectionList' }).exists()).toBe(false)
  })
})

describe('mount-time initialisation', () => {
  it('contract -> request does the full ticket module init', () => {
    mountIt({ sourceModuleName: 'contract', destinationModuleName: 'request' })
    expect(init.initTicketModule).toHaveBeenCalledWith('request', false)
    expect(init.initModule).not.toHaveBeenCalled()
  })

  it.each(['request', 'problem', 'change', 'release'])(
    'loads statuses and priorities for %s',
    (dest) => {
      mountIt({ destinationModuleName: dest })
      expect(init.initModule).toHaveBeenCalledWith(dest)
      expect(init.initTicketModule).not.toHaveBeenCalled()
    }
  )

  it('contract -> problem takes the light path', () => {
    mountIt({ sourceModuleName: 'contract', destinationModuleName: 'problem' })
    expect(init.initModule).toHaveBeenCalledWith('problem')
  })

  it.each(['asset', 'knowledge', 'cmdb'])('does nothing extra for %s', (dest) => {
    mountIt({ destinationModuleName: dest })
    expect(init.initModule).not.toHaveBeenCalled()
    expect(init.initTicketModule).not.toHaveBeenCalled()
  })
})

describe('fetching relations', () => {
  const fetchOf = (w) => w.findComponent('.list').props('fetchFn')

  it('asks the API for this source and reports raw items then ids', async () => {
    const w = mountIt({ destinationModuleName: 'problem', relationType: 'child', sourceId: 9 })
    const data = await fetchOf(w)(null, [], 10, 20)
    expect(api.getRelationsApi).toHaveBeenCalledWith('request', 9, 'problem', 'child', 10, 20, {})
    expect(w.emitted('related-items-received')[0][0]).toEqual([{ id: 1 }, { id: 2 }])
    expect(w.emitted('related-ids-received')[0][0]).toEqual([1, 2])
    expect(data.total).toBe(2)
  })

  it('flags approval lookups', async () => {
    const w = mountIt({ isApproval: true })
    await fetchOf(w)(null, [], 5, 0)
    expect(api.getRelationsApi.mock.calls[0][6]).toEqual({ isApproval: true })
  })

  it.each([
    ['request', 'ticket'],
    ['problem', 'ticket'],
    ['change', 'ticket'],
    ['release', 'ticket'],
    ['knowledge', 'knowledge'],
    ['asset', 'asset'],
    ['cmdb', 'asset'],
    ['contract', 'contract'],
    ['purchase', 'purchase'],
    ['project', 'project'],
  ])('%s items are shaped for the list by the %s transform', async (dest, via) => {
    const w = mountIt({ destinationModuleName: dest })
    const data = await fetchOf(w)(null, [], 10, 0)
    expect(data.items).toEqual([
      { id: 1, via },
      { id: 2, via },
    ])
    expect(w.emitted('related-items-received')[0][0]).toEqual([{ id: 1 }, { id: 2 }])
  })

  it('unknown modules keep items untouched', async () => {
    const w = mountIt({ destinationModuleName: 'task' }, { v2: true })
    const data = await w.findComponent(CardsStub).props('fetchFn')(null, [], 10, 0)
    expect(data.items).toEqual([{ id: 1 }, { id: 2 }])
  })

  it('the card layout shares the same fetch and read-only flag', async () => {
    const w = mountIt({ disabled: true, destinationModuleName: 'asset' }, { v2: true })
    const cards = w.findComponent(CardsStub)
    expect(cards.props()).toMatchObject({ moduleName: 'asset', disabled: true })
    await cards.props('fetchFn')(null, [], 3, 0)
    expect(api.getRelationsApi).toHaveBeenCalledWith('request', 5, 'asset', undefined, 3, 0, {})
  })
})

describe('removing relations', () => {
  it.each([
    ['parent', 'deleteRelationApi', ['request']],
    ['child', 'unmergedRelationApi', []],
  ])(
    'removing a %s relation calls %s, refreshes and reports it',
    async (relationType, fn, extra) => {
      ctl.items = [{ id: 1, relationId: 77, relationType }]
      const w = mountIt({ destinationModuleName: 'problem' })
      await w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      await flushPromises()
      expect(api[fn]).toHaveBeenCalledWith(77, ...extra)
      expect(spies.refresh).toHaveBeenCalledTimes(1)
      expect(w.emitted('relation-removed')).toEqual([
        [{ sourceModuleName: 'request', destinationModuleName: 'problem' }],
      ])
    }
  )

  it('card layout removal goes through the same path', async () => {
    const w = mountIt({}, { v2: true })
    w.findComponent(CardsStub).vm.$emit('remove', { relationId: 8, relationType: 'child' })
    await flushPromises()
    expect(api.unmergedRelationApi).toHaveBeenCalledWith(8)
    expect(w.emitted('relation-removed')).toHaveLength(1)
  })

  it('does not report removal when the API has not resolved', async () => {
    let release
    api.deleteRelationApi.mockReturnValue(new Promise((r) => (release = r)))
    const w = mountIt()
    w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    await flushPromises()
    expect(w.emitted('relation-removed')).toBeUndefined()
    release({})
    await flushPromises()
    expect(w.emitted('relation-removed')).toHaveLength(1)
  })

  it('confirm message distinguishes unmerging a child request', () => {
    ctl.items = [{ id: 1, relationId: 1, relationType: 'child' }]
    expect(mountIt().findComponent(DeleteBtnStub).props('message')).toBe('confirm_unmerge_item')
    ctl.items = [{ id: 1, relationId: 1, relationType: 'parent' }]
    expect(mountIt().findComponent(DeleteBtnStub).props('message')).toBe('confirm_remove_item')
  })

  it('holds the row open while the confirm popup is up', async () => {
    const w = mountIt()
    const del = w.findComponent({ name: 'FlotoDeleteBtn' })
    del.vm.$emit('trigger')
    expect(spies.stick).toHaveBeenCalled()
    del.vm.$emit('cancel')
    expect(spies.unstick).toHaveBeenCalled()
  })

  it('read-only mode offers no delete', () => {
    expect(mountIt({ disabled: true }).findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(
      false
    )
  })
})

describe('relationship quick view', () => {
  it.each([
    ['asset', ['asset'], true],
    ['cmdb', ['cmdb'], true],
    ['asset', ['cmdb'], false],
    ['cmdb', ['asset'], false],
    ['asset', [], false],
    ['request', ['asset', 'cmdb', 'request'], false],
  ])('%s with permission %j -> button %s', (dest, allowed, shown) => {
    ctl.allowed.value = allowed
    const w = mountIt({ destinationModuleName: dest })
    expect(w.find('#view-relationships-btn-1').exists()).toBe(shown)
  })

  it('opens the drawer for the row and closes it on hide', async () => {
    ctl.allowed.value = ['asset']
    const w = mountIt({ destinationModuleName: 'asset', disabled: true })
    expect(w.find('.quick').exists()).toBe(false)
    await w.find('#view-relationships-btn-1').trigger('click')
    const drawer = w.findComponent({ name: 'RelationshipQuickViewDrawer' })
    expect(drawer.props()).toMatchObject({ item: ctl.items[0], moduleName: 'asset' })
    drawer.vm.$emit('hide')
    await flushPromises()
    expect(w.find('.quick').exists()).toBe(false)
  })

  it('keeps the action column for read-only viewers who can quick-view', () => {
    ctl.allowed.value = ['asset']
    const w = mountIt({ destinationModuleName: 'asset', disabled: true })
    expect(list(w, 'AssetSelectionList').props('hasActions')).toBe(true)
  })

  it('treats missing preferences as no permission', () => {
    ctl.allowed.value = undefined
    expect(
      mountIt({ destinationModuleName: 'asset' }).find('#view-relationships-btn-1').exists()
    ).toBe(false)
  })
})

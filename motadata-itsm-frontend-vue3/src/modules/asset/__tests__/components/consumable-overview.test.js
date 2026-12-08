import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, params) => (params ? `${k}:${JSON.stringify(params)}` : k),
    tc: (k) => k,
  }),
}))

vi.mock('../../api/quantity-api', () => ({
  getQuantitiesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import ConsumableOverview from '../../components/overview/consumable-overview.vue'

const mountOverview = (props = {}) =>
  shallowMount(ConsumableOverview, {
    props: {
      resourceId: 1,
      moduleName: 'asset_consumable',
      resource: {},
      visibleTabIds: [],
      ...props,
    },
  })

const state = (wrapper) => wrapper.vm.$.setupState

describe('AssetConsumableOverview', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('produces the expected section order', () => {
    const ids = state(mountOverview()).sections.map((s) => s.id)
    expect(ids).toEqual(['stock'])
  })

  it('lays out Stock Status and the three quantity counters in a 2x2 grid, without Approvals', () => {
    const sections = state(mountOverview()).sections
    const stats = sections.filter((s) => s.type === 'stats')
    expect(stats.map((s) => [s.id, s.columns, s.cards.map((c) => c.id)])).toEqual([
      ['stock', 2, ['stock_status', 'total_quantity', 'available', 'allocated']],
    ])
  })

  it('reports out of stock with an error tone when nothing is available', () => {
    const wrapper = mountOverview({ resource: { availableQuantity: 0, minQuantity: 10 } })
    expect(state(wrapper).stockStatus).toMatchObject({ value: 'out_of_stock', tone: 'error' })
  })

  it('reports low stock against a flat reorder threshold', () => {
    const wrapper = mountOverview({ resource: { availableQuantity: 6, minQuantity: 10 } })
    expect(state(wrapper).stockStatus).toMatchObject({ value: 'low_stock', tone: 'warning' })
  })

  it('reports low stock against a percentage reorder threshold', async () => {
    const { getQuantitiesApi } = await import('../../api/quantity-api')
    getQuantitiesApi.mockResolvedValueOnce({ items: [{ quantity: 100 }] })
    const wrapper = mountOverview({
      resource: { availableQuantity: 5, minQuantity: 10, minQuantityType: 'percentage' },
    })
    await flushPromises()
    expect(state(wrapper).stockStatus).toMatchObject({ value: 'low_stock', tone: 'warning' })
  })

  it('reports in-stock as success when comfortably above the threshold', () => {
    const wrapper = mountOverview({ resource: { availableQuantity: 50, minQuantity: 10 } })
    expect(state(wrapper).stockStatus).toMatchObject({ value: 'in_stock', tone: 'success' })
  })

  it('shows NO_VALUE stock status until availability is known', () => {
    const wrapper = mountOverview({ resource: {} })
    expect(state(wrapper).stockStatus.value).toBe('---')
  })

  it('sums the quantity ledger into the total_quantity stat', async () => {
    const { getQuantitiesApi } = await import('../../api/quantity-api')
    getQuantitiesApi.mockResolvedValueOnce({ items: [{ quantity: 10 }, { quantity: 5 }] })
    const wrapper = mountOverview()
    await flushPromises()
    expect(state(wrapper).totalQuantity).toBe(15)
    const totalCard = state(wrapper)
      .sections.find((s) => s.id === 'stock')
      .cards.find((c) => c.id === 'total_quantity')
    expect(totalCard.value).toBe(15)
  })

  it('computes allocated as total minus available, once both are known', async () => {
    const { getQuantitiesApi } = await import('../../api/quantity-api')
    getQuantitiesApi.mockResolvedValueOnce({ items: [{ quantity: 20 }] })
    const wrapper = mountOverview({ resource: { availableQuantity: 8 } })
    await flushPromises()
    expect(state(wrapper).allocated).toBe(12)
  })

  it('shows NO_VALUE allocated while total or available is unknown', () => {
    const wrapper = mountOverview({ resource: {} })
    expect(state(wrapper).allocated).toBeNull()
  })

  it('offers Add Stock only when not disabled and the tab is reachable', () => {
    const action = (props) =>
      state(mountOverview(props))
        .sections.find((s) => s.id === 'stock')
        .cards.find((c) => c.id === 'stock_status').action
    expect(action({ visibleTabIds: ['consumable_property'] })).toMatchObject({
      tab: 'consumable_property',
    })
    expect(action({ visibleTabIds: [] })).toBeUndefined()
    expect(action({ visibleTabIds: ['consumable_property'], disabled: true })).toBeUndefined()
  })

  it('tones the available count as error once stock is low or out', () => {
    const availableCard = (available) =>
      state(mountOverview({ resource: { availableQuantity: available, minQuantity: 10 } }))
        .sections.find((s) => s.id === 'stock')
        .cards.find((c) => c.id === 'available')
    expect(availableCard(6).tone).toBe('error')
    expect(availableCard(50).tone).toBeUndefined()
  })

  it('emits navigate-tab only for a reachable tab', () => {
    const wrapper = mountOverview({ visibleTabIds: ['financial'] })
    state(wrapper).navigate('financial')
    state(wrapper).navigate('consumable_property')
    expect(wrapper.emitted('navigate-tab')).toEqual([['financial']])
  })

  it('passes sections to OverviewLayout and forwards its navigate event', () => {
    const wrapper = mountOverview({ visibleTabIds: ['financial'] })
    const layout = wrapper.findComponent({ name: 'OverviewLayout' })
    expect(layout.props('sections')).toBe(state(wrapper).sections)
    layout.vm.$emit('navigate', 'financial')
    expect(wrapper.emitted('navigate-tab')).toEqual([['financial']])
  })

  it('draws its stock cards in the banded section chrome', () => {
    const layout = mountOverview().findComponent({ name: 'OverviewLayout' })
    expect(layout.props('banded')).toBe(true)
  })
})

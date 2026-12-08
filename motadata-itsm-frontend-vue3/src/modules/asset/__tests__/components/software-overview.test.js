import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => (val ? `formatted-${val}` : null)),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: (value) => `$${value}` }),
}))

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({
    assetTypes: { value: [{ id: 1, name: 'Laptop', children: [] }] },
  }),
}))

vi.mock('../../asset-api', () => ({
  searchAssetInstallationApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  searchAssetPropertiesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  getPropertyGroupApi: vi.fn(() => Promise.resolve({ assetPropertyGroupList: [] })),
  updatePropertyGroupApi: vi.fn((moduleName, data) => Promise.resolve(data)),
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: vi.fn(() => ({})),
}))

vi.mock('@/state/currency/helpers', () => ({
  useCurrencyMethods: () => ({ fetchCurrency: vi.fn() }),
}))

vi.mock('@/modules/software-license/software-license-api', () => ({
  searchByQualApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import SoftwareOverview from '../../components/overview/software-overview.vue'

const mountOverview = (props = {}) =>
  shallowMount(SoftwareOverview, {
    props: {
      resourceId: 1,
      moduleName: 'asset_software',
      resource: {},
      visibleTabIds: [],
      ...props,
    },
  })

const state = (wrapper) => wrapper.vm.$.setupState

describe('AssetSoftwareOverview', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // Software Details is its own card beside the layout, no longer a section.
  it('leaves only the install breakdown to the layout', () => {
    const ids = state(mountOverview()).sections.map((s) => s.id)
    expect(ids).toEqual(['usage'])
  })

  it('picks the license expiring soonest as the primary license', async () => {
    const { searchByQualApi } = await import('@/modules/software-license/software-license-api')
    searchByQualApi.mockResolvedValueOnce({
      items: [
        { expiryDate: Date.now() + 100000, cost: 50 },
        { expiryDate: Date.now() + 1000, cost: 10 },
      ],
    })
    const wrapper = mountOverview({ visibleTabIds: ['software_license'] })
    await flushPromises()
    expect(state(wrapper).primaryLicense.cost).toBe(10)
  })

  it('falls back to the first license when none carries an expiry date', async () => {
    const { searchByQualApi } = await import('@/modules/software-license/software-license-api')
    searchByQualApi.mockResolvedValueOnce({ items: [{ cost: 7 }, { cost: 9 }] })
    const wrapper = mountOverview({ visibleTabIds: ['software_license'] })
    await flushPromises()
    expect(state(wrapper).primaryLicense.cost).toBe(7)
  })

  it('has an empty primary license when the asset has none', async () => {
    const { searchByQualApi } = await import('@/modules/software-license/software-license-api')
    searchByQualApi.mockResolvedValueOnce({ items: [] })
    const wrapper = mountOverview({ visibleTabIds: ['software_license'] })
    await flushPromises()
    expect(state(wrapper).primaryLicense).toEqual({})
  })

  it('does not load licenses until the software_license tab is reachable', async () => {
    const { searchByQualApi } = await import('@/modules/software-license/software-license-api')
    mountOverview({ visibleTabIds: [] })
    await flushPromises()
    expect(searchByQualApi).not.toHaveBeenCalled()
  })

  it('shows only the installation snapshot in the usage row, without the software meter', () => {
    const usage = state(mountOverview()).sections.find((s) => s.id === 'usage')
    expect(usage.cards.map((c) => c.id)).toEqual(['installs'])
  })

  it('builds the installation donut legend sorted by count, using asset type names', async () => {
    const { searchAssetInstallationApi } = await import('../../asset-api')
    searchAssetInstallationApi.mockResolvedValueOnce({
      items: [{ assetTypeId: 1 }, { assetTypeId: 1 }, { assetTypeId: 99 }],
      total: 3,
    })
    const wrapper = mountOverview({ visibleTabIds: ['installation'] })
    await flushPromises()
    const installsCard = state(wrapper)
      .sections.find((s) => s.id === 'usage')
      .cards.find((c) => c.id === 'installs')
    expect(installsCard.total).toBe(3)
    expect(installsCard.legend[0]).toMatchObject({ label: 'Laptop', count: 2 })
    expect(installsCard.legend[1]).toMatchObject({ label: 'asset', count: 1 })
  })

  it('drops the deep-link tab for a card the user cannot reach', () => {
    const usage = state(mountOverview({ visibleTabIds: [] })).sections.find((s) => s.id === 'usage')
    usage.cards.forEach((c) => expect(c.tab).toBeUndefined())
  })

  it('forwards navigate-tab only when reachable', () => {
    const wrapper = mountOverview({ visibleTabIds: ['installation'] })
    state(wrapper).navigate('installation')
    state(wrapper).navigate('software_license')
    expect(wrapper.emitted('navigate-tab')).toEqual([['installation']])
  })

  it('passes sections to OverviewLayout and forwards its navigate event', () => {
    const wrapper = mountOverview({ visibleTabIds: ['installation'] })
    const layout = wrapper.findComponent({ name: 'OverviewLayout' })
    expect(layout.props('sections')).toBe(state(wrapper).sections)
    expect(layout.props('banded')).toBe(true)
    layout.vm.$emit('navigate', 'installation')
    expect(wrapper.emitted('navigate-tab')).toEqual([['installation']])
  })

  // The Properties tab is gone; its one group reads and edits inside the card.
  it('loads the software property group for the details card', async () => {
    const { searchAssetPropertiesApi } = await import('../../asset-api')
    await state(mountOverview()).fetchProperties({ name: '' }, 10, 0)
    expect(searchAssetPropertiesApi).toHaveBeenCalledWith(
      'asset_software',
      1,
      'software_property_group',
      10,
      0,
      { name: '' }
    )
  })

  it('saves the property group and asks the page to re-read the asset', async () => {
    const { updatePropertyGroupApi } = await import('../../asset-api')
    const wrapper = mountOverview()
    await state(wrapper).updatePropertyGroup({ id: 3, softwareCost: 20 })
    expect(updatePropertyGroupApi).toHaveBeenCalledWith(
      'asset_software',
      { id: 3, softwareCost: 20 },
      undefined
    )
    expect(wrapper.emitted('refresh')).toEqual([[undefined]])
  })

  // detail.vue decides whether the EOSL Insight tab exists from this list.
  it('reports the loaded property groups so the EOSL tab can appear', async () => {
    const { getPropertyGroupApi } = await import('../../asset-api')
    const groups = [{ type: 'EoslPropertyGroupRest', releaseId: 5 }]
    getPropertyGroupApi.mockResolvedValueOnce({ assetPropertyGroupList: groups })
    const wrapper = mountOverview()
    await flushPromises()
    expect(getPropertyGroupApi).toHaveBeenCalledWith('asset_software', 1)
    expect(wrapper.emitted('property-group-loaded')).toEqual([[groups]])
  })

  it('still renders when the property groups request fails', async () => {
    const { getPropertyGroupApi } = await import('../../asset-api')
    getPropertyGroupApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mountOverview()
    await flushPromises()
    expect(wrapper.emitted('property-group-loaded')).toBeUndefined()
    expect(state(wrapper).loading).toBe(false)
  })

  it('never links to a Properties tab, even if one were listed', () => {
    const wrapper = mountOverview({ visibleTabIds: ['property'] })
    state(wrapper).sections.forEach((s) =>
      (s.cards || []).forEach((c) => expect(c.tab).not.toBe('property'))
    )
  })

  it('drops the license, compliance, vulnerability, utilization and consolidated KPIs', () => {
    const { sections } = state(mountOverview())
    expect(sections.some((s) => s.type === 'stats')).toBe(false)
  })
  // Details 60 / snapshot 40, so the details facts read three across.
  it('lays the details card beside the snapshot at 60:40', async () => {
    const wrapper = mountOverview()
    await flushPromises()
    const grid = wrapper.find('.overview-grid')
    expect(grid.classes()).toContain('overview-grid--wide-aside')
    expect(grid.classes()).not.toContain('overview-grid--two')
  })
})

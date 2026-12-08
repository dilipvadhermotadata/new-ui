import { describe, it, expect, vi } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('../../asset-api', () => ({
  getSummaryVariancesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  searchAssetPropertiesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  searchAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  searchAssetInstallationApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  searchAssetComponentsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  getUsedByOrLocationApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  getPropertyGroupApi: vi.fn(() => Promise.resolve({ assetPropertyGroupList: [] })),
  updatePropertyGroupApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('@/modules/vulnerability-endpoint-scope/vulnerability-endpoint-scope-api', () => ({
  searchVulnerabilitiesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('@/modules/software-license/software-license-api', () => ({
  searchByQualApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('../../components/property/property-container.vue', () => ({
  default: { name: 'PropertyContainer', template: '<div />' },
}))

vi.mock('../../api/quantity-api', () => ({
  getQuantitiesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import OverviewTab from '../../components/overview/overview-tab.vue'
import HardwareOverview from '../../components/overview/hardware-overview.vue'
import SoftwareOverview from '../../components/overview/software-overview.vue'
import NonItOverview from '../../components/overview/non-it-overview.vue'
import ConsumableOverview from '../../components/overview/consumable-overview.vue'

const ALL_TABS = [
  'hardware',
  'baseline',
  'consolidate_software',
  'installation',
  'software_license',
  'software_meter',
  'vulnerability',
  'consumable_property',
  'approval',
  'financial',
  'linked_events',
  'history',
]

const mountOverview = (component, props = {}) =>
  shallowMount(component, {
    props: {
      resourceId: 1,
      moduleName: 'asset_hardware',
      resource: {},
      visibleTabIds: ALL_TABS,
      ...props,
    },
    global: { mocks: { $t: (k) => k } },
  })

const state = (wrapper) => wrapper.vm.$.setupState

// Each section descriptor the layout understands must carry the payload the
// layout reads for its type, or the card silently renders empty.
const assertSectionsAreRenderable = (sections) => {
  sections.forEach((section) => {
    expect(section.id).toBeTruthy()
    if (section.type === 'stats') {
      expect(section.cards.length).toBeGreaterThan(0)
      section.cards.forEach((card) => expect(card.value).toBeDefined())
    } else if (section.type === 'chips') {
      expect(Array.isArray(section.chips)).toBe(true)
    } else if (section.type === 'cards') {
      expect(section.cards.length).toBeGreaterThan(0)
      section.cards.forEach((card) => {
        expect(card.title).toBeTruthy()
        expect(card.rows || card.tiles).toBeTruthy()
        ;(card.rows || card.tiles).forEach((entry) => expect(entry.value).toBeDefined())
      })
    } else if (section.type === 'breakdown') {
      // Chart cards: a donut needs its total + legend; a custom card is drawn
      // by the overview's own named slot, so only the head has to be there.
      expect(section.cards.length).toBeGreaterThan(0)
      section.cards.forEach((card) => {
        expect(card.title).toBeTruthy()
        if (card.variant === 'donut') {
          expect(card).toHaveProperty('total')
          expect(Array.isArray(card.legend)).toBe(true)
        } else {
          expect(card.variant).toBe('custom')
        }
      })
    } else {
      expect(section.type).toBe('slot')
    }
  })
}

describe('AssetOverviewTab dispatcher', () => {
  it.each([
    ['asset_hardware', HardwareOverview],
    ['asset_software', SoftwareOverview],
    ['asset_non_it', NonItOverview],
    ['asset_consumable', ConsumableOverview],
    ['cmdb', HardwareOverview],
  ])('renders the %s overview', (moduleName, expected) => {
    const wrapper = mountOverview(OverviewTab, { moduleName })
    expect(state(wrapper).overviewComponent).toBe(expected)
  })
})

// Hardware and non-IT no longer build layout sections: their Overview is the
// property groups themselves (see the per-type specifics below).
describe.each([
  ['software', SoftwareOverview, 'asset_software'],
  ['consumable', ConsumableOverview, 'asset_consumable'],
])('%s overview', (_name, component, moduleName) => {
  it('builds sections the layout can render with no data loaded', () => {
    assertSectionsAreRenderable(state(mountOverview(component, { moduleName })).sections)
  })

  // Description leads the detail page above the tabs; related records, money
  // and contracts live on their own tabs.
  it('carries no description, related-records or commercial cards', () => {
    const ids = state(
      mountOverview(component, {
        moduleName,
        resource: { description: '<p>x</p>' },
        relationCountByModule: { request: 6 },
      })
    ).sections.map((s) => s.id)
    ;['description', 'related', 'commercial'].forEach((id) => expect(ids).not.toContain(id))
  })

  it('drops deep-link targets for tabs the user cannot see', () => {
    const sections = state(mountOverview(component, { moduleName, visibleTabIds: [] })).sections
    sections
      .filter((s) => ['stats', 'cards', 'breakdown'].includes(s.type))
      .forEach((s) => s.cards.forEach((c) => expect(c.tab).toBeUndefined()))
  })

  it('emits navigate-tab only for a reachable tab', () => {
    const wrapper = mountOverview(component, { moduleName, visibleTabIds: ['history'] })
    state(wrapper).navigate('history')
    state(wrapper).navigate('baseline')
    expect(wrapper.emitted('navigate-tab')).toEqual([['history']])
  })
})

describe('per-type specifics', () => {
  // The Properties tab is gone: these two types render the groups in place.
  it.each([
    ['hardware', HardwareOverview, 'asset_hardware'],
    ['CI', HardwareOverview, 'cmdb'],
    ['non-IT', NonItOverview, 'asset_non_it'],
  ])('%s hosts the property groups inside the Overview', (_name, component, moduleName) => {
    const assetConfigInfo = { property: ['hardware_property_group'] }
    const wrapper = mountOverview(component, { moduleName, assetConfigInfo })
    const container = wrapper.findComponent({ name: 'PropertyContainer' })
    expect(container.exists()).toBe(true)
    expect(container.attributes()).toBeDefined()
    expect(state(wrapper).sections).toBeUndefined()
  })

  it('the dispatcher hands the type config through to the overview', () => {
    const assetConfigInfo = { property: ['computer_property_group'] }
    const wrapper = mountOverview(OverviewTab, { assetConfigInfo })
    expect(wrapper.findComponent(HardwareOverview).props('assetConfigInfo')).toEqual(
      assetConfigInfo
    )
  })

  it('software has no counter row; its details card sits beside the breakdown', () => {
    const { sections } = state(mountOverview(SoftwareOverview, { moduleName: 'asset_software' }))
    expect(sections.some((s) => s.type === 'stats')).toBe(false)
    expect(sections.map((s) => s.id)).toEqual(['usage'])
  })

  it('hardware no longer requests discovered components for a snapshot card', async () => {
    const { searchAssetComponentsApi, searchAssetsApi } = await import('../../asset-api')
    mountOverview(HardwareOverview)
    await flushPromises()
    expect(searchAssetComponentsApi).not.toHaveBeenCalled()
    expect(searchAssetsApi).not.toHaveBeenCalled()
  })
})

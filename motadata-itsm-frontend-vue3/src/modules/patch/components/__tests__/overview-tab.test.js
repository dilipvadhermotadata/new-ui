import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: { VULN: 'vulnerability' },
}))

let mockAvailableModules = ['vulnerability']
let mockAllowedModules = ['vulnerability']
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: mockAvailableModules } }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: { value: mockAllowedModules } }),
}))

const mockSearchVulnApi = vi.fn()
vi.mock('@/modules/vulnerability/vulnerability-api', () => ({
  searchVulnApi: (...args) => mockSearchVulnApi(...args),
}))

const mockSearchComputerBasedOnPatchApi = vi.fn()
vi.mock('@/modules/computer/computer-api', () => ({
  searchComputerBasedOnPatchApi: (...args) => mockSearchComputerBasedOnPatchApi(...args),
}))

const mockSearchInstallationCommnadApi = vi.fn()
vi.mock('../../patch-api', () => ({
  searchInstallationCommnadApi: (...args) => mockSearchInstallationCommnadApi(...args),
}))

vi.mock('@components/overview/overview-layout.vue', () => ({
  default: { name: 'OverviewLayout', props: ['sections'], template: '<div><slot /></div>' },
}))
vi.mock('../overview/overview-affected-products-card.vue', () => ({
  default: { name: 'OverviewAffectedProductsCard', template: '<div />' },
}))
vi.mock('../overview/overview-files-card.vue', () => ({
  default: { name: 'OverviewFilesCard', template: '<div />' },
}))

import OverviewTab from '../overview-tab.vue'

describe('PatchOverviewTab', () => {
  const defaultProps = {
    resourceId: 42,
    moduleName: 'patch',
    resource: { platform: 'windows', kbId: 'KB1', description: 'desc' },
    visibleTabIds: ['endpoint', 'installation', 'vulnerabilities'],
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockAvailableModules = ['vulnerability']
    mockAllowedModules = ['vulnerability']
    mockSearchVulnApi.mockResolvedValue({ total: 3 })
    mockSearchComputerBasedOnPatchApi.mockResolvedValue({ total: 2 })
    mockSearchInstallationCommnadApi.mockResolvedValue({ total: 10 })
  })

  const mountComponent = (props = {}) =>
    shallowMount(OverviewTab, { props: { ...defaultProps, ...props } })

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('holds the tab on the overview skeleton until the first counts land', async () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.initialLoading).toBe(true)
    await flushPromises()
    expect(wrapper.vm.$.setupState.initialLoading).toBe(false)
  })

  it('still releases the skeleton when a count request fails', async () => {
    mockSearchComputerBasedOnPatchApi.mockRejectedValue(new Error('boom'))
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.initialLoading).toBe(false)
  })

  it('canOpen returns true only for ids present in visibleTabIds', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.canOpen('endpoint')).toBe(true)
    expect(state.canOpen('unknown-tab')).toBe(false)
  })

  it('canOpen always returns false when disabled is true', () => {
    const wrapper = mountComponent({ disabled: true })
    const state = wrapper.vm.$.setupState
    expect(state.canOpen('endpoint')).toBe(false)
  })

  it('navigate emits navigate-tab for an open tab id', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.navigate('endpoint')
    expect(wrapper.emitted('navigate-tab')).toEqual([['endpoint']])
  })

  it('navigate does not emit navigate-tab for a tab id not in visibleTabIds', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.navigate('not-visible')
    expect(wrapper.emitted('navigate-tab')).toBeFalsy()
  })

  it('navigate emits open-panel for panel: targets', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.navigate('panel:affectedProducts')
    expect(wrapper.emitted('open-panel')).toEqual([['affectedProducts']])
  })

  it('navigate does nothing when disabled is true', () => {
    const wrapper = mountComponent({ disabled: true })
    wrapper.vm.$.setupState.navigate('endpoint')
    wrapper.vm.$.setupState.navigate('panel:affectedProducts')
    expect(wrapper.emitted('navigate-tab')).toBeFalsy()
    expect(wrapper.emitted('open-panel')).toBeFalsy()
  })

  it('hasVulnAccess is true when licensed, allowed, and platform is windows', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.hasVulnAccess).toBe(true)
  })

  it('hasVulnAccess is false when platform is not windows', () => {
    const wrapper = mountComponent({ resource: { platform: 'linux' } })
    expect(wrapper.vm.$.setupState.hasVulnAccess).toBe(false)
  })

  it('hasVulnAccess is false when module is not licensed', () => {
    mockAvailableModules = []
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.hasVulnAccess).toBe(false)
  })

  // The description leads the detail page above the tabs (DetailDescription).
  it('keeps the description off the overview', () => {
    const ids = mountComponent().vm.$.setupState.sections.map((s) => s.id)
    expect(ids).not.toContain('description')
  })

  it('builds a breakdown section with vulnerabilities/endpoints/deployment cards', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const section = wrapper.vm.$.setupState.sections.find((s) => s.id === 'snapshot-charts')
    expect(section.type).toBe('breakdown')
    expect(section.columns).toBe(3)
    const ids = section.cards.map((c) => c.id)
    expect(ids).toEqual(['vulnerabilities', 'endpoints', 'deployment'])
  })

  it('drops the vulnerabilities card when hasVulnAccess is false', async () => {
    const wrapper = mountComponent({ resource: { platform: 'linux' } })
    await flushPromises()
    const section = wrapper.vm.$.setupState.sections.find((s) => s.id === 'snapshot-charts')
    expect(section.cards.map((c) => c.id)).toEqual(['endpoints', 'deployment'])
  })

  it('loads vulnerability approved/declined counts on mount', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(mockSearchVulnApi).toHaveBeenCalledTimes(2)
    const section = wrapper.vm.$.setupState.sections.find((s) => s.id === 'snapshot-charts')
    const vulnCard = section.cards.find((c) => c.id === 'vulnerabilities')
    expect(vulnCard.total).toBe(6)
  })

  it('skips loading vulnerability counts when hasVulnAccess is false', async () => {
    mountComponent({ resource: { platform: 'linux' } })
    await flushPromises()
    expect(mockSearchVulnApi).not.toHaveBeenCalled()
  })

  it('loads endpoint missing/installed/ignored counts on mount', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(mockSearchComputerBasedOnPatchApi).toHaveBeenCalledTimes(3)
    const section = wrapper.vm.$.setupState.sections.find((s) => s.id === 'snapshot-charts')
    const endpointsCard = section.cards.find((c) => c.id === 'endpoints')
    expect(endpointsCard.total).toBe(6)
  })

  it('skips loading endpoint counts when the endpoint tab is not visible', async () => {
    mountComponent({ visibleTabIds: [] })
    await flushPromises()
    expect(mockSearchComputerBasedOnPatchApi).not.toHaveBeenCalled()
  })

  it('loads deployment counts and derives others', async () => {
    mockSearchInstallationCommnadApi
      .mockResolvedValueOnce({ total: 10 })
      .mockResolvedValueOnce({ total: 4 })
      .mockResolvedValueOnce({ total: 2 })
      .mockResolvedValueOnce({ total: 1 })
    const wrapper = mountComponent()
    await flushPromises()
    const section = wrapper.vm.$.setupState.sections.find((s) => s.id === 'snapshot-charts')
    const deploymentCard = section.cards.find((c) => c.id === 'deployment')
    expect(deploymentCard.total).toBe(10)
    expect(deploymentCard.legend.find((l) => l.label === 'success').count).toBe(4)
    expect(deploymentCard.legend.find((l) => l.label === 'failed').count).toBe(2)
    expect(deploymentCard.legend.find((l) => l.label === 'in_progress').count).toBe(1)
    expect(deploymentCard.legend.find((l) => l.label === 'others').count).toBe(3)
  })

  it('skips loading deployment counts when the installation tab is not visible', async () => {
    mountComponent({ visibleTabIds: [] })
    await flushPromises()
    expect(mockSearchInstallationCommnadApi).not.toHaveBeenCalled()
  })

  it('keeps products-files as a slot section', () => {
    const wrapper = mountComponent()
    const section = wrapper.vm.$.setupState.sections.find((s) => s.id === 'products-files')
    expect(section.type).toBe('slot')
  })
})

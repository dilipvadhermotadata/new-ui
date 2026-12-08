import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../asset-api', () => ({
  searchAssetPropertiesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('../../components/property/property-container.vue', () => ({
  default: {
    name: 'PropertyContainer',
    props: ['resourceId', 'resource', 'assetConfigInfo', 'moduleName', 'disabled'],
    emits: ['refresh', 'property-group-loaded', 'property-group-updated'],
    template: '<div />',
  },
}))

import { searchAssetComponentsApi } from '../../asset-api'
import HardwareOverview from '../../components/overview/hardware-overview.vue'

const mountOverview = (props = {}) =>
  shallowMount(HardwareOverview, {
    props: {
      resourceId: 1,
      moduleName: 'asset_hardware',
      resource: {},
      visibleTabIds: [],
      ...props,
    },
  })

const state = (wrapper) => wrapper.vm.$.setupState
const cell = (wrapper, key) => state(wrapper).summaryCells.find((c) => c.key === key)

describe('AssetHardwareOverview', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('leads with the IP, host name, domain and MAC cells', () => {
    const wrapper = mountOverview({
      resource: { ipAddress: '10.0.0.4', hostName: 'DESK-1', macAddress: 'AA:BB' },
    })
    expect(state(wrapper).summaryCells.map((c) => c.key)).toEqual([
      'ip_address',
      'host_name',
      'domain_name',
      'mac_address',
    ])
    expect(cell(wrapper, 'ip_address').value).toBe('10.0.0.4')
    expect(cell(wrapper, 'host_name').value).toBe('DESK-1')
    expect(cell(wrapper, 'mac_address').value).toBe('AA:BB')
  })

  it('blanks the identity cells the asset has no value for', () => {
    const wrapper = mountOverview()
    expect(cell(wrapper, 'ip_address').value).toBe('---')
    expect(cell(wrapper, 'host_name').value).toBe('---')
    expect(cell(wrapper, 'domain_name').value).toBe('---')
    expect(cell(wrapper, 'mac_address').value).toBe('---')
  })

  it('reads the domain off the computer property group', async () => {
    const { searchAssetPropertiesApi } = await import('../../asset-api')
    searchAssetPropertiesApi.mockResolvedValueOnce({ items: [{ domainName: 'corp.local' }] })
    const wrapper = mountOverview()
    await flushPromises()
    expect(cell(wrapper, 'domain_name').value).toBe('corp.local')
  })

  // Who holds the asset is in the header row; the strip does not repeat it,
  // nor the licence status, which stays in the OS card.
  it('carries no used-by or licence cell and no capacity cards', async () => {
    const wrapper = mountOverview({ resource: { assignedUserIds: [1, 2, 3] } })
    await flushPromises()
    expect(cell(wrapper, 'used_by')).toBeUndefined()
    expect(cell(wrapper, 'license_status')).toBeUndefined()
    expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'AssetCapacityCard' }).exists()).toBe(false)
  })

  it('skips the computer property-group request when the type carries none', async () => {
    const { searchAssetPropertiesApi } = await import('../../asset-api')
    const calledWithComputerGroup = () =>
      searchAssetPropertiesApi.mock.calls.some((c) => c[2] === 'computer_property_group')

    mountOverview({ moduleName: 'cmdb', computerPropertiesSupported: false })
    await flushPromises()
    expect(calledWithComputerGroup()).toBe(false)

    mountOverview({ moduleName: 'cmdb' })
    await flushPromises()
    expect(calledWithComputerGroup()).toBe(true)
  })

  // The type config arrives after the first render; a mount-only load left the
  // domain cell empty.
  it('loads the domain once the type config reports the computer group', async () => {
    const { searchAssetPropertiesApi } = await import('../../asset-api')
    const wrapper = mountOverview({ computerPropertiesSupported: false })
    await flushPromises()
    expect(searchAssetPropertiesApi).not.toHaveBeenCalled()

    searchAssetPropertiesApi.mockResolvedValueOnce({ items: [{ domainName: 'corp.local' }] })
    await wrapper.setProps({ computerPropertiesSupported: true })
    await flushPromises()
    expect(cell(wrapper, 'domain_name').value).toBe('corp.local')
  })

  it('reloads the computer group when the shell swaps to another asset', async () => {
    const { searchAssetPropertiesApi } = await import('../../asset-api')
    const wrapper = mountOverview()
    await flushPromises()
    searchAssetPropertiesApi.mockClear()
    await wrapper.setProps({ resourceId: 2 })
    await flushPromises()
    expect(searchAssetPropertiesApi).toHaveBeenCalledWith(
      'asset_hardware',
      2,
      'computer_property_group'
    )
  })

  it('titles the identity strip Basic Summary', () => {
    const strip = mountOverview().findAllComponents({ name: 'DetailCard' })[0]
    expect(strip.props()).toMatchObject({ variant: 'section', title: 'basic_summary' })
  })

  it('drops the identity strip for a module that is not a computer', async () => {
    const { searchAssetPropertiesApi } = await import('../../asset-api')
    const wrapper = mountOverview({ moduleName: 'asset_non_it' })
    await flushPromises()
    expect(state(wrapper).hasComputerProfile).toBe(false)
    expect(searchAssetPropertiesApi).not.toHaveBeenCalled()
    expect(wrapper.findComponent({ name: 'DetailCard' }).exists()).toBe(false)
  })

  it('hosts the property groups with the type config and the disabled state', () => {
    const assetConfigInfo = { property: ['hardware_property_group'] }
    const wrapper = mountOverview({ assetConfigInfo, disabled: true })
    const container = wrapper.findComponent({ name: 'PropertyContainer' })
    expect(container.exists()).toBe(true)
    expect(container.props()).toMatchObject({
      resourceId: 1,
      moduleName: 'asset_hardware',
      assetConfigInfo,
      disabled: true,
    })
  })

  it('forwards the property groups refresh and loaded events', () => {
    const wrapper = mountOverview()
    const container = wrapper.findComponent({ name: 'PropertyContainer' })
    container.vm.$emit('refresh', ['approval'])
    container.vm.$emit('property-group-loaded', [{ model: 'x' }])
    expect(wrapper.emitted('refresh')).toEqual([[['approval']]])
    expect(wrapper.emitted('property-group-loaded')).toEqual([[[{ model: 'x' }]]])
  })

  it('moves the domain cell when the computer group is saved below', async () => {
    const wrapper = mountOverview()
    await flushPromises()
    const container = wrapper.findComponent({ name: 'PropertyContainer' })
    container.vm.$emit('property-group-updated', {
      type: 'hardware_property_group',
      data: { domainName: 'nope' },
    })
    expect(cell(wrapper, 'domain_name').value).toBe('---')
    container.vm.$emit('property-group-updated', {
      type: 'computer_property_group',
      data: { domainName: 'corp.local' },
    })
    expect(cell(wrapper, 'domain_name').value).toBe('corp.local')
  })

  it('has no snapshot cards or tab links left', () => {
    const wrapper = mountOverview({ visibleTabIds: ['hardware'] })
    expect(wrapper.findComponent({ name: 'AssetOverviewLayout' }).exists()).toBe(false)
    expect(state(wrapper).sections).toBeUndefined()
  })
})

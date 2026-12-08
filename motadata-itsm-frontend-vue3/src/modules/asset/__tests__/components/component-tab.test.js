import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

vi.mock('../../asset-api', () => ({
  createAssetComponentApi: vi.fn().mockResolvedValue({}),
  updateAssetComponentApi: vi.fn().mockResolvedValue({}),
  searchAssetComponentsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  addSoftwareComponentApi: vi.fn().mockResolvedValue({}),
  deleteAssetComponentApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../../helpers/asset', () => ({
  MOBILE_APPLICATION_COMPONENT: 'mobile_application',
  SOFTWARE_COMPONENT: 'software',
  PROCESS_COMPONENT: 'process',
  USER_COMPONENT: 'user_component',
}))

vi.mock('@components/export/detail-tab-download-button.vue', () => ({
  default: {
    name: 'DetailTabDownloadButton',
    props: ['parentModel', 'detailTab', 'resource', 'tabLabel'],
    template: '<div />',
  },
}))

vi.mock('../../components/propery-component-list/propery-component-list-container.vue', () => ({
  default: {
    name: 'ComponentListContainer',
    props: ['items'],
    template: '<div><slot name="toolbar-actions" :items="items" /></div>',
  },
}))

import ComponentTab from '../../components/property/component-tab.vue'

describe('ComponentTab', () => {
  const defaultProps = {
    resourceId: 1,
    resource: { id: 1, name: 'Test' },
    componentType: 'hardware',
    moduleName: 'asset_hardware',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(ComponentTab, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('ComponentTab')
  })

  it('renders ComponentListContainer', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'ComponentListContainer' })
    expect(list.exists()).toBe(true)
  })

  it('passes resourceId to ComponentListContainer', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'ComponentListContainer' })
    expect(list.attributes('resource-id')).toBe('1')
  })

  it('defaults disabled to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('defaults isCreateDisabled to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('isCreateDisabled')).toBe(false)
  })

  it('defaults hasActions to true', () => {
    const wrapper = wrap()
    expect(wrapper.props('hasActions')).toBe(true)
  })

  it('disables create when isCreateDisabled is true', () => {
    const wrapper = wrap({ isCreateDisabled: true })
    const list = wrapper.findComponent({ name: 'ComponentListContainer' })
    expect(list.attributes('can-create')).toBe('false')
  })

  it('disables edit when disabled is true', () => {
    const wrapper = wrap({ disabled: true })
    const list = wrapper.findComponent({ name: 'ComponentListContainer' })
    expect(list.attributes('can-edit')).toBe('false')
  })

  it('has fetchData method', () => {
    const wrapper = wrap()
    expect(typeof wrapper.vm.fetchData).toBe('function')
  })

  it('has createData method', () => {
    const wrapper = wrap()
    expect(typeof wrapper.vm.createData).toBe('function')
  })

  it('has updateData method', () => {
    const wrapper = wrap()
    expect(typeof wrapper.vm.updateData).toBe('function')
  })

  it('has deleteData method', () => {
    const wrapper = wrap()
    expect(typeof wrapper.vm.deleteData).toBe('function')
  })

  it('fetchData calls searchAssetComponentsApi with componentType', async () => {
    const { searchAssetComponentsApi } = await import('../../asset-api')
    const wrapper = wrap({ componentType: 'hardware' })
    await wrapper.vm.fetchData({ name: '' }, 10, 0)
    expect(searchAssetComponentsApi).toHaveBeenCalledWith(
      'asset_hardware',
      [],
      1,
      'hardware',
      10,
      0
    )
  })

  it('fetchData builds qualification for software component with name', async () => {
    const { searchAssetComponentsApi } = await import('../../asset-api')
    const { buildRelationalQualificationStructure } = await import('@data/qualification')
    const wrapper = wrap({ componentType: 'software' })
    await wrapper.vm.fetchData({ name: 'test' }, 10, 0)
    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'softwareName',
      'contains',
      'test',
      'string',
      'db'
    )
    expect(searchAssetComponentsApi).toHaveBeenCalled()
  })

  it('fetchData returns undefined when componentType is falsy', () => {
    const wrapper = wrap({ componentType: '' })
    const result = wrapper.vm.fetchData({}, 10, 0)
    expect(result).toBeUndefined()
  })

  it('createData calls addSoftwareComponentApi for software componentType', async () => {
    const { addSoftwareComponentApi } = await import('../../asset-api')
    const wrapper = wrap({ componentType: 'software' })
    await wrapper.vm.createData({ name: 'TestSw' })
    expect(addSoftwareComponentApi).toHaveBeenCalledWith(1, { name: 'TestSw' })
  })

  it('createData calls createAssetComponentApi for non-software componentType', async () => {
    const { createAssetComponentApi } = await import('../../asset-api')
    const wrapper = wrap({ componentType: 'hardware' })
    await wrapper.vm.createData({ name: 'TestHw' })
    expect(createAssetComponentApi).toHaveBeenCalledWith('asset_hardware', 1, {
      name: 'TestHw',
      type: 'hardware',
    })
  })

  it('updateData calls updateAssetComponentApi', async () => {
    const { updateAssetComponentApi } = await import('../../asset-api')
    const wrapper = wrap()
    await wrapper.vm.updateData({ id: 5, name: 'Updated' })
    expect(updateAssetComponentApi).toHaveBeenCalledWith('asset_hardware', {
      id: 5,
      name: 'Updated',
    })
  })

  it('deleteData calls deleteAssetComponentApi', async () => {
    const { deleteAssetComponentApi } = await import('../../asset-api')
    const wrapper = wrap({ componentType: 'hardware' })
    await wrapper.vm.deleteData(99)
    expect(deleteAssetComponentApi).toHaveBeenCalledWith('asset_hardware', 'hardware', 99)
  })

  it('fetchData builds qualification for mobile_application component with name', async () => {
    const { searchAssetComponentsApi } = await import('../../asset-api')
    const { buildRelationalQualificationStructure } = await import('@data/qualification')
    const wrapper = wrap({ componentType: 'mobile_application' })
    await wrapper.vm.fetchData({ name: 'myapp' }, 10, 0)
    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'appName',
      'contains',
      'myapp',
      'string',
      'db'
    )
    expect(searchAssetComponentsApi).toHaveBeenCalled()
  })

  it('fetchData builds qualification for process component with name', async () => {
    const { searchAssetComponentsApi } = await import('../../asset-api')
    const { buildRelationalQualificationStructure } = await import('@data/qualification')
    const wrapper = wrap({ componentType: 'process' })
    await wrapper.vm.fetchData({ name: 'svchost' }, 10, 0)
    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'processName',
      'contains',
      'svchost',
      'string',
      'db'
    )
    expect(searchAssetComponentsApi).toHaveBeenCalled()
  })

  it('fetchData with software component but no name passes empty qualList', async () => {
    const { searchAssetComponentsApi } = await import('../../asset-api')
    const wrapper = wrap({ componentType: 'software' })
    await wrapper.vm.fetchData({ name: '' }, 10, 0)
    expect(searchAssetComponentsApi).toHaveBeenCalledWith(
      'asset_hardware',
      [],
      1,
      'software',
      10,
      0
    )
  })

  it('createData calls addSoftwareComponentApi for mobile_application componentType', async () => {
    const { addSoftwareComponentApi } = await import('../../asset-api')
    const wrapper = wrap({ componentType: 'mobile_application' })
    await wrapper.vm.createData({ name: 'TestApp' })
    expect(addSoftwareComponentApi).toHaveBeenCalledWith(1, { name: 'TestApp' })
  })

  it('searchable is true for software component type', () => {
    const wrapper = wrap({ componentType: 'software' })
    const list = wrapper.findComponent({ name: 'ComponentListContainer' })
    expect(list.attributes('searchable')).toBe('true')
  })

  it('searchable is false for hardware component type', () => {
    const wrapper = wrap({ componentType: 'hardware' })
    const list = wrapper.findComponent({ name: 'ComponentListContainer' })
    expect(list.attributes('searchable')).toBe('false')
  })
  describe('detail-tab download button', () => {
    const downloadBtn = (wrapper) => wrapper.findComponent({ name: 'DetailTabDownloadButton' })

    // The button lives in the list container's toolbar slot, beside the add (+) button, so the
    // row count comes from the slot's own `items` rather than from any tracked state.
    const wrapWithRows = (overrides = {}, items = [{ id: 1 }]) =>
      shallowMount(ComponentTab, {
        props: { ...defaultProps, ...overrides },
        global: {
          stubs: {
            ComponentListContainer: {
              name: 'ComponentListContainer',
              template: '<div><slot name="toolbar-actions" :items="items" /></div>',
              data: () => ({ items }),
            },
          },
        },
      })

    it('is shown for a hardware asset software tab with rows', () => {
      const btn = downloadBtn(wrapWithRows({ componentType: 'software' }))
      expect(btn.exists()).toBe(true)
      expect(btn.props('parentModel')).toBe('asset_hardware')
      expect(btn.props('detailTab')).toBe('hw_asset_software')
      expect(btn.props('tabLabel')).toBe('software')
      expect(btn.props('resource')).toEqual({ id: 1, name: 'Test' })
    })

    it('is shown for a hardware asset user tab with rows', () => {
      const btn = downloadBtn(wrapWithRows({ componentType: 'user_component' }))
      expect(btn.exists()).toBe(true)
      expect(btn.props('detailTab')).toBe('hw_asset_user')
      expect(btn.props('tabLabel')).toBe('user')
    })

    it('is hidden on a CMDB CI software tab even with rows', () => {
      const wrapper = wrapWithRows({ componentType: 'software', moduleName: 'cmdb' })
      expect(downloadBtn(wrapper).exists()).toBe(false)
    })

    it('is hidden for component types outside the download registry', () => {
      expect(downloadBtn(wrapWithRows({ componentType: 'mobile_application' })).exists()).toBe(
        false
      )
      expect(downloadBtn(wrapWithRows({ componentType: 'process' })).exists()).toBe(false)
    })

    it('is hidden when the tab has no rows', () => {
      const wrapper = wrapWithRows({ componentType: 'software' }, [])
      expect(downloadBtn(wrapper).exists()).toBe(false)
    })

    it('fetchData resolves the list payload unchanged', async () => {
      const { searchAssetComponentsApi } = await import('../../asset-api')
      const payload = { items: [{ id: 3 }], total: 1 }
      searchAssetComponentsApi.mockResolvedValue(payload)
      const wrapper = wrap({ componentType: 'software' })
      await expect(wrapper.vm.fetchData({ name: '' }, 10, 0)).resolves.toEqual(payload)
    })
  })
})

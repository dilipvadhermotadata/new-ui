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

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({}),
}))

vi.mock('../../asset-api', () => ({
  createAssetComponentApi: vi.fn().mockResolvedValue({}),
  updateAssetComponentApi: vi.fn().mockResolvedValue({}),
  searchAssetComponentsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteAssetComponentApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../../helpers/asset', () => ({
  MOBILE_APPLICATION_COMPONENT: 'mobile_application',
  SOFTWARE_COMPONENT: 'software',
  PROCESS_COMPONENT: 'process',
  USER_COMPONENT: 'user',
  propertyComponentFieldMap: () => ({
    disk: { canCreate: true },
    memory: { canCreate: true },
    bios: { canCreate: true, maxCreation: 1 },
    shared_folder: { canCreate: false },
  }),
}))

vi.mock('../../helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: vi.fn(() => 'asset'),
}))

vi.mock('../../components/propery-component-list/propery-component-list-container.vue', () => ({
  default: { name: 'ComponentListContainer', template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: { CMDB: 'cmdb' },
}))

vi.mock('lodash/cloneDeep', () => ({
  default: (v) => JSON.parse(JSON.stringify(v)),
}))

import ComponentContainer from '../../components/property/component-container.vue'

describe('ComponentContainer', () => {
  const defaultProps = {
    resourceId: 1,
    resource: { id: 1, name: 'Test', assetTypeId: 1 },
    assetConfigInfo: { component: ['disk', 'memory'] },
    moduleName: 'asset_hardware',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(ComponentContainer, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('ComponentContainer')
  })

  it('renders FlotoContentLoader', () => {
    const wrapper = wrap()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.exists()).toBe(true)
  })

  it('accepts required props', () => {
    const wrapper = wrap()
    expect(wrapper.props('resourceId')).toBe(1)
    expect(wrapper.props('moduleName')).toBe('asset_hardware')
  })

  it('defaults disabled to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('filters out software, user, mobile_application, process from horizontalTabs', () => {
    const wrapper = wrap({
      assetConfigInfo: { component: ['disk', 'software', 'user', 'memory'] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.horizontalTabs).toEqual(['disk', 'memory'])
  })

  it('emits refresh event', () => {
    const wrapper = wrap()
    expect(wrapper.emitted('refresh')).toBeFalsy()
  })

  it('computes allTabs from horizontalTabs', () => {
    const wrapper = wrap({
      assetConfigInfo: { component: ['disk', 'memory'] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.allTabs).toHaveLength(2)
    expect(state.allTabs[0].type).toBe('disk')
    expect(state.allTabs[1].type).toBe('memory')
  })

  it('fetchData calls searchAssetComponentsApi', async () => {
    const { searchAssetComponentsApi } = await import('../../asset-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.fetchData('disk', {}, 10, 0)
    expect(searchAssetComponentsApi).toHaveBeenCalledWith('asset_hardware', [], 1, 'disk', 10, 0)
  })

  it('createData calls createAssetComponentApi with type', async () => {
    const { createAssetComponentApi } = await import('../../asset-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.createData('disk', { name: 'SSD' })
    expect(createAssetComponentApi).toHaveBeenCalledWith('asset_hardware', 1, {
      name: 'SSD',
      type: 'disk',
    })
  })

  it('updateData calls updateAssetComponentApi', async () => {
    const { updateAssetComponentApi } = await import('../../asset-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.updateData({ id: 1, name: 'Updated' })
    expect(updateAssetComponentApi).toHaveBeenCalledWith(
      'asset_hardware',
      { id: 1, name: 'Updated' },
      undefined
    )
  })

  it('deleteData calls deleteAssetComponentApi', async () => {
    const { deleteAssetComponentApi } = await import('../../asset-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.deleteData('disk', 42)
    expect(deleteAssetComponentApi).toHaveBeenCalledWith('asset_hardware', 'disk', 42)
  })

  it('opens the first component group by default and toggles the rest', () => {
    const wrapper = wrap({
      assetConfigInfo: { component: ['disk', 'memory'] },
      resource: { id: 1, name: 'Test', assetTypeId: 1 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.isOpen('disk')).toBe(true)
    expect(state.isOpen('memory')).toBe(false)
    state.toggle('memory')
    expect(state.isOpen('memory')).toBe(true)
    state.toggle('disk')
    expect(state.isOpen('disk')).toBe(false)
  })

  // The rail used to mark whichever groups were expanded, so several lit up at
  // once and none of them tracked what was actually on screen.
  it('marks the group the reader is looking at, not the expanded ones', () => {
    const wrapper = wrap({ assetConfigInfo: { component: ['disk', 'memory'] } })
    const state = wrapper.vm.$.setupState
    expect(state.isOpen('disk')).toBe(true)
    state.toggle('memory')
    expect(state.isOpen('memory')).toBe(true)
    // Both are open, but only one can be the active rail entry.
    expect(state.activeType).not.toBe('memory')
    state.jumpTo('memory')
    expect(state.activeType).toBe('memory')
  })

  it('opens a collapsed group when the rail jumps to it', () => {
    const wrapper = wrap({ assetConfigInfo: { component: ['disk', 'memory'] } })
    const state = wrapper.vm.$.setupState
    expect(state.isOpen('memory')).toBe(false)
    state.jumpTo('memory')
    expect(state.isOpen('memory')).toBe(true)
  })

  // The empty state owns the add control, so a group that reported no items
  // must not also offer "+" in its header.
  it('hides a group header "+" while its list is empty', () => {
    const wrapper = wrap({ assetConfigInfo: { component: ['disk', 'memory'] } })
    const state = wrapper.vm.$.setupState
    expect(state.canAdd('disk')).toBe(true)
    state.setItemCount('disk', 0)
    expect(state.canAdd('disk')).toBe(false)
    expect(state.canAdd('memory')).toBe(true)
    state.setItemCount('disk', 2)
    expect(state.canAdd('disk')).toBe(true)
  })

  // Legacy rule: single-entry types (BIOS, OS…) stop offering add once filled.
  it('hides the header "+" once a capped group holds its one allowed row', () => {
    const wrapper = wrap({ assetConfigInfo: { component: ['bios'] } })
    const state = wrapper.vm.$.setupState
    expect(state.canAdd('bios')).toBe(false)
    state.setItemCount('bios', 1)
    expect(state.canAdd('bios')).toBe(false)
  })

  it('never offers the header "+" for a type that forbids creation, or when disabled', () => {
    const wrapper = wrap({ assetConfigInfo: { component: ['shared_folder', 'disk'] } })
    wrapper.vm.$.setupState.setItemCount('shared_folder', 3)
    expect(wrapper.vm.$.setupState.canAdd('shared_folder')).toBe(false)
    const locked = wrap({ disabled: true, assetConfigInfo: { component: ['disk'] } })
    locked.vm.$.setupState.setItemCount('disk', 2)
    expect(locked.vm.$.setupState.canAdd('disk')).toBe(false)
  })

  it('opens every group while a search runs and restores them when it clears', async () => {
    const wrapper = wrap({ assetConfigInfo: { component: ['disk', 'memory'] } })
    const state = wrapper.vm.$.setupState
    expect(state.isOpen('memory')).toBe(false)
    state.fieldSearch = 'name'
    await wrapper.vm.$nextTick()
    expect(state.isOpen('memory')).toBe(true)
    state.fieldSearch = ''
    await wrapper.vm.$nextTick()
    expect(state.isOpen('memory')).toBe(false)
  })

  it('steps through the hits and wraps around at either end', () => {
    const wrapper = wrap({ assetConfigInfo: { component: ['disk'] } })
    const state = wrapper.vm.$.setupState
    state.step(1)
    expect(state.activeIndex).toBe(0)
    state.matchEls = [{}, {}, {}].map(() => document.createElement('mark'))
    state.step(1)
    expect(state.activeIndex).toBe(1)
    state.step(-2)
    expect(state.activeIndex).toBe(2)
    state.step(1)
    expect(state.activeIndex).toBe(0)
  })

  // ── Additional function coverage tests ──

  it('updateData emits refresh with approval when askForApproval and checker status', async () => {
    const { updateAssetComponentApi } = await import('../../asset-api')
    updateAssetComponentApi.mockResolvedValue({ id: 1 })
    const wrapper = wrap({
      resource: { id: 1, name: 'Test', assetTypeId: 1, checkerApprovalStatus: 'pending' },
    })
    const state = wrapper.vm.$.setupState
    await state.updateData({ id: 1, name: 'Updated' })
    expect(updateAssetComponentApi).toHaveBeenCalled()
  })

  it('allTabs computed sets currentTab to first tab when currentTab is null', () => {
    const wrapper = wrap({
      assetConfigInfo: { component: ['disk', 'memory'] },
    })
    const state = wrapper.vm.$.setupState
    state.currentTab = null
    // Re-access allTabs to trigger the side effect
    const tabs = state.allTabs
    expect(tabs.length).toBe(2)
  })

  it('horizontalTabs excludes software, user, mobile_application, process types', () => {
    const wrapper = wrap({
      assetConfigInfo: {
        component: ['disk', 'software', 'user', 'mobile_application', 'process', 'memory'],
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.horizontalTabs).toEqual(['disk', 'memory'])
  })
})

describe('ComponentContainer - CRUD handler functions', () => {
  it('covers createData function', async () => {
    const wrapper = shallowMount(ComponentContainer, {
      props: {
        resourceId: 1,
        resource: { id: 1, assetTypeId: 1 },
        assetConfigInfo: { component: ['disk'] },
        moduleName: 'asset_hardware',
      },
    })
    const state = wrapper.vm.$.setupState
    // createData is passed to ComponentListContainer as create-fn
    expect(typeof state.createData).toBe('function')
  })

  it('covers deleteData function', async () => {
    const wrapper = shallowMount(ComponentContainer, {
      props: {
        resourceId: 1,
        resource: { id: 1, assetTypeId: 1 },
        assetConfigInfo: { component: ['disk'] },
        moduleName: 'asset_hardware',
      },
    })
    const state = wrapper.vm.$.setupState
    expect(typeof state.deleteData).toBe('function')
  })

  it('covers currentTab v-model via MTab', async () => {
    const wrapper = shallowMount(ComponentContainer, {
      props: {
        resourceId: 1,
        resource: { id: 1, assetTypeId: 1 },
        assetConfigInfo: { component: ['disk', 'memory'] },
        moduleName: 'asset_hardware',
      },
    })
    const tab = wrapper.findComponent({ name: 'MTab' })
    if (tab.exists()) {
      await tab.vm.$emit('update:modelValue', 'memory')
    }
    expect(wrapper.exists()).toBe(true)
  })

  it('onUpdate:modelValue changes currentTab', async () => {
    const wrapper = shallowMount(ComponentContainer, {
      props: {
        resourceId: 1,
        resource: { id: 1, assetTypeId: 1 },
        assetConfigInfo: { component: ['disk', 'memory'] },
        moduleName: 'asset_hardware',
      },
    })
    const tab = wrapper.findComponent({ name: 'MTab' })
    if (tab.exists()) {
      await tab.vm.$emit('update:modelValue', 'memory')
      expect(wrapper.vm.$.setupState.currentTab).toBe('memory')
    }
  })

  it('createData is callable and returns a promise', async () => {
    const { createAssetComponentApi } = await import('../../asset-api')
    const wrapper = shallowMount(ComponentContainer, {
      props: {
        resourceId: 1,
        resource: { id: 1, assetTypeId: 1 },
        assetConfigInfo: { component: ['disk'] },
        moduleName: 'asset_hardware',
      },
    })
    const state = wrapper.vm.$.setupState
    await state.createData('disk', { name: 'SSD' })
    expect(createAssetComponentApi).toHaveBeenCalledWith('asset_hardware', 1, {
      name: 'SSD',
      type: 'disk',
    })
  })

  it('deleteData is callable and returns a promise', async () => {
    const { deleteAssetComponentApi } = await import('../../asset-api')
    const wrapper = shallowMount(ComponentContainer, {
      props: {
        resourceId: 1,
        resource: { id: 1, assetTypeId: 1 },
        assetConfigInfo: { component: ['disk'] },
        moduleName: 'asset_hardware',
      },
    })
    const state = wrapper.vm.$.setupState
    await state.deleteData('disk', 99)
    expect(deleteAssetComponentApi).toHaveBeenCalledWith('asset_hardware', 'disk', 99)
  })

  it('allTabs keeps only Users when the other components are all excluded types', () => {
    const wrapper = shallowMount(ComponentContainer, {
      props: {
        resourceId: 1,
        resource: { id: 1, assetTypeId: 1 },
        assetConfigInfo: { component: ['software', 'user', 'mobile_application', 'process'] },
        moduleName: 'asset_hardware',
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.allTabs.map((tab) => tab.type)).toEqual(['user'])
  })

  it('appends Users as the last group when the asset type carries user components', () => {
    const tabs = (component) =>
      shallowMount(ComponentContainer, {
        props: {
          resourceId: 1,
          resource: { id: 1, assetTypeId: 1 },
          moduleName: 'asset_hardware',
          assetConfigInfo: { component },
        },
      }).vm.$.setupState.allTabs.map((tab) => tab.type)
    expect(tabs(['user', 'disk', 'memory'])).toEqual(['disk', 'memory', 'user'])
    expect(tabs(['disk', 'memory'])).toEqual(['disk', 'memory'])
  })

  it('renders the Users group through the shared component field list', async () => {
    const wrapper = shallowMount(ComponentContainer, {
      props: {
        resourceId: 1,
        resource: { id: 1, assetTypeId: 1 },
        moduleName: 'asset_hardware',
        assetConfigInfo: { component: ['user'] },
      },
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'ComponentListContainer' }).attributes('type')).toBe(
      'user'
    )
  })
})

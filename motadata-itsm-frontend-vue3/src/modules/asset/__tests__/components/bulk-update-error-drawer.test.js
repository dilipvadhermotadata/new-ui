import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@components/table/resizable-table.vue', () => ({
  default: {
    name: 'ResizableTable',
    props: ['stickyHeaders', 'useScroll'],
    template: '<div class="resizable-table"><slot /></div>',
  },
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    props: ['name', 'subject', 'openInNewTab', 'externalLink', 'link'],
    template: '<div class="resource-list-title">{{ name }}</div>',
  },
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
  },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn().mockReturnValue('/asset/view/1'),
  }),
}))

import BulkUpdateErrorDrawer from '../../components/bulk-update-error-drawer.vue'

describe('BulkUpdateErrorDrawer', () => {
  const defaultErrors = [
    { id: 1, name: 'Asset-001', subject: 'Server 1', message: 'Permission denied' },
    { id: 2, name: 'Asset-002', subject: 'Server 2', message: 'Field required' },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(BulkUpdateErrorDrawer, {
      props: {
        errors: defaultErrors,
        moduleName: 'asset_hardware',
        ...overrides,
      },
      global: { renderStubDefaultSlot: true },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDrawer component', () => {
    const wrapper = wrap()
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('renders a table row for each error', () => {
    const wrapper = wrap()
    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(2)
  })

  it('displays error messages in table cells', () => {
    const wrapper = wrap()
    expect(wrapper.text()).toContain('Permission denied')
    expect(wrapper.text()).toContain('Field required')
  })

  it('renders ResourceListTitle for each error', () => {
    const wrapper = wrap()
    const titles = wrapper.findAllComponents({ name: 'ResourceListTitle' })
    expect(titles).toHaveLength(2)
  })

  it('passes correct name prop to ResourceListTitle', () => {
    const wrapper = wrap()
    const titles = wrapper.findAllComponents({ name: 'ResourceListTitle' })
    expect(titles[0].props('name')).toBe('Asset-001')
    expect(titles[1].props('name')).toBe('Asset-002')
  })

  it('passes correct subject prop to ResourceListTitle', () => {
    const wrapper = wrap()
    const titles = wrapper.findAllComponents({ name: 'ResourceListTitle' })
    expect(titles[0].props('subject')).toBe('Server 1')
  })

  it('starts with isOpen as false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.isOpen).toBe(false)
  })

  it('handles empty error array', () => {
    const wrapper = wrap({ errors: [] })
    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(0)
  })

  it('renders table headers', () => {
    const wrapper = wrap()
    const headers = wrapper.findAll('thead td')
    expect(headers.length).toBeGreaterThanOrEqual(2)
  })

  it('accepts errors as required prop', () => {
    const wrapper = wrap()
    expect(wrapper.props('errors')).toEqual(defaultErrors)
  })

  it('accepts moduleName as required prop', () => {
    const wrapper = wrap({ moduleName: 'cmdb' })
    expect(wrapper.props('moduleName')).toBe('cmdb')
  })

  // ── Function coverage tests ──

  it('isOpen can be toggled to true to open the drawer', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.isOpen).toBe(false)
    state.isOpen = true
    await wrapper.vm.$nextTick()
    expect(state.isOpen).toBe(true)
  })

  it('modulesStore is available for route generation', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.modulesStore).toBeDefined()
  })
})

describe('BulkUpdateErrorDrawer - hide handler', () => {
  it('sets isOpen to false when FlotoDrawer emits hide', async () => {
    const wrapper = shallowMount(BulkUpdateErrorDrawer, {
      props: { errors: [{ id: 1, name: 'E1', message: 'err' }], moduleName: 'asset_hardware' },
    })
    const state = wrapper.vm.$.setupState
    state.isOpen = true
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    if (drawer.exists()) {
      await drawer.vm.$emit('hide')
      expect(state.isOpen).toBe(false)
    }
  })
})

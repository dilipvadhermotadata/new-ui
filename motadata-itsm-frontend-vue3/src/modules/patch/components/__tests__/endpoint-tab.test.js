import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ meta: { moduleName: 'patch' } }),
}))

const mockSearchComputerBasedOnPatchApi = vi.fn()
const mockSearchComputerApi = vi.fn()
vi.mock('@/modules/computer/computer-api', () => ({
  searchComputerBasedOnPatchApi: (...args) => mockSearchComputerBasedOnPatchApi(...args),
  searchComputerApi: (...args) => mockSearchComputerApi(...args),
}))

const mockCreateComputerApi = vi.fn()
const mockManualpatchDeleteApi = vi.fn()
vi.mock('@/modules/patch/patch-api', () => ({
  createComputerApi: (...args) => mockCreateComputerApi(...args),
  manualpatchDeleteApi: (...args) => mockManualpatchDeleteApi(...args),
}))

const mockGetRemoteOfficesApi = vi.fn()
vi.mock('@modules/patch-management/api/remote-office-api.js', () => ({
  getRemoteOfficesApi: (...args) => mockGetRemoteOfficesApi(...args),
}))

vi.mock('@constants', () => ({
  default: { PATCH: 'patch' },
}))

vi.mock('@components/item-selection-list/missing-computer-drawer.vue', () => ({
  default: { name: 'MissingComputerDrawer', template: '<div />' },
}))

import EndpointTab from '../endpoint-tab.vue'

describe('EndpointTab (ComputerTab)', () => {
  const defaultProps = {
    resourceId: 42,
    resource: { source: 'patch_scanning' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockManualpatchDeleteApi.mockResolvedValue({})
    mockSearchComputerBasedOnPatchApi.mockResolvedValue({ items: [] })
    mockSearchComputerApi.mockResolvedValue({ items: [] })
    mockCreateComputerApi.mockResolvedValue({})
    mockGetRemoteOfficesApi.mockResolvedValue({ items: [{ id: 7, name: 'HQ' }] })
  })

  const mountComponent = (props = {}) =>
    shallowMount(EndpointTab, { props: { ...defaultProps, ...props } })

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes currentTab as missing', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.currentTab).toBe('missing')
  })

  it('tabs computed returns 3 tab objects', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.tabs).toHaveLength(3)
    const keys = state.tabs.map((t) => t.key)
    expect(keys).toContain('missing')
    expect(keys).toContain('installed')
    expect(keys).toContain('ignored')
  })

  it('words the empty state for the active missing/installed/ignored tab', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.emptySubtitle).toBe('no_missing_endpoints_subtitle')
    state.currentTab = 'ignored'
    await wrapper.vm.$nextTick()
    expect(state.emptySubtitle).toBe('no_ignored_endpoints_subtitle')
    // The global stub declares no props, so the binding surfaces as an attribute.
    const list = wrapper.findComponent({ name: 'FlotoComputerList' })
    expect(list.attributes('empty-subtitle') ?? list.props('emptySubtitle')).toBe(
      'no_ignored_endpoints_subtitle'
    )
  })

  it('allowActions is false when moduleName is PATCH and source is patch_scanning', () => {
    const wrapper = mountComponent({ resource: { source: 'patch_scanning' } })
    const state = wrapper.vm.$.setupState
    expect(state.allowActions).toBe(false)
  })

  it('allowActions is true when source is manual', () => {
    const wrapper = mountComponent({ resource: { source: 'manual' } })
    const state = wrapper.vm.$.setupState
    expect(state.allowActions).toBe(true)
  })

  it('handleRefresh emits refresh with endpoint', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleRefresh()
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('refresh')[0][0]).toEqual(['endpoint'])
  })

  it('getComputerList calls searchComputerBasedOnPatchApi with resourceId and currentTab', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.getComputerList({ name: 'x' }, [], 10, 0)
    expect(mockSearchComputerBasedOnPatchApi).toHaveBeenCalledWith(
      42,
      'missing',
      { name: 'x' },
      [],
      10,
      0
    )
  })

  it('handleFetchComputers calls searchComputerApi and excludes current items', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleFetchComputers({}, [], 10, 0, [{ id: 1 }, { id: 2 }])
    expect(mockSearchComputerApi).toHaveBeenCalledWith(
      expect.objectContaining({ excludedIds: [1, 2] }),
      [],
      10,
      0
    )
  })

  it('handleSubmit calls createComputerApi with resourceId and data', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleSubmit({ endpointIds: [1] })
    expect(mockCreateComputerApi).toHaveBeenCalledWith(42, { endpointIds: [1] })
  })

  it('handleBulkDelete calls manualpatchDeleteApi and emits refresh', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    await state.handleBulkDelete([1, 2])
    expect(mockManualpatchDeleteApi).toHaveBeenCalledWith(42, [1, 2])
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('refresh')[0][0]).toEqual(['endpoint'])
  })

  it('handleDelete calls manualpatchDeleteApi with single item id and emits refresh', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    await state.handleDelete({ id: 5 })
    expect(mockManualpatchDeleteApi).toHaveBeenCalledWith(42, [5])
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('refresh')[0][0]).toEqual(['endpoint'])
  })

  it('switches the missing/installed/ignored list from the pill switcher', async () => {
    const wrapper = mountComponent()
    wrapper.findComponent({ name: 'CustomTabs' }).vm.$emit('update:modelValue', 'installed')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.currentTab).toBe('installed')
  })

  describe('remote office filter', () => {
    it('searches remote offices without a page-size limit so every office is listed', async () => {
      const state = mountComponent().vm.$.setupState
      await state.searchRemoteOfficeOptions('hq')
      expect(mockGetRemoteOfficesApi).toHaveBeenCalledWith({ name: 'hq' })
    })

    it('prepends an All option to the fetched offices', async () => {
      const state = mountComponent().vm.$.setupState
      const result = await state.searchRemoteOfficeOptions('')
      expect(result.items).toEqual([
        { id: undefined, name: 'all' },
        { id: 7, name: 'HQ' },
      ])
    })

    it('maps offices to picker options', () => {
      const state = mountComponent().vm.$.setupState
      expect(state.transformRemoteOfficeOptions({ items: [{ id: 7, name: 'HQ' }] })).toEqual([
        { text: 'HQ', key: 7 },
      ])
    })
  })
})

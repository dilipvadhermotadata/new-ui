import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    OSAPPLICATION: 'osapplication',
  },
}))

const mockSearchOsApplicationApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@modules/patch/patch-api', () => ({
  searchOsApplicationApi: (...args) => mockSearchOsApplicationApi(...args),
}))

import OsApplicationList from '../os-application-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'scrollable', 'showNoData', 'moduleName', 'fetchFn', 'deleteFn', 'columns', 'selectable'],
  template: '<div><slot name="add-controls" :refreshList="() => {}" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(OsApplicationList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('OsApplicationList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('hasActions')).toBe(false)
    expect(wrapper.props('searchable')).toBe(false)
    expect(wrapper.props('scrollable')).toBe(false)
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('showNoData')).toBe(false)
    expect(wrapper.props('platformName')).toBe('windows')
    expect(wrapper.props('hiddenColumns')).toEqual(['vendorName'])
    expect(wrapper.props('hoverableActions')).toBe(false)
    expect(wrapper.props('manualPatch')).toBe(false)
  })

  it('tableColumns includes name and productType by default', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('productType')
  })

  it('tableColumns excludes vendorName by default', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('vendorName')
  })

  it('tableColumns includes vendorName when not in hiddenColumns', () => {
    const wrapper = mountComp({ hiddenColumns: [] })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('vendorName')
  })

  it('tableColumns includes actions when hasActions is true', () => {
    const wrapper = mountComp({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns excludes actions when hasActions is false', () => {
    const wrapper = mountComp({ hasActions: false })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('fetchOsApplicationFn calls searchOsApplicationApi with correct params', async () => {
    const wrapper = mountComp({ platformName: 'linux' })
    const state = wrapper.vm.$.setupState
    await state.fetchOsApplicationFn(10, 0)
    expect(mockSearchOsApplicationApi).toHaveBeenCalledWith(
      { platform: 'linux', name: '' },
      { quals: [] },
      10,
      0,
      undefined,
      {}
    )
  })

  it('fetchOsApplicationFn passes excludedIds filter when set', async () => {
    const wrapper = mountComp({ excludedIds: [1, 2] })
    const state = wrapper.vm.$.setupState
    await state.fetchOsApplicationFn(10, 0)
    expect(mockSearchOsApplicationApi).toHaveBeenCalledWith(
      expect.objectContaining({ excludedIds: [1, 2] }),
      expect.any(Object),
      10,
      0,
      undefined,
      {}
    )
  })

  it('fetchOsApplicationFn passes ids filter when set', async () => {
    const wrapper = mountComp({ ids: [3, 4] })
    const state = wrapper.vm.$.setupState
    await state.fetchOsApplicationFn(10, 0)
    expect(mockSearchOsApplicationApi).toHaveBeenCalledWith(
      expect.objectContaining({ ids: [3, 4] }),
      expect.any(Object),
      10,
      0,
      undefined,
      {}
    )
  })

  it('fetchOsApplicationFn adds productType=os and onlyAgentOs when manualPatch', async () => {
    const wrapper = mountComp({ manualPatch: true })
    const state = wrapper.vm.$.setupState
    await state.fetchOsApplicationFn(10, 0)
    expect(mockSearchOsApplicationApi).toHaveBeenCalledWith(
      expect.objectContaining({ productType: 'os' }),
      expect.any(Object),
      10,
      0,
      undefined,
      { onlyAgentOs: true }
    )
  })

  it('fetchOsApplicationFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchOsApplicationFn(10, 0)
    expect(customFn).toHaveBeenCalled()
    expect(mockSearchOsApplicationApi).not.toHaveBeenCalled()
  })

  it('deleteComputerFn calls custom deleteFn when provided', async () => {
    const deleteFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComp({ deleteFn })
    const state = wrapper.vm.$.setupState
    await state.deleteComputerFn({ id: 1 })
    expect(deleteFn).toHaveBeenCalledWith({ id: 1 })
  })

  it('deleteComputerFn resolves empty when no deleteFn', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = await state.deleteComputerFn({ id: 1 })
    expect(result).toEqual({})
  })

  it('stickActionFor adds item id', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 10 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).toContain(10)
  })

  it('unStickActionFor removes item id', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [10, 20]
    state.unStickActionFor({ id: 10 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).not.toContain(10)
    expect(state.actionSticked).toContain(20)
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    expect(typeof wrapper.vm.$.exposed.refresh).toBe('function')
  })
})

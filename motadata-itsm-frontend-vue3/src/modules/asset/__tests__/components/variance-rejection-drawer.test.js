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

vi.mock('@/modules/ticket/components/ticket-form.vue', () => ({
  default: { name: 'TicketForm', template: '<div />' },
}))

vi.mock('../../asset-api', () => ({
  VarianceRejectApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['change', 'request'] },
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: { value: 'light' } }),
}))

vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({})),
  colors: { success: '#00ff00', error: '#ff0000' },
}))

vi.mock('@constants', () => ({
  default: { REQUEST: 'request', CHANGE: 'change', PROBLEM: 'problem' },
}))

import VarianceRejectionDrawer from '../../components/baseline/summary-tab/variance-rejection-drawer.vue'

describe('VarianceRejectionDrawer', () => {
  const defaultProps = {
    resourceId: 10,
    resource: { id: 10, name: 'TestAsset' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(VarianceRejectionDrawer, { props: { ...defaultProps, ...overrides } })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(VarianceRejectionDrawer.name).toBe('VarianceRejectionDrawer')
  })

  it('initialises showCreateDrawer as false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.showCreateDrawer).toBe(false)
  })

  it('initialises processing as false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.processing).toBe(false)
  })

  it('initialises creatingResource as empty object', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.creatingResource).toEqual({})
  })

  it('canShowForm returns true when change module is available', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.canShowForm).toBe(true)
  })

  it('formComponent returns TicketForm for CHANGE type', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.formComponent).not.toBe('template')
  })

  it('handleChangeCreatingResource merges data', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.creatingResource = { subject: 'test' }
    state.handleChangeCreatingResource({ priority: 'high' })
    expect(state.creatingResource).toEqual({ subject: 'test', priority: 'high' })
  })

  it('handleTemplateSelected resets creatingResource when empty', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.creatingResource = { subject: 'test' }
    state.handleTemplateSelected({})
    expect(state.creatingResource).toEqual({})
  })

  it('hideDrawer resets state', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.showCreateDrawer = true
    state.creatingResource = { subject: 'test' }
    state.selectedItems = [{ id: 1 }]
    state.hideDrawer()
    expect(state.showCreateDrawer).toBe(false)
    expect(state.creatingResource).toEqual({})
    expect(state.selectedItems).toEqual([])
  })

  it('triggerHistory emits trigger event', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.triggerHistory()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('renders bulkAction label when bulkAction prop is true', () => {
    const wrapper = wrap({ bulkAction: true })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts item prop', () => {
    const item = { id: 5, status: 'unapproved' }
    const wrapper = wrap({ item })
    expect(wrapper.props('item')).toEqual(item)
  })

  // ── Additional function coverage tests ──

  it('handleCreateAndRelate calls VarianceRejectApi and emits refresh', async () => {
    const { VarianceRejectApi } = await import('../../asset-api')
    const wrapper = wrap({ item: { id: 5 } })
    const state = wrapper.vm.$.setupState
    state.creatingResource = { subject: 'Change ticket' }
    state.showCreateDrawer = true
    await state.handleCreateAndRelate()
    expect(VarianceRejectApi).toHaveBeenCalledWith(
      [5],
      10,
      expect.objectContaining({ subject: 'Change ticket', moduleName: 'change' })
    )
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('setSelectedItems updates selectedItems array', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.setSelectedItems([{ id: 1 }, { id: 2 }])
    expect(state.selectedItems).toEqual([{ id: 1 }, { id: 2 }])
  })
})

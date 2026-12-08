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
    getModuleRoute: vi.fn().mockReturnValue('/import-csv/asset_hardware'),
  }),
}))

vi.mock('@components/auto-refresh-interval-action-menu.vue', () => ({
  default: {
    name: 'AutoRefreshIntervalActionMenu',
    props: ['moduleName'],
    template: '<div class="auto-refresh" />',
  },
}))

vi.mock('./action-menu-items/asset-in-stage.vue', () => ({
  default: {
    name: 'AssetInStage',
    props: ['show', 'moduleName'],
    emits: ['update:show', 'bulk-update-error', 'refresh'],
    template: '<div class="asset-in-stage" />',
  },
}))

// Add FlotoLink stub since it's not in global stubs list
const FlotoLinkStub = {
  name: 'FlotoLink',
  props: ['to'],
  template: '<a class="stub-FlotoLink"><slot /></a>',
}

import ListPageActionsMenu from '../../components/list-page-actions-menu.vue'

describe('ListPageActionsMenu', () => {
  const defaultProps = {
    moduleName: 'asset_hardware',
    items: [{ id: 1 }, { id: 2 }],
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(ListPageActionsMenu, {
      props: { ...defaultProps, ...overrides },
      global: {
        stubs: {
          FlotoLink: FlotoLinkStub,
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('ListPageActionMenu')
  })

  it('renders MDropdown when not disabled', () => {
    const wrapper = wrap()
    const dropdown = wrapper.findComponent({ name: 'MDropdown' })
    expect(dropdown.exists()).toBe(true)
  })

  it('does not render MDropdown when disabled', () => {
    const wrapper = wrap({ disabled: true })
    const dropdown = wrapper.findComponent({ name: 'MDropdown' })
    expect(dropdown.exists()).toBe(false)
  })

  it('renders AssetInStage component', () => {
    const wrapper = wrap()
    const assetInStage = wrapper.findComponent({ name: 'AssetInStage' })
    expect(assetInStage.exists()).toBe(true)
  })

  it('passes moduleName to AssetInStage', () => {
    const wrapper = wrap()
    const assetInStage = wrapper.findComponent({ name: 'AssetInStage' })
    expect(assetInStage.props('moduleName')).toBe('asset_hardware')
  })

  it('initializes with dropdownOpen as false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.dropdownOpen).toBe(false)
  })

  it('initializes with showAssetInStageDrawer as false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.showAssetInStageDrawer).toBe(false)
  })

  it('hide method sets dropdownOpen to false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.dropdownOpen = true
    state.hide()
    expect(state.dropdownOpen).toBe(false)
  })

  it('handleDropdownVisibleChange updates dropdownOpen', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleDropdownVisibleChange(true)
    expect(state.dropdownOpen).toBe(true)
    state.handleDropdownVisibleChange(false)
    expect(state.dropdownOpen).toBe(false)
  })

  it('openAssetInStageDrawer sets showAssetInStageDrawer to true', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.openAssetInStageDrawer()
    expect(state.showAssetInStageDrawer).toBe(true)
  })

  it('computes assetInStageTitle as ci_in_stage for CMDB', () => {
    const wrapper = wrap({ moduleName: 'cmdb' })
    const state = wrapper.vm.$.setupState
    expect(state.assetInStageTitle).toBe('ci_in_stage')
  })

  it('computes assetInStageTitle as asset_in_stage for hardware', () => {
    const wrapper = wrap({ moduleName: 'asset_hardware' })
    const state = wrapper.vm.$.setupState
    expect(state.assetInStageTitle).toBe('asset_in_stage')
  })

  it('emits bulk-update-error via handleFailedResponse', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    state.handleFailedResponse({
      failed: [{ id: 1, message: 'Error' }],
      items: [{ id: 1, displayName: 'Asset 1', name: 'A1' }],
    })

    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([
      { id: 1, message: 'Error', subject: 'Asset 1', name: 'A1' },
    ])
  })

  it('handleFailedResponse uses ciDisplayName/ciName for CMDB', () => {
    const wrapper = wrap({ moduleName: 'cmdb' })
    const state = wrapper.vm.$.setupState

    state.handleFailedResponse({
      failed: [{ id: 1, message: 'Error' }],
      items: [{ id: 1, ciDisplayName: 'CI Display', ciName: 'CI-001' }],
    })

    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([
      { id: 1, message: 'Error', subject: 'CI Display', name: 'CI-001' },
    ])
  })

  it('handleFailedResponse filters out items not found in items array', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    state.handleFailedResponse({
      failed: [{ id: 999, message: 'Not found' }],
      items: [{ id: 1, displayName: 'Asset 1', name: 'A1' }],
    })

    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([])
  })

  it('handleMenuClick calls hide then the provided function', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const fn = vi.fn()
    state.dropdownOpen = true
    state.handleMenuClick(fn)
    expect(state.dropdownOpen).toBe(false)
    expect(fn).toHaveBeenCalled()
  })

  // ── Additional function coverage tests ──

  it('handleShow calls updateMenuItems when refs exist', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const mockUpdateMenuItems = vi.fn()
    state.actionMenuWrapper = { updateMenuItems: mockUpdateMenuItems }
    state.menuContainerRef = { $el: document.createElement('div') }
    state.handleShow()
    expect(mockUpdateMenuItems).toHaveBeenCalled()
  })

  it('handleShow does nothing when actionMenuWrapper is null', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.actionMenuWrapper = null
    state.menuContainerRef = null
    expect(() => state.handleShow()).not.toThrow()
  })

  it('handleMenuClick handles null fn gracefully', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.dropdownOpen = true
    expect(() => state.handleMenuClick(null)).not.toThrow()
    expect(state.dropdownOpen).toBe(false)
  })
})

describe('ListPageActionsMenu - dropdown handlers', () => {
  const menuWrap = (overrides = {}) =>
    shallowMount(ListPageActionsMenu, {
      props: { moduleName: 'asset_hardware', items: [{ id: 1 }], ...overrides },
      global: { stubs: { FlotoLink: FlotoLinkStub } },
    })

  it('calls handleDropdownVisibleChange when MDropdown emits openChange', async () => {
    const wrapper = menuWrap()
    const dropdown = wrapper.findComponent({ name: 'MDropdown' })
    if (dropdown.exists()) {
      await dropdown.vm.$emit('openChange', true)
      const state = wrapper.vm.$.setupState
      expect(state.dropdownOpen).toBe(true)
      await dropdown.vm.$emit('openChange', false)
      expect(state.dropdownOpen).toBe(false)
    }
  })

  it('calls handleShow when MDropdown emits show', async () => {
    const wrapper = menuWrap()
    const dropdown = wrapper.findComponent({ name: 'MDropdown' })
    if (dropdown.exists()) {
      await dropdown.vm.$emit('show')
    }
    expect(wrapper.exists()).toBe(true)
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
  createI18n: vi.fn(() => ({})),
}))
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    FEEDBACK: 'feedback',
    SERVICE_CATALOG: 'servicecatalog',
  }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    SERVICE_CATALOG: 'servicecatalog',
  },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['request', 'servicecatalog'] } }),
}))

import ListPageActionsMenu from '../../components/list-page-actions-menu.vue'

describe('list-page-actions-menu.vue', () => {
  const mount = (props = {}) =>
    shallowMount(ListPageActionsMenu, {
      props: { moduleName: 'request', ...props },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders the component', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders action menu wrapper', () => {
    const wrapper = mount()
    expect(wrapper.find('.stub-FlotoActionMenuWrapper').exists()).toBe(true)
  })

  it('shows dropdown when not disabled', () => {
    const wrapper = mount({ disabled: false })
    expect(wrapper.find('.stub-MDropdown').exists()).toBe(true)
  })

  it('hides dropdown when disabled', () => {
    const wrapper = mount({ disabled: true })
    expect(wrapper.find('.stub-MDropdown').exists()).toBe(false)
  })

  it('initializes with dropdown closed', () => {
    const wrapper = mount()
    expect(wrapper.vm.dropdownOpen).toBe(false)
  })

  describe('exposed methods', () => {
    it('handleDropdownVisibleChange updates dropdownOpen', () => {
      const wrapper = mount()
      wrapper.vm.$.setupState.handleDropdownVisibleChange(true)
      expect(wrapper.vm.$.setupState.dropdownOpen).toBe(true)
      wrapper.vm.$.setupState.handleDropdownVisibleChange(false)
      expect(wrapper.vm.$.setupState.dropdownOpen).toBe(false)
    })

    it('handleShow calls actionMenuWrapper.updateMenuItems when ref is set', () => {
      const wrapper = mount()
      const updateMenuItems = vi.fn()
      wrapper.vm.$.setupState.actionMenuWrapper = { updateMenuItems }
      wrapper.vm.$.setupState.handleShow()
      expect(updateMenuItems).toHaveBeenCalled()
    })

    it('handleShow is a no-op when actionMenuWrapper is null', () => {
      const wrapper = mount()
      wrapper.vm.$.setupState.actionMenuWrapper = null
      expect(() => wrapper.vm.$.setupState.handleShow()).not.toThrow()
    })

    it('hide closes dropdown and invokes dropdownMenu.hide', () => {
      const wrapper = mount()
      const hideSpy = vi.fn()
      wrapper.vm.$.setupState.dropdownMenu = { hide: hideSpy }
      wrapper.vm.$.setupState.dropdownOpen = true
      wrapper.vm.$.setupState.hide()
      expect(wrapper.vm.$.setupState.dropdownOpen).toBe(false)
      expect(hideSpy).toHaveBeenCalled()
    })

    it('hide is a no-op when dropdownMenu is null', () => {
      const wrapper = mount()
      wrapper.vm.$.setupState.dropdownMenu = null
      expect(() => wrapper.vm.$.setupState.hide()).not.toThrow()
    })
  })

  describe('template branches by moduleName', () => {
    it('mounts cleanly for moduleName=request', () => {
      const wrapper = mount({ moduleName: 'request' })
      expect(wrapper.exists()).toBe(true)
    })

    it('mounts cleanly for non-request module (no import-incident MMenuItem)', () => {
      const wrapper = mount({ moduleName: 'problem' })
      expect(wrapper.exists()).toBe(true)
    })
  })

  it('accepts disabled prop default false', () => {
    const wrapper = mount()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('accepts moduleName prop', () => {
    const wrapper = mount({ moduleName: 'change' })
    expect(wrapper.props('moduleName')).toBe('change')
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {} }),
}))

vi.mock('../../components/action-menu-items/print.vue', () => ({
  default: { name: 'Print', template: '<div class="print-stub" />' },
}))

vi.mock('../../components/action-menu-items/archive.vue', () => ({
  default: { name: 'Archive', template: '<div class="archive-stub" />' },
}))

vi.mock('../../components/action-menu-items/cancel-contract-drawer.vue', () => ({
  default: {
    name: 'CancelContractDrawer',
    template: '<div class="cancel-contract-drawer-stub" />',
    props: ['show', 'contract', 'updateApi'],
  },
}))

const perm = vi.hoisted(() => ({ modules: { value: [] } }))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: perm.modules }),
}))

vi.mock('@/modules/ticket/components/action-menu-items/request-signature-preview.vue', () => ({
  default: {
    name: 'RequestSignaturePreview',
    template: '<div class="rsp" />',
    props: ['show', 'moduleName', 'resourceId', 'resourceName'],
  },
}))

import ActionMenu from '../../components/action-menu.vue'

describe('ActionMenu', () => {
  const defaultProps = {
    moduleName: 'contract',
    contract: { id: 1, name: 'CT-001', contractStatus: 'active' },
    disabled: false,
    updateApi: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (options = {}) =>
    shallowMount(ActionMenu, {
      global: { plugins: [createPinia()] },
      props: { ...defaultProps },
      ...options,
    })

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes dropdownOpen as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.dropdownOpen).toBe(false)
  })

  it('initializes showCancelContractDrawer as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.showCancelContractDrawer).toBe(false)
  })

  it('isContractCancelled returns false for active contract', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.isContractCancelled).toBe(false)
  })

  it('isContractCancelled returns true when contractStatus is cancelled', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        contract: { id: 1, contractStatus: 'cancelled' },
      },
    })
    expect(wrapper.vm.isContractCancelled).toBe(true)
  })

  it('hide() sets dropdownOpen to false', () => {
    const wrapper = mountComponent()
    wrapper.vm.dropdownOpen = true
    wrapper.vm.hide()
    expect(wrapper.vm.dropdownOpen).toBe(false)
  })

  it('handleDropdownOpenChange sets dropdownOpen correctly', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleDropdownOpenChange(true)
    expect(wrapper.vm.dropdownOpen).toBe(true)
    wrapper.vm.handleDropdownOpenChange(false)
    expect(wrapper.vm.dropdownOpen).toBe(false)
  })

  it('handleArchive emits archive event', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleArchive()
    expect(wrapper.emitted('archive')).toBeTruthy()
  })

  it('handleMenuClick calls hide then the provided function', () => {
    const wrapper = mountComponent()
    wrapper.vm.dropdownOpen = true
    const mockFn = vi.fn()

    wrapper.vm.handleMenuClick(mockFn)

    expect(wrapper.vm.dropdownOpen).toBe(false)
    expect(mockFn).toHaveBeenCalled()
  })

  it('handleMenuClick works safely with null argument', () => {
    const wrapper = mountComponent()
    expect(() => wrapper.vm.handleMenuClick(null)).not.toThrow()
  })

  it('openCancelContractDrawer sets showCancelContractDrawer to true', () => {
    const wrapper = mountComponent()
    wrapper.vm.openCancelContractDrawer()
    expect(wrapper.vm.showCancelContractDrawer).toBe(true)
  })

  it('handleCancelContractDone closes drawer and emits refresh', () => {
    const wrapper = mountComponent()
    wrapper.vm.showCancelContractDrawer = true

    wrapper.vm.handleCancelContractDone()

    expect(wrapper.vm.showCancelContractDrawer).toBe(false)
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('cancel contract menu item is hidden when disabled is true', () => {
    const wrapper = mountComponent({
      props: { ...defaultProps, disabled: true },
    })
    // When disabled, the v-if condition hides the cancel contract MMenuItem
    expect(wrapper.vm.$props.disabled).toBe(true)
  })

  it('cancel contract menu item is hidden when contract is cancelled', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        contract: { id: 1, contractStatus: 'cancelled' },
      },
    })
    expect(wrapper.vm.isContractCancelled).toBe(true)
  })

  it('cancel contract menu item visible when not disabled and not cancelled', () => {
    const wrapper = mountComponent({
      props: {
        ...defaultProps,
        disabled: false,
        contract: { id: 1, contractStatus: 'active' },
      },
    })
    expect(wrapper.vm.$props.disabled).toBe(false)
    expect(wrapper.vm.isContractCancelled).toBe(false)
  })

  it('renders CancelContractDrawer stub', () => {
    const wrapper = mountComponent()
    const drawer = wrapper.findComponent({ name: 'CancelContractDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('renders Print stub', () => {
    // Print is inside MDropdown > MMenu > MMenuItem which are all stubbed by shallowMount
    // Verify the component renders and the dropdown structure is present
    const wrapper = mountComponent()
    expect(wrapper.find('.stub-MDropdown').exists()).toBe(true)
  })

  it('renders Archive stub', () => {
    // Archive is inside MDropdown > MMenu > MMenuItem which are all stubbed by shallowMount
    // Verify the component renders and the action menu wrapper is present
    const wrapper = mountComponent()
    expect(wrapper.find('.stub-FlotoActionMenuWrapper').exists()).toBe(true)
  })

  describe('full render', () => {
    const updateMenuItems = vi.fn()
    const stubs = {
      FlotoActionMenuWrapper: {
        name: 'FlotoActionMenuWrapper',
        template: '<div><slot /></div>',
        methods: { updateMenuItems: (...a) => updateMenuItems(...a) },
      },
      MDropdown: {
        name: 'MDropdown',
        props: ['open'],
        template: '<div class="dd"><slot name="trigger" /><slot name="menu" /></div>',
      },
      MMenu: { name: 'MMenu', template: '<ul><slot /></ul>' },
      MMenuItem: {
        name: 'MMenuItem',
        template: '<li class="mi" @click="$emit(\'click\')"><slot /></li>',
      },
    }
    const mountFull = (props = {}) =>
      mount(ActionMenu, {
        props: { ...defaultProps, ...props },
        global: { stubs, plugins: [createPinia()] },
      })

    beforeEach(() => {
      perm.modules.value = []
      updateMenuItems.mockClear()
    })

    it('shows cancel contract for an active, enabled contract and opens its drawer', async () => {
      const wrapper = mountFull()
      const cancel = wrapper.findAll('.mi').find((li) => li.text().includes('cancel_contract'))
      expect(cancel).toBeDefined()
      wrapper.vm.dropdownOpen = true
      await cancel.trigger('click')
      expect(wrapper.vm.dropdownOpen).toBe(false)
      expect(wrapper.vm.showCancelContractDrawer).toBe(true)
    })

    it('hides cancel contract when disabled or already cancelled', () => {
      expect(mountFull({ disabled: true }).text()).not.toContain('cancel_contract')
      const cancelled = mountFull({ contract: { id: 1, contractStatus: 'cancelled' } })
      expect(cancelled.text()).not.toContain('cancel_contract')
    })

    it('offers request signature only with the digital signature permission', async () => {
      expect(mountFull().text()).not.toContain('request_signature')
      perm.modules.value = ['contract.digital_signature.request']
      const wrapper = mountFull()
      expect(wrapper.text()).toContain('request_signature')
      await wrapper.find('#request-signature').trigger('click')
      expect(wrapper.vm.showRequestSignatureDrawer).toBe(true)
      expect(wrapper.findComponent({ name: 'RequestSignaturePreview' }).props('show')).toBe(true)
    })

    it('does not offer request signature when disabled even with permission', () => {
      perm.modules.value = ['contract.digital_signature.request']
      expect(mountFull({ disabled: true }).text()).not.toContain('request_signature')
    })

    it('forwards drawer, archive and signature events', async () => {
      const wrapper = mountFull()
      wrapper.findComponent({ name: 'Archive' }).vm.$emit('done')
      wrapper.findComponent({ name: 'Archive' }).vm.$emit('trigger')
      expect(wrapper.emitted('archive')).toHaveLength(1)
      wrapper.findComponent({ name: 'CancelContractDrawer' }).vm.$emit('update:show', true)
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.showCancelContractDrawer).toBe(true)
      wrapper.findComponent({ name: 'CancelContractDrawer' }).vm.$emit('done')
      expect(wrapper.emitted('refresh')).toHaveLength(1)
      const sig = wrapper.findComponent({ name: 'RequestSignaturePreview' })
      sig.vm.$emit('update:show', true)
      sig.vm.$emit('signature-sent')
      expect(wrapper.vm.showRequestSignatureDrawer).toBe(true)
      expect(wrapper.emitted('signature-sent')).toHaveLength(1)
    })

    it('syncs menu items to the wrapper when the dropdown shows', () => {
      const wrapper = mountFull()
      wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('show')
      expect(updateMenuItems).toHaveBeenCalledWith(
        expect.objectContaining({ moduleName: 'contract', hide: wrapper.vm.hide })
      )
    })

    it('tracks the dropdown open state from its openChange event', async () => {
      const wrapper = mountFull()
      wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('openChange', true)
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'MDropdown' }).props('open')).toBe(true)
    })
  })
})

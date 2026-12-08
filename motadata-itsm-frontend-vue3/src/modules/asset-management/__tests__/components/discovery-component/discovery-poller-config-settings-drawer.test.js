import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getDiscoveryPollerConfigSettingsApi: vi.fn(() => Promise.resolve({ refreshCycle: 5 })),
  updateDiscoveryPollerConfigSettingsApi: vi.fn(() => Promise.resolve({ refreshCycle: 10 })),
}))

import DiscoveryPollerConfigSettingsDrawer from '@/modules/asset-management/components/discovery-component/discovery-poller-config-settings-drawer.vue'

describe('DiscoveryPollerConfigSettingsDrawer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(DiscoveryPollerConfigSettingsDrawer, {
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen defaults to false', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('cancelAction closes drawer', () => {
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('handleSubmit calls updateDiscoveryPollerConfigSettingsApi', async () => {
    const { updateDiscoveryPollerConfigSettingsApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    await wrapper.vm.handleSubmit()
    expect(updateDiscoveryPollerConfigSettingsApi).toHaveBeenCalled()
  })

  it('handleSubmit closes drawer after update', async () => {
    wrapper.vm.isDrawerOpen = true
    await wrapper.vm.handleSubmit()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })
})

describe('DiscoveryPollerConfigSettingsDrawer - drawer flow', () => {
  const submitSlot = vi.fn()
  const hideSlot = vi.fn()
  const DrawerFormStub = {
    name: 'FlotoDrawerForm',
    props: ['open'],
    emits: ['submit', 'cancel'],
    setup:
      (_, { slots }) =>
      () => [
        slots.header?.(),
        slots.default?.(),
        slots.actions?.({ submit: submitSlot, hide: hideSlot, processing: false }),
      ],
  }
  const build = (slots = {}) =>
    mount(DiscoveryPollerConfigSettingsDrawer, {
      slots,
      global: { plugins: [createPinia()], stubs: { FlotoDrawerForm: DrawerFormStub } },
    })

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders the default settings button unless a slot replaces it', () => {
    expect(build().find('#settings-btn').exists()).toBe(true)
    expect(build({ default: '<b class="custom" />' }).find('#settings-btn').exists()).toBe(false)
  })

  it('clicking the trigger loads settings and opens the drawer after 400ms', async () => {
    const wrapper = build()
    await wrapper.find('a').trigger('click')
    await vi.advanceTimersByTimeAsync(0)
    expect(wrapper.vm.formData.refreshCycle).toBe(5)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    await vi.advanceTimersByTimeAsync(400)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    expect(wrapper.findComponent(DrawerFormStub).props('open')).toBe(true)
  })

  it('refresh cycle input and form item write into formData', async () => {
    const wrapper = build()
    wrapper.findComponent({ name: 'MInputNumber' }).vm.$emit('update:modelValue', 15)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.refreshCycle).toBe(15)
    wrapper.findComponent({ name: 'FlotoFormItem' }).vm.$emit('update:modelValue', 20)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.refreshCycle).toBe(20)
  })

  it('drawer cancel closes it', async () => {
    const wrapper = build()
    wrapper.vm.isDrawerOpen = true
    wrapper.findComponent(DrawerFormStub).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('drawer submit saves the form data, merges the response and closes', async () => {
    const { updateDiscoveryPollerConfigSettingsApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    const wrapper = build()
    wrapper.vm.formData.refreshCycle = 12
    wrapper.vm.isDrawerOpen = true
    wrapper.findComponent(DrawerFormStub).vm.$emit('submit')
    await vi.advanceTimersByTimeAsync(0)
    expect(updateDiscoveryPollerConfigSettingsApi).toHaveBeenCalledTimes(1)
    // the same reactive object is sent and then overwritten by the response
    expect(updateDiscoveryPollerConfigSettingsApi.mock.calls[0][0]).toBe(wrapper.vm.formData)
    expect(wrapper.vm.formData.refreshCycle).toBe(10)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('action buttons call the slot submit and hide', async () => {
    const wrapper = build()
    await wrapper.find('#update-btn').trigger('click')
    await wrapper.find('#cancel-btn').trigger('click')
    expect(submitSlot).toHaveBeenCalled()
    expect(hideSlot).toHaveBeenCalled()
  })
})

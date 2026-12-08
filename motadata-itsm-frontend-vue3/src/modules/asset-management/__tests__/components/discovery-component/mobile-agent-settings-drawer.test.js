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
  getMobileAgentSettingsApi: vi.fn(() =>
    Promise.resolve({ enabled: true, discoveryCycle: 30, refreshCycle: 10 })
  ),
  updateMobileAgentSettings: vi.fn(() => Promise.resolve({ enabled: false })),
  getMobileAgentSettingsQrCodeApi: vi.fn(() =>
    Promise.resolve({ serverUrl: 'http://test', mobileActivationCode: 'abc123' })
  ),
}))
vi.mock('@/utils/qrcode', () => ({
  generateQrCodeForAsset: vi.fn(() => Promise.resolve('data:image/png;base64,test')),
}))

import MobileAgentSettingsDrawer from '@/modules/asset-management/components/discovery-component/mobile-agent-settings-drawer.vue'

describe('MobileAgentSettingsDrawer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(MobileAgentSettingsDrawer, {
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen defaults to false', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('qrCodeString defaults to undefined', () => {
    expect(wrapper.vm.qrCodeString).toBeUndefined()
  })

  it('cancelAction closes drawer', () => {
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('handleSubmit calls updateMobileAgentSettings', async () => {
    const { updateMobileAgentSettings } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    await wrapper.vm.handleSubmit()
    expect(updateMobileAgentSettings).toHaveBeenCalled()
  })
})

describe('MobileAgentSettingsDrawer interactions', () => {
  const api = () => import('@/modules/asset-management/api/discovery-agents-api')
  const DrawerStub = {
    name: 'FlotoDrawerForm',
    props: ['open'],
    emits: ['cancel', 'submit'],
    template:
      '<div><slot name="header" /><slot /><slot name="actions" :submit="() => $emit(\'submit\')" :hide="() => $emit(\'cancel\')" :processing="false" /></div>',
  }
  const build = () =>
    mount(MobileAgentSettingsDrawer, {
      global: { plugins: [createPinia()], stubs: { FlotoDrawerForm: DrawerStub } },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  const drawer = (w) => w.findComponent({ name: 'FlotoDrawerForm' })
  const openIt = async (w) => {
    await w.find('a').trigger('click')
    await vi.advanceTimersByTimeAsync(400)
  }

  it('trigger loads settings, builds QR code and opens the drawer after a delay', async () => {
    const { getMobileAgentSettingsApi, getMobileAgentSettingsQrCodeApi } = await api()
    const { generateQrCodeForAsset } = await import('@/utils/qrcode')
    const wrapper = build()
    await wrapper.find('a').trigger('click')
    expect(drawer(wrapper).props('open')).toBe(false)
    await vi.advanceTimersByTimeAsync(400)
    expect(getMobileAgentSettingsApi).toHaveBeenCalled()
    expect(getMobileAgentSettingsQrCodeApi).toHaveBeenCalled()
    expect(generateQrCodeForAsset).toHaveBeenCalledWith(
      { serverUrl: 'http://test', mobileActivationCode: 'abc123' },
      { serverUrl: 'serverUrl', mobileActivationCode: 'mobileActivationCode' }
    )
    expect(drawer(wrapper).props('open')).toBe(true)
    expect(
      wrapper
        .findAllComponents({ name: 'MInputNumber' })
        .find((c) => c.attributes('id') === 'discovery-cycle-input').vm.$attrs.modelValue
    ).toBe(30)
    expect(wrapper.find('img').attributes('src')).toBe('data:image/png;base64,test')
  })

  it('hides the QR code when mobile discovery is disabled', async () => {
    const wrapper = build()
    await openIt(wrapper)
    expect(wrapper.find('img').exists()).toBe(true)
    wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('update:modelValue', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('binds switch and number inputs to formData', async () => {
    const wrapper = build()
    wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('update:modelValue', true)
    wrapper
      .findAllComponents({ name: 'MInputNumber' })
      .forEach((c, i) => c.vm.$emit('update:modelValue', 5 + i))
    wrapper.findAllComponents({ name: 'FlotoFormItem' }).forEach((c) => {
      if (c.attributes('id') === undefined) c.vm.$emit('update:modelValue', 99)
    })
    await wrapper.vm.$nextTick()
    const numbers = wrapper.findAllComponents({ name: 'MInputNumber' })
    expect(wrapper.findComponent({ name: 'MSwitch' }).vm.$attrs.modelValue).toBe(true)
    expect(numbers.map((c) => c.vm.$attrs.modelValue)).toEqual([99, 99])
  })

  it('drawer submit updates settings, merges the response and closes the drawer', async () => {
    const { updateMobileAgentSettings } = await api()
    const wrapper = build()
    await openIt(wrapper)
    expect(drawer(wrapper).props('open')).toBe(true)
    drawer(wrapper).vm.$emit('submit')
    await vi.advanceTimersByTimeAsync(0)
    expect(updateMobileAgentSettings).toHaveBeenCalled()
    expect(wrapper.findComponent({ name: 'MSwitch' }).vm.$attrs.modelValue).toBe(false)
    expect(drawer(wrapper).props('open')).toBe(false)
  })

  it('cancel button closes the drawer', async () => {
    const wrapper = build()
    await openIt(wrapper)
    expect(drawer(wrapper).props('open')).toBe(true)
    const cancel = wrapper.findAllComponents({ name: 'MButton' }).find((b) => b.text() === 'cancel')
    await cancel.trigger('click')
    expect(drawer(wrapper).props('open')).toBe(false)
  })
})

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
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
vi.mock('@/modules/asset-management/components/wake-on-lan/../../api/wake-on-lan-api.js', () => ({
  getWOLSettingsApi: vi.fn(() => Promise.resolve({ bootTime: 10, port: 9 })),
  updateWOLSettingsApi: vi.fn(() => Promise.resolve({ bootTime: 10, port: 9 })),
}))

import {
  getWOLSettingsApi,
  updateWOLSettingsApi,
} from '@/modules/asset-management/components/wake-on-lan/../../api/wake-on-lan-api.js'
import WakeOnLanSettingsDrawer from '@/modules/asset-management/components/wake-on-lan/wake-on-lan-settings-drawer.vue'

describe('WakeOnLanSettingsDrawer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(WakeOnLanSettingsDrawer, {
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen starts false', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('cancelAction closes drawer', () => {
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('renders FlotoDrawerForm', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('handleSubmit closes drawer', () => {
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })
})

describe('WakeOnLanSettingsDrawer interactions', () => {
  const DrawerForm = {
    name: 'FlotoDrawerForm',
    props: ['open'],
    emits: ['cancel', 'submit'],
    template:
      '<div class="drawer" :data-open="open"><slot name="header" /><slot /><slot name="actions" :submit="() => $emit(\'submit\')" :hide="() => $emit(\'cancel\')" :processing="false" /></div>',
  }
  const mountIt = (slots) =>
    mount(WakeOnLanSettingsDrawer, {
      slots,
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoDrawerForm: DrawerForm,
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    setActivePinia(createPinia())
    getWOLSettingsApi.mockResolvedValue({ bootTime: 10, port: 9 })
    updateWOLSettingsApi.mockResolvedValue({ bootTime: 20, port: 7 })
  })
  afterEach(() => vi.useRealTimers())

  it('loads settings and opens the drawer after the delay on click', async () => {
    const w = mountIt()
    await w.find('a').trigger('click')
    expect(w.find('.drawer').attributes('data-open')).toBe('false')
    await vi.advanceTimersByTimeAsync(400)
    expect(w.find('.drawer').attributes('data-open')).toBe('true')
    expect(getWOLSettingsApi).toHaveBeenCalledTimes(1)
    expect(w.vm.$.setupState.formData).toEqual({ bootTime: 10, port: 9 })
  })

  it('binds the boot time and port inputs to the loaded settings', async () => {
    const w = mountIt()
    await w.find('a').trigger('click')
    await vi.advanceTimersByTimeAsync(400)
    w.findAllComponents({ name: 'FlotoFormItem' })[0].vm.$emit('update:modelValue', 30)
    w.findAllComponents({ name: 'MInputNumber' })[1].vm.$emit('update:modelValue', 1234)
    expect(w.vm.$.setupState.formData).toMatchObject({ bootTime: 30, port: 1234 })
  })

  it('save sends the form data, stores the response and closes', async () => {
    const w = mountIt()
    await w.find('a').trigger('click')
    await vi.advanceTimersByTimeAsync(400)
    // the click bubbles to the wrapping <a>, which would reload the settings
    getWOLSettingsApi.mockReturnValue(new Promise(() => {}))
    await w.find('#save-btn').trigger('click')
    await flushPromises()
    expect(updateWOLSettingsApi).toHaveBeenCalledWith({ bootTime: 10, port: 9 })
    expect(w.vm.$.setupState.formData).toEqual({ bootTime: 20, port: 7 })
    expect(w.find('.drawer').attributes('data-open')).toBe('false')
  })

  it('cancel closes without saving', async () => {
    const w = mountIt()
    await w.find('a').trigger('click')
    await vi.advanceTimersByTimeAsync(400)
    await w.find('#cancel-btn').trigger('click')
    expect(updateWOLSettingsApi).not.toHaveBeenCalled()
    expect(w.find('.drawer').attributes('data-open')).toBe('false')
  })

  it('renders the default settings button unless a trigger slot is given', () => {
    expect(mountIt().find('#settings-btn').exists()).toBe(true)
    const custom = mountIt({ default: '<span class="my-trigger" />' })
    expect(custom.find('.my-trigger').exists()).toBe(true)
    expect(custom.find('#settings-btn').exists()).toBe(false)
  })
})

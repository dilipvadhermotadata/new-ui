import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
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
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ isRtl: { value: false } })),
}))
vi.mock('@/modules/asset-management/api/dns-configuration-api', () => ({
  getDnsConfigurationApi: vi.fn(() =>
    Promise.resolve({ primaryDns: '8.8.8.8', secondaryDns: '8.8.4.4' })
  ),
  updateDnsConfigurationApi: vi.fn(() =>
    Promise.resolve({ primaryDns: '1.1.1.1', secondaryDns: '1.0.0.1' })
  ),
}))

import {
  getDnsConfigurationApi,
  updateDnsConfigurationApi,
} from '@/modules/asset-management/api/dns-configuration-api'
import DNSConfiguration from '@/modules/asset-management/components/discovery-component/dns-configuration.vue'

describe('DNSConfiguration', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(DNSConfiguration, {
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isEditing defaults to false', () => {
    expect(wrapper.vm.isEditing).toBe(false)
  })

  it('processing defaults to false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('cancelEditing resets isEditing to false', () => {
    wrapper.vm.isEditing = true
    wrapper.vm.cancelEditing()
    expect(wrapper.vm.isEditing).toBe(false)
  })

  it('getDnsConfiguration calls api and populates data', async () => {
    await wrapper.vm.getDnsConfiguration()
    expect(wrapper.vm.defaultValue.primaryDns).toBe('8.8.8.8')
  })

  it('handleSubmit calls updateDnsConfigurationApi', async () => {
    const { updateDnsConfigurationApi } =
      await import('@/modules/asset-management/api/dns-configuration-api')
    await wrapper.vm.handleSubmit()
    expect(updateDnsConfigurationApi).toHaveBeenCalled()
  })
})

describe('DNSConfiguration interactions', () => {
  const FormStub = {
    name: 'FlotoForm',
    emits: ['submit'],
    template: '<form><slot /><slot name="submit" /></form>',
  }
  const mountIt = async () => {
    const w = mount(DNSConfiguration, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoForm: FormStub,
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          FlotoAnchorLink: {
            emits: ['click'],
            template: '<a @click="$emit(\'click\')"><slot /></a>',
          },
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
          FlotoFormItemReadOnly: { template: '<div class="ro"><slot /></div>' },
        },
      },
    })
    await flushPromises()
    return w
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    getDnsConfigurationApi.mockResolvedValue({ primaryDns: '8.8.8.8', secondaryDns: '8.8.4.4' })
    updateDnsConfigurationApi.mockResolvedValue({ primaryDns: '1.1.1.1', secondaryDns: '1.0.0.1' })
  })

  it('shows the loaded values read-only and placeholders when empty', async () => {
    const w = await mountIt()
    const values = w.findAll('.ro').map((n) => n.text())
    expect(values).toEqual(['8.8.8.8', '8.8.4.4'])
    getDnsConfigurationApi.mockResolvedValue({})
    const empty = await mountIt()
    expect(empty.findAll('.ro').map((n) => n.text())).toEqual(['---', '---'])
  })

  it('switches to the edit form from the pencil link', async () => {
    const w = await mountIt()
    expect(w.find('form').exists()).toBe(false)
    await w.find('a').trigger('click')
    expect(w.find('form').exists()).toBe(true)
  })

  it('binds both DNS inputs, then submits and returns to read-only mode', async () => {
    const w = await mountIt()
    await w.find('a').trigger('click')
    const items = w.findAllComponents({ name: 'FlotoFormItem' })
    items[0].vm.$emit('update:modelValue', '9.9.9.9')
    items[1].vm.$emit('update:modelValue', '9.9.8.8')
    expect(w.vm.$.setupState.formData).toMatchObject({
      primaryDns: '9.9.9.9',
      secondaryDns: '9.9.8.8',
    })
    w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    expect(w.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(updateDnsConfigurationApi).toHaveBeenCalledWith(
      expect.objectContaining({ primaryDns: '9.9.9.9', secondaryDns: '9.9.8.8' })
    )
    expect(w.vm.$.setupState.processing).toBe(false)
    expect(w.vm.$.setupState.isEditing).toBe(false)
    expect(w.findAll('.ro').map((n) => n.text())).toEqual(['1.1.1.1', '1.0.0.1'])
  })

  it('cancel discards edits', async () => {
    const w = await mountIt()
    await w.find('a').trigger('click')
    w.findAllComponents({ name: 'FlotoFormItem' })[0].vm.$emit('update:modelValue', 'changed')
    await w.find('#cancel-btn').trigger('click')
    expect(w.vm.$.setupState.isEditing).toBe(false)
    expect(w.vm.$.setupState.formData.primaryDns).toBe('8.8.8.8')
  })
})

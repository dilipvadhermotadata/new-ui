import { describe, it, expect, vi, beforeEach } from 'vitest'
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
vi.mock('@/modules/remote-deployment/remote-deployment-api', () => ({
  updateApi: vi.fn(() => Promise.resolve({})),
}))

import UpdateConfiguration from '../../../components/asset-configuration/update-configuration.vue'

describe('UpdateConfiguration', () => {
  const resource = {
    id: 1,
    displayName: 'Config 1',
    deploymentPolicyId: 10,
    enableRetryForFail: false,
    retryCount: 3,
    notifiedTechnicians: [],
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(UpdateConfiguration, {
      props: { moduleName: 'asset_configuration', resource, show: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts show prop', () => {
    const wrapper = shallowMount(UpdateConfiguration, {
      props: { moduleName: 'asset_configuration', resource, show: false },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('show')).toBe(false)
  })

  it('accepts resource prop', () => {
    const wrapper = shallowMount(UpdateConfiguration, {
      props: { moduleName: 'asset_configuration', resource, show: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('resource')).toEqual(resource)
  })

  it('cancelAction emits update:show false', () => {
    const wrapper = shallowMount(UpdateConfiguration, {
      props: { moduleName: 'asset_configuration', resource, show: true },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.cancelAction()
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })

  it('renders with show false (drawer closed)', () => {
    const wrapper = shallowMount(UpdateConfiguration, {
      props: { moduleName: 'asset_configuration', resource, show: false },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })
})

describe('UpdateConfiguration - form behaviour', () => {
  const resource = {
    id: 1,
    displayName: 'Config 1',
    deploymentPolicyId: 10,
    enableRetryForFail: true,
    retryCount: 3,
    notifiedTechnicians: [],
  }
  const submitSlot = vi.fn()
  const DrawerFormStub = {
    name: 'FlotoDrawerForm',
    props: ['open'],
    emits: ['submit', 'cancel'],
    setup:
      (_, { slots }) =>
      () => [slots.header?.(), slots.default?.(), slots.actions?.({ submit: submitSlot })],
  }
  const build = (props = {}) =>
    mount(UpdateConfiguration, {
      props: { moduleName: 'asset_configuration', resource, show: true, ...props },
      global: { plugins: [createPinia()], stubs: { FlotoDrawerForm: DrawerFormStub } },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the header and seeds the form from the resource', () => {
    const wrapper = build()
    expect(wrapper.text()).toContain('update_configuration')
    expect(wrapper.vm.formData).toEqual(resource)
    expect(wrapper.findComponent(DrawerFormStub).props('open')).toBe(true)
  })

  it('shows the retry count only while retry is enabled', async () => {
    const wrapper = build()
    expect(wrapper.find('#retry-count-input').exists()).toBe(true)
    wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('update:checked', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.enableRetryForFail).toBe(false)
    expect(wrapper.find('#retry-count-input').exists()).toBe(false)
  })

  it('model updates write into the form data', async () => {
    const wrapper = build()
    wrapper.findAllComponents({ name: 'FlotoDatePicker' }).forEach((p, i) => {
      p.vm.$emit('update:modelValue', 100 + i)
    })
    wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).vm.$emit('update:modelValue', [5])
    wrapper.findAllComponents({ name: 'FlotoFormItem' }).forEach((i) => {
      if (['display-name-input', 'retry-count-input'].includes(i.attributes('id'))) {
        i.vm.$emit('update:modelValue', 'v')
      }
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.installAfterTime).toBe(100)
    expect(wrapper.vm.formData.expireTime).toBe(101)
    expect(wrapper.vm.formData.notifiedTechnicians).toEqual([5])
    expect(wrapper.vm.formData.displayName).toBe('v')
    expect(wrapper.vm.formData.retryCount).toBe('v')
  })

  it('a new resource prop replaces the form data with a clone', async () => {
    const wrapper = build()
    const next = { id: 2, displayName: 'Other' }
    await wrapper.setProps({ resource: next })
    expect(wrapper.vm.formData).toEqual(next)
    expect(wrapper.vm.formData).not.toBe(next)
  })

  it('starts with empty form data without a resource', () => {
    expect(build({ resource: undefined }).vm.formData).toEqual({})
  })

  it('cancel restores the resource values and closes the drawer', async () => {
    const wrapper = build()
    wrapper.vm.formData.displayName = 'edited'
    wrapper.findComponent(DrawerFormStub).vm.$emit('cancel')
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
    expect(wrapper.vm.formData.displayName).toBe('Config 1')
    wrapper.vm.formData.displayName = 'edited'
    await wrapper.find('#cancel-btn').trigger('click')
    expect(wrapper.vm.formData.displayName).toBe('Config 1')
  })

  it('cancel without a resource resets to an empty form', () => {
    const wrapper = build({ resource: undefined })
    wrapper.vm.formData.x = 1
    wrapper.vm.cancelAction()
    expect(wrapper.vm.formData).toEqual({})
  })

  it('the update button triggers the slot submit', async () => {
    const wrapper = build()
    await wrapper.find('#update-btn').trigger('click')
    expect(submitSlot).toHaveBeenCalled()
  })

  it('submit updates through the api, closes and asks for a refresh', async () => {
    const { updateApi } = await import('@/modules/remote-deployment/remote-deployment-api')
    const wrapper = build()
    wrapper.findComponent(DrawerFormStub).vm.$emit('submit')
    expect(wrapper.vm.updateProcessing).toBe(true)
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith(resource, 'asset_configuration')
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(wrapper.vm.updateProcessing).toBe(false)
  })

  it('a failed update keeps the drawer open and clears processing', async () => {
    const { updateApi } = await import('@/modules/remote-deployment/remote-deployment-api')
    updateApi.mockRejectedValueOnce(new Error('no'))
    const wrapper = build()
    await expect(wrapper.vm.handleUpdateConfiguration()).rejects.toThrow('no')
    expect(wrapper.emitted('refresh')).toBeUndefined()
    expect(wrapper.vm.updateProcessing).toBe(false)
  })
})

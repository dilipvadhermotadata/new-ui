import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog' },
}))

vi.mock('@modules/form/components/controls.vue', () => ({
  default: { name: 'Controls', template: '<div />' },
}))

vi.mock('@modules/form/components/preview.vue', () => ({
  default: { name: 'Preview', template: '<div />' },
}))

vi.mock('@modules/form/state', () => ({
  methods: {
    setCurrentModule: vi.fn(),
    init: vi.fn().mockReturnValue(Promise.resolve()),
    setParentResourceId: vi.fn(),
    setFormElements: vi.fn(),
    setLoading: vi.fn(),
    setInitialized: vi.fn(),
    setUsedSystemControls: vi.fn(),
    setSystemControls: vi.fn(),
  },
}))

vi.mock('@modules/form/form-api', () => ({
  getFormApi: vi.fn().mockResolvedValue({
    id: 1,
    fields: [],
    systemFields: [],
  }),
}))

vi.mock('../../service-catalog-api', () => ({
  getSystemFieldsApi: vi.fn().mockResolvedValue([]),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import UserForm from '../user-form.vue'

describe('UserForm', () => {
  const service = { id: 1, name: 'Test Service' }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', async () => {
    const wrapper = shallowMount(UserForm, {
      props: { service },
    })
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts service prop', () => {
    const wrapper = shallowMount(UserForm, {
      props: { service },
    })
    expect(wrapper.props('service')).toEqual(service)
  })

  it('initializes formBuilderLoaded as false', () => {
    const wrapper = shallowMount(UserForm, {
      props: { service },
    })
    expect(wrapper.vm.$.setupState.formBuilderLoaded).toBe(false)
  })

  it('calls setCurrentModule with service_catalog', async () => {
    const { methods } = await import('@modules/form/state')
    shallowMount(UserForm, { props: { service } })
    await flushPromises()
    expect(methods.setCurrentModule).toHaveBeenCalledWith('service_catalog')
  })

  it('calls getFormApi with service catalog and service id', async () => {
    const { getFormApi } = await import('@modules/form/form-api')
    shallowMount(UserForm, { props: { service } })
    await flushPromises()
    expect(getFormApi).toHaveBeenCalledWith('service_catalog', 1)
  })

  it('excludedControls includes rating, slider, boolean', () => {
    const wrapper = shallowMount(UserForm, {
      props: { service },
    })
    expect(wrapper.vm.$.setupState.excludedControls).toContain('rating')
    expect(wrapper.vm.$.setupState.excludedControls).toContain('slider')
    expect(wrapper.vm.$.setupState.excludedControls).toContain('boolean')
  })
})

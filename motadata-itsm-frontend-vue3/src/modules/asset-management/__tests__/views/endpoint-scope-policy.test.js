import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'admin' })) })),
}))
vi.mock('@/constants', () => ({ default: { AGENT: 'agent' } }))
vi.mock('@/components/qualification/qualification-list.vue', () => ({
  default: {
    template: '<div />',
    name: 'QualificationList',
    props: ['modelValue', 'qualificationOptions'],
  },
}))
vi.mock('../../api/discovery-agents-api', () => ({
  getEndpointSettingsApi: vi.fn(() => Promise.resolve({})),
  updateEndpointSettingsApi: vi.fn(() => Promise.resolve({})),
  getEndpointScopeQualificationSupportedDataApi: vi.fn(() => Promise.resolve([])),
}))

import EndpointScopePolicy from '../../views/endpoint-scope-policy.vue'
import {
  getEndpointSettingsApi,
  updateEndpointSettingsApi,
  getEndpointScopeQualificationSupportedDataApi,
} from '../../api/discovery-agents-api'

describe('EndpointScopePolicy view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(EndpointScopePolicy, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('loading starts as true', () => {
    const wrapper = shallowMount(EndpointScopePolicy, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.loading).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(EndpointScopePolicy, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('formData has autoAddEndpointScope default', () => {
    const wrapper = shallowMount(EndpointScopePolicy, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.formData.autoAddEndpointScope).toBe(true)
  })

  it('endpointQualificationOptions is empty when allQualificationOptions is empty', () => {
    const wrapper = shallowMount(EndpointScopePolicy, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.endpointQualificationOptions).toEqual([])
  })
})

describe('EndpointScopePolicy loading and saving', () => {
  const FormStub = {
    name: 'FlotoForm',
    emits: ['submit'],
    template: '<form><slot /><slot name="submit" /></form>',
  }
  const build = () =>
    mount(EndpointScopePolicy, {
      global: { plugins: [createPinia()], stubs: { FlotoForm: FormStub } },
    })

  beforeEach(() => vi.clearAllMocks())

  const list = (w) => w.findComponent({ name: 'QualificationList' })
  const picker = (w) => w.findComponent({ name: 'FlotoTechnicianPicker' })
  const loader = (w) => w.findComponent({ name: 'FlotoContentLoader' })
  const updateButton = (w) => w.findComponent({ name: 'MButton' })
  const submitForm = (w) => w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')

  it('hydrates form data and qualification options from the APIs', async () => {
    const stored = { groups: [{ a: 1 }], operators: [], qualType: 'batchQual' }
    getEndpointSettingsApi.mockResolvedValueOnce({
      autoAddEndpointScope: true,
      notifyTechnicianIds: [3],
      autoAddEndpointScopeQual: stored,
    })
    getEndpointScopeQualificationSupportedDataApi.mockResolvedValueOnce([{ key: 'os' }])
    const wrapper = build()
    expect(loader(wrapper).vm.$attrs.loading).toBe(true)
    await flushPromises()
    expect(loader(wrapper).vm.$attrs.loading).toBe(false)
    expect(picker(wrapper).vm.$attrs.modelValue).toEqual([3])
    expect(list(wrapper).props('modelValue')).toEqual(stored)
    expect(list(wrapper).props('qualificationOptions')).toEqual([{ key: 'os' }])
  })

  it('loads a disabled auto-add setting into the form', async () => {
    getEndpointSettingsApi.mockResolvedValueOnce({
      autoAddEndpointScope: false,
      notifyTechnicianIds: [3],
    })
    const wrapper = build()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'MSwitch' }).vm.$attrs.modelValue).toBe(false)
    expect(list(wrapper).exists()).toBe(false)
    submitForm(wrapper)
    await flushPromises()
    expect(updateEndpointSettingsApi).toHaveBeenCalledWith(
      expect.objectContaining({ autoAddEndpointScope: false, notifyTechnicianIds: [3] })
    )
  })

  it('applies defaults for missing settings fields', async () => {
    getEndpointSettingsApi.mockResolvedValueOnce({})
    getEndpointScopeQualificationSupportedDataApi.mockResolvedValueOnce(null)
    const wrapper = build()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'MSwitch' }).vm.$attrs.modelValue).toBe(true)
    expect(picker(wrapper).vm.$attrs.modelValue).toEqual([])
    expect(list(wrapper).props('modelValue')).toEqual({
      groups: [],
      operators: [],
      qualType: 'batchQual',
    })
    expect(list(wrapper).props('qualificationOptions')).toEqual([])
  })

  it('clears options and stops loading when a request fails', async () => {
    getEndpointSettingsApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = build()
    await flushPromises()
    expect(loader(wrapper).vm.$attrs.loading).toBe(false)
    expect(list(wrapper).props('qualificationOptions')).toEqual([])
  })

  it('renders qualification and notify pickers only when auto add is enabled', async () => {
    const wrapper = build()
    await flushPromises()
    expect(list(wrapper).exists()).toBe(true)
    expect(picker(wrapper).exists()).toBe(true)
    wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('update:modelValue', false)
    await wrapper.vm.$nextTick()
    expect(list(wrapper).exists()).toBe(false)
    expect(picker(wrapper).exists()).toBe(false)
  })

  it('binds qualification and technician pickers to formData', async () => {
    const wrapper = build()
    await flushPromises()
    list(wrapper).vm.$emit('update:modelValue', {
      groups: [],
      operators: ['and'],
      qualType: 'batchQual',
    })
    picker(wrapper).vm.$emit('update:modelValue', [9])
    await wrapper.vm.$nextTick()
    expect(list(wrapper).props('modelValue').operators).toEqual(['and'])
    expect(picker(wrapper).vm.$attrs.modelValue).toEqual([9])
  })

  it('submit saves, merges the response and clears processing', async () => {
    updateEndpointSettingsApi.mockResolvedValueOnce({ notifyTechnicianIds: [7] })
    const wrapper = build()
    await flushPromises()
    submitForm(wrapper)
    await wrapper.vm.$nextTick()
    expect(updateButton(wrapper).vm.$attrs.loading).toBe(true)
    await flushPromises()
    expect(updateEndpointSettingsApi).toHaveBeenCalledWith(
      expect.objectContaining({ autoAddEndpointScope: true })
    )
    expect(picker(wrapper).vm.$attrs.modelValue).toEqual([7])
    expect(updateButton(wrapper).vm.$attrs.loading).toBe(false)
  })

  it('submit with an empty response keeps the form data', async () => {
    updateEndpointSettingsApi.mockResolvedValueOnce(undefined)
    const wrapper = build()
    await flushPromises()
    submitForm(wrapper)
    await flushPromises()
    expect(wrapper.findComponent({ name: 'MSwitch' }).vm.$attrs.modelValue).toBe(true)
    expect(updateButton(wrapper).vm.$attrs.loading).toBe(false)
  })
})

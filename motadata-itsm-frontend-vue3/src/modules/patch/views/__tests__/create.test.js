import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRouterPush = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({ params: {} })),
  useRouter: vi.fn(() => ({ push: mockRouterPush })),
}))
vi.mock('@constants', () => ({ default: { PATCH: 'patch' } }))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => '/patch') })),
}))

const mockManualpatchcreateApi = vi.fn()
vi.mock('../../patch-api', () => ({
  manualpatchcreateApi: (...args) => mockManualpatchcreateApi(...args),
}))

vi.mock('../../components/manual-patch-form.vue', () => ({
  default: { name: 'ManualPatchForm', template: '<div />', methods: { submit: vi.fn() } },
}))

import CreateView from '../create.vue'

describe('ManualPatchCreate (create.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (props = {}) => {
    return shallowMount(CreateView, { props })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(CreateView.name || CreateView.__name).toBeDefined()
  })

  it('has default platform as windows', () => {
    const wrapper = mountComponent()
    const vm = wrapper.vm
    expect(vm.defaultPatchData.platform).toBe('windows')
  })

  it('sets loading to false after getDefaultData', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('handleFormSubmitted calls manualpatchcreateApi and navigates on success', async () => {
    mockManualpatchcreateApi.mockResolvedValueOnce({ id: 123 })
    const wrapper = mountComponent()

    await wrapper.vm.handleFormSubmitted({ title: 'Test Patch' })

    expect(mockManualpatchcreateApi).toHaveBeenCalledWith({ title: 'Test Patch' })
    expect(mockRouterPush).toHaveBeenCalledWith({ name: 'patch.view', params: { id: 123 } })
  })

  it('sets processing during submission and resets after', async () => {
    mockManualpatchcreateApi.mockResolvedValueOnce({ id: 1 })
    const wrapper = mountComponent()

    const promise = wrapper.vm.handleFormSubmitted({})
    expect(wrapper.vm.processing).toBe(true)

    await promise
    expect(wrapper.vm.processing).toBe(false)
  })

  it('resets processing on API failure', async () => {
    mockManualpatchcreateApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = mountComponent()

    try {
      await wrapper.vm.handleFormSubmitted({})
    } catch {
      // expected
    }
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleFormSubmitted passes patch data to manualpatchcreateApi', async () => {
    const patchData = { title: 'Security Patch', platform: 'linux', description: 'Fix vulnerability' }
    mockManualpatchcreateApi.mockResolvedValueOnce({ id: 55 })
    const wrapper = mountComponent()
    await wrapper.vm.handleFormSubmitted(patchData)
    expect(mockManualpatchcreateApi).toHaveBeenCalledWith(patchData)
  })

  it('handleFormSubmitted navigates to view with returned id', async () => {
    mockManualpatchcreateApi.mockResolvedValueOnce({ id: 77 })
    const wrapper = mountComponent()
    await wrapper.vm.handleFormSubmitted({ title: 'Test' })
    expect(mockRouterPush).toHaveBeenCalledWith({ name: 'patch.view', params: { id: 77 } })
  })

  it('loading is false after getDefaultData runs on mount', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.loading).toBe(false)
  })
})

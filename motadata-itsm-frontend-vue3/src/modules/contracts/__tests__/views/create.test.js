import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// ── Mock vue-router ──
const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'contract.create' }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: n ? `${m}.${n}` : m, ...opts })),
  }),
}))

const mockCreateApi = vi.fn()
vi.mock('../../contracts-api', () => ({
  createApi: (...args) => mockCreateApi(...args),
}))

import CreateView from '../../views/create.vue'

describe('views/create.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockCreateApi.mockResolvedValue({ id: 42 })
  })

  const mountComponent = (options = {}) =>
    shallowMount(CreateView, {
      global: { plugins: [createPinia()] },
      ...options,
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has processing ref initially false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('has an empty default contract', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.defaultContract).toEqual({})
  })

  it('submitForm calls formRef.submit when formRef exists', () => {
    const wrapper = mountComponent()
    const mockSubmit = vi.fn()
    wrapper.vm.formRef = { submit: mockSubmit }
    wrapper.vm.submitForm()
    expect(mockSubmit).toHaveBeenCalled()
  })

  it('handleFormSubmitted calls createApi and navigates on success', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleFormSubmitted({ displayName: 'Test' })
    expect(mockCreateApi).toHaveBeenCalledWith({ displayName: 'Test' })
    expect(mockPush).toHaveBeenCalledWith(
      expect.objectContaining({
        params: { id: 42 },
      })
    )
  })

  it('handleFormSubmitted resets processing on completion', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleFormSubmitted({ displayName: 'Test' })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleFormSubmitted resets processing even on failure', async () => {
    mockCreateApi.mockImplementation(
      () => new Promise((_, reject) => reject(new Error('fail')))
    )
    const wrapper = mountComponent()
    try {
      await wrapper.vm.handleFormSubmitted({ displayName: 'Test' })
    } catch {
      // expected
    }
    expect(wrapper.vm.processing).toBe(false)
  })
})

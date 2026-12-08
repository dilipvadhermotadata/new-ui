import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRouteParams = { id: '5' }
const mockRouterPush = vi.fn()
const mockRouterReplace = vi.fn()
const mockGetModuleRoute = vi.fn(() => ({ name: 'admin.response-template', params: {} }))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: mockRouteParams }),
  useRouter: () => ({ push: mockRouterPush, replace: mockRouterReplace }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: mockGetModuleRoute }),
}))

const mockGetResponseTemplateApi = vi.fn()
const mockUpdateResponseTemplateApi = vi.fn().mockResolvedValue({ id: 5 })

vi.mock('../../response-template-api', () => ({
  getResponseTemplateApi: (...args) => mockGetResponseTemplateApi(...args),
  updateResponseTemplateApi: (...args) => mockUpdateResponseTemplateApi(...args),
}))

vi.mock('../../components/response-template-form.vue', () => ({
  default: {
    name: 'ResponseTemplateForm',
    template: '<div class="stub-ResponseTemplateForm" />',
    props: ['defaultValue', 'processing'],
    emits: ['submit'],
  },
}))

describe('views/edit.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockRouteParams.id = '5'
    mockGetResponseTemplateApi.mockResolvedValue({
      id: 5,
      name: 'Existing Template',
      content: 'Hello',
    })
  })

  // ── Rendering ──────────────────────────────────────────────
  it('renders FlotoContentLoader wrapper', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    const wrapper = shallowMount(EditView)
    expect(wrapper.find('.stub-FlotoContentLoader').exists()).toBe(true)
  })

  // ── getResponseTemplateApi on mount ────────────────────────
  it('calls getResponseTemplateApi with id from route params', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    shallowMount(EditView)
    expect(mockGetResponseTemplateApi).toHaveBeenCalledWith('5')
  })

  it('populates defaultData after getResponseTemplateApi resolves', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.defaultData.id).toBe(5)
    })
    expect(wrapper.vm.$.setupState.defaultData.name).toBe('Existing Template')
  })

  it('sets loading to false after data loads', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })
  })

  it('redirects to 404 when getResponseTemplateApi rejects', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      const { shallowMount } = await import('@vue/test-utils')
      const { default: EditView } = await import('../edit.vue')
      mockGetResponseTemplateApi.mockRejectedValueOnce(new Error('Not found'))
      shallowMount(EditView)
      await vi.waitFor(() => {
        expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
      })
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })

  // ── handleSave ─────────────────────────────────────────────
  it('handleSave calls updateResponseTemplateApi with form data', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => wrapper.vm.$.setupState.defaultData.id !== undefined)
    await wrapper.vm.$.setupState.handleSave({ id: 5, name: 'Updated' })
    expect(mockUpdateResponseTemplateApi).toHaveBeenCalledWith({ id: 5, name: 'Updated' })
  })

  it('handleSave navigates to response-template list after success', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => wrapper.vm.$.setupState.defaultData.id !== undefined)
    await wrapper.vm.$.setupState.handleSave({ id: 5 })
    expect(mockRouterPush).toHaveBeenCalled()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('response-template', '')
  })

  it('handleSave clears processing after completion via finally', async () => {
    const { shallowMount } = await import('@vue/test-utils')
    const { default: EditView } = await import('../edit.vue')
    const wrapper = shallowMount(EditView)
    await vi.waitFor(() => wrapper.vm.$.setupState.defaultData.id !== undefined)
    wrapper.vm.$.setupState.handleSave({ id: 5 })
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.processing).toBe(false)
    })
  })

  it('handleSave clears processing even on failure via finally', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      const { shallowMount } = await import('@vue/test-utils')
      const { default: EditView } = await import('../edit.vue')
      mockUpdateResponseTemplateApi.mockRejectedValueOnce(new Error('fail'))
      const wrapper = shallowMount(EditView)
      await vi.waitFor(() => wrapper.vm.$.setupState.defaultData.id !== undefined)
      wrapper.vm.$.setupState.handleSave({ id: 5 })
      await vi.waitFor(() => {
        expect(wrapper.vm.$.setupState.processing).toBe(false)
      })
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })
})

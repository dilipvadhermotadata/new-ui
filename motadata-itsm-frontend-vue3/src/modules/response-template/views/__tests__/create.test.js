import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRouterPush = vi.fn()
const mockGetModuleRoute = vi.fn(() => ({ name: 'admin.response-template', params: {} }))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockRouterPush }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: mockGetModuleRoute }),
}))

const mockCreateResponseTemplateApi = vi.fn().mockResolvedValue({ id: 1 })

vi.mock('../../response-template-api', () => ({
  createResponseTemplateApi: (...args) => mockCreateResponseTemplateApi(...args),
}))

vi.mock('../../components/response-template-form.vue', () => ({
  default: {
    name: 'ResponseTemplateForm',
    template: '<div class="stub-ResponseTemplateForm" />',
    props: ['defaultValue', 'processing'],
    emits: ['submit'],
  },
}))

import CreateView from '../create.vue'

describe('views/create.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const responseTemplateFormStub = {
    name: 'ResponseTemplateForm',
    template: '<div class="stub-ResponseTemplateForm"></div>',
    props: ['defaultValue', 'processing'],
    emits: ['submit'],
  }

  const mountCreate = () =>
    shallowMount(CreateView, {
      global: { stubs: { ResponseTemplateForm: responseTemplateFormStub } },
    })

  // ── Rendering ──────────────────────────────────────────────
  it('renders ResponseTemplateForm stub', () => {
    const wrapper = mountCreate()
    expect(wrapper.find('.stub-ResponseTemplateForm').exists()).toBe(true)
  })

  // ── defaultData ────────────────────────────────────────────
  it('initializes defaultData as empty object', () => {
    const wrapper = mountCreate()
    expect(wrapper.vm.$.setupState.defaultData).toEqual({})
  })

  // ── processing ─────────────────────────────────────────────
  it('initializes processing as false', () => {
    const wrapper = mountCreate()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  // ── handleSave ─────────────────────────────────────────────
  it('handleSave calls createResponseTemplateApi with form data', async () => {
    const wrapper = mountCreate()
    await wrapper.vm.$.setupState.handleSave({ name: 'New Template', content: 'Hello' })
    expect(mockCreateResponseTemplateApi).toHaveBeenCalledWith({ name: 'New Template', content: 'Hello' })
  })

  it('handleSave navigates to response-template list after success', async () => {
    const wrapper = mountCreate()
    await wrapper.vm.$.setupState.handleSave({ name: 'New' })
    expect(mockRouterPush).toHaveBeenCalled()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('response-template', '')
  })

  it('handleSave clears processing after completion via finally', async () => {
    const wrapper = mountCreate()
    wrapper.vm.$.setupState.handleSave({ name: 'New' })
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.processing).toBe(false)
    })
  })

  it('handleSave clears processing even on failure via finally', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      mockCreateResponseTemplateApi.mockRejectedValueOnce(new Error('fail'))
      const wrapper = mountCreate()
      wrapper.vm.$.setupState.handleSave({ name: 'New' })
      await vi.waitFor(() => {
        expect(wrapper.vm.$.setupState.processing).toBe(false)
      })
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })
})

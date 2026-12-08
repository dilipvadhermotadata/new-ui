import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const { mockReplace, mockPush } = vi.hoisted(() => ({
  mockReplace: vi.fn(),
  mockPush: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({ replace: mockReplace, push: mockPush })),
  useRoute: vi.fn(() => ({ query: { type: 'request' }, params: {} })),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}.${route}`, ...opts })),
  })),
}))

vi.mock('../../templates-api', () => ({
  createTemplateApi: vi.fn().mockResolvedValue({ id: 1 }),
  getTemplateApi: vi.fn().mockResolvedValue({ id: 5, name: 'Template A' }),
}))

vi.mock('../../components/template-form.vue', () => ({
  default: {
    name: 'TemplateForm',
    props: ['moduleName', 'processing', 'defaultValue', 'avoidDefaultValue'],
    template: '<div />',
    emits: ['submit'],
  },
}))

import CreateTemplate from '../create.vue'
import { createTemplateApi, getTemplateApi } from '../../templates-api'
import { useRoute } from 'vue-router'

describe('views/create.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountCreate = (query = { type: 'request' }) => {
    useRoute.mockReturnValue({ query, params: {} })
    return shallowMount(CreateTemplate, {
      global: {
        stubs: { TemplateForm: true },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCreate()
    expect(wrapper.exists()).toBe(true)
  })

  it('sets loading to false immediately when no cloningId', async () => {
    const wrapper = mountCreate({ type: 'request' })
    await flushPromises()
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('calls getTemplateApi when cloningId is present', async () => {
    mountCreate({ type: 'request', cloningId: '42' })
    await flushPromises()
    expect(getTemplateApi).toHaveBeenCalledWith('request', '42')
  })

  it('sets defaultValue with "copy_of" prefix when cloning', async () => {
    getTemplateApi.mockResolvedValueOnce({ id: 42, name: 'Original' })
    const wrapper = mountCreate({ type: 'request', cloningId: '42' })
    await flushPromises()
    expect(wrapper.vm.$.setupState.defaultValue.name).toBe('copy_of Original')
    expect(wrapper.vm.$.setupState.defaultValue.id).toBeUndefined()
  })

  it('redirects to 404 when getTemplateApi fails during cloning', async () => {
    getTemplateApi.mockRejectedValueOnce(new Error('Not found'))
    mountCreate({ type: 'request', cloningId: '99' })
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('createTemplate calls createTemplateApi and navigates back', async () => {
    const wrapper = mountCreate()
    await flushPromises()
    await wrapper.vm.$.setupState.createTemplate({ name: 'New T' })
    await flushPromises()
    expect(createTemplateApi).toHaveBeenCalledWith('request', { name: 'New T' })
    expect(mockPush).toHaveBeenCalled()
  })

  it('createTemplate sets processing to false after completion', async () => {
    const wrapper = mountCreate()
    await flushPromises()
    await wrapper.vm.$.setupState.createTemplate({ name: 'T' })
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })
})

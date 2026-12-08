import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const { mockReplace, mockPush } = vi.hoisted(() => ({
  mockReplace: vi.fn(),
  mockPush: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({ replace: mockReplace, push: mockPush })),
  useRoute: vi.fn(() => ({ query: { type: 'request' }, params: { id: '10' } })),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}.${route}`, ...opts })),
  })),
}))

vi.mock('../../templates-api', () => ({
  getTemplateApi: vi.fn().mockResolvedValue({ id: 10, name: 'My Template' }),
  updateTemplateApi: vi.fn().mockResolvedValue({ id: 10 }),
}))

vi.mock('../../components/template-form.vue', () => ({
  default: {
    name: 'TemplateForm',
    props: ['moduleName', 'processing', 'defaultValue', 'avoidDefaultValue', 'loading'],
    template: '<div />',
    emits: ['submit'],
  },
}))

import EditTemplate from '../edit.vue'
import { getTemplateApi, updateTemplateApi } from '../../templates-api'
import { useRoute } from 'vue-router'

describe('views/edit.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountEdit = (query = { type: 'request' }, params = { id: '10' }) => {
    useRoute.mockReturnValue({ query, params })
    return shallowMount(EditTemplate, {
      global: {
        stubs: { TemplateForm: true },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountEdit()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getTemplateApi on mount with moduleName and id', async () => {
    mountEdit()
    await flushPromises()
    expect(getTemplateApi).toHaveBeenCalledWith('request', '10')
  })

  it('populates defaultValue from API response', async () => {
    getTemplateApi.mockResolvedValueOnce({ id: 10, name: 'My Template' })
    const wrapper = mountEdit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.defaultValue.name).toBe('My Template')
  })

  it('sets loading to false after successful fetch', async () => {
    const wrapper = mountEdit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('redirects to 404 when getTemplateApi fails', async () => {
    getTemplateApi.mockRejectedValueOnce(new Error('Not found'))
    mountEdit()
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('updateTemplate calls updateTemplateApi and navigates back', async () => {
    const wrapper = mountEdit()
    await flushPromises()
    await wrapper.vm.$.setupState.updateTemplate({ id: 10, name: 'Updated' })
    await flushPromises()
    expect(updateTemplateApi).toHaveBeenCalledWith('request', { id: 10, name: 'Updated' })
    expect(mockPush).toHaveBeenCalled()
  })

  it('updateTemplate sets processing to false after completion', async () => {
    const wrapper = mountEdit()
    await flushPromises()
    await wrapper.vm.$.setupState.updateTemplate({ id: 10 })
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })
})

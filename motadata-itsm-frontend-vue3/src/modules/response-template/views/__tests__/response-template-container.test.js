import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn(() => '2024-01-01'),
}))

const mockGetResponseTemplatesApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockDeleteResponseTemplateApi = vi.fn().mockResolvedValue({})
const mockUpdateResponseTemplateApi = vi.fn().mockResolvedValue({ id: 1 })
const mockCreateResponseTemplateApi = vi.fn().mockResolvedValue({ id: 1 })

vi.mock('../../response-template-api', () => ({
  getResponseTemplatesApi: (...args) => mockGetResponseTemplatesApi(...args),
  deleteResponseTemplateApi: (...args) => mockDeleteResponseTemplateApi(...args),
  updateResponseTemplateApi: (...args) => mockUpdateResponseTemplateApi(...args),
  createResponseTemplateApi: (...args) => mockCreateResponseTemplateApi(...args),
}))

vi.mock('../../components/response-template-form.vue', () => ({
  default: {
    name: 'ResponseTemplateForm',
    template: '<div class="stub-ResponseTemplateForm" />',
    props: ['templateData'],
  },
}))

const extraStubs = {
  AdminPage: {
    name: 'AdminPage',
    template: '<div class="stub-AdminPage"><slot /></div>',
    props: ['removeScroll'],
  },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    template: '<div class="stub-FlotoCrudContainer"></div>',
    props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'columns', 'asTable'],
  },
}

import ContainerView from '../response-template-container.vue'

describe('views/response-template-container.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountContainer = () =>
    shallowMount(ContainerView, { global: { stubs: extraStubs } })

  // ── Rendering ──────────────────────────────────────────────
  it('renders AdminPage wrapper', () => {
    const wrapper = mountContainer()
    expect(wrapper.find('.stub-AdminPage').exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = mountContainer()
    expect(wrapper.find('.stub-FlotoCrudContainer').exists()).toBe(true)
  })

  // ── tableColumns ───────────────────────────────────────────
  it('has 5 columns: name, createdBy, updatedBy, enabled, actions', () => {
    const wrapper = mountContainer()
    const cols = wrapper.vm.$.setupState.tableColumns
    expect(cols.map((c) => c.key)).toEqual(['name', 'createdBy', 'updatedBy', 'enabled', 'actions'])
  })

  it('enabled column has width 100px', () => {
    const wrapper = mountContainer()
    const enabled = wrapper.vm.$.setupState.tableColumns.find((c) => c.key === 'enabled')
    expect(enabled.width).toBe('100px')
  })

  it('actions column has width 120px', () => {
    const wrapper = mountContainer()
    const actions = wrapper.vm.$.setupState.tableColumns.find((c) => c.key === 'actions')
    expect(actions.width).toBe('120px')
  })

  // ── searchTerm ─────────────────────────────────────────────
  it('initializes searchTerm as empty string', () => {
    const wrapper = mountContainer()
    expect(wrapper.vm.$.setupState.searchTerm).toBe('')
  })

  // ── getResponseTemplates ───────────────────────────────────
  it('getResponseTemplates calls getResponseTemplatesApi with searchTerm, limit, offset', async () => {
    const wrapper = mountContainer()
    wrapper.vm.$.setupState.searchTerm = 'hello'
    await wrapper.vm.$.setupState.getResponseTemplates(10, 0)
    expect(mockGetResponseTemplatesApi).toHaveBeenCalledWith({ name: 'hello' }, 10, 0)
  })

  it('getResponseTemplates passes empty string searchTerm by default', async () => {
    const wrapper = mountContainer()
    await wrapper.vm.$.setupState.getResponseTemplates(10, 0)
    expect(mockGetResponseTemplatesApi).toHaveBeenCalledWith({ name: '' }, 10, 0)
  })

  // ── deleteResponseTemplate ─────────────────────────────────
  it('deleteResponseTemplate calls deleteResponseTemplateApi with item id', async () => {
    const wrapper = mountContainer()
    await wrapper.vm.$.setupState.deleteResponseTemplate({ id: 7 })
    expect(mockDeleteResponseTemplateApi).toHaveBeenCalledWith(7)
  })

  // ── updateResponseTemplate ─────────────────────────────────
  it('updateResponseTemplate calls updateResponseTemplateApi with data', async () => {
    const wrapper = mountContainer()
    await wrapper.vm.$.setupState.updateResponseTemplate({ id: 3, name: 'Updated' })
    expect(mockUpdateResponseTemplateApi).toHaveBeenCalledWith({ id: 3, name: 'Updated' })
  })

  // ── addResponseTemplate ────────────────────────────────────
  it('addResponseTemplate calls createResponseTemplateApi with enabled: true added', async () => {
    const wrapper = mountContainer()
    await wrapper.vm.$.setupState.addResponseTemplate({ name: 'New', content: 'Hello' })
    expect(mockCreateResponseTemplateApi).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'New', content: 'Hello', enabled: true })
    )
  })

  it('addResponseTemplate always sets enabled to true regardless of input', async () => {
    const wrapper = mountContainer()
    await wrapper.vm.$.setupState.addResponseTemplate({ name: 'X', enabled: false })
    expect(mockCreateResponseTemplateApi.mock.calls[0][0].enabled).toBe(true)
  })
})

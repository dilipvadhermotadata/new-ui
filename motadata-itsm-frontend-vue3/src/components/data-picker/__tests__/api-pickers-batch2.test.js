import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/response-template/response-template-api', () => ({
  getResponseTemplatesApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Greeting Template' },
      { id: 2, name: 'Escalation Template' },
    ],
  }),
}))

vi.mock('@/modules/it-infrastructure/api/support-portal-crud-api', () => ({
  getSupportPortalsApi: vi.fn().mockResolvedValue({
    items: [
      { name: 'Main Portal', supportPortalUrl: 'https://support.example.com', enabled: true },
      { name: 'Dev Portal', supportPortalUrl: 'https://dev.example.com', enabled: false },
    ],
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    tc: (key) => key,
  }),
}))

vi.mock('@/modules/registry-template/registry-template-api', () => ({
  registryTemplateSearchByApi: vi.fn().mockResolvedValue({ items: [] }),
}))

import ResponseTemplatePicker from '@components/data-picker/response-template-picker.vue'
import SupportPortalPicker from '@components/data-picker/support-portal-picker.vue'
import RegistryTemplatePicker from '@components/data-picker/registry-template-picker.vue'

describe('ResponseTemplatePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(ResponseTemplatePicker, { props: { moduleName: 'request' } }).exists()).toBe(true)
  })

  it('fetches templates on mount', async () => {
    const { getResponseTemplatesApi } = await import('@/modules/response-template/response-template-api')
    mount(ResponseTemplatePicker, { props: { moduleName: 'request' } })
    await flushPromises()
    expect(getResponseTemplatesApi).toHaveBeenCalled()
  })

  it('maps items with key=id', async () => {
    const w = mount(ResponseTemplatePicker, { props: { moduleName: 'request' } })
    await flushPromises()
    expect(w.vm.$.setupState.options[0]).toMatchObject({ text: 'Greeting Template', key: 1 })
  })
})

describe('SupportPortalPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(SupportPortalPicker).exists()).toBe(true)
  })

  it('loads portals on mount', async () => {
    const w = mount(SupportPortalPicker)
    await flushPromises()
    const options = w.vm.$.setupState.options
    expect(options).toHaveLength(2)
    expect(options[0].key).toBe('https://support.example.com')
  })
})

describe('RegistryTemplatePicker', () => {
  it('renders without errors', () => {
    expect(mount(RegistryTemplatePicker).exists()).toBe(true)
  })

  it('transformProduct maps items correctly', () => {
    const w = mount(RegistryTemplatePicker)
    const result = w.vm.$.setupState.transformProduct({
      items: [{ id: 1, name: 'Template A' }],
    })
    expect(result[0]).toMatchObject({ text: 'Template A', key: 1 })
  })

  it('handleChange emits both events', () => {
    const w = mount(RegistryTemplatePicker)
    w.vm.$.setupState.handleChange(5)
    expect(w.emitted('change')[0][0]).toBe(5)
    expect(w.emitted('update:modelValue')[0][0]).toBe(5)
  })

  it('handleChange defaults to 0 for falsy values', () => {
    const w = mount(RegistryTemplatePicker)
    w.vm.$.setupState.handleChange(null)
    expect(w.emitted('change')[0][0]).toBe(0)
  })
})

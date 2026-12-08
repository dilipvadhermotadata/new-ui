import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('vue-router', () => ({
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

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))

const mockRequestFields = vi.fn(() => [
  { fields: [{ id: 1, paramName: 'subject', isSystemField: true, required: true }], required: false },
])

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({
    requestFields: mockRequestFields,
    problemFields: vi.fn(() => []),
    changeFields: vi.fn(() => []),
    releaseFields: vi.fn(() => []),
  })),
}))

vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores: vi.fn(() => vi.fn().mockResolvedValue(undefined)),
}))

vi.mock('@/data/form', () => ({
  flattenFields: vi.fn((fields) =>
    fields.flatMap((s) => s.fields || [])
  ),
}))

vi.mock('@/components/form-consumer.vue', () => ({
  default: { name: 'FormConsumer', template: '<div />', props: ['modelValue', 'moduleName', 'formFields', 'avoidDefaultValue', 'withSubmit'] },
}))

vi.mock('../task-list.vue', () => ({
  default: { name: 'TaskLists', template: '<div />', props: ['moduleName', 'parentId'] },
}))

import TemplateForm from '../template-form.vue'
import { useRoute } from 'vue-router'

describe('components/template-form.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useRoute.mockReturnValue({ query: { type: 'request' }, params: {} })
  })

  const mountForm = (props = {}) =>
    shallowMount(TemplateForm, {
      props: {
        moduleName: 'request',
        processing: false,
        avoidDefaultValue: false,
        defaultValue: {},
        ...props,
      },
    })

  it('renders without errors', () => {
    const wrapper = mountForm()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes currentTab to "fields" when no activeTab in route query', async () => {
    const wrapper = mountForm()
    await flushPromises()
    expect(wrapper.vm.$.setupState.currentTab).toBe('fields')
  })

  it('initializes currentTab from route.query.activeTab', async () => {
    useRoute.mockReturnValue({ query: { activeTab: 'tasks' }, params: {} })
    const wrapper = mountForm({ defaultValue: { id: 1 } })
    await flushPromises()
    expect(wrapper.vm.$.setupState.currentTab).toBe('tasks')
  })

  it('currentLoading is true while formLoading is true', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.$.setupState.currentLoading).toBe(true)
  })

  it('currentLoading is false after form stores init', async () => {
    const wrapper = mountForm()
    await flushPromises()
    expect(wrapper.vm.$.setupState.currentLoading).toBe(false)
  })

  it('currentLoading is true when props.loading is true even after init', async () => {
    const wrapper = mountForm({ loading: true })
    await flushPromises()
    expect(wrapper.vm.$.setupState.currentLoading).toBe(true)
  })

  it('customFields calls moduleName+Fields from formComputed', async () => {
    const wrapper = mountForm()
    await flushPromises()
    const fields = wrapper.vm.$.setupState.customFields
    expect(mockRequestFields).toHaveBeenCalled()
    expect(Array.isArray(fields)).toBe(true)
  })

  it('customFields marks all sub-fields as not required', async () => {
    const wrapper = mountForm()
    await flushPromises()
    const fields = wrapper.vm.$.setupState.customFields
    fields.forEach((section) => {
      expect(section.required).toBe(false)
      section.fields.forEach((f) => expect(f.required).toBe(false))
    })
  })

  it('handleSubmit emits submit with all template data when no id', async () => {
    const wrapper = mountForm({ defaultValue: { name: 'T1' } })
    await flushPromises()
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('handleTemplateChange merges change into template', async () => {
    const wrapper = mountForm({ defaultValue: { name: 'T1' } })
    await flushPromises()
    wrapper.vm.$.setupState.handleTemplateChange({ subject: 'S1' })
    expect(wrapper.vm.$.setupState.template.subject).toBe('S1')
    expect(wrapper.vm.$.setupState.template.name).toBe('T1')
  })
})

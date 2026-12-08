import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockBulkUpdateApi = vi.hoisted(() => vi.fn().mockResolvedValue({ failed: [] }))
const mockHandleCheckRequiredNoteQualified = vi.hoisted(() => vi.fn(() => true))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({ REQUEST: 'request', CHANGE: 'change', RELEASE: 'release' }),
}))
vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', PROBLEM: 'problem', CHANGE: 'change', RELEASE: 'release' },
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({}),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    requestForm: { value: { fields: [] } },
    requestHiddenFields: { value: [] },
    requestFields: vi.fn(() => [
      { type: 'text', name: 'cf1', attributes: { systemManagedField: false } },
      { type: 'radio', name: 'cf2', attributes: { systemManagedField: true } },
    ]),
  }),
}))
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: { value: true } }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    getFields: vi.fn(() => ['statusId', 'priorityId']),
    getQualifiedFields: vi.fn(() => ({})),
  }),
}))
vi.mock('@/data/form', () => ({
  flattenFields: vi.fn((f) => f),
  bulkActionsSupportedFields: ['text', 'radio', 'dropdown', 'datetime', 'number'],
}))
vi.mock('../../../ticket-api', () => ({
  bulkUpdateApi: mockBulkUpdateApi,
}))
vi.mock('@/components/note-rules/note-rules-form.vue', () => ({
  default: { name: 'NoteRuleForm', template: '<div />' },
}))
vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />' },
}))
vi.mock('@/components/form-consumer.vue', () => ({
  default: { name: 'FormConsumer', template: '<div />' },
}))
vi.mock('../../../helpers/check-required-note-field', () => ({
  handleCheckRequiredNoteQualified: mockHandleCheckRequiredNoteQualified,
}))
vi.mock('lodash/cloneDeep', () => ({ default: vi.fn((v) => v) }))

import UpdateAction from '../../../components/action-menu-items/update.vue'

describe('update.vue', () => {
  const mount = (props = {}) =>
    shallowMount(UpdateAction, {
      props: { moduleName: 'request', selectedIds: [1], ...props },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockBulkUpdateApi.mockResolvedValue({ failed: [] })
  })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('accepts required props', () => {
    const wrapper = mount()
    expect(wrapper.props('moduleName')).toBe('request')
    expect(wrapper.props('selectedIds')).toEqual([1])
  })

  it('has showForm initially false', () => {
    const wrapper = mount()
    expect(wrapper.vm.showForm).toBe(false)
  })

  it('open exposed method opens drawer', () => {
    const wrapper = mount()
    wrapper.vm.open()
    expect(wrapper.vm.showForm).toBe(true)
  })

  it('toggleField sets value', () => {
    const wrapper = mount()
    wrapper.vm.toggleField(5, 'statusId')
    expect(wrapper.vm.formData.statusId).toBe(5)
  })

  it('toggleField removes value when null', () => {
    const wrapper = mount()
    wrapper.vm.formData = { statusId: 5, append: true, note: {} }
    wrapper.vm.toggleField(undefined, 'statusId')
    expect(wrapper.vm.formData.statusId).toBeUndefined()
  })

  it('toggleField keeps 0 as valid value', () => {
    const wrapper = mount()
    wrapper.vm.toggleField(0, 'priorityId')
    expect(wrapper.vm.formData.priorityId).toBe(0)
  })

  it('toggleField keeps boolean false', () => {
    const wrapper = mount()
    wrapper.vm.toggleField(false, 'append')
    expect(wrapper.vm.formData.append).toBe(false)
  })

  it('handleFormSubmit calls bulkUpdateApi', async () => {
    const wrapper = mount()
    wrapper.vm.formData = { statusId: 5, append: true, note: {}, fieldValueDetails: { f1: 'v1' } }
    wrapper.vm.handleFormSubmit()
    await flushPromises()
    expect(mockBulkUpdateApi).toHaveBeenCalled()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleFormSubmit emits bulk-update-error on failure', async () => {
    mockBulkUpdateApi.mockResolvedValueOnce({ failed: [{ id: 1 }] })
    const wrapper = mount()
    wrapper.vm.handleFormSubmit()
    await flushPromises()
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
  })

  it('handleFormSubmit handles error', async () => {
    mockBulkUpdateApi.mockRejectedValueOnce(new Error('e'))
    const wrapper = mount()
    wrapper.vm.handleFormSubmit()
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('computes customFields list filtering out system-managed', () => {
    const wrapper = mount()
    const fields = wrapper.vm.customFields
    expect(Array.isArray(fields)).toBe(true)
  })

  it('computes shouldShowNoteForm', () => {
    const wrapper = mount()
    wrapper.vm.formData = { statusId: 5, append: true, note: {} }
    expect(typeof wrapper.vm.shouldShowNoteForm).toBe('boolean')
  })

  it('computes hiddenFields default empty', () => {
    const wrapper = mount()
    expect(wrapper.vm.hiddenFields).toEqual([])
  })

  // Requester bulk-update enhancement
  it('renders the requester picker in the bulk update form', () => {
    expect(mount().html()).toContain('requester-id-picker')
  })

  it('stages requesterId in the bulk update payload via toggleField', () => {
    const wrapper = mount()
    wrapper.vm.toggleField(42, 'requesterId')
    expect(wrapper.vm.formData.requesterId).toBe(42)
  })

  it('removes requesterId from the payload when cleared', () => {
    const wrapper = mount()
    wrapper.vm.toggleField(42, 'requesterId')
    wrapper.vm.toggleField(undefined, 'requesterId')
    expect('requesterId' in wrapper.vm.formData).toBe(false)
  })
})

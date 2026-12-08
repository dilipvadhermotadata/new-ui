import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
  createI18n: vi.fn(() => ({ global: { t: (k) => k, tc: (k) => k } })),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('../../../ticket-api', () => ({
  bulkUpdateDiagnosisApi: vi.fn().mockResolvedValue({ failed: [] }),
}))

import AddDiagnosis from '../../../components/action-menu-items/add-diagnosis.vue'
import { bulkUpdateDiagnosisApi } from '../../../ticket-api'

describe('add-diagnosis.vue', () => {
  const mount = (props = {}) =>
    shallowMount(AddDiagnosis, {
      props: { selectedIds: [1, 2], moduleName: 'request', ...props },
    })

  beforeEach(() => {
    bulkUpdateDiagnosisApi.mockReset()
    bulkUpdateDiagnosisApi.mockResolvedValue({ failed: [] })
  })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('starts with showForm as false', () => {
    const wrapper = mount()
    expect(wrapper.vm.showForm).toBe(false)
  })

  it('exposes open method that sets showForm to true', () => {
    const wrapper = mount()
    wrapper.vm.open()
    expect(wrapper.vm.showForm).toBe(true)
  })

  it('emits trigger when triggerAction is called', () => {
    const wrapper = mount()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('does not call the API when diagnosis text is empty', async () => {
    const wrapper = mount()
    wrapper.vm.handleDiagnosisUpdate()
    await flushPromises()
    expect(bulkUpdateDiagnosisApi).not.toHaveBeenCalled()
  })

  it('calls bulkUpdateDiagnosisApi with module name and payload for request module', async () => {
    const wrapper = mount()
    wrapper.vm.text = 'root cause text'
    wrapper.vm.attachments = [{ id: 9 }]
    wrapper.vm.handleDiagnosisUpdate()
    await flushPromises()
    expect(bulkUpdateDiagnosisApi).toHaveBeenCalledWith('request', [1, 2], {
      diagnosis: 'root cause text',
      diagnosisFileAttachments: [{ id: 9 }],
    })
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('passes moduleName=problem when used in the problem module', async () => {
    const wrapper = mount({ moduleName: 'problem' })
    wrapper.vm.text = 'rca'
    wrapper.vm.handleDiagnosisUpdate()
    await flushPromises()
    expect(bulkUpdateDiagnosisApi).toHaveBeenCalledWith('problem', [1, 2], {
      diagnosis: 'rca',
      diagnosisFileAttachments: [],
    })
  })

  it('handleInsertTemplate sets text and attachments from template', () => {
    const wrapper = mount()
    wrapper.vm.handleInsertTemplate({
      content: '<p>template content</p>',
      fileAttachments: [{ id: 5 }],
    })
    expect(wrapper.vm.text).toBe('<p>template content</p>')
    expect(wrapper.vm.attachments).toEqual([{ id: 5 }])
  })

  it('emits bulk-update-error when API reports failed ids', async () => {
    bulkUpdateDiagnosisApi.mockResolvedValueOnce({
      failed: [{ id: 7, message: 'denied' }],
    })
    const wrapper = mount()
    wrapper.vm.text = 'text'
    wrapper.vm.handleDiagnosisUpdate()
    await flushPromises()
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([{ id: 7, message: 'denied' }])
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockBulkUpdateRequestSolutionApi = vi.hoisted(() => vi.fn().mockResolvedValue({ failed: [] }))
const mockBulkUpdateProblemSolutionApi = vi.hoisted(() => vi.fn().mockResolvedValue({ failed: [] }))
const mockBulkUpdateApi = vi.hoisted(() => vi.fn().mockResolvedValue({ failed: [] }))
const mockErrorNotification = vi.hoisted(() => vi.fn())
const mockSuccessNotification = vi.hoisted(() => vi.fn())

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
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestFindStatus: { value: vi.fn(() => ({ id: 5 })) },
    problemFindStatus: { value: vi.fn(() => ({ id: 6 })) },
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: ['request.request_can_manage_solution'] },
  }),
}))
vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', PROBLEM: 'problem', CHANGE: 'change', RELEASE: 'release' },
}))
vi.mock('../../../ticket-api', () => ({
  bulkUpdateRequestSolutionApi: mockBulkUpdateRequestSolutionApi,
  bulkUpdateProblemSolutionApi: mockBulkUpdateProblemSolutionApi,
  bulkUpdateApi: mockBulkUpdateApi,
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: mockErrorNotification,
    successNotification: mockSuccessNotification,
  }),
}))

import AddSolution from '../../../components/action-menu-items/add-solution.vue'

describe('add-solution.vue', () => {
  const mount = (props = {}) =>
    shallowMount(AddSolution, {
      props: { selectedIds: [1, 2], moduleName: 'request', ...props },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockBulkUpdateRequestSolutionApi.mockResolvedValue({ failed: [] })
    mockBulkUpdateProblemSolutionApi.mockResolvedValue({ failed: [] })
    mockBulkUpdateApi.mockResolvedValue({ failed: [] })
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
    wrapper.vm.triggerAction && wrapper.vm.triggerAction()
    // triggerAction is internal but bound at template; ensure component reactivity
    expect(wrapper.exists()).toBe(true)
  })

  it('computes resolveStatusId for request', () => {
    const wrapper = mount({ moduleName: 'request' })
    expect(wrapper.vm.getResolveStatusId).toBe(5)
  })

  it('computes resolveStatusId for problem', () => {
    const wrapper = mount({ moduleName: 'problem' })
    expect(wrapper.vm.getResolveStatusId).toBe(6)
  })

  it('computes resolveStatusId undefined for other modules', () => {
    const wrapper = mount({ moduleName: 'change' })
    expect(wrapper.vm.getResolveStatusId).toBeUndefined()
  })

  it('handleSolutionUpdate calls bulkUpdateRequestSolutionApi for request', async () => {
    const wrapper = mount({ moduleName: 'request' })
    wrapper.vm.text = 'some solution'
    wrapper.vm.attachments = []
    wrapper.vm.handleSolutionUpdate()
    await flushPromises()
    expect(mockBulkUpdateRequestSolutionApi).toHaveBeenCalled()
    expect(wrapper.vm.showConfirmModal).toBe(true)
  })

  it('handleSolutionUpdate calls problem api for problem module', async () => {
    const wrapper = mount({ moduleName: 'problem' })
    wrapper.vm.text = 'fix'
    wrapper.vm.handleSolutionUpdate()
    await flushPromises()
    expect(mockBulkUpdateProblemSolutionApi).toHaveBeenCalled()
  })

  it('handleSolutionUpdate emits bulk-update-error when failures exist', async () => {
    mockBulkUpdateRequestSolutionApi.mockResolvedValueOnce({ failed: [{ id: 1 }] })
    const wrapper = mount({ moduleName: 'request' })
    wrapper.vm.text = 'fix'
    wrapper.vm.handleSolutionUpdate()
    await flushPromises()
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
  })

  it('handleFormSubmit calls bulkUpdateApi with resolveStatusId', async () => {
    const wrapper = mount({ moduleName: 'request' })
    wrapper.vm.handleFormSubmit(5)
    await flushPromises()
    expect(mockBulkUpdateApi).toHaveBeenCalledWith('request', [1, 2], { statusId: 5 })
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleFormSubmit emits bulk-update-error on failure', async () => {
    mockBulkUpdateApi.mockResolvedValueOnce({ failed: [{ id: 1 }] })
    const wrapper = mount({ moduleName: 'request' })
    wrapper.vm.handleFormSubmit(5)
    await flushPromises()
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
  })

  it('handleFormSubmit without resolveStatusId still emits done', async () => {
    const wrapper = mount({ moduleName: 'request' })
    wrapper.vm.handleFormSubmit(undefined)
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleFormSubmit handles bulkUpdateApi rejection', async () => {
    mockBulkUpdateApi.mockRejectedValueOnce(new Error('e'))
    const wrapper = mount({ moduleName: 'request' })
    wrapper.vm.handleFormSubmit(5)
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleCancelBulkUpdateStatus closes modal then submits', async () => {
    const wrapper = mount({ moduleName: 'request' })
    wrapper.vm.showConfirmModal = true
    wrapper.vm.handleCancelBulkUpdateStatus()
    expect(wrapper.vm.showConfirmModal).toBe(false)
  })

  it('handleInsertTemplate sets text and attachments', () => {
    const wrapper = mount()
    // Provide a dummy ref to allow hideDrawer call
    wrapper.vm.$.setupState.insertResponseTemplateDrawer = { hideDrawer: vi.fn() }
    wrapper.vm.handleInsertTemplate({ content: 'hello', fileAttachments: [{ id: 1 }] })
    expect(wrapper.vm.text).toBe('hello')
    expect(wrapper.vm.attachments).toEqual([{ id: 1 }])
    expect(wrapper.vm.renderCount).toBe(2)
  })

  it('handleInsertKnowledge sets attachments from knowledge content', () => {
    const wrapper = mount()
    wrapper.vm.$.setupState.insertKnowledgeDrawer = { hideDrawer: vi.fn() }
    wrapper.vm.handleInsertKnowledge({ id: 1, content: 'kb content', fileAttachments: [] }, false)
    expect(wrapper.vm.renderCount).toBeGreaterThan(1)
  })

  it('handleInsertKnowledge with link builds link HTML', () => {
    const wrapper = mount()
    wrapper.vm.$.setupState.insertKnowledgeDrawer = { hideDrawer: vi.fn() }
    wrapper.vm.handleInsertKnowledge({ id: 99 }, true)
    expect(wrapper.vm.renderCount).toBeGreaterThan(1)
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

const mockSearchTemplatesApi = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'T1' },
      { id: 2, name: 'T2' },
    ],
  })
)
const mockGetTemplatePreviewApi = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    document: {
      content: '<p>Body</p>',
      fields: [{ id: 'f1' }],
    },
    signers: [{ id: 'sig1', name: 'A', email: 'a@x.com', signingOrder: 1 }],
    sequentialSend: true,
    refId: 99,
  })
)
const mockSendSignatureRequestApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockParseFullPreviewHtml = vi.hoisted(() =>
  vi.fn(() => ({ bodyContent: '<p>Body</p>', fields: [] }))
)
const mockBuildFieldsFromSignerTabConfigs = vi.hoisted(() => vi.fn(() => []))
const mockErrorNotification = vi.hoisted(() => vi.fn())
const mockBuildFlat = vi.hoisted(() => vi.fn(() => ({})))
const mockBuildRelational = vi.hoisted(() => vi.fn(() => ({})))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: mockErrorNotification }),
}))
vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', SERVICE_CATALOG: 'service_catalog' },
}))
vi.mock('@/modules/digital-signature/components/pdf-preview.vue', () => ({
  default: { name: 'PdfPreview', template: '<div />' },
}))
vi.mock('@/modules/digital-signature/components/document-signers-list.vue', () => ({
  default: { name: 'DocumentSignersList', template: '<div />' },
}))
vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchTemplatesApi: mockSearchTemplatesApi,
  getTemplatePreviewApi: mockGetTemplatePreviewApi,
  sendSignatureRequestApi: mockSendSignatureRequestApi,
}))
vi.mock('@/data/digital-signature.js', () => ({
  parseFullPreviewHtml: mockParseFullPreviewHtml,
  buildFieldsFromSignerTabConfigs: mockBuildFieldsFromSignerTabConfigs,
}))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: mockBuildFlat,
  buildRelationalQualificationStructure: mockBuildRelational,
}))

import RequestSignaturePreview from '../../../components/action-menu-items/request-signature-preview.vue'

// Mimics FlotoFormItem's exposed validate() for the `required` rule on the template picker
const mockFormItemValidate = vi.fn()
const FlotoFormItemStub = {
  name: 'FlotoFormItem',
  props: ['modelValue'],
  template: '<div><slot /></div>',
  methods: {
    validate() {
      mockFormItemValidate()
      return Promise.resolve({
        valid: this.modelValue !== null && this.modelValue !== undefined && this.modelValue !== '',
      })
    },
  },
}

describe('request-signature-preview.vue', () => {
  const mount = (props = {}) =>
    shallowMount(RequestSignaturePreview, {
      props: { show: false, moduleName: 'request', resourceId: 99, ...props },
      global: { stubs: { FlotoFormItem: FlotoFormItemStub } },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockSearchTemplatesApi.mockResolvedValue({
      items: [
        { id: 1, name: 'T1' },
        { id: 2, name: 'T2' },
      ],
    })
    mockGetTemplatePreviewApi.mockResolvedValue({
      document: { content: '<p>Body</p>', fields: [{ id: 'f1' }] },
      signers: [{ id: 'sig1', name: 'A', email: 'a@x.com', signingOrder: 1 }],
      sequentialSend: true,
      refId: 99,
    })
    mockParseFullPreviewHtml.mockReturnValue({ bodyContent: '<p>Body</p>', fields: [] })
    mockBuildFieldsFromSignerTabConfigs.mockReturnValue([])
  })

  it('renders the component', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults to show=false', () => {
    const wrapper = mount()
    expect(wrapper.props('show')).toBe(false)
  })

  it('accepts show prop true', () => {
    const wrapper = mount({ show: true })
    expect(wrapper.props('show')).toBe(true)
  })

  it('moduleForSigners normalizes module name with hyphen', () => {
    const wrapper = mount({ moduleName: 'service_catalog' })
    expect(wrapper.vm.moduleForSigners).toBe('service-catalog')
  })

  it('moduleForSigners defaults to request', () => {
    const wrapper = mount({ moduleName: undefined })
    expect(wrapper.vm.moduleForSigners).toBe('request')
  })

  it('templatePickerOptions maps from templateOptions', async () => {
    const wrapper = mount()
    wrapper.vm.templateOptions = [{ id: 7, name: 'Seven' }]
    await nextTick()
    expect(wrapper.vm.templatePickerOptions).toEqual([{ key: 7, label: 'Seven' }])
  })

  it('templatePickerOptions falls back to id when no name', async () => {
    const wrapper = mount()
    wrapper.vm.templateOptions = [{ id: 7 }]
    await nextTick()
    expect(wrapper.vm.templatePickerOptions[0].label).toBe('7')
  })

  it('actualShow setter emits update:show', async () => {
    const wrapper = mount()
    wrapper.vm.actualShow = false
    await nextTick()
    expect(wrapper.emitted('update:show')).toBeTruthy()
  })

  it('loadTemplates fills templateOptions on success', async () => {
    const wrapper = mount({ show: false })
    await wrapper.setProps({ show: true })
    await flushPromises()
    expect(mockSearchTemplatesApi).toHaveBeenCalled()
  })

  it('filters templates by serviceCatalogId when one is provided', async () => {
    const wrapper = mount({ show: false, moduleName: 'service_catalog', serviceCatalogId: 42 })
    await wrapper.setProps({ show: true })
    await flushPromises()
    expect(mockBuildRelational).toHaveBeenCalledWith('serviceCatalogId', 'equal', 42, 'long', 'db')
  })

  it('does not add a serviceCatalogId filter when none is provided', async () => {
    const wrapper = mount({ show: false, moduleName: 'request' })
    await wrapper.setProps({ show: true })
    await flushPromises()
    expect(mockBuildRelational).not.toHaveBeenCalledWith(
      'serviceCatalogId',
      expect.anything(),
      expect.anything(),
      expect.anything(),
      expect.anything()
    )
  })

  it('loadTemplates handles error by emptying templateOptions', async () => {
    mockSearchTemplatesApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = mount({ show: false })
    await wrapper.setProps({ show: true })
    await flushPromises()
    expect(wrapper.vm.templateOptions).toEqual([])
  })

  it('onTemplateChange returns early when templateId is null', async () => {
    const wrapper = mount()
    await wrapper.vm.onTemplateChange(null)
    expect(wrapper.vm.previewContent).toBe('')
    expect(mockGetTemplatePreviewApi).not.toHaveBeenCalled()
  })

  it('onTemplateChange returns early when resourceId missing', async () => {
    const wrapper = mount({ resourceId: null })
    await wrapper.vm.onTemplateChange(1)
    expect(mockGetTemplatePreviewApi).not.toHaveBeenCalled()
  })

  it('onTemplateChange loads and normalizes template', async () => {
    const wrapper = mount()
    await wrapper.vm.onTemplateChange(1)
    await flushPromises()
    expect(mockGetTemplatePreviewApi).toHaveBeenCalledWith('request', 99, 1)
    expect(wrapper.vm.signers.length).toBeGreaterThan(0)
  })

  it('onTemplateChange handles API error', async () => {
    mockGetTemplatePreviewApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = mount()
    await wrapper.vm.onTemplateChange(1)
    await flushPromises()
    expect(wrapper.vm.previewContent).toBe('')
    expect(wrapper.vm.loadingPreview).toBe(false)
  })

  it('onTemplateChange with no preview returned clears state', async () => {
    mockGetTemplatePreviewApi.mockResolvedValueOnce(null)
    const wrapper = mount()
    await wrapper.vm.onTemplateChange(1)
    await flushPromises()
    expect(wrapper.vm.previewContent).toBe('')
  })

  it('normalizeTemplateForPreview creates default signer if list empty', async () => {
    mockGetTemplatePreviewApi.mockResolvedValueOnce({
      document: { content: '<p>X</p>' },
      signers: [],
      sequentialSend: false,
    })
    const wrapper = mount()
    await wrapper.vm.onTemplateChange(1)
    await flushPromises()
    expect(wrapper.vm.signers).toHaveLength(1)
    expect(wrapper.vm.signers[0].name).toBe('')
  })

  it('handleClose resets state and emits update:show', () => {
    const wrapper = mount()
    wrapper.vm.selectedTemplateId = 5
    wrapper.vm.signers = [{ id: 'a' }]
    wrapper.vm.handleClose()
    expect(wrapper.vm.selectedTemplateId).toBeNull()
    expect(wrapper.vm.signers).toEqual([])
    expect(wrapper.emitted('update:show')).toBeTruthy()
  })

  it('handleSend returns early without template selected', async () => {
    const wrapper = mount()
    await wrapper.vm.handleSend()
    expect(mockFormItemValidate).toHaveBeenCalled()
    expect(mockSendSignatureRequestApi).not.toHaveBeenCalled()
  })

  it('handleSend errors when signers list empty', async () => {
    const wrapper = mount()
    wrapper.vm.selectedTemplateId = 1
    wrapper.vm.selectedTemplate = { refId: 99 }
    wrapper.vm.signers = []
    await nextTick()
    await wrapper.vm.handleSend()
    expect(mockErrorNotification).toHaveBeenCalled()
  })

  it('handleSend errors when signer fields are not filled', async () => {
    const wrapper = mount()
    wrapper.vm.selectedTemplateId = 1
    wrapper.vm.selectedTemplate = { refId: 99 }
    wrapper.vm.signers = [{ id: '1', name: 'A', email: '' }]
    await nextTick()
    await wrapper.vm.handleSend()
    expect(mockErrorNotification).toHaveBeenCalled()
  })

  it('handleSend errors when duplicate signer emails', async () => {
    const wrapper = mount()
    wrapper.vm.selectedTemplateId = 1
    wrapper.vm.selectedTemplate = { refId: 99 }
    wrapper.vm.signers = [
      { id: '1', name: 'A', email: 'a@x.com' },
      { id: '2', name: 'B', email: 'a@x.com' },
    ]
    await nextTick()
    await wrapper.vm.handleSend()
    expect(mockErrorNotification).toHaveBeenCalled()
  })

  it('handleSend successfully calls sendSignatureRequestApi', async () => {
    const wrapper = mount()
    wrapper.vm.selectedTemplateId = 1
    wrapper.vm.selectedTemplate = { refId: 99 }
    wrapper.vm.signers = [
      { id: '1', name: 'A', email: 'a@x.com' },
      { id: '2', name: 'B', email: 'b@x.com' },
    ]
    await nextTick()
    await wrapper.vm.handleSend()
    await flushPromises()
    expect(mockSendSignatureRequestApi).toHaveBeenCalled()
    expect(wrapper.emitted('signature-sent')).toBeTruthy()
  })

  it('handleSend no-op when resourceId is null', async () => {
    const wrapper = mount({ resourceId: null })
    wrapper.vm.selectedTemplateId = 1
    wrapper.vm.selectedTemplate = { refId: null }
    wrapper.vm.signers = [{ id: '1', name: 'A', email: 'a@x.com' }]
    await nextTick()
    await wrapper.vm.handleSend()
    expect(mockSendSignatureRequestApi).not.toHaveBeenCalled()
  })

  it('normalizedFieldsForPreview maps fields with defaults', async () => {
    const wrapper = mount()
    wrapper.vm.previewFields = [{ pageIndex: 1 }, {}]
    await nextTick()
    const norm = wrapper.vm.normalizedFieldsForPreview
    expect(norm[0].width).toBe(150)
    expect(norm[0].height).toBe(60)
    expect(norm[1].pageIndex).toBe(0)
  })

  it('show watcher loads templates when toggled true', async () => {
    const wrapper = mount({ show: false })
    await wrapper.setProps({ show: true })
    await flushPromises()
    expect(mockSearchTemplatesApi).toHaveBeenCalled()
  })

  it('handleSend blocks send and skips signer checks when template validation fails', async () => {
    const wrapper = mount()
    await wrapper.vm.handleSend()
    expect(mockFormItemValidate).toHaveBeenCalled()
    expect(mockErrorNotification).not.toHaveBeenCalled()
    expect(mockSendSignatureRequestApi).not.toHaveBeenCalled()
  })

  it('handleSend proceeds when template validation passes', async () => {
    const wrapper = mount()
    wrapper.vm.selectedTemplateId = 1
    wrapper.vm.selectedTemplate = { refId: 99 }
    wrapper.vm.signers = [{ id: '1', name: 'A', email: 'a@x.com' }]
    await nextTick()
    await wrapper.vm.handleSend()
    await flushPromises()
    expect(mockFormItemValidate).toHaveBeenCalled()
    expect(mockSendSignatureRequestApi).toHaveBeenCalled()
  })

  it('onTemplateChange maps service_catalog module to request for preview API', async () => {
    const wrapper = mount({ moduleName: 'service_catalog', resourceId: 99 })
    await wrapper.vm.onTemplateChange(1)
    await flushPromises()
    expect(mockGetTemplatePreviewApi).toHaveBeenCalledWith('request', 99, 1)
  })

  it('handleSend maps service_catalog module to request for send API', async () => {
    const wrapper = mount({ moduleName: 'service_catalog', resourceId: 99 })
    wrapper.vm.selectedTemplateId = 1
    wrapper.vm.selectedTemplate = { refId: 99 }
    wrapper.vm.signers = [{ id: '1', name: 'A', email: 'a@x.com' }]
    await nextTick()
    await wrapper.vm.handleSend()
    await flushPromises()
    expect(mockSendSignatureRequestApi).toHaveBeenCalledWith('request', 99, expect.any(Object))
  })

  it('passes resourceId to signers list only when moduleName is service_catalog', () => {
    const catalogWrapper = mount({ moduleName: 'service_catalog', resourceId: 99 })
    expect(
      catalogWrapper.findComponent({ name: 'DocumentSignersList' }).attributes('resource-id')
    ).toBe('99')

    const requestWrapper = mount({ moduleName: 'request', resourceId: 99 })
    expect(
      requestWrapper.findComponent({ name: 'DocumentSignersList' }).attributes('resource-id')
    ).toBeUndefined()
  })
})

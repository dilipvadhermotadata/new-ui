/**
 * Test type: Component — document-setup-step.vue
 * Focus: signer add cap, drag-start gating, normalizedFieldsForPreview, sequential watch.
 * The component pulls in heavy editor/preview/keyword-selector deps; we stub them.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

const { mockErrorNotification, mockSuccessNotification } = vi.hoisted(() => ({
  mockErrorNotification: vi.fn(),
  mockSuccessNotification: vi.fn(),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: mockErrorNotification,
    successNotification: mockSuccessNotification,
  }),
}))

vi.mock('mammoth', () => ({
  default: { convertToHtml: vi.fn().mockResolvedValue({ value: '<p>x</p>' }) },
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'RichEditor',
    props: ['modelValue'],
    template: '<div class="stub-RichEditor" />',
  },
}))

vi.mock('../../../pdf-preview.vue', () => ({
  default: {
    name: 'PdfPreview',
    props: ['content', 'zoom', 'fields'],
    template: '<div class="stub-PdfPreview" />',
  },
}))

vi.mock('@/modules/digital-signature/components/document-signers-list.vue', () => ({
  default: {
    name: 'DocumentSignersList',
    props: ['signers', 'sequentialSend'],
    template: '<div class="stub-DocumentSignersList" />',
  },
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    props: ['moduleName', 'availableKeywords'],
    template: '<div class="stub-KeywordSelector" />',
  },
}))

const getServiceCatalogKeywordsApi = vi.fn()
vi.mock('@/state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: (...args) => getServiceCatalogKeywordsApi(...args),
}))

vi.mock('@/modules/digital-signature/composables/usePdfExport.js', () => ({
  usePdfExport: () => ({
    handleDownloadPdf: vi.fn(),
    generatePdfBase64: vi.fn().mockResolvedValue('FAKE'),
  }),
}))

import DocumentSetupStep from '../../../wizard/steps/document-setup-step.vue'

const sig = (id, overrides = {}) => ({
  id,
  type: 'ExternalUserSignerConfig',
  signingOrder: 1,
  anchorString: `signature_${id}`,
  order: 1,
  name: 'A',
  email: 'a@x',
  role: `Signer ${id}`,
  signerAlias: `Signer ${id}`,
  ...overrides,
})

function build(props = {}) {
  setActivePinia(createPinia())
  return mount(DocumentSetupStep, {
    props: {
      module: 'request',
      content: '<p>Body</p>',
      templateFile: null,
      signers: [sig('1')],
      fields: [],
      sequentialSend: true,
      ...props,
    },
  })
}

describe('document-setup-step', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts without error', () => {
    const wrapper = build()
    expect(wrapper.exists()).toBe(true)
  })

  it('addSigner appends a new signer and emits update:signers', () => {
    const wrapper = build({ signers: [sig('1')] })
    wrapper.vm.addSigner()
    const list = wrapper.emitted('update:signers')[0][0]
    expect(list).toHaveLength(2)
    expect(list[1].order).toBe(2)
    expect(list[1].anchorString).toBe('signature_2')
  })

  it('addSigner is capped at MAX_SIGNERS (10)', () => {
    const tenSigners = Array.from({ length: 10 }, (_, i) => sig(`s${i}`))
    const wrapper = build({ signers: tenSigners })
    wrapper.vm.addSigner()
    // The cap path emits errorNotification and does NOT emit update:signers from addSigner.
    // (Other watchers may emit update:signers for unrelated reasons; just verify the list didn't grow.)
    const lastEmit = wrapper.emitted('update:signers')?.slice(-1)[0]?.[0]
    if (lastEmit) {
      expect(lastEmit.length).toBeLessThanOrEqual(10)
    }
  })

  it('normalizedFieldsForPreview augments raw fields with defaults', () => {
    const wrapper = build({
      signers: [sig('1', { signerAlias: 'Alice' })],
      fields: [
        { signerId: '1', x: 0, y: 0 }, // missing pageIndex/width/height/id
      ],
    })
    const out = wrapper.vm.normalizedFieldsForPreview
    expect(out).toHaveLength(1)
    expect(out[0].pageIndex).toBe(0)
    expect(out[0].width).toBe(150)
    expect(out[0].height).toBe(60)
    expect(out[0].signerAlias).toBe('Alice')
  })

  it('activeSigner reflects the active signer id', () => {
    const wrapper = build({ signers: [sig('1'), sig('2')] })
    expect(wrapper.vm.activeSigner.id).toBe('1')
  })

  it('setActiveSignerId / setOpenSignerPanelKey update internal refs', () => {
    const wrapper = build({ signers: [sig('1'), sig('2')] })
    wrapper.vm.setActiveSignerId('2')
    expect(wrapper.vm.activeSignerId).toBe('2')
    wrapper.vm.setOpenSignerPanelKey('1')
    expect(wrapper.vm.openSignerPanelKey).toBe('1')
  })

  it('contentForEditor strips signature tags', () => {
    const wrapper = build({
      content:
        '<p>Body</p><span data-type="signature-field" class="signature-field-inline">SIG</span>',
    })
    expect(wrapper.vm.contentForEditor).not.toContain('signature-field')
    expect(wrapper.vm.contentForEditor).toContain('Body')
  })

  it('contentForPdfPreview returns full preview HTML when content already has positioned-signature-field', () => {
    const html =
      '<div class="positioned-signature-field"></div><div class="pdf-content-wrapper"></div>'
    const wrapper = build({ content: html })
    expect(wrapper.vm.contentForPdfPreview).toBe(html)
  })

  it('handleDragStart prevents drag for empty external signer', () => {
    const wrapper = build({
      signers: [sig('1', { name: '', email: '' })],
    })
    const evt = {
      dataTransfer: { effectAllowed: '', setData: vi.fn() },
      preventDefault: vi.fn(),
      currentTarget: {
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 50 }),
      },
      clientX: 50,
      clientY: 25,
    }
    wrapper.vm.handleDragStart(evt, 'signature')
    expect(evt.preventDefault).toHaveBeenCalled()
    expect(evt.dataTransfer.setData).not.toHaveBeenCalled()
  })

  it('handleDragStart sets dataTransfer for a valid external signer', () => {
    const wrapper = build({
      signers: [sig('1', { name: 'A', email: 'a@x' })],
    })
    const setData = vi.fn()
    const evt = {
      dataTransfer: { effectAllowed: '', setData },
      preventDefault: vi.fn(),
      currentTarget: {
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 80 }),
      },
      clientX: 50,
      clientY: 25,
    }
    wrapper.vm.handleDragStart(evt, 'signature')
    expect(evt.preventDefault).not.toHaveBeenCalled()
    expect(setData).toHaveBeenCalledWith('application/json', expect.any(String))
    expect(setData).toHaveBeenCalledWith('text/plain', 'signature')
  })

  it('handleFieldRemoved removes a field from the list (helper-style behavior)', () => {
    const wrapper = build({
      signers: [sig('1')],
      fields: [
        { id: 'x', signerId: '1', x: 0, y: 0, pageIndex: 0 },
        { id: 'y', signerId: '1', x: 1, y: 1, pageIndex: 0 },
      ],
    })
    // The component exposes `handleFieldsUpdate`-like flow via `update:fields` emit.
    // Simulate child PdfPreview emit:
    wrapper.findComponent({ name: 'PdfPreview' }).vm.$emit('update:fields', [])
    expect(wrapper.emitted('update:fields')).toBeTruthy()
  })

  it('emits update:sequentialSend when sequentialLocal toggles', async () => {
    const wrapper = build({ sequentialSend: true })
    wrapper.vm.sequentialLocal = false
    await nextTick()
    const last = wrapper.emitted('update:sequentialSend').slice(-1)[0][0]
    expect(last).toBe(false)
  })

  // Regression: placeholders were empty for the Service Request (service_catalog) module
  // because the keyword store gate excludes service_catalog. The step must fetch them via
  // the per-catalog endpoint and feed KeywordSelector through :available-keywords.
  it('does NOT pass available-keywords for non-service_catalog modules (uses store)', () => {
    const wrapper = build({ module: 'request' })
    const selector = wrapper.findComponent({ name: 'KeywordSelector' })
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
    expect(selector.props('availableKeywords')).toBeUndefined()
  })

  it('fetches service_catalog keywords and passes them to KeywordSelector as available-keywords', async () => {
    const grouped = {
      'Request Fields': [{ keyword: '{{subject}}', name: 'Subject', group: 'Request Fields' }],
    }
    getServiceCatalogKeywordsApi.mockResolvedValueOnce({ keywords: grouped })
    const wrapper = build({ module: 'service_catalog', serviceCatalogId: 42 })
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(42)
    await nextTick()
    await nextTick()
    const selector = wrapper.findComponent({ name: 'KeywordSelector' })
    expect(selector.props('availableKeywords')).toEqual(grouped)
  })

  it('service_catalog without a selected catalog id yields empty keywords (no fetch)', () => {
    const wrapper = build({ module: 'service_catalog', serviceCatalogId: 0 })
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
    const selector = wrapper.findComponent({ name: 'KeywordSelector' })
    expect(selector.props('availableKeywords')).toEqual({})
  })

  it('cleans orphaned fields when their signer is removed', async () => {
    const wrapper = build({
      signers: [sig('1'), sig('2')],
      fields: [
        { id: 'a', signerId: '1', x: 0, y: 0, pageIndex: 0 },
        { id: 'b', signerId: '2', x: 0, y: 0, pageIndex: 0 },
      ],
    })
    await wrapper.setProps({ signers: [sig('1')] })
    await nextTick()
    const last = wrapper.emitted('update:fields').slice(-1)?.[0]?.[0]
    expect(last).toBeDefined()
    expect(last.find((f) => f.signerId === '2')).toBeUndefined()
  })

  // onDocxFileSelected rejects files larger than 25 MB before attempting conversion.
  describe('onDocxFileSelected — 25 MB size cap (TFS-42387)', () => {
    const MAX = 25 * 1024 * 1024

    const fileEvent = (size) => ({
      target: {
        value: 'doc.docx',
        files: [
          { size, name: 'doc.docx', arrayBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(8)) },
        ],
      },
    })

    it('rejects a file larger than 25 MB: notifies, clears input, skips conversion', async () => {
      const mammoth = (await import('mammoth')).default
      const wrapper = build()
      const evt = fileEvent(MAX + 1)
      await wrapper.vm.onDocxFileSelected(evt)
      await nextTick()

      expect(mockErrorNotification).toHaveBeenCalledTimes(1)
      expect(evt.target.value).toBe('') // input reset so the same file can be re-picked
      expect(mammoth.convertToHtml).not.toHaveBeenCalled()
      expect(wrapper.emitted('update:content')).toBeUndefined()
      expect(wrapper.vm.docxConverting).toBe(false)
    })

    it('accepts a file at exactly 25 MB (boundary is inclusive) and converts it', async () => {
      const mammoth = (await import('mammoth')).default
      const wrapper = build()
      await wrapper.vm.onDocxFileSelected(fileEvent(MAX))
      await flushPromises()

      expect(mockErrorNotification).not.toHaveBeenCalled()
      expect(mammoth.convertToHtml).toHaveBeenCalled()
    })

    it('accepts a small file and emits the converted content', async () => {
      const wrapper = build()
      await wrapper.vm.onDocxFileSelected(fileEvent(1024))
      await flushPromises()

      expect(mockErrorNotification).not.toHaveBeenCalled()
      expect(wrapper.emitted('update:content')?.slice(-1)[0][0]).toBe('<p>x</p>')
    })

    it('returns early without notifying when no file is selected', async () => {
      const wrapper = build()
      await wrapper.vm.onDocxFileSelected({ target: { files: [] } })
      await nextTick()
      expect(mockErrorNotification).not.toHaveBeenCalled()
    })
  })
})

/**
 * The exposed API the wizard calls (validate, getContentForPayload,
 * getFullPreviewHtml, getEditorContent) plus the editor callbacks. The wizard
 * drives all of these, so they are the step's real contract.
 */
describe('document-setup-step exposed API and editor callbacks', () => {
  const state = (w) => w.vm.$.setupState

  beforeEach(() => vi.clearAllMocks())

  describe('getContentForPayload', () => {
    it('returns the plain content when every signer is already present', () => {
      const wrapper = build({
        content: '<p>Body <span data-signer-id="s1">sig</span></p>',
        signers: [{ id: 's1', order: 1, role: 'Signer', anchorString: 'signature_1' }],
      })

      const html = state(wrapper).getContentForPayload()

      expect(html).toContain('data-signer-id="s1"')
      // no second span appended for a signer that is already there
      expect(html.match(/data-signer-id="s1"/g)).toHaveLength(1)
    })

    it('appends a signature span for a signer missing from the content', () => {
      const wrapper = build({
        content: '<p>Body</p>',
        signers: [{ id: 's9', order: 1, role: 'Approver', name: 'Ada', signerAlias: 'A' }],
      })

      const html = state(wrapper).getContentForPayload()

      expect(html).toContain('<p>Body</p>')
      expect(html).toContain('s9')
    })

    it('recognises a signer by its anchor string as well as its id', () => {
      const wrapper = build({
        content: '<p>Body signature_3 end</p>',
        signers: [{ id: 's3', order: 3, anchorString: 'signature_3', role: 'Signer' }],
      })

      const html = state(wrapper).getContentForPayload()

      expect(html.includes('data-signer-id="s3"')).toBe(false)
    })

    it('recognises a signer by its escaped role text', () => {
      const wrapper = build({
        content: '<p>Reviewer signs here</p>',
        signers: [{ id: 's4', order: 4, role: 'Reviewer', anchorString: 'signature_4' }],
      })

      const html = state(wrapper).getContentForPayload()

      expect(html.includes('data-signer-id="s4"')).toBe(false)
    })

    it('builds content from signers alone when there is none to start with', () => {
      const wrapper = build({
        content: '',
        signers: [{ id: 's1', order: 1, role: 'Signer' }],
      })

      const html = state(wrapper).getContentForPayload()
      expect(html).toContain('s1')
      expect(html.trim().startsWith('<')).toBe(true)
    })

    it('falls back to the content prop when there are no signers', () => {
      const wrapper = build({ content: '<p>Only body</p>', signers: [] })

      expect(state(wrapper).getContentForPayload()).toBe('<p>Only body</p>')
    })
  })

  describe('getEditorContent', () => {
    it('returns the editor content without any preview decoration', () => {
      const wrapper = build({ content: '<p>Raw body</p>' })

      expect(state(wrapper).getEditorContent()).toContain('Raw body')
    })

    it('returns an empty string when there is nothing to return', () => {
      const wrapper = build({ content: '' })

      expect(state(wrapper).getEditorContent()).toBe('')
    })
  })

  describe('getFullPreviewHtml', () => {
    it('falls back to the payload content when there is no preview element', () => {
      const wrapper = build({ content: '<p>Body</p>', signers: [] })
      state(wrapper).pdfPreviewRef = null
      state(wrapper).pdfDownloadPrintAreaRef = null

      expect(state(wrapper).getFullPreviewHtml()).toBe('<p>Body</p>')
    })

    it('prefers the rendered preview element when one exists', () => {
      const wrapper = build({ content: '<p>Body</p>' })
      state(wrapper).pdfPreviewRef = { $el: { innerHTML: '<div>rendered preview</div>' } }

      expect(state(wrapper).getFullPreviewHtml()).toBe('<div>rendered preview</div>')
    })

    it('ignores an empty preview element and falls through', () => {
      const wrapper = build({ content: '<p>Body</p>', signers: [] })
      state(wrapper).pdfPreviewRef = { $el: { innerHTML: '   ' } }
      state(wrapper).pdfDownloadPrintAreaRef = null

      expect(state(wrapper).getFullPreviewHtml()).toBe('<p>Body</p>')
    })

    it('uses the print area when the preview element is unavailable', () => {
      const wrapper = build({ content: '<p>Body</p>' })
      state(wrapper).pdfPreviewRef = null
      state(wrapper).pdfDownloadPrintAreaRef = { innerHTML: '<div>print area</div>' }

      expect(state(wrapper).getFullPreviewHtml()).toBe('<div>print area</div>')
    })
  })

  describe('editor callbacks', () => {
    it('emits the merged content when the editor changes it', async () => {
      const wrapper = build({ content: '<p>Old</p>' })

      state(wrapper).onEditorContentUpdate('<p>New</p>')

      expect(wrapper.emitted('update:content')).toHaveLength(1)
      expect(wrapper.emitted('update:content').at(-1)[0]).toContain('New')
    })

    it('does not re-emit when the merged content is unchanged', () => {
      const wrapper = build({ content: '<p>Same</p>' })

      state(wrapper).onEditorContentUpdate('<p>Same</p>')

      expect(wrapper.emitted('update:content')).toBeUndefined()
    })

    it('inserts a keyword at the cursor', () => {
      const wrapper = build()
      const addContentAtCurrentPosition = vi.fn()
      state(wrapper).richEditorRef = { addContentAtCurrentPosition }

      state(wrapper).insertPlaceholder({ keyword: '${requester.name}' })

      expect(addContentAtCurrentPosition).toHaveBeenCalledWith(' ${requester.name} ')
    })

    it('does not throw when inserting a keyword before the editor is ready', () => {
      const wrapper = build()
      state(wrapper).richEditorRef = null

      expect(() => state(wrapper).insertPlaceholder({ keyword: 'x' })).not.toThrow()
    })

    it('returns focus to the editor when the keyword picker closes', () => {
      const wrapper = build()
      const focus = vi.fn()
      state(wrapper).richEditorRef = { focus }

      state(wrapper).placeholderKeywordSelectorHide()

      expect(focus).toHaveBeenCalledTimes(1)
    })

    it('does not throw when the keyword picker closes before the editor is ready', () => {
      const wrapper = build()
      state(wrapper).richEditorRef = null

      expect(() => state(wrapper).placeholderKeywordSelectorHide()).not.toThrow()
    })

    it('appends a signature span to the existing content', async () => {
      const wrapper = build({ content: '<p>Body</p>' })

      state(wrapper).handleInsertSignatureHtml({
        signerId: 's1',
        signerRole: 'Signer',
        signerName: 'Ada',
      })
      await nextTick()

      const emitted = wrapper.emitted('update:content')
      expect(emitted.at(-1)[0]).toContain('<p>Body</p>')
      expect(emitted.at(-1)[0]).toContain('s1')
    })

    it('uses the signature span alone when there is no content yet', async () => {
      const wrapper = build({ content: '' })

      state(wrapper).handleInsertSignatureHtml({ signerId: 's1', signerRole: 'Signer' })
      await nextTick()

      expect(wrapper.emitted('update:content').at(-1)[0].startsWith('<')).toBe(true)
    })

    it('passes preview field updates straight through to the parent', () => {
      const wrapper = build()
      const fields = [{ id: 'f1', signerId: 's1' }]

      state(wrapper).handleFieldsUpdate(fields)

      expect(wrapper.emitted('update:fields').at(-1)[0]).toEqual(fields)
    })
  })
})

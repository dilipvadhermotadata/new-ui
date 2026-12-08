/**
 * Test type: Component — document-setup-step.vue
 * validate() rejection paths, field drag handlers, template wiring and the
 * keyword / docx edge cases the base test file leaves out.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'

const { mockError, mockKeywords } = vi.hoisted(() => ({
  mockError: vi.fn(),
  mockKeywords: vi.fn(),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: mockError, successNotification: vi.fn() }),
}))
vi.mock('mammoth', () => ({
  default: { convertToHtml: vi.fn().mockResolvedValue({ value: '   ' }) },
}))
vi.mock('@/state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: (...a) => mockKeywords(...a),
}))
vi.mock('@/modules/digital-signature/composables/usePdfExport.js', () => ({
  usePdfExport: () => ({ handleDownloadPdf: vi.fn() }),
}))
vi.mock('../../../pdf-preview.vue', () => ({
  default: { name: 'PdfPreview', props: ['content', 'fields'], template: '<div />' },
}))
vi.mock('@/modules/digital-signature/components/document-signers-list.vue', () => ({
  default: { name: 'DocumentSignersList', props: ['signers'], template: '<div />' },
}))
vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: { name: 'KeywordSelector', props: ['moduleName'], template: '<div />' },
}))

import mammoth from 'mammoth'
import Step from '../../../wizard/steps/document-setup-step.vue'

const sig = (id, o = {}) => ({
  id,
  type: 'ExternalUserSignerConfig',
  order: 1,
  name: 'A',
  email: 'a@x.com',
  role: `Signer ${id}`,
  signerAlias: `Signer ${id}`,
  ...o,
})
const field = (signerId) => ({ signerId, x: 1, y: 1 })

const wrappers = []
function build(props = {}, global = {}) {
  setActivePinia(createPinia())
  const w = mount(Step, {
    props: {
      module: 'request',
      content: '<p>Body</p>',
      signers: [sig('1')],
      fields: [field('1')],
      sequentialSend: true,
      ...props,
    },
    global,
  })
  wrappers.push(w)
  return w
}

describe('document-setup-step behaviour', () => {
  beforeEach(() => {
    mockError.mockClear()
    mockKeywords.mockReset()
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  describe('validate()', () => {
    it('passes when content, fields and signers are all in place', () => {
      expect(build().vm.validate()).toBe(true)
      expect(mockError).not.toHaveBeenCalled()
    })

    it('rejects empty content', () => {
      expect(build({ content: '   ' }).vm.validate()).toBe(false)
      expect(mockError).toHaveBeenCalledWith({
        message: 'document_content_required',
        description: '',
      })
    })

    it('rejects a document with no signature fields', () => {
      expect(build({ fields: [] }).vm.validate()).toBe(false)
      expect(mockError).toHaveBeenCalledWith({
        message: 'at_least_one_signature_required',
        description: 'at_least_one_signature_required_description',
      })
    })

    it.each([
      ['name', { name: '  ' }],
      ['email', { email: '' }],
    ])('rejects an external signer missing the %s and names them', (_, patch) => {
      const w = build({ signers: [sig('1'), sig('2', patch)], fields: [field('1'), field('2')] })
      expect(w.vm.validate()).toBe(false)
      expect(mockError).toHaveBeenCalledWith({
        message: 'signer_name_and_email_required',
        description: 'Signer 2',
      })
    })

    it('names a nameless signer by role, then by order', () => {
      const w = build({
        signers: [
          sig('1', { name: '', signerAlias: '' }),
          sig('2', { name: '', signerAlias: '', role: '', order: 7 }),
        ],
        fields: [field('1'), field('2')],
      })
      w.vm.validate()
      expect(mockError.mock.calls[0][0].description).toBe('Signer 1, Signer 7')
    })

    it('falls back to the generic signer label when no name can be built', () => {
      const w = build({
        signers: [sig('1', { name: '', signerAlias: 'x' })],
        fields: [field('1')],
      })
      w.vm.validate()
      expect(mockError.mock.calls[0][0].description).toBe('x')
    })

    it('does not require name/email for non-external signers', () => {
      const w = build({
        signers: [sig('1', { type: 'SystemUserSignerConfig', name: '', email: '' })],
      })
      expect(w.vm.validate()).toBe(true)
    })

    it('rejects when a valid signer has not been placed in the document', () => {
      const w = build({ signers: [sig('1'), sig('2')], fields: [field('1')] })
      expect(w.vm.validate()).toBe(false)
      expect(mockError).toHaveBeenCalledWith({
        message: 'each_signer_must_be_placed_once',
        description: 'Signer 2',
      })
    })

    it('uses the order when an unplaced signer has no alias or role', () => {
      const w = build({
        signers: [sig('1'), sig('2', { signerAlias: '', role: '', order: 4 })],
        fields: [field('1')],
      })
      w.vm.validate()
      expect(mockError.mock.calls[0][0].description).toBe('Signer 4')
    })
  })

  describe('field drag handlers', () => {
    const dragEvent = () => {
      const target = document.createElement('div')
      return {
        target,
        dataTransfer: { setData: vi.fn(), setDragImage: vi.fn(), effectAllowed: '' },
      }
    }

    it('starts a move drag, remembers the index and fades the source', () => {
      const w = build()
      const e = dragEvent()
      w.vm.handleFieldDragStart(e, 3)
      expect(e.dataTransfer.setData).toHaveBeenCalledWith('field-index', '3')
      expect(e.dataTransfer.effectAllowed).toBe('move')
      expect(e.target.style.opacity).toBe('0.4')
      expect(w.vm.$.setupState.draggedFieldIndex).toBe(3)
    })

    it('adds a sized drag image and removes it on the next tick', () => {
      vi.useFakeTimers()
      try {
        const w = build()
        const e = dragEvent()
        const before = document.body.children.length
        w.vm.handleFieldDragStart(e, 0)
        const [image] = e.dataTransfer.setDragImage.mock.calls[0]
        expect(image.style.width).toBe('180px')
        expect(document.body.contains(image)).toBe(true)
        expect(document.body.children.length).toBe(before + 1)
        vi.runAllTimers()
        expect(document.body.contains(image)).toBe(false)
      } finally {
        vi.useRealTimers()
      }
    })

    it('does not fail removing the drag image if it is already gone', () => {
      vi.useFakeTimers()
      try {
        const e = dragEvent()
        const w = build()
        w.vm.handleFieldDragStart(e, 0)
        e.dataTransfer.setDragImage.mock.calls[0][0].remove()
        expect(() => vi.runAllTimers()).not.toThrow()
      } finally {
        vi.useRealTimers()
      }
    })

    it('restores opacity and clears the index when the drag ends', () => {
      const w = build()
      const e = dragEvent()
      w.vm.handleFieldDragStart(e, 2)
      w.vm.handleFieldDragEnd(e, 2)
      expect(e.target.style.opacity).toBe('1')
      expect(w.vm.$.setupState.draggedFieldIndex).toBeNull()
    })

    it('tracks drag-over state', () => {
      const w = build()
      w.vm.handleDragOver({})
      expect(w.vm.$.setupState.isDraggingOver).toBe(true)
      w.vm.handleDragLeave({})
      expect(w.vm.$.setupState.isDraggingOver).toBe(false)
    })

    it('removes a field by index', () => {
      const fields = [field('1'), field('2'), field('3')]
      const w = build({ fields })
      w.vm.removeField(1)
      expect(w.emitted('update:fields').at(-1)[0]).toEqual([fields[0], fields[2]])
    })

    it('ignores the preview field-removed notification', () => {
      const w = build()
      w.vm.handleFieldRemoved()
      expect(w.emitted('update:fields')).toBeUndefined()
    })
  })

  describe('handleDragStart edge cases', () => {
    const evt = () => ({
      dataTransfer: { effectAllowed: '', setData: vi.fn() },
      preventDefault: vi.fn(),
      currentTarget: { getBoundingClientRect: () => ({ left: 10, top: 10 }) },
      clientX: 500,
      clientY: 500,
    })

    it('clamps the grab offset and carries the signer in the payload', () => {
      const w = build()
      const e = evt()
      w.vm.handleDragStart(e, 'signature')
      const payload = JSON.parse(e.dataTransfer.setData.mock.calls[0][1])
      expect(payload).toMatchObject({
        id: '1',
        dragOffsetX: 180,
        dragOffsetY: 70,
        type: 'signature',
      })
    })

    it('blocks the drag with the role when alias is missing and the email is blank', () => {
      const w = build({ signers: [sig('1', { email: '', signerAlias: '' })] })
      const e = evt()
      w.vm.handleDragStart(e, 'signature')
      expect(e.preventDefault).toHaveBeenCalled()
      expect(mockError).toHaveBeenCalledWith({
        message: 'signer_name_and_email_required',
        description: 'Signer 1',
      })
    })

    it('lets a non-external signer be dragged without name or email', () => {
      const w = build({
        signers: [sig('1', { type: 'CustomFieldSignerConfig', name: '', email: '' })],
      })
      const e = evt()
      w.vm.handleDragStart(e, 'signature')
      expect(e.preventDefault).not.toHaveBeenCalled()
      expect(e.dataTransfer.setData).toHaveBeenCalledTimes(2)
    })

    it('sets only the copy effect when there is no active signer', () => {
      const w = build({ signers: [] })
      const e = evt()
      w.vm.handleDragStart(e, 'signature')
      expect(e.dataTransfer.effectAllowed).toBe('copy')
      expect(e.dataTransfer.setData).not.toHaveBeenCalled()
    })
  })

  describe('template wiring', () => {
    const stubs = { MTooltip: slotStub('MTooltip'), MSwitch: slotStub('MSwitch') }

    it('disables adding at the signer cap and explains why', () => {
      const ten = Array.from({ length: 10 }, (_, i) => sig(`s${i}`))
      const w = build({ signers: ten }, { stubs })
      expect(w.text()).toContain('max_signers_reached')
    })

    it('reports the cap through the notification when addSigner is forced', () => {
      const ten = Array.from({ length: 10 }, (_, i) => sig(`s${i}`))
      const w = build({ signers: ten })
      w.vm.addSigner()
      expect(mockError).toHaveBeenCalledWith({ message: 'max_signers_reached' })
      expect(w.emitted('update:signers')).toBeUndefined()
    })

    it('adds a signer from the plus button and activates it', async () => {
      const w = build()
      await w.find('.stub-MButton').trigger('click')
      const list = w.emitted('update:signers').at(-1)[0]
      expect(list).toHaveLength(2)
      expect(w.vm.$.setupState.activeSignerId).toBe(list[1].id)
      expect(w.vm.$.setupState.openSignerPanelKey).toBe(list[1].id)
    })

    it('forwards signer list updates and selection changes from the list', async () => {
      const w = build()
      await emitModel(w, 'DocumentSignersList', [sig('9')], { event: 'update:signers' })
      expect(w.emitted('update:signers').at(-1)[0][0].id).toBe('9')
      await emitModel(w, 'DocumentSignersList', 'k', { event: 'update:activeSignerId' })
      await emitModel(w, 'DocumentSignersList', 'p', { event: 'update:openSignerPanelKey' })
      expect(w.vm.$.setupState.activeSignerId).toBe('k')
      expect(w.vm.$.setupState.openSignerPanelKey).toBe('p')
    })

    it('forwards field updates from the preview', async () => {
      const w = build()
      await emitModel(w, 'PdfPreview', [field('1')], { event: 'update:fields' })
      expect(w.emitted('update:fields').at(-1)[0]).toEqual([field('1')])
    })

    it('feeds editor edits through the merge', async () => {
      const w = build({ content: '<p>Old</p>' })
      const rich = w.findComponent({ name: 'FlotoRichEditor' })
      expect(rich.exists()).toBe(true)
      rich.vm.$emit('update:modelValue', '<p>New</p>')
      await flushPromises()
      expect(w.emitted('update:content').at(-1)[0]).toContain('New')
    })

    it('zooms within 10-200 and fits to page', async () => {
      const w = build()
      const zoomIcons = w
        .findAll('.stub-MIcon')
        .filter((i) => /zoom|column/.test(i.attributes('name') ?? ''))
      const [out, inn, fit] = zoomIcons
      await inn.trigger('click')
      expect(w.vm.$.setupState.zoom).toBe(105)
      await out.trigger('click')
      await out.trigger('click')
      expect(w.vm.$.setupState.zoom).toBe(95)
      await fit.trigger('click')
      expect(w.vm.$.setupState.zoom).toBe(85)
      w.vm.$.setupState.zoom = 10
      await out.trigger('click')
      expect(w.vm.$.setupState.zoom).toBe(10)
      w.vm.$.setupState.zoom = 200
      await inn.trigger('click')
      expect(w.vm.$.setupState.zoom).toBe(200)
    })

    it('shows the signer alias on the draggable signature chip', () => {
      expect(build().text()).toContain('signature_signer')
      expect(build({ signers: [sig('1', { signerAlias: '' })] }).text()).toContain('signature')
    })

    it('grows the editor with the viewport, with a floor', async () => {
      const w = build()
      window.innerHeight = 2000
      window.dispatchEvent(new Event('resize'))
      await flushPromises()
      expect(w.vm.$.setupState.editorMaxHeight).toBe(1660)
      expect(w.vm.$.setupState.editorMinRows).toBe(75)
      window.innerHeight = 100
      window.dispatchEvent(new Event('resize'))
      expect(w.vm.$.setupState.editorMaxHeight).toBe(300)
      expect(w.vm.$.setupState.editorMinRows).toBe(13)
    })

    it('stops listening for resize after unmount', () => {
      const spy = vi.spyOn(window, 'removeEventListener')
      const w = build()
      w.unmount()
      expect(spy).toHaveBeenCalledWith('resize', expect.any(Function))
      spy.mockRestore()
    })
  })

  describe('prop watchers', () => {
    it('clears the active signer when the list becomes empty', async () => {
      const w = build()
      await w.setProps({ signers: [] })
      expect(w.vm.$.setupState.activeSignerId).toBeNull()
      expect(w.vm.$.setupState.openSignerPanelKey).toBeNull()
    })

    it('reselects the first signer when the active one is removed', async () => {
      const w = build({ signers: [sig('1'), sig('2')], fields: [] })
      await w.setProps({ signers: [sig('3')] })
      expect(w.vm.$.setupState.activeSignerId).toBe('3')
      expect(w.vm.$.setupState.openSignerPanelKey).toBe('3')
    })

    it('keeps fields without a signer id when cleaning orphans', async () => {
      const w = build({ signers: [sig('1'), sig('2')], fields: [{ x: 1 }, field('2')] })
      await w.setProps({ signers: [sig('1')] })
      expect(w.emitted('update:fields').at(-1)[0]).toEqual([{ x: 1 }])
    })

    it('does not touch fields when none are orphaned', async () => {
      const w = build({ signers: [sig('1')], fields: [field('1')] })
      await w.setProps({ signers: [sig('1', { name: 'Z' })] })
      expect(w.emitted('update:fields')).toBeUndefined()
    })

    it('syncs sequentialSend from the prop without echoing it back', async () => {
      const w = build({ sequentialSend: true })
      await w.setProps({ sequentialSend: false })
      expect(w.vm.$.setupState.sequentialLocal).toBe(false)
      expect(w.emitted('update:sequentialSend')).toBeUndefined()
    })

    it.each([
      ['a different prop value', '<p>Other</p>', '<p>Other</p>'],
      ['null', null, '<p>Body</p>'],
      ['empty while the editor has text', '', '<p>Body</p>'],
    ])('content watcher with %s', async (_, next, expected) => {
      const w = build()
      await w.setProps({ content: next })
      expect(w.vm.getEditorContent()).toBe(expected)
    })

    it('ignores a prop equal to the editor content', async () => {
      const w = build({ content: '<p>A</p>' })
      await w.setProps({ content: '<p>A</p>' })
      expect(w.vm.getEditorContent()).toBe('<p>A</p>')
    })
  })

  describe('service catalog keywords', () => {
    it('falls back to empty keywords when the API fails', async () => {
      mockKeywords.mockRejectedValue(new Error('x'))
      const w = build({ module: 'service_catalog', serviceCatalogId: 4 })
      await flushPromises()
      expect(w.vm.$.setupState.serviceCatalogKeywords).toEqual({})
    })

    it('uses empty keywords when the response carries none', async () => {
      mockKeywords.mockResolvedValue({})
      const w = build({ module: 'service_catalog', serviceCatalogId: 4 })
      await flushPromises()
      expect(mockKeywords).toHaveBeenCalledWith(4)
      expect(w.vm.$.setupState.serviceCatalogKeywords).toEqual({})
    })
  })

  describe('docx upload', () => {
    const file = (size = 10) => {
      const f = new File(['x'], 'a.docx')
      Object.defineProperty(f, 'size', { value: size })
      f.arrayBuffer = async () => new ArrayBuffer(1)
      return f
    }

    it('does not replace the content when the converted document is blank', async () => {
      const w = build()
      await w.vm.onDocxFileSelected({ target: { files: [file()] } })
      expect(w.emitted('update:content')).toBeUndefined()
      expect(w.vm.$.setupState.docxConverting).toBe(false)
    })

    it('recovers from a conversion failure', async () => {
      mammoth.convertToHtml.mockRejectedValueOnce(new Error('bad'))
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const w = build()
      await w.vm.onDocxFileSelected({ target: { files: [file()] } })
      expect(w.vm.$.setupState.docxConverting).toBe(false)
      expect(w.emitted('update:content')).toBeUndefined()
      spy.mockRestore()
    })

    it('clears and clicks the hidden input when upload is requested', () => {
      const w = build()
      const input = { value: 'old', click: vi.fn() }
      w.vm.$.setupState.docxFileInputRef = input
      w.vm.handleDocxUpload()
      expect(input.value).toBe('')
      expect(input.click).toHaveBeenCalled()
    })

    it('ignores the upload request before the input exists', () => {
      const w = build()
      w.vm.$.setupState.docxFileInputRef = null
      expect(() => w.vm.handleDocxUpload()).not.toThrow()
    })

    it('reads the file from the input change event', async () => {
      mammoth.convertToHtml.mockResolvedValueOnce({ value: '<p>Doc</p>' })
      const w = build()
      const input = w.find('input[type="file"]')
      Object.defineProperty(input.element, 'files', { value: [file()] })
      await input.trigger('change')
      await flushPromises()
      expect(w.emitted('update:content').at(-1)[0]).toBe('<p>Doc</p>')
    })
  })
})

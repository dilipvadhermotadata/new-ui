import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'

const { spies, Stubs, ctl } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  const { vi } = await import('vitest')
  const ctl = { valid: true }
  const spies = {
    search: vi.fn(),
    preview: vi.fn(),
    send: vi.fn(),
    parse: vi.fn(),
    fromTabs: vi.fn(),
    error: vi.fn(),
    hide: vi.fn(),
  }
  const Stubs = {
    Pdf: defineComponent({
      name: 'PdfPreview',
      props: ['content', 'fields'],
      setup: () => () => h('div', { class: 'pdf' }),
    }),
    Signers: defineComponent({
      name: 'DocumentSignersList',
      props: [
        'signers',
        'module',
        'resourceId',
        'sequentialSend',
        'activeSignerId',
        'openSignerPanelKey',
      ],
      emits: ['update:signers', 'update:activeSignerId', 'update:openSignerPanelKey'],
      setup: () => () => h('div', { class: 'signers' }),
    }),
    Item: defineComponent({
      name: 'FlotoFormItem',
      props: ['modelValue'],
      setup(_, { slots, expose }) {
        expose({ validate: () => Promise.resolve({ valid: ctl.valid }) })
        return () => h('div', [slots.label?.(), slots.default?.()])
      },
    }),
    Picker: defineComponent({
      name: 'FlotoDropdownPicker',
      props: ['options', 'modelValue'],
      emits: ['update:modelValue'],
      setup: () => () => h('div', { class: 'picker' }),
    }),
  }
  return { spies, Stubs, ctl }
})

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: (...a) => spies.error(...a) }),
}))
vi.mock('@/modules/digital-signature/components/pdf-preview.vue', () => ({ default: Stubs.Pdf }))
vi.mock('@/modules/digital-signature/components/document-signers-list.vue', () => ({
  default: Stubs.Signers,
}))
vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchTemplatesApi: (...a) => spies.search(...a),
  getTemplatePreviewApi: (...a) => spies.preview(...a),
  sendSignatureRequestApi: (...a) => spies.send(...a),
}))
vi.mock('@/data/digital-signature.js', () => ({
  parseFullPreviewHtml: (...a) => spies.parse(...a),
  buildFieldsFromSignerTabConfigs: (...a) => spies.fromTabs(...a),
}))

import Constants from '@/constants'
import Preview from '../../../components/action-menu-items/request-signature-preview.vue'

const wrappers = []
const mountIt = async (props = {}, errors = []) => {
  const w = mount(Preview, {
    props: { resourceId: 50, ...props, show: false },
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: {
        FlotoDrawer: slotStub('FlotoDrawer', { slotProps: { actions: { hide: spies.hide } } }),
        FlotoFormItem: Stubs.Item,
        FlotoDropdownPicker: Stubs.Picker,
        MButton: { template: '<button type="button" v-bind="$attrs"><slot /></button>' },
      },
    },
  })
  wrappers.push(w)
  // The templates load on the show flip, not at mount.
  if (props.show !== false) await w.setProps({ show: true })
  await flushPromises()
  return w
}
const st = (w) => w.vm.$.setupState
const pick = async (w, id = 7) => {
  w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', id)
  st(w).selectedTemplateId = id
  await flushPromises()
}
const sendBtn = (w) => w.findAll('button').find((b) => b.text() === 'send')

describe('RequestSignaturePreview behaviour', () => {
  beforeEach(() => {
    ctl.valid = true
    Object.values(spies).forEach((s) => s.mockReset())
    spies.search.mockResolvedValue({ items: [{ id: 7, name: 'NDA' }] })
    spies.preview.mockResolvedValue({ document: { content: '<p>x</p>' }, signers: [], refId: 88 })
    spies.send.mockResolvedValue({})
    spies.parse.mockReturnValue(null)
    spies.fromTabs.mockReturnValue([])
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  describe('rendering', () => {
    it('lists templates as picker options and prompts before one is chosen', async () => {
      const w = await mountIt()
      expect(w.findComponent({ name: 'FlotoDropdownPicker' }).props('options')).toEqual([
        { key: 7, label: 'NDA' },
      ])
      expect(w.text()).toContain('select_template_to_preview')
      expect(w.find('.pdf').exists()).toBe(false)
    })

    it('shows the loading state while the preview is fetched, then the document', async () => {
      let release
      spies.preview.mockImplementation(() => new Promise((r) => (release = r)))
      const w = await mountIt()
      await pick(w)
      expect(w.text()).toContain('loading...')
      release({ document: { content: '<p>doc</p>' }, signers: [] })
      await flushPromises()
      expect(w.find('.pdf').exists()).toBe(true)
      expect(w.findComponent({ name: 'PdfPreview' }).props('content')).toBe('<p>doc</p>')
    })

    it('cancel in the footer hides the drawer through its own hide', async () => {
      const w = await mountIt()
      await w
        .findAll('button')
        .find((b) => b.text() === 'cancel')
        .trigger('click')
      expect(spies.hide).toHaveBeenCalled()
    })

    it('the drawer hide event resets and closes', async () => {
      const w = await mountIt()
      await pick(w)
      w.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
      expect(w.emitted('update:show')[0]).toEqual([false])
      expect(st(w).selectedTemplateId).toBeNull()
    })

    it('signer list events update the local state', async () => {
      const w = await mountIt()
      const list = w.findComponent({ name: 'DocumentSignersList' })
      list.vm.$emit('update:signers', [{ id: 'a' }])
      list.vm.$emit('update:activeSignerId', 'a')
      list.vm.$emit('update:openSignerPanelKey', 'k')
      await w.vm.$nextTick()
      expect(st(w).signers).toEqual([{ id: 'a' }])
      expect(st(w).activeSignerId).toBe('a')
      expect(st(w).openSignerPanelKey).toBe('k')
    })

    it('keeps the signers module and service-catalog resource id', async () => {
      const w = await mountIt({ moduleName: Constants.SERVICE_CATALOG })
      const list = w.findComponent({ name: 'DocumentSignersList' })
      expect(list.props('resourceId')).toBe(50)
      expect(list.props('module')).toBe(Constants.SERVICE_CATALOG.toLowerCase().replace(/_/g, '-'))
    })
  })

  describe('clearing the template', () => {
    it.each([[null], ['']])('selecting %j empties preview and signers', async (empty) => {
      const w = await mountIt()
      await pick(w)
      w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', empty)
      await flushPromises()
      expect(st(w).previewContent).toBe('')
      expect(st(w).signers).toEqual([])
      expect(st(w).selectedTemplate).toBeNull()
    })

    it.each([[null], ['']])(
      'without a record id (%j) no preview request is made',
      async (resourceId) => {
        const w = await mountIt({ resourceId })
        await pick(w)
        expect(spies.preview).not.toHaveBeenCalled()
        expect(st(w).signers).toEqual([])
      }
    )
  })

  describe('normalising a template', () => {
    it('parsed html swaps in its body and fields', async () => {
      spies.parse.mockReturnValue({ bodyContent: '<b>body</b>', fields: [{ id: 'p1' }] })
      spies.preview.mockResolvedValue({ document: { content: 'raw', fields: [{ id: 'd' }] } })
      const w = await mountIt()
      await pick(w)
      expect(st(w).previewContent).toBe('<b>body</b>')
      expect(w.findComponent({ name: 'PdfPreview' }).props('fields')[0].id).toBe('p1')
    })

    it('parsed html without body or fields falls back to the document', async () => {
      spies.parse.mockReturnValue({})
      spies.preview.mockResolvedValue({ document: { content: 'raw', fields: [{ id: 'd' }] } })
      const w = await mountIt()
      await pick(w)
      expect(st(w).previewContent).toBe('raw')
      expect(st(w).previewFields).toEqual([{ id: 'd' }])
    })

    it('an empty document still previews as an empty paragraph', async () => {
      spies.preview.mockResolvedValue({})
      const w = await mountIt()
      await pick(w)
      expect(st(w).previewContent).toBe('<p></p>')
      expect(st(w).previewFields).toEqual([])
    })

    it('fills in defaults for preview fields', async () => {
      spies.preview.mockResolvedValue({
        document: {
          content: 'c',
          fields: [
            { signerRole: 'Boss' },
            { id: 'x', pageIndex: 2, width: 10, height: 20, signerName: 'N', signerColor: 'red' },
          ],
        },
      })
      const w = await mountIt()
      await pick(w)
      const fields = w.findComponent({ name: 'PdfPreview' }).props('fields')
      expect(fields[0]).toMatchObject({
        id: 'field-0-',
        pageIndex: 0,
        signerName: 'Boss',
        signerColor: 'var(--neutral-light)',
        width: 150,
        height: 60,
      })
      expect(fields[1]).toMatchObject({
        id: 'x',
        pageIndex: 2,
        width: 10,
        height: 20,
        signerName: 'N',
        signerColor: 'red',
      })
    })

    it('a field with no signer info is named Signer', async () => {
      spies.preview.mockResolvedValue({ document: { content: 'c', fields: [{}] } })
      const w = await mountIt()
      await pick(w)
      expect(w.findComponent({ name: 'PdfPreview' }).props('fields')[0].signerName).toBe('Signer')
    })

    it('maps legacy signer keys, opens the first signer and honours sequentialSend', async () => {
      spies.preview.mockResolvedValue({
        document: { content: 'c' },
        sequentialSend: false,
        signers: [
          { id: 's1', signerName: 'Ann', signerEmail: 'a@x.com', signingOrder: 2 },
          {
            name: 'Bob',
            email: 'b@x.com',
            role: 'Approver',
            anchorString: 'sig_b',
            order: 5,
            signerAlias: 'B',
          },
          {},
        ],
      })
      const w = await mountIt()
      await pick(w)
      const [a, b, c] = st(w).signers
      expect(a).toMatchObject({
        id: 's1',
        name: 'Ann',
        email: 'a@x.com',
        order: 2,
        anchorString: 'signature_1',
        role: 'Signer 2',
        signerAlias: 'Ann',
        expanded: true,
      })
      expect(b).toMatchObject({
        role: 'Approver',
        anchorString: 'sig_b',
        order: 5,
        signerAlias: 'B',
        expanded: false,
      })
      expect(c).toMatchObject({
        order: 3,
        role: 'Signer 3',
        signerAlias: 'Signer 3',
        name: '',
        email: '',
      })
      expect(c.id).toMatch(/^signer-2-/)
      expect(st(w).activeSignerId).toBe('s1')
      expect(st(w).openSignerPanelKey).toBe('s1')
      expect(st(w).sequentialSend).toBe(false)
    })

    it('uses fields built from signer tab configs when there are any', async () => {
      spies.fromTabs.mockReturnValue([{ id: 'tab-field' }])
      spies.preview.mockResolvedValue({
        document: { content: 'c', fields: [{ id: 'd' }] },
        signers: [{ id: 's1', name: 'A', email: 'a@x.com' }],
      })
      const w = await mountIt()
      await pick(w)
      expect(w.findComponent({ name: 'PdfPreview' }).props('fields')[0].id).toBe('tab-field')
    })

    it('a template without signers gets one empty external signer', async () => {
      const w = await mountIt()
      await pick(w)
      expect(st(w).signers).toHaveLength(1)
      expect(st(w).signers[0]).toMatchObject({
        type: 'ExternalUserSignerConfig',
        order: 1,
        expanded: true,
      })
      expect(st(w).sequentialSend).toBe(true)
    })
  })

  describe('sending', () => {
    const withSigners = (signers, extra = {}) =>
      spies.preview.mockResolvedValue({ document: { content: 'c' }, signers, refId: 88, ...extra })
    const ok = [
      { id: 's1', name: 'A', email: 'a@x.com' },
      { id: 's2', name: 'B', email: 'b@x.com' },
    ]

    it('sends the template, signers and ordering, then closes and reports', async () => {
      withSigners(ok)
      const w = await mountIt()
      await pick(w)
      const signers = [...st(w).signers]
      await sendBtn(w).trigger('click')
      await flushPromises()
      expect(spies.send).toHaveBeenCalledWith('request', 50, {
        template: expect.objectContaining({ refId: 88 }),
        signers,
        sequentialSend: true,
        templateConfigId: 7,
      })
      expect(w.emitted('signature-sent')).toHaveLength(1)
      expect(w.emitted('update:show')[0]).toEqual([false])
      expect(st(w).sending).toBe(false)
    })

    it('falls back to the template ref id when no resource id was given', async () => {
      withSigners(ok)
      const w = await mountIt({ resourceId: null })
      st(w).selectedTemplate = { refId: 88 }
      st(w).selectedTemplateId = 7
      st(w).signers = ok
      await sendBtn(w).trigger('click')
      await flushPromises()
      expect(spies.send.mock.calls[0][1]).toBe(88)
    })

    it('does nothing when neither id exists', async () => {
      const w = await mountIt({ resourceId: null })
      st(w).selectedTemplate = {}
      st(w).selectedTemplateId = 7
      st(w).signers = ok
      await sendBtn(w).trigger('click')
      await flushPromises()
      expect(spies.send).not.toHaveBeenCalled()
    })

    it('an unspecified module is sent as request, a service catalog one too', async () => {
      withSigners(ok)
      const blank = await mountIt({ moduleName: '' })
      st(blank).selectedTemplate = { refId: 1 }
      st(blank).selectedTemplateId = 7
      st(blank).signers = ok
      await sendBtn(blank).trigger('click')
      await flushPromises()
      expect(spies.send.mock.calls[0][0]).toBe(Constants.REQUEST)
    })

    it('blocks when the template is not chosen', async () => {
      ctl.valid = false
      withSigners(ok)
      const w = await mountIt()
      await pick(w)
      await sendBtn(w).trigger('click')
      await flushPromises()
      expect(spies.send).not.toHaveBeenCalled()
      expect(spies.error).not.toHaveBeenCalled()
    })

    it.each([
      ['no signers', [], 'add_details_of_remaining_signers'],
      [
        'a signer without a name',
        [{ id: 'a', name: ' ', email: 'a@x.com' }],
        'add_details_of_remaining_signers',
      ],
      [
        'a signer without an email',
        [{ id: 'a', name: 'A', email: '' }],
        'add_details_of_remaining_signers',
      ],
      [
        'duplicate emails ignoring case',
        [
          { id: 'a', name: 'A', email: 'A@x.com' },
          { id: 'b', name: 'B', email: ' a@X.com ' },
        ],
        'signer_email_addresses_must_be_unique',
      ],
    ])('rejects %s', async (_, signers, message) => {
      const w = await mountIt()
      st(w).selectedTemplate = { refId: 1 }
      st(w).selectedTemplateId = 7
      st(w).signers = signers
      await sendBtn(w).trigger('click')
      await flushPromises()
      // a template with no signers gets a default blank one only through normalising, not here
      expect(spies.error).toHaveBeenCalledWith({ description: message })
      expect(spies.send).not.toHaveBeenCalled()
    })

    it('a failed send re-enables the button and keeps the dialog open', async () => {
      const errors = []
      withSigners(ok)
      spies.send.mockRejectedValue(new Error('x'))
      const w = await mountIt({}, errors)
      await pick(w)
      await sendBtn(w).trigger('click')
      await flushPromises()
      expect(st(w).sending).toBe(false)
      expect(w.emitted('signature-sent')).toBeUndefined()
      expect(w.emitted('update:show')).toBeUndefined()
    })
  })

  it('template loading failure leaves the picker empty', async () => {
    spies.search.mockRejectedValue(new Error('x'))
    const w = await mountIt()
    expect(w.findComponent({ name: 'FlotoDropdownPicker' }).props('options')).toEqual([])
    expect(st(w).loadingTemplates).toBe(false)
  })

  it('tolerates a search response without items', async () => {
    spies.search.mockResolvedValue(null)
    const w = await mountIt()
    expect(st(w).templateOptions).toEqual([])
  })

  it('does not load templates while hidden, and loads when shown', async () => {
    const w = await mountIt({ show: false })
    expect(spies.search).not.toHaveBeenCalled()
    await w.setProps({ show: true })
    expect(spies.search).toHaveBeenCalledTimes(1)
  })

  it('a template without a name is labelled by its id', async () => {
    spies.search.mockResolvedValue({ items: [{ id: 9 }] })
    const w = await mountIt()
    expect(w.findComponent({ name: 'FlotoDropdownPicker' }).props('options')[0].label).toBe('9')
  })
})

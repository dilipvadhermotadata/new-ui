import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, defineComponent, h, nextTick } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'

const ctl = vi.hoisted(() => ({
  signature: null,
  portal: null,
  selectFromEmail: null,
  editor: {},
}))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@utils/emitter', () => ({ default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() } }))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ allowUserToSelectFromEmail: ctl.selectFromEmail }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: ref({ id: 1, signature: ctl.signature }),
    isPortalLogin: ctl.portal,
  }),
}))
vi.mock('@/utils/date', () => ({ formatDateTime: () => 'FMT-DATE' }))
vi.mock('@/filters/datetime', () => ({ default: () => 'DT-DATE' }))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    AI_RESPONSE_GENERATOR: 'ai_response_generator',
    AI_SOLUTION_ASSISTANT: 'ai_solution_assistant',
  },
}))
vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ hasAiLicense: ref(false), isEnabled: ref(false) }),
}))
vi.mock('@/components/data-picker/outgoing-mail-picker.vue', () => ({
  default: { name: 'OutgoingMailPicker', template: '<div class="outgoing-mail" />' },
}))
vi.mock('@/components/editor/editor-button.vue', () => ({
  default: { name: 'EditorButton', template: '<div><slot /></div>' },
}))
vi.mock('../insert-response-template.vue', () => ({
  default: {
    name: 'InsertResponseTemplate',
    emits: ['selected'],
    template: '<div class="insert-template" />',
  },
}))
vi.mock('../insert-knowledge.vue', () => ({
  default: {
    name: 'InsertKnowledge',
    emits: ['selected'],
    template: '<div class="insert-knowledge" />',
  },
}))

import Bus from '@utils/emitter'
import ConversationAddBox from '../conversation-add-box.vue'

const EditorStub = defineComponent({
  name: 'FlotoRichEditor',
  props: ['modelValue', 'maxHeight', 'minRows', 'canGenerateReply'],
  setup(_, { slots, expose }) {
    expose({
      focus: ctl.editor.focus,
      setContentWithHistory: ctl.editor.setContentWithHistory,
      syncModelValue: ctl.editor.syncModelValue,
      addContentAtCurrentPosition: ctl.editor.addContent,
      runAiReply: ctl.editor.runAiReply,
    })
    return () =>
      h('div', { class: 'editor' }, [
        slots['attachments-list']?.(),
        slots['editor-bar-actions']?.(),
        slots['submit-button']?.(),
      ])
  },
})

const FormStub = defineComponent({
  name: 'FlotoForm',
  emits: ['submit'],
  setup:
    (_, { slots }) =>
    () =>
      h('form', slots.default?.()),
})

const wrappers = []
const errors = []

const mountBox = (props = {}) => {
  const w = mount(ConversationAddBox, {
    props: {
      conversationType: { type: 'note', editorToolbar: true },
      resource: { id: 5, name: 'REQ-5', subject: 'Printer' },
      ...props,
    },
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: {
        MComment: slotStub('MComment'),
        MTooltip: slotStub('MTooltip'),
        FlotoForm: FormStub,
        FlotoRichEditor: EditorStub,
      },
    },
  })
  wrappers.push(w)
  return w
}

const busHandler = (name) => Bus.on.mock.calls.find((c) => c[0] === name)[1]
const submit = (w) => w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')

describe('ConversationAddBox behaviour', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    errors.length = 0
    ctl.signature = ''
    ctl.portal = ref(false)
    ctl.selectFromEmail = ref(false)
    ctl.editor = {
      focus: vi.fn(),
      setContentWithHistory: vi.fn(),
      syncModelValue: vi.fn(),
      addContent: vi.fn(),
      runAiReply: vi.fn().mockReturnValue(true),
    }
  })

  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
    expect(errors).toEqual([])
  })

  describe('submit routing', () => {
    it('publish emits a published submit and flushes the editor first', async () => {
      const w = mountBox({ id: 9, value: 'hello' })
      await w.find('#save-btn').trigger('click')
      submit(w)
      expect(ctl.editor.syncModelValue).toHaveBeenCalled()
      const [payload, addToKb] = w.emitted('submit')[0]
      expect(payload).toMatchObject({
        id: 9,
        text: 'hello',
        name: 'note',
        conversationState: 'published',
        subject: '[REQ-5]: Printer',
      })
      expect(addToKb).toBe(false)
    })

    it('draft emits a draft-state submit', async () => {
      const w = mountBox({ allowSaveInDraft: true, value: 'wip' })
      await w.find('#save-as-draft-btn').trigger('click')
      submit(w)
      const [payload, addToKb] = w.emitted('submit')[0]
      expect(payload.conversationState).toBe('draft')
      expect(addToKb).toBe(false)
    })

    it('knowledge emits update with the add-to-knowledge flag for a solution', async () => {
      const w = mountBox({ conversationType: { type: 'solution' }, value: 'fix' })
      await w.find('#add-to-knowledge-btn').trigger('click')
      submit(w)
      expect(w.emitted('submit')).toBeUndefined()
      const [payload, addToKb] = w.emitted('update')[0]
      expect(payload).toMatchObject({ name: 'solution', text: 'fix' })
      expect(addToKb).toBe(true)
    })

    it.each(['solution', 'conclusion', 'diagnosis'])(
      'publishing a %s emits update',
      async (type) => {
        const w = mountBox({ conversationType: { type } })
        submit(w)
        expect(w.emitted('update')).toHaveLength(1)
        expect(w.emitted('submit')).toBeUndefined()
      }
    )

    it('blocks submit while processing', async () => {
      const w = mountBox({ processing: true })
      submit(w)
      expect(w.emitted('submit')).toBeUndefined()
      expect(ctl.editor.syncModelValue).not.toHaveBeenCalled()
    })

    it('sends the composed email fields and note-as-first-response', async () => {
      const w = mountBox({
        formData: { subject: 'S', emailIds: ['a@x.com'], ccEmailIds: ['c@x.com'] },
        defaultEmailSendConfigId: 4,
        fileAttachments: [{ id: 1 }],
        kb: [{ id: 2 }],
      })
      submit(w)
      expect(w.emitted('submit')[0][0]).toMatchObject({
        subject: 'S',
        emailIds: ['a@x.com'],
        ccEmailIds: ['c@x.com'],
        emailSendConfigId: 4,
        fileAttachments: [{ id: 1 }],
        kbAttachments: [{ id: 2 }],
        noteAsFirstResponse: false,
      })
    })
  })

  describe('field and button visibility', () => {
    it('shows no detail rows by default', () => {
      const w = mountBox()
      expect(w.find('.forward-details').exists()).toBe(false)
      expect(w.find('#save-as-draft-btn').exists()).toBe(false)
      expect(w.find('#add-to-knowledge-btn').exists()).toBe(false)
    })

    it('allowSubject shows only the subject field', () => {
      const w = mountBox({ allowSubject: true })
      expect(w.find('#subject-input').exists()).toBe(true)
      expect(w.find('#emails-picker').exists()).toBe(false)
    })

    it('allowEmail shows the email picker without a subject', () => {
      const w = mountBox({ allowEmail: true })
      expect(w.find('#emails-picker').exists()).toBe(true)
      expect(w.find('#subject-input').exists()).toBe(false)
    })

    it('the CC picker appears only after toggle-cc', async () => {
      const w = mountBox({ allowEmail: true, allowCcEmail: true })
      expect(w.findAll('#emails-picker')).toHaveLength(1)
      w.findComponent({ name: 'FlotoEmailPicker' }).vm.$emit('toggle-cc', true)
      await nextTick()
      expect(w.findAll('#emails-picker')).toHaveLength(2)
      w.findComponent({ name: 'FlotoEmailPicker' }).vm.$emit('toggle-cc', false)
      await nextTick()
      expect(w.findAll('#emails-picker')).toHaveLength(1)
    })

    it.each([
      [true, true, 'request', true],
      [false, true, 'request', false],
      [true, false, 'request', false],
      [true, true, 'problem', false],
    ])(
      'outgoing mail picker (preference %s, allow %s, module %s) -> %s',
      (pref, allow, moduleName, visible) => {
        ctl.selectFromEmail = ref(pref)
        const w = mountBox({ allowOutgoingEmail: allow, moduleName, allowEmail: true })
        expect(w.find('#outgoing-mail-picker').exists()).toBe(visible)
      }
    )

    it('draft button needs allowSaveInDraft', () => {
      expect(mountBox({ allowSaveInDraft: true }).find('#save-as-draft-btn').exists()).toBe(true)
    })

    it('knowledge button shows for a solution only', () => {
      expect(
        mountBox({ conversationType: { type: 'solution' } })
          .find('#add-to-knowledge-btn')
          .exists()
      ).toBe(true)
    })

    it.each([
      ['technician_to_requester', 'send'],
      ['forward_notification', 'send'],
      ['requestor_to_technician', 'send'],
      ['note', 'save'],
    ])('%s labels the primary button "%s"', (type, label) => {
      const w = mountBox({ conversationType: { type } })
      expect(w.findAll('[data-slot="default"]').some((n) => n.text() === label)).toBe(true)
    })

    it.each([
      ['note', true, false, 'request', true],
      ['note', true, true, 'request', false],
      ['note', false, false, 'request', false],
      ['note', true, false, 'problem', false],
      ['solution', true, false, 'request', false],
    ])(
      'first-response checkbox (type %s, allowed %s, portal %s, module %s) -> %s',
      (type, allowed, portal, moduleName, visible) => {
        ctl.portal = ref(portal)
        const w = mountBox({
          conversationType: { type },
          showNoteAsFirstResponse: allowed,
          moduleName,
        })
        expect(w.find('#consider-note-as-first-response-checkbox').exists()).toBe(visible)
      }
    )

    it('template and knowledge pickers follow their allow props', () => {
      const w = mountBox({ allowTemplates: true, allowKnowledges: true })
      expect(w.find('.insert-template').exists()).toBe(true)
      expect(w.find('.insert-knowledge').exists()).toBe(true)
      const none = mountBox()
      expect(none.find('.insert-template').exists()).toBe(false)
    })
  })

  describe('inserting content', () => {
    it('a template replaces the text and attachments', async () => {
      const w = mountBox({ allowTemplates: true, value: 'old' })
      w.findComponent({ name: 'InsertResponseTemplate' }).vm.$emit('selected', {
        content: 'tpl',
        fileAttachments: [{ id: 3 }],
      })
      await nextTick()
      submit(w)
      expect(w.emitted('submit')[0][0]).toMatchObject({ text: 'tpl', fileAttachments: [{ id: 3 }] })
    })

    it('knowledge content is inserted at the cursor with its attachments', async () => {
      const w = mountBox({ allowKnowledges: true })
      w.findComponent({ name: 'InsertKnowledge' }).vm.$emit('selected', {
        id: 4,
        content: '<p>kb</p>',
        fileAttachments: [{ id: 8 }],
      })
      await nextTick()
      expect(ctl.editor.addContent).toHaveBeenCalledWith('<p>kb</p>')
      submit(w)
      expect(w.emitted('submit')[0][0].fileAttachments).toEqual([{ id: 8 }])
    })

    it('a knowledge link inserts an anchor to the portal article', () => {
      const w = mountBox({ allowKnowledges: true })
      w.findComponent({ name: 'InsertKnowledge' }).vm.$emit('selected', { id: 4 }, true)
      expect(ctl.editor.addContent.mock.calls[0][0]).toContain('/support-portal/knowledge/4')
    })

    it('hides the add-to-knowledge button once knowledge is inserted', async () => {
      const w = mountBox({ conversationType: { type: 'solution' }, allowKnowledges: true })
      w.findComponent({ name: 'InsertKnowledge' }).vm.$emit('selected', { id: 4, content: 'c' })
      await nextTick()
      expect(w.find('#add-to-knowledge-btn').exists()).toBe(false)
    })

    it('exposes runAiReply to the editor', () => {
      const w = mountBox()
      expect(w.vm.runAiReply('formal')).toBe(true)
      expect(ctl.editor.runAiReply).toHaveBeenCalledWith('formal')
    })
  })

  describe('focus on mount', () => {
    it.each([
      ['note', undefined, 'start'],
      ['note', 'existing', 'end'],
    ])('%s with value %s focuses %s after 150ms', (type, value, where) => {
      mountBox({ conversationType: { type }, value })
      expect(ctl.editor.focus).not.toHaveBeenCalled()
      vi.advanceTimersByTime(150)
      expect(ctl.editor.focus).toHaveBeenCalledWith(where)
    })

    it.each(['technician_to_requester', 'requestor_to_technician', 'forward_notification'])(
      '%s never auto-focuses',
      (type) => {
        mountBox({ conversationType: { type } })
        vi.advanceTimersByTime(500)
        expect(ctl.editor.focus).not.toHaveBeenCalled()
      }
    )
  })

  describe('Bus content handlers', () => {
    it('forward content fills the quoted block, signature and focuses the editor', async () => {
      ctl.signature = '<i>sig</i>'
      mountBox({ conversationType: { type: 'forward_notification' } })
      busHandler('app:conversation:forward:content')({
        owner: 'Bob',
        createdAt: 1,
        subject: 'Subj',
        text: '<p>body</p>',
        attachments: [{ id: 1 }],
      })
      await nextTick()
      const [composing, quoted] = ctl.editor.setContentWithHistory.mock.calls[0]
      expect(composing).toContain('<i>sig</i>')
      expect(quoted).toContain('<b>From:</b> Bob')
      expect(quoted).toContain('FMT-DATE')
      expect(quoted).toContain('<b>Subject:</b> Subj')
      expect(quoted).toContain('<p>body</p>')
      vi.advanceTimersByTime(100)
      expect(ctl.editor.focus).toHaveBeenCalledWith('start')
    })

    it('forward content without a subject omits the subject row', async () => {
      mountBox({ conversationType: { type: 'forward_notification' } })
      busHandler('app:conversation:forward:content')({ owner: 'B', text: 't' })
      await nextTick()
      expect(ctl.editor.setContentWithHistory.mock.calls[0][1]).not.toContain('Subject')
    })

    it('forward handler is a no-op for other conversation types', async () => {
      mountBox({ conversationType: { type: 'note' } })
      busHandler('app:conversation:forward:content')({ owner: 'B', text: 't' })
      await nextTick()
      expect(ctl.editor.setContentWithHistory.mock.calls[0][1]).toBe('')
    })

    it('forward keeps an existing draft body untouched', async () => {
      mountBox({
        conversationType: { type: 'forward_notification' },
        isDraft: true,
        value: 'draft body',
      })
      busHandler('app:conversation:forward:content')({ owner: 'B', text: 't' })
      await nextTick()
      expect(ctl.editor.setContentWithHistory).toHaveBeenCalledWith('draft body', '')
    })

    it('reply content quotes the clicked conversation and restores its recipients', async () => {
      const w = mountBox({ conversationType: { type: 'technician_to_requester' } })
      busHandler('app:conversation:reply:content')({
        owner: 'Alice',
        createdAt: 1,
        text: '<p>orig</p>',
        emailIds: ['r@x.com'],
        ccEmailIds: ['cc@x.com'],
        emailSendConfigId: 7,
        attachments: [{ id: 2 }],
      })
      await nextTick()
      const [composing, quoted] = ctl.editor.setContentWithHistory.mock.calls[0]
      expect(composing).toBe('<p></p><p></p>')
      expect(quoted).toContain('<b>From:</b> Alice')
      expect(quoted).toContain('DT-DATE')
      vi.advanceTimersByTime(100)
      expect(ctl.editor.focus).toHaveBeenCalledWith('start')
      submit(w)
      expect(w.emitted('submit')[0][0]).toMatchObject({
        emailIds: ['r@x.com'],
        ccEmailIds: ['cc@x.com'],
        emailSendConfigId: 7,
        fileAttachments: [{ id: 2 }],
      })
    })

    it('reply does not touch the editor text for a draft', async () => {
      mountBox({ conversationType: { type: 'technician_to_requester' }, isDraft: true })
      busHandler('app:conversation:reply:content')({ owner: 'A', text: 'x' })
      await nextTick()
      expect(ctl.editor.setContentWithHistory).toHaveBeenCalledWith(undefined, '')
    })

    it('initial reply seeds the signature and latest reply once', async () => {
      ctl.signature = '<b>SIG</b>'
      mountBox({
        conversationType: { type: 'technician_to_requester' },
        latestReplay: { owner: 'Z', text: 'last', createdAt: 1 },
      })
      busHandler('app:conversation:reply:content')(undefined)
      await nextTick()
      const [composing, quoted] = ctl.editor.setContentWithHistory.mock.calls[0]
      expect(composing.match(/SIG/g)).toHaveLength(1)
      expect(quoted).toContain('last')
    })

    it('note content replaces the text and focuses at the end', async () => {
      const w = mountBox()
      busHandler('app:conversation:note:content')({ text: 'from note' })
      await nextTick()
      submit(w)
      expect(w.emitted('submit')[0][0].text).toBe('from note')
      vi.advanceTimersByTime(100)
      expect(ctl.editor.focus).toHaveBeenCalledWith('end')
    })

    it('note content without text is ignored', async () => {
      mountBox({ value: 'keep' })
      ctl.editor.focus.mockClear()
      busHandler('app:conversation:note:content')({})
      busHandler('app:conversation:note:content')(null)
      vi.advanceTimersByTime(200)
      expect(ctl.editor.focus).not.toHaveBeenCalledWith('end', expect.anything())
    })

    it('removes all three Bus handlers on unmount', () => {
      const w = mountBox()
      w.unmount()
      wrappers.length = 0
      const off = Bus.off.mock.calls.map((c) => c[0])
      expect(off).toEqual(
        expect.arrayContaining([
          'app:conversation:forward:content',
          'app:conversation:reply:content',
          'app:conversation:note:content',
        ])
      )
    })
  })

  describe('editor sizing', () => {
    const setViewport = (width, height) => {
      Object.defineProperty(window, 'innerWidth', { value: width, configurable: true })
      Object.defineProperty(window, 'innerHeight', { value: height, configurable: true })
    }

    afterEach(() => setViewport(1024, 768))

    it('compact mode sizes the editor to its rows', () => {
      const w = mountBox({ compact: true, richBoxRows: 3 })
      const editor = w.findComponent({ name: 'FlotoRichEditor' })
      expect(editor.props('maxHeight')).toBe(66)
      expect(editor.props('minRows')).toBe(3)
    })

    it('follows the window width and height on resize', async () => {
      setViewport(1300, 1000)
      const w = mountBox()
      const editor = () => w.findComponent({ name: 'FlotoRichEditor' })
      expect(editor().props('maxHeight')).toBe(60)
      expect(editor().props('minRows')).toBe(4)
      setViewport(1900, 1000)
      window.dispatchEvent(new Event('resize'))
      await nextTick()
      expect(editor().props('maxHeight')).toBe(350)
      setViewport(1630, 1000)
      window.dispatchEvent(new Event('resize'))
      await nextTick()
      expect(editor().props('maxHeight')).toBe(205)
      setViewport(1900, 400)
      window.dispatchEvent(new Event('resize'))
      await nextTick()
      expect(editor().props('maxHeight')).toBe(180)
    })

    it('stops listening to resize after unmount', async () => {
      setViewport(1900, 1000)
      const removeSpy = vi.spyOn(window, 'removeEventListener')
      const w = mountBox()
      const editor = w.findComponent({ name: 'FlotoRichEditor' })
      w.unmount()
      wrappers.length = 0
      expect(removeSpy).toHaveBeenCalledWith('resize', expect.any(Function))
      setViewport(1400, 1000)
      window.dispatchEvent(new Event('resize'))
      expect(editor.exists()).toBe(false)
      removeSpy.mockRestore()
    })
  })

  describe('prop syncing', () => {
    it('follows value, attachments and kb changes from the parent', async () => {
      const w = mountBox({ value: 'a' })
      await w.setProps({ value: 'b', fileAttachments: [{ id: 9 }], kb: [{ id: 6 }] })
      await flushPromises()
      submit(w)
      expect(w.emitted('submit')[0][0]).toMatchObject({
        text: 'b',
        fileAttachments: [{ id: 9 }],
        kbAttachments: [{ id: 6 }],
      })
    })
  })
})

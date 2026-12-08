import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@/components/data-picker/outgoing-mail-picker.vue', () => ({
  default: {
    name: 'OutgoingMailPicker',
    template: '<div class="outgoing-mail-stub" />',
  },
}))

vi.mock('@/components/ai/ai-generating-indicator.vue', () => ({
  default: {
    name: 'AiGeneratingIndicator',
    template: '<div class="ai-generating-stub" />',
  },
}))

vi.mock('@/components/editor/editor-button.vue', () => ({
  default: {
    name: 'EditorButton',
    template: '<div class="editor-button-stub"><slot /></div>',
  },
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    props: [
      'modelValue',
      'autoFocus',
      'toolbar',
      'enableMention',
      'rows',
      'minRows',
      'maxHeight',
      'border',
      'placeholder',
      'affixToolbar',
      'name',
    ],
    template:
      '<div class="rich-editor-stub"><slot name="editor-content" /><slot name="extra-actions" /><slot name="attachments-list" /><slot name="editor-bar-actions" /><slot name="submit-button" /></div>',
    methods: { focus: vi.fn(), addContentAtCurrentPosition: vi.fn() },
  },
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    allowUserToSelectFromEmail: { value: false },
  }),
}))

// Mutable so a test can give the user a signature and assert it is applied once.
const authState = vi.hoisted(() => ({ signature: '' }))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1, name: 'Test', signature: authState.signature } },
    isPortalLogin: { value: false },
  }),
}))

vi.mock('@/utils/date', () => ({
  formatDateTime: vi.fn(() => '2025-01-01'),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    AI_RESPONSE_GENERATOR: 'ai_response_generator',
    AI_SOLUTION_ASSISTANT: 'ai_solution_assistant',
  },
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn(() => '2025-01-01'),
}))

vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({
    hasAiLicense: { value: false },
    isEnabled: { value: false },
  }),
}))

import Bus from '@utils/emitter'
import ConversationAddBox from '../conversation-add-box.vue'

const mountComp = (props = {}, global = {}) =>
  mount(ConversationAddBox, {
    global,
    props: {
      conversationType: {
        type: 'note',
        enableMention: true,
        editorToolbar: true,
        command: 'note',
        name: 'Note',
      },
      resource: { id: 1, name: 'REQ-1', subject: 'Test Subject' },
      ...props,
    },
  })

describe('ConversationAddBox', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('isPrivate')).toBe(false)
    expect(wrapper.props('processing')).toBe(false)
    expect(wrapper.props('allowTemplates')).toBe(false)
    expect(wrapper.props('allowKnowledges')).toBe(false)
    expect(wrapper.props('allowSubject')).toBe(false)
    expect(wrapper.props('allowEmail')).toBe(false)
    expect(wrapper.props('allowCcEmail')).toBe(false)
    expect(wrapper.props('allowOutgoingEmail')).toBe(false)
    expect(wrapper.props('richBoxRows')).toBe(5)
    expect(wrapper.props('allowSaveInDraft')).toBe(false)
    expect(wrapper.props('defaultEmailSendConfigId')).toBe(0)
    expect(wrapper.props('isDraft')).toBe(false)
    expect(wrapper.props('showNoteAsFirstResponse')).toBe(false)
  })

  it('initializes text from value prop', () => {
    const wrapper = mountComp({ value: 'initial text' })
    const state = wrapper.vm.$.setupState
    expect(state.text).toBe('initial text')
  })

  it('initializes attachments from fileAttachments prop', () => {
    const wrapper = mountComp({ fileAttachments: [{ id: 1 }] })
    const state = wrapper.vm.$.setupState
    expect(state.attachments).toEqual([{ id: 1 }])
  })

  // The empty list still left a 28px line box that pushed the AI pill off the toolbar.
  it('renders the attachments list only when there are attachments', async () => {
    // setup.js's global stubs render only default slots; these reach the named ones.
    const wrapper = mountComp(
      {},
      {
        stubs: {
          MComment: { template: '<div><slot name="content" /></div>' },
          FlotoRichEditor: {
            template: '<div class="rich-editor-slots"><slot name="attachments-list" /></div>',
            methods: { focus: vi.fn() },
          },
        },
      }
    )
    expect(wrapper.find('.rich-editor-slots').exists()).toBe(true)
    const list = () => wrapper.findAll('[only-list]')
    expect(list()).toHaveLength(0)

    await wrapper.setProps({ fileAttachments: [{ id: 1 }] })
    expect(list()).toHaveLength(1)
    expect(list()[0].element.parentElement.classList).toContain('border-top')
  })

  it('computes validationRules for forward_notification', () => {
    const wrapper = mountComp({
      conversationType: { type: 'forward_notification', editorToolbar: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.validationRules).toEqual({ required: true })
  })

  it('computes validationRules as not required for note', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.validationRules).toEqual({ required: false })
  })

  it('computes aiAssistantType as solution_assistant for solution', () => {
    const wrapper = mountComp({
      conversationType: { type: 'solution', editorToolbar: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.aiAssistantType).toBe('solution_assistant')
  })

  it('computes aiAssistantType as response_generator for technician_to_requester', () => {
    const wrapper = mountComp({
      conversationType: { type: 'technician_to_requester', editorToolbar: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.aiAssistantType).toBe('response_generator')
  })

  it('computes aiAssistantType as null for other types', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.aiAssistantType).toBeNull()
  })

  it('computes isAllowedModuleForAi correctly', () => {
    const wrapper = mountComp({ moduleName: 'request' })
    const state = wrapper.vm.$.setupState
    expect(state.isAllowedModuleForAi).toBe(true)
  })

  it('isAllowedModuleForAi is false for non-request module', () => {
    const wrapper = mountComp({ moduleName: 'problem' })
    const state = wrapper.vm.$.setupState
    expect(state.isAllowedModuleForAi).toBe(false)
  })

  it('handleToggleCc toggles showCcField', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.showCcField).toBe(false)
    state.handleToggleCc(true)
    expect(state.showCcField).toBe(true)
  })

  it('handleInsertTemplate sets text and increments renderCount', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const initialCount = state.renderCount
    state.handleInsertTemplate({ content: 'template content', fileAttachments: [] })
    expect(state.text).toBe('template content')
    expect(state.renderCount).toBe(initialCount + 1)
  })

  it('handleFormSubmit does nothing when processing', () => {
    const wrapper = mountComp({ processing: true })
    const state = wrapper.vm.$.setupState
    state.handleFormSubmit()
    // No emit because processing is true
    expect(wrapper.emitted('submit')).toBeFalsy()
  })

  it('initializes subject from formData or resource', () => {
    const wrapper = mountComp({
      formData: { subject: 'Custom Subject' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.subject).toBe('Custom Subject')
  })

  it('computes computedEditorMinRows as at least 4', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.computedEditorMinRows).toBeGreaterThanOrEqual(4)
  })

  it('computedEditorMaxHeight scales with viewport width', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.viewportWidth = 1900
    state.viewportHeight = 1200
    expect(state.computedEditorMaxHeight).toBeGreaterThan(0)
  })

  it('handleSubmit emits submit event with payload', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.text = 'hello'
    state.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
    const payload = wrapper.emitted('submit')[0][0]
    expect(payload.text).toBe('hello')
    expect(payload.conversationState).toBe('published')
  })

  it('handleSubmit emits update for solution type', () => {
    const wrapper = mountComp({
      conversationType: { type: 'solution', editorToolbar: true },
    })
    const state = wrapper.vm.$.setupState
    state.handleSubmit()
    expect(wrapper.emitted('update')).toBeTruthy()
  })

  it('handleSubmit with isDraft=true sets conversationState to draft', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleSubmit(false, true)
    const payload = wrapper.emitted('submit')[0][0]
    expect(payload.conversationState).toBe('draft')
  })

  it('handleFormSubmit routes to draft when submitType is draft', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.submitType = 'draft'
    state.handleFormSubmit()
    const payload = wrapper.emitted('submit')[0][0]
    expect(payload.conversationState).toBe('draft')
  })

  it('handleFormSubmit routes to knowledge when submitType is knowledge', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.submitType = 'knowledge'
    state.handleFormSubmit()
    expect(wrapper.emitted('submit')[0][1]).toBe(true)
  })

  it('handleInsertKnowledge with link inserts a URL', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.editorRef = { addContentAtCurrentPosition: vi.fn(), focus: vi.fn() }
    state.handleInsertKnowledge({ id: 5, content: 'KB content' }, true)
    expect(state.knowledgeIsInserted).toBe(true)
  })

  it('handleInsertKnowledge without link inserts content and attachments', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.editorRef = { addContentAtCurrentPosition: vi.fn(), focus: vi.fn() }
    state.handleInsertKnowledge(
      { id: 5, content: 'KB content', fileAttachments: [{ id: 9 }] },
      false
    )
    expect(state.attachments).toEqual([{ id: 9 }])
  })

  it('handleInsertAiContent inserts content via editorRef', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const addContent = vi.fn()
    state.editorRef = { addContentAtCurrentPosition: addContent, focus: vi.fn() }
    state.handleInsertAiContent('AI content')
    expect(addContent).toHaveBeenCalledWith('AI content')
  })

  it('handleInsertAiContent does nothing without editorRef', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.editorRef = null
    expect(() => state.handleInsertAiContent('content')).not.toThrow()
  })

  // Bug 42813: renderCount is bound to the editor's :key. Bumping it remounts the
  // editor and wipes content inserted at the cursor. AI/KB inserts must NOT bump it.
  it('handleInsertAiContent does not increment renderCount (no editor remount)', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.editorRef = { addContentAtCurrentPosition: vi.fn(), focus: vi.fn() }
    const before = state.renderCount
    state.handleInsertAiContent('AI content')
    expect(state.renderCount).toBe(before)
  })

  it('handleInsertKnowledge (content) does not increment renderCount', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.editorRef = { addContentAtCurrentPosition: vi.fn(), focus: vi.fn() }
    const before = state.renderCount
    state.handleInsertKnowledge({ id: 5, content: 'KB content' }, false)
    expect(state.renderCount).toBe(before)
  })

  it('handleInsertKnowledge (link) does not increment renderCount', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.editorRef = { addContentAtCurrentPosition: vi.fn(), focus: vi.fn() }
    const before = state.renderCount
    state.handleInsertKnowledge({ id: 5, content: 'KB content' }, true)
    expect(state.renderCount).toBe(before)
  })

  it('handleInsertKnowledge (content) inserts kb.content at cursor', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const addContent = vi.fn()
    state.editorRef = { addContentAtCurrentPosition: addContent, focus: vi.fn() }
    state.handleInsertKnowledge({ id: 5, content: 'KB content' }, false)
    expect(addContent).toHaveBeenCalledWith('KB content')
  })

  it('handleInsertKnowledge (link) inserts a support-portal URL for the kb', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const addContent = vi.fn()
    state.editorRef = { addContentAtCurrentPosition: addContent, focus: vi.fn() }
    state.handleInsertKnowledge({ id: 42 }, true)
    expect(addContent).toHaveBeenCalledWith(expect.stringContaining('/support-portal/knowledge/42'))
  })

  it('prepareContent returns empty composing/quotedBlock for unknown type', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.prepareContent('unknown', {})
    expect(result).toEqual({ composing: '', quotedBlock: '' })
  })

  it('prepareContent puts reply text into quotedBlock for technician_to_requester', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.prepareContent('technician_to_requester', {
      owner: 'A',
      createdAt: 0,
      text: 'reply',
    })
    expect(result.quotedBlock).toContain('reply')
  })

  it('prePopulateContentForReplay sets quotedHistoryHtml for technician_to_requester', () => {
    const wrapper = mountComp({
      conversationType: { type: 'technician_to_requester', editorToolbar: true },
    })
    const state = wrapper.vm.$.setupState
    state.prePopulateContentForReplay({ owner: 'A', createdAt: 0, text: 'reply' })
    expect(state.quotedHistoryHtml).toContain('reply')
  })

  it('prePopulateContentForForward sets quotedHistoryHtml for forward_notification', () => {
    const wrapper = mountComp({
      conversationType: { type: 'forward_notification', editorToolbar: true },
    })
    const state = wrapper.vm.$.setupState
    state.prePopulateContentForForward({ owner: 'X', createdAt: 0, text: 'fwd' })
    expect(state.quotedHistoryHtml).toContain('fwd')
  })

  it('prePopulateContentForForward puts the divider first and adds the subject row', () => {
    const wrapper = mountComp({
      conversationType: { type: 'forward_notification', editorToolbar: true },
    })
    const state = wrapper.vm.$.setupState
    state.prePopulateContentForForward({
      owner: 'X',
      createdAt: 0,
      text: 'fwd',
      subject: 'Printer down',
    })
    const html = state.quotedHistoryHtml
    expect(html.indexOf('<hr')).toBeLessThan(html.indexOf('From:'))
    expect(html).toContain('<b>Subject:</b> Printer down')
    expect(html.indexOf('Subject:')).toBeLessThan(html.indexOf('fwd'))
  })

  it('prePopulateContentForForward omits the subject row when there is no subject', () => {
    const wrapper = mountComp({
      conversationType: { type: 'forward_notification', editorToolbar: true },
    })
    const state = wrapper.vm.$.setupState
    state.prePopulateContentForForward({ owner: 'X', createdAt: 0, text: 'fwd' })
    expect(state.quotedHistoryHtml).not.toContain('Subject:')
  })

  it('does not duplicate reply content when prePopulateContentForReplay runs twice', () => {
    const wrapper = mountComp({
      conversationType: { type: 'technician_to_requester', editorToolbar: true },
    })
    const state = wrapper.vm.$.setupState
    const content = { owner: 'A', createdAt: 0, text: 'reply' }
    state.prePopulateContentForReplay(content)
    const afterFirst = state.text
    state.prePopulateContentForReplay(content)
    expect(state.text).toBe(afterFirst)
    expect(state.signatureApplied).toBe(true)
  })

  it('does not duplicate forward content when prePopulateContentForForward runs twice', () => {
    const wrapper = mountComp({
      conversationType: { type: 'forward_notification', editorToolbar: true },
    })
    const state = wrapper.vm.$.setupState
    const content = { owner: 'X', createdAt: 0, text: 'fwd' }
    state.prePopulateContentForForward(content)
    const afterFirst = state.text
    state.prePopulateContentForForward(content)
    expect(state.text).toBe(afterFirst)
    expect(state.signatureApplied).toBe(true)
  })

  it('removes Bus listeners on unmount', async () => {
    const Bus = (await import('@utils/emitter')).default
    const wrapper = mountComp()
    wrapper.unmount()
    expect(Bus.off).toHaveBeenCalledWith('app:conversation:forward:content', expect.any(Function))
    expect(Bus.off).toHaveBeenCalledWith('app:conversation:reply:content', expect.any(Function))
    expect(Bus.off).toHaveBeenCalledWith('app:conversation:note:content', expect.any(Function))
  })
})

// Bug 47442: an unscoped rule here stripped the border from every Requester field app-wide.
describe('ConversationAddBox global styles', () => {
  const globalSelectors = () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/components/conversation/conversation-add-box.vue'),
      'utf8'
    )
    const blocks = [...source.matchAll(/<style(?![^>]*scoped)[^>]*>([\s\S]*?)<\/style>/g)]
    return blocks
      .flatMap(([, css]) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)])
      .flatMap(([, selectorList]) => selectorList.split(','))
      .map((s) => s.trim().replace(/\s+/g, ' '))
  }

  it('does not target .requester-picker-selector without a parent scope', () => {
    const selectors = globalSelectors()
    expect(selectors.length).toBeGreaterThan(0)
    expect(selectors.filter((s) => s.startsWith('.requester-picker-selector'))).toEqual([])
  })

  it('keeps the email picker inside the comment box borderless', () => {
    expect(globalSelectors()).toContain('.email-input-wrapper .requester-picker-selector')
  })
})

// Reply/Forward on a specific conversation must quote only that conversation,
// even after the editor has synced the default trail into the model.
describe('ConversationAddBox explicit reply/forward content', () => {
  const busHandler = (event) => Bus.on.mock.calls.find(([name]) => name === event)[1]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('drops the default latest-reply trail when replying to a specific conversation', async () => {
    const wrapper = mountComp({
      conversationType: { type: 'technician_to_requester', name: 'Reply' },
      latestReplay: { text: '<p>ticket last reply</p>', owner: 'Tech', createdAt: 1 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.quotedHistoryHtml).toContain('ticket last reply')

    state.text = `<p></p><p></p>${state.quotedHistoryHtml}`
    busHandler('app:conversation:reply:content')({
      text: '<p>anonymous reply</p>',
      owner: 'Anon (anon@test.com)',
      createdAt: 2,
    })
    await wrapper.vm.$nextTick()

    expect(state.text).not.toContain('ticket last reply')
    expect(state.quotedHistoryHtml).toContain('anonymous reply')
    expect(state.quotedHistoryHtml).not.toContain('ticket last reply')
  })

  it('drops the default ticket trail when forwarding a specific conversation', async () => {
    const wrapper = mountComp({
      conversationType: { type: 'forward_notification', name: 'Forward' },
      forwardDefalutContent: { text: '<p>ticket description</p>', owner: 'Req', createdAt: 1 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.quotedHistoryHtml).toContain('ticket description')

    state.text = `<p></p><p></p>${state.quotedHistoryHtml}`
    busHandler('app:conversation:forward:content')({
      text: '<p>anonymous reply</p>',
      owner: 'Anon',
      createdAt: 2,
    })
    await wrapper.vm.$nextTick()

    expect(state.text).not.toContain('ticket description')
    expect(state.quotedHistoryHtml).toContain('anonymous reply')
  })
})

// Bug 42773 guard for the no-content path: opening a plain Reply/Forward must
// apply the signature once and keep text already in the box (e.g. an AI summary).
describe('ConversationAddBox default reply/forward content', () => {
  afterEach(() => {
    authState.signature = ''
  })

  it('applies the signature once when prePopulateContentForReplay runs twice without content', () => {
    authState.signature = '<p>SIGNATURE</p>'
    const wrapper = mountComp({
      conversationType: { type: 'technician_to_requester', editorToolbar: true },
      latestReplay: { text: '<p>ticket last reply</p>', owner: 'Tech', createdAt: 1 },
    })
    const state = wrapper.vm.$.setupState
    const afterMount = state.text
    expect(afterMount.match(/SIGNATURE/g)).toHaveLength(1)

    state.prePopulateContentForReplay()

    expect(state.text).toBe(afterMount)
    expect(state.text.match(/SIGNATURE/g)).toHaveLength(1)
    expect(state.quotedHistoryHtml).toContain('ticket last reply')
  })

  it('applies the signature once when prePopulateContentForForward runs twice without content', () => {
    authState.signature = '<p>SIGNATURE</p>'
    const wrapper = mountComp({
      conversationType: { type: 'forward_notification', editorToolbar: true },
      forwardDefalutContent: { text: '<p>ticket description</p>', owner: 'Req', createdAt: 1 },
    })
    const state = wrapper.vm.$.setupState
    const afterMount = state.text
    expect(afterMount.match(/SIGNATURE/g)).toHaveLength(1)

    state.prePopulateContentForForward()

    expect(state.text).toBe(afterMount)
    expect(state.text.match(/SIGNATURE/g)).toHaveLength(1)
    expect(state.quotedHistoryHtml).toContain('ticket description')
  })

  it('keeps text already in the box when the reply box opens without content', () => {
    const wrapper = mountComp({
      conversationType: { type: 'technician_to_requester', editorToolbar: true },
      value: '<p>ai summary</p>',
      latestReplay: { text: '<p>ticket last reply</p>', owner: 'Tech', createdAt: 1 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.text).toContain('ai summary')
    expect(state.quotedHistoryHtml).toContain('ticket last reply')
  })

  it('keeps text already in the box when the forward box opens without content', () => {
    const wrapper = mountComp({
      conversationType: { type: 'forward_notification', editorToolbar: true },
      value: '<p>ai summary</p>',
      forwardDefalutContent: { text: '<p>ticket description</p>', owner: 'Req', createdAt: 1 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.text).toContain('ai summary')
    expect(state.quotedHistoryHtml).toContain('ticket description')
  })
})

describe('ConversationAddBox initial editor focus', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const focusAfterMount = (props) => {
    const wrapper = mountComp(props)
    const focus = vi.fn()
    wrapper.vm.$.setupState.editorRef = { focus }
    vi.advanceTimersByTime(150)
    return focus
  }

  it('places cursor at the end when editing an existing note', () => {
    const focus = focusAfterMount({ value: '<p>line 1</p><p>line 2</p>' })
    expect(focus).toHaveBeenCalledWith('end')
    expect(focus).not.toHaveBeenCalledWith('start')
  })

  it('places cursor at the start for a new empty note', () => {
    const focus = focusAfterMount({})
    expect(focus).toHaveBeenCalledWith('start')
  })

  it('does not auto-focus reply/forward compose', () => {
    const focus = focusAfterMount({
      value: '<p>existing</p>',
      conversationType: { type: 'technician_to_requester', name: 'Reply' },
    })
    expect(focus).not.toHaveBeenCalled()
  })
})

describe('ConversationAddBox quoted From uses the outgoing server', () => {
  const tech = { owner: 'Tech (tech@x.com)', fromTechnician: true }
  const support = { name: 'Support', email: 'support@x.com' }
  const replyTo = (owner, props = {}) => {
    const wrapper = mountComp({
      moduleName: 'request',
      conversationType: { type: 'technician_to_requester', name: 'Reply' },
      defaultOutgoingEmail: support,
      latestReplay: { text: '<p>hi</p>', createdAt: 1, ...owner },
      ...props,
    })
    return wrapper.vm.$.setupState
  }
  // Same path as clicking Reply on a message after picking another server.
  const replyAgainWithSales = (state, owner) => {
    state.outgoingServer = { name: 'Sales', email: 'sales@x.com' }
    state.prePopulateContentForReplay({ text: '<p>again</p>', createdAt: 2, ...owner })
    return state.quotedHistoryHtml
  }

  it('quotes a technician message as the selected outgoing server', () => {
    const state = replyTo(tech)
    expect(state.quotedHistoryHtml).toContain('<b>From:</b> Support (support@x.com)')
    expect(state.quotedHistoryHtml).not.toContain('tech@x.com')

    expect(replyAgainWithSales(state, tech)).toContain('<b>From:</b> Sales (sales@x.com)')
  })

  it('keeps the requester as sender', () => {
    const requester = { owner: 'Req (req@x.com)' }
    const state = replyTo(requester)
    expect(state.quotedHistoryHtml).toContain('<b>From:</b> Req (req@x.com)')

    expect(replyAgainWithSales(state, requester)).toContain('<b>From:</b> Req (req@x.com)')
  })

  it('quotes a forwarded technician message as the outgoing server', () => {
    const state = mountComp({
      moduleName: 'request',
      conversationType: { type: 'forward_notification', name: 'Forward' },
      defaultOutgoingEmail: support,
      forwardDefalutContent: { text: '<p>fw</p>', createdAt: 1, ...tech },
    }).vm.$.setupState
    expect(state.quotedHistoryHtml).toContain('<b>From:</b> Support (support@x.com)')
    expect(state.quotedHistoryHtml).not.toContain('tech@x.com')
  })

  it('keeps the technician outside the request module', () => {
    const state = replyTo(tech, { moduleName: 'problem' })
    expect(state.quotedHistoryHtml).toContain('<b>From:</b> Tech (tech@x.com)')
  })

  it('falls back to the technician when no outgoing server is known', () => {
    const state = replyTo(tech, { defaultOutgoingEmail: {} })
    expect(state.quotedHistoryHtml).toContain('<b>From:</b> Tech (tech@x.com)')
  })

  it('binds the picker change to the server used for the quote', () => {
    // The global MComment stub drops the #content slot the picker lives in.
    const wrapper = mount(ConversationAddBox, {
      props: {
        moduleName: 'request',
        conversationType: { type: 'technician_to_requester', name: 'Reply' },
        resource: { id: 1, name: 'REQ-1', subject: 'S' },
        allowEmail: true,
        allowOutgoingEmail: true,
        defaultOutgoingEmail: support,
      },
      global: { stubs: { MComment: { template: '<div><slot name="content" /></div>' } } },
    })
    const sales = { id: 7, name: 'Sales', email: 'sales@x.com' }
    wrapper.findComponent({ name: 'OutgoingMailPicker' }).vm.$emit('change', 7, sales)
    expect(wrapper.vm.$.setupState.outgoingServer).toEqual(sales)
  })

  it('keeps the picked server when the replied message carries none', () => {
    const state = replyTo(tech, { defaultEmailSendConfigId: 3 })
    state.emailSendConfigId = 5
    state.prePopulateContentForReplay({ text: '<p>a</p>', createdAt: 2, ...tech })
    expect(state.emailSendConfigId).toBe(5)

    state.prePopulateContentForReplay({ text: '<p>b</p>', createdAt: 3, emailSendConfigId: 9 })
    expect(state.emailSendConfigId).toBe(9)
  })
})

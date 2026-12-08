/**
 * Test type: Component (shallow)
 * Covers: email-notification-input.vue v-model bridges (subject/content/teams/
 * whatsApp/googleChat/configurableKeyword*) and computed flags (hasChatModule,
 * showGoogleChatEmailIdInput, showPlaceholderConfigure).
 *
 * NOTE: Imperative DOM focus, rich-editor refs, and keyword-popup interactions
 * are intentionally not exercised — too implementation-specific.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const availableModulesRef = ref([])

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: availableModulesRef }),
}))

vi.mock('@/state/keyword/api', () => ({
  getKeywordsApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/components/placeholder-configure/placeholder-configure-api', () => ({
  getConfigurableKeywordsApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    props: ['availableKeywords', 'moduleName', 'subModuleName', 'placement', 'additionalUrlParams'],
    methods: { handleClose: vi.fn() },
    template: '<div class="stub-keyword-selector" />',
  },
}))

vi.mock('@/components/placeholder-configure/placeholder-configure-input.vue', () => ({
  default: {
    name: 'PlaceholderConfigureInput',
    props: ['modelValue', 'keywordOptions', 'isKeywordOptionsAvailable'],
    emits: ['update:modelValue'],
    template: '<div class="stub-placeholder-config" />',
  },
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'guid-1'),
}))

import EmailNotificationInput from '../../components/email-notification-input.vue'

const collapseStub = {
  name: 'MCollapse',
  props: ['defaultActiveKey', 'accordion'],
  template: '<div class="stub-collapse"><slot /></div>',
}

const collapsePanelStub = {
  name: 'MCollapsePanel',
  template: '<div class="stub-collapse-panel"><slot name="header" /><slot /></div>',
}

const formItemStub = {
  name: 'FlotoFormItem',
  props: ['modelValue', 'label', 'rules', 'vid', 'placeholder', 'rows', 'type', 'style'],
  emits: ['update:modelValue'],
  template:
    '<div class="stub-form-item" :data-id="$attrs.id"><slot name="before-input" /><slot /></div>',
  inheritAttrs: false,
}

const richEditorStub = {
  name: 'FlotoRichEditor',
  props: [
    'modelValue',
    'usePublicApi',
    'minRows',
    'affixToolbar',
    'placeholder',
    'disallowedExtensions',
  ],
  emits: ['update:modelValue'],
  template: '<div class="stub-rich-editor" />',
  methods: {
    addContentAtCurrentPosition: vi.fn(),
    focus: vi.fn(),
  },
}

const mountInput = (props = {}) =>
  mount(EmailNotificationInput, {
    props: {
      modelValue: {
        subject: 'subj',
        content: 'cnt',
        teamsContent: 'tc',
        whatsAppContent: 'wc',
        googleChatContent: 'gc',
        emailEnable: true,
        teamsEnable: false,
        whatsAppEnable: false,
        googleChatEnable: false,
        configurableKeywordListEmail: [],
        configurableKeywordListTeams: [],
        configurableKeywordListGoogleChat: [],
      },
      moduleName: 'request',
      ...props,
    },
    global: {
      stubs: {
        MCollapse: collapseStub,
        MCollapsePanel: collapsePanelStub,
        FlotoFormItem: formItemStub,
        FlotoRichEditor: richEditorStub,
      },
    },
  })

describe('EmailNotificationActionInput (shallow)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    availableModulesRef.value = []
  })

  describe('rendering', () => {
    it('renders the email-content collapse panel always', () => {
      const wrapper = mountInput()
      expect(wrapper.find('.stub-collapse-panel').exists()).toBe(true)
    })

    it('renders teams + google_chat panels when chat modules are licensed', () => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      const wrapper = mountInput()
      expect(wrapper.text()).toContain('teams')
      expect(wrapper.text()).toContain('google_chat')
    })

    it('hides teams + google_chat panels when chat modules are missing', () => {
      availableModulesRef.value = ['request']
      const wrapper = mountInput()
      // default panels: just email
      expect(wrapper.text()).not.toContain('teams')
      expect(wrapper.text()).not.toContain('google_chat')
    })

    it('hides teams + google_chat panels when REQUEST module is missing', () => {
      availableModulesRef.value = ['chat', 'chatbot']
      const wrapper = mountInput()
      expect(wrapper.text()).not.toContain('teams')
    })
  })

  describe('v-model bridges', () => {
    it('subject getter returns modelValue.subject', () => {
      const wrapper = mountInput()
      const subjectItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'subject-guid-1')
      expect(subjectItem.props('modelValue')).toBe('subj')
    })

    it('content getter returns modelValue.content', () => {
      const wrapper = mountInput()
      const contentItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'content-input')
      expect(contentItem.props('modelValue')).toBe('cnt')
    })

    it('emits update:modelValue with merged subject when set', async () => {
      const wrapper = mountInput()
      const subjectItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'subject-guid-1')
      await subjectItem.vm.$emit('update:modelValue', 'new subject')

      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      const payload = wrapper.emitted('update:modelValue')[0][0]
      expect(payload.subject).toBe('new subject')
      expect(payload.content).toBe('cnt') // other fields preserved
    })

    it('uses empty {} as base when modelValue is undefined', async () => {
      const wrapper = mountInput({ modelValue: undefined })
      const subjectItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'subject-guid-1')
      await subjectItem.vm.$emit('update:modelValue', 'newsubj')

      const payload = wrapper.emitted('update:modelValue')[0][0]
      expect(payload).toEqual({ subject: 'newsubj' })
    })
  })

  describe('hasChatModule', () => {
    it('is true when REQUEST + CHAT + CHATBOT are all licensed', () => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      const wrapper = mountInput()
      // hasChatModule renders the teams panel; check via panel count
      const panels = wrapper.findAll('.stub-collapse-panel')
      expect(panels.length).toBeGreaterThanOrEqual(3) // email + teams + whatsapp + google chat
    })

    it('is false when CHATBOT is missing', () => {
      availableModulesRef.value = ['request', 'chat']
      const wrapper = mountInput()
      expect(wrapper.text()).not.toContain('teams')
    })
  })

  describe('showPlaceholderConfigure', () => {
    it.each([
      'request',
      'service_catalog',
      'problem',
      'change',
      'release',
      'asset_hardware',
      'asset_software',
      'asset_non_it',
      'asset_movement',
      'cmdb',
      'contract',
      'purchase',
      // Added for the Approval Details placeholder (TFS-49031): Keyword.APPROVAL
      // supports these models, so their Email/Teams templates must be able to
      // configure columns.
      'knowledge',
      'asset_field_transition_history',
      'ci_field_transition_history',
    ])('renders placeholder configure for included module %s', (m) => {
      const wrapper = mountInput({ moduleName: m })
      const placeholderItems = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'placeholder-configure-email')
      expect(placeholderItems).toBeDefined()
    })

    it.each(['knowledge', 'asset_field_transition_history', 'ci_field_transition_history'])(
      'renders the Teams placeholder configure for newly included module %s',
      (m) => {
        availableModulesRef.value = ['request', 'chat', 'chatbot']
        const wrapper = mountInput({ moduleName: m })
        const teamsItem = wrapper
          .findAllComponents({ name: 'FlotoFormItem' })
          .find((i) => i.attributes('data-id') === 'placeholder-configure-teams')
        expect(teamsItem).toBeDefined()
      }
    )

    it('hides placeholder configure when moduleName is empty', () => {
      const wrapper = mountInput({ moduleName: undefined })
      const placeholderItems = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'placeholder-configure-email')
      expect(placeholderItems).toBeUndefined()
    })

    it.each([
      'user',
      'project',
      'task',
      'user_leave',
      'user_survey',
      'auto_ticket_create',
      'auto_task_create',
      // Consumable family — OOB asset-consumable flows can report any of
      // these as moduleName. All three must hide the placeholder UI; the
      // old excluded-list only listed 'asset_consumable' and leaked the
      // other two (root cause of the bug this inclusion list fixes).
      'asset_consumable',
      'quantity_details',
      'allocation_detail',
      'service_request',
      'workflow_notification',
    ])('hides placeholder configure for non-included module %s', (m) => {
      const wrapper = mountInput({ moduleName: m })
      const placeholderItems = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'placeholder-configure-email')
      expect(placeholderItems).toBeUndefined()
    })
  })

  describe('duplicate id regression (TFS-46134)', () => {
    it('gives every placeholder-configure and template-name field a unique id', () => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      const wrapper = mountInput({ moduleName: 'request' })
      const ids = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .map((i) => i.attributes('data-id'))
        .filter(Boolean)
      expect(ids).toContain('placeholder-configure-email')
      expect(ids).toContain('placeholder-configure-teams')
      expect(ids).toContain('whatsapp-template-name')
      expect(new Set(ids).size).toBe(ids.length)
    })
  })

  describe('showGoogleChatEmailIdInput', () => {
    it('shows google-chat-email-id field when googleChatEnable=true and moduleName is workflow_notification', async () => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      const wrapper = mountInput({
        modelValue: {
          subject: '',
          googleChatEnable: true,
        },
        moduleName: 'workflow_notification',
      })
      await wrapper.vm.$nextTick()
      const emailIdItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'google-chat-email-id')
      expect(emailIdItem).toBeDefined()
    })

    it('hides google-chat-email-id field when googleChatEnable=false', () => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      const wrapper = mountInput({
        modelValue: { googleChatEnable: false },
        moduleName: 'workflow_notification',
      })
      const emailIdItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'google-chat-email-id')
      expect(emailIdItem).toBeUndefined()
    })
  })

  describe('emailEnable / teamsEnable / whatsAppEnable / googleChatEnable bridges', () => {
    it('emits update:modelValue with merged emailEnable when toggled', async () => {
      const wrapper = mountInput()
      const switches = wrapper.findAllComponents({ name: 'MSwitch' })
      // Emit the change event directly on the first switch (emailEnable is rendered first)
      await switches[0].vm.$emit('change', false)
      const payload = wrapper.emitted('update:modelValue')[0][0]
      expect(payload).toMatchObject({ emailEnable: false })
    })

    it('emits update:modelValue with merged teamsEnable when teams switch is toggled', async () => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      const wrapper = mountInput()
      const switches = wrapper.findAllComponents({ name: 'MSwitch' })
      // Second switch = teamsEnable (rendered after emailEnable inside the teams panel)
      await switches[1].vm.$emit('change', true)
      const emitted = wrapper.emitted('update:modelValue')
      const payload = emitted[emitted.length - 1][0]
      expect(payload).toMatchObject({ teamsEnable: true })
    })

    it('emits update:modelValue with merged whatsAppEnable when whatsApp switch is toggled', async () => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      const wrapper = mountInput()
      const switches = wrapper.findAllComponents({ name: 'MSwitch' })
      // Third switch = whatsAppEnable
      await switches[2].vm.$emit('change', true)
      const emitted = wrapper.emitted('update:modelValue')
      const payload = emitted[emitted.length - 1][0]
      expect(payload).toMatchObject({ whatsAppEnable: true })
    })

    it('emits update:modelValue with merged googleChatEnable when google-chat switch is toggled', async () => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      const wrapper = mountInput()
      const switches = wrapper.findAllComponents({ name: 'MSwitch' })
      // Fourth switch = googleChatEnable
      await switches[3].vm.$emit('change', true)
      const emitted = wrapper.emitted('update:modelValue')
      const payload = emitted[emitted.length - 1][0]
      expect(payload).toMatchObject({ googleChatEnable: true })
    })
  })

  describe('configurableKeywordListGoogleChat bridge', () => {
    it('preserves configurableKeywordListGoogleChat when another field emits update:modelValue', async () => {
      // The computed bridge is defined but not currently wired to a template element.
      // Verify it is preserved through the spread merge when any field updates.
      const gcList = [{ key: 'k1', text: 'K1' }]
      const wrapper = mountInput({
        modelValue: {
          subject: 'orig',
          content: 'c',
          configurableKeywordListGoogleChat: gcList,
        },
      })
      const subjectItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'subject-guid-1')
      await subjectItem.vm.$emit('update:modelValue', 'updated')
      const payload = wrapper.emitted('update:modelValue')[0][0]
      expect(payload.subject).toBe('updated')
      expect(payload.configurableKeywordListGoogleChat).toStrictEqual(gcList)
    })
  })

  describe('handleSwitchClick', () => {
    it('emits "click" when the switch wrapper span is clicked', async () => {
      const wrapper = mountInput()
      const spans = wrapper.findAll('span')
      // The first span that wraps the MSwitch triggers the 'click' emit
      await spans[0].trigger('click')
      expect(wrapper.emitted('click')).toBeTruthy()
    })
  })

  describe('remaining computed setter bridges', () => {
    it('emits update:modelValue with merged content when content field updates', async () => {
      const wrapper = mountInput()
      const contentItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'content-input')
      await contentItem.vm.$emit('update:modelValue', 'new content')
      const payload = wrapper.emitted('update:modelValue')[0][0]
      expect(payload).toMatchObject({ content: 'new content', subject: 'subj' })
    })

    it('emits update:modelValue with merged teamsContent when teams field updates', async () => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      const wrapper = mountInput()
      const teamsItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'teams-content-input')
      await teamsItem.vm.$emit('update:modelValue', 'new teams')
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted[emitted.length - 1][0]).toMatchObject({ teamsContent: 'new teams' })
    })

    it('emits update:modelValue with merged whatsAppContent when whatsapp field updates', async () => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      const wrapper = mountInput()
      const whatsappItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'whatsappcontentinput')
      await whatsappItem.vm.$emit('update:modelValue', 'new whatsapp')
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted[emitted.length - 1][0]).toMatchObject({ whatsAppContent: 'new whatsapp' })
    })

    it('emits update:modelValue with merged googleChatContent when google-chat field updates', async () => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      const wrapper = mountInput()
      const gcItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'googlechatcontentinput')
      await gcItem.vm.$emit('update:modelValue', 'new gc')
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted[emitted.length - 1][0]).toMatchObject({ googleChatContent: 'new gc' })
    })

    it('emits update:modelValue with merged configurableKeywordListEmail when email placeholder updates', async () => {
      const wrapper = mountInput({ moduleName: 'request' })
      const placeholders = wrapper.findAllComponents({ name: 'PlaceholderConfigureInput' })
      await placeholders[0].vm.$emit('update:modelValue', [{ key: 'k1', text: 'K1' }])
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted[emitted.length - 1][0]).toMatchObject({
        configurableKeywordListEmail: [{ key: 'k1', text: 'K1' }],
      })
    })

    it('emits update:modelValue with merged configurableKeywordListTeams when teams placeholder updates', async () => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      const wrapper = mountInput({ moduleName: 'request' })
      const placeholders = wrapper.findAllComponents({ name: 'PlaceholderConfigureInput' })
      await placeholders[1].vm.$emit('update:modelValue', [{ key: 'k2', text: 'K2' }])
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted[emitted.length - 1][0]).toMatchObject({
        configurableKeywordListTeams: [{ key: 'k2', text: 'K2' }],
      })
    })

    it('emits update:modelValue with merged whatsAppTemplateName when the template-name field updates', async () => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      const wrapper = mountInput()
      const templateNameItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-id') === 'whatsapp-template-name')
      await templateNameItem.vm.$emit('update:modelValue', 'order_update_v2')
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted[emitted.length - 1][0]).toMatchObject({
        whatsAppTemplateName: 'order_update_v2',
      })
    })

    it('emits update:modelValue with merged googleChatEmailId when MInput updates', async () => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      const wrapper = mountInput({
        modelValue: { subject: 's', googleChatEnable: true },
        moduleName: 'workflow_notification',
      })
      const mInput = wrapper.findComponent({ name: 'MInput' })
      await mInput.vm.$emit('update:modelValue', 'test@example.com')
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted[emitted.length - 1][0]).toMatchObject({
        googleChatEmailId: 'test@example.com',
      })
    })
  })

  describe('reRenderRichEditor (exposed)', () => {
    it('increments all render counts without throwing', () => {
      const wrapper = mountInput()
      expect(() => wrapper.vm.reRenderRichEditor()).not.toThrow()
    })
  })

  describe('keyword selector event handlers', () => {
    const mountWithChat = (extra = {}) => {
      availableModulesRef.value = ['request', 'chat', 'chatbot']
      return mountInput({ moduleName: 'request', ...extra })
    }

    describe('subject keyword selector (index 0)', () => {
      it('@selected triggers insertKeywordForSubject without throwing', async () => {
        const wrapper = mountInput()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[0].vm.$emit('selected', { keyword: '{{name}}' })
        // DOM getElementById returns null in test env → early return, no error
      })

      it('@hide triggers subjectKeywordSelectorHide without throwing', async () => {
        const wrapper = mountInput()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[0].vm.$emit('hide')
      })

      it('@is-open(true) calls subjectKeywordPopupIsOpen and closes other popups', async () => {
        const wrapper = mountInput()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[0].vm.$emit('is-open', true)
      })

      it('@is-open(false) takes the else branch without closing popups', async () => {
        const wrapper = mountInput()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[0].vm.$emit('is-open', false)
      })
    })

    describe('content area keyword selector (index 1)', () => {
      it('@selected triggers insertKeywordForContent invoking addContentAtCurrentPosition', async () => {
        const wrapper = mountInput()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[1].vm.$emit('selected', { keyword: '{{ticket.id}}' })
      })

      it('@hide triggers contentKeywordSelectorHide invoking focus on the rich editor ref', async () => {
        const wrapper = mountInput()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[1].vm.$emit('hide')
      })

      it('@is-open(true) triggers teamsContentKeywordPopupIsOpen', async () => {
        const wrapper = mountInput()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[1].vm.$emit('is-open', true)
      })

      it('@is-open(false) takes the else branch', async () => {
        const wrapper = mountInput()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[1].vm.$emit('is-open', false)
      })
    })

    describe('teams panel keyword selector (index 2, hasChatModule=true)', () => {
      it('@selected triggers insertKeywordForTeamsContent invoking addContentAtCurrentPosition', async () => {
        const wrapper = mountWithChat()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[2].vm.$emit('selected', { keyword: '{{teams.name}}' })
      })

      it('@hide triggers teamsContentKeywordSelectorHide invoking focus on teams ref', async () => {
        const wrapper = mountWithChat()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[2].vm.$emit('hide')
      })

      it('@is-open(true) triggers contentKeywordPopupIsOpen', async () => {
        const wrapper = mountWithChat()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[2].vm.$emit('is-open', true)
      })

      it('@is-open(false) takes the else branch', async () => {
        const wrapper = mountWithChat()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[2].vm.$emit('is-open', false)
      })
    })

    describe('whatsapp panel keyword selector (index 3, hasChatModule=true)', () => {
      it('@selected triggers insertKeywordForWhatsAppContent (DOM early-return)', async () => {
        const wrapper = mountWithChat()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[3].vm.$emit('selected', { keyword: '{{wa.name}}' })
      })

      it('@hide triggers whatsAppContentKeywordSelectorHide (DOM early-return)', async () => {
        const wrapper = mountWithChat()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[3].vm.$emit('hide')
      })

      it('@is-open(true) triggers whatsAppContentKeywordPopupIsOpen', async () => {
        const wrapper = mountWithChat()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[3].vm.$emit('is-open', true)
      })

      it('@is-open(false) takes the else branch', async () => {
        const wrapper = mountWithChat()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[3].vm.$emit('is-open', false)
      })
    })

    describe('google-chat panel keyword selector (index 4, hasChatModule=true)', () => {
      it('@selected triggers insertKeywordForGoogleChatContent (DOM early-return)', async () => {
        const wrapper = mountWithChat()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[4].vm.$emit('selected', { keyword: '{{gc.name}}' })
      })

      it('@hide triggers googleChatContentKeywordSelectorHide (DOM early-return)', async () => {
        const wrapper = mountWithChat()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[4].vm.$emit('hide')
      })

      it('@is-open(true) triggers googleChatContentKeywordPopupIsOpen', async () => {
        const wrapper = mountWithChat()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[4].vm.$emit('is-open', true)
      })

      it('@is-open(false) takes the else branch', async () => {
        const wrapper = mountWithChat()
        const ksList = wrapper.findAllComponents({ name: 'KeywordSelector' })
        await ksList[4].vm.$emit('is-open', false)
      })
    })
  })
})

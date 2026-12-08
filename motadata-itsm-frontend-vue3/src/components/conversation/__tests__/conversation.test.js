import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({ background: '#eee', color: '#333' })),
}))

vi.mock('../conversation-types', () => ({
  ConversationType: () => ({
    note: {
      type: 'note',
      enableMention: true,
      editorToolbar: true,
      icon: 'conversation-note',
      borderClass: 'border-secondary-redDark',
      activeBgClass: 'bg-secondary-redDark',
      textClass: 'text-secondary-redDark',
      command: 'note',
      name: 'Note',
      order: 3,
    },
    technician_to_requester: {
      type: 'technician_to_requester',
      enableMention: true,
      editorToolbar: true,
      icon: 'reply-to-requester',
      borderClass: 'border-neutral',
      activeBgClass: 'bg-neutral',
      textClass: 'text-neutral',
      command: 'reply',
      name: 'Reply',
      order: 1,
    },
    requestor_to_technician: {
      type: 'requestor_to_technician',
      enableMention: true,
      editorToolbar: true,
      icon: 'reply-to-requester',
      borderClass: 'border-secondary-orange',
      activeBgClass: 'bg-secondary-orange',
      textClass: 'text-secondary-orange',
      command: 'reply',
      name: 'Reply',
      order: 1,
    },
    forward_notification: {
      type: 'forward_notification',
      enableMention: true,
      editorToolbar: true,
      icon: 'share',
      borderClass: 'border-primary-alt',
      activeBgClass: 'bg-primary-alt',
      textClass: 'text-primary-alt',
      command: 'forward',
      name: 'Forward',
      order: 1,
    },
    other_user_to_requster: {
      type: 'other_user_to_requster',
      enableMention: true,
      editorToolbar: true,
      icon: 'reply-to-requester',
      borderClass: 'border-neutral',
      activeBgClass: 'bg-neutral',
      textClass: 'text-neutral',
      command: 'reply',
      name: 'Anonymous Reply',
      order: 1,
    },
    review: {
      type: 'review',
      enableMention: false,
      editorToolbar: true,
      icon: 'review-kb',
      borderClass: 'border-neutral',
      activeBgClass: 'bg-neutral',
      textClass: 'text-neutral',
      command: 'review',
      name: 'Review',
      order: 7,
    },
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: ref(false),
    myAllowedModules: [],
  }),
}))

vi.mock('@/state/technician', () => ({
  useTechnicianComputed: () => ({
    technician: { value: (id) => ({ id, name: 'Tech' }) },
  }),
  useTechnicianMethods: () => ({}),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    theme: 'light',
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((ts) => '2025-01-01'),
}))

vi.mock('@/filters/timeago', () => ({
  default: vi.fn((ts) => '1 hour ago'),
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    props: ['modelValue', 'disabled', 'enableMention'],
    template: '<div class="rich-editor-stub" />',
  },
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    isRtl: false,
  }),
}))

vi.mock('@/data/ticket', () => ({
  SENTIMENT_CONFIG: {},
}))

vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({
    hasAiLicense: { value: false },
  }),
}))

import Conversation from '../conversation.vue'

const mountComp = (props = {}) =>
  mount(Conversation, {
    props: {
      type: 'note',
      attachments: [],
      createdAt: Date.now(),
      usePrivateIndicator: false,
      ...props,
    },
  })

describe('Conversation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('rating')).toBe(0)
    expect(wrapper.props('canEdit')).toBe(false)
    expect(wrapper.props('canDelete')).toBe(false)
    expect(wrapper.props('isPrivate')).toBe(false)
    expect(wrapper.props('inlineEdit')).toBe(false)
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('richBoxRows')).toBe(8)
    expect(wrapper.props('allowSaveInDraft')).toBe(false)
    expect(wrapper.props('isDraft')).toBe(false)
    expect(wrapper.props('allowKnowledges')).toBe(false)
    expect(wrapper.props('allowTemplates')).toBe(false)
    expect(wrapper.props('isDeletable')).toBe(true)
    expect(wrapper.props('defaultEmailSendConfigId')).toBe(0)
  })

  it('computes conversation type correctly', () => {
    const wrapper = mountComp({ type: 'note' })
    const state = wrapper.vm.$.setupState
    expect(state.conversation.type).toBe('note')
    expect(state.conversation.icon).toBe('conversation-note')
  })

  it('computes toolTipText for note type', () => {
    const wrapper = mountComp({ type: 'note' })
    const state = wrapper.vm.$.setupState
    expect(state.toolTipText).toBe('Note')
  })

  it('computes latestText by splitting on hr tag', () => {
    const wrapper = mountComp({
      type: 'note',
      text: 'first part<hr />second part',
    })
    const state = wrapper.vm.$.setupState
    expect(state.latestText).toBe('first part')
  })

  it('computes trailText from content after hr', () => {
    const wrapper = mountComp({
      type: 'note',
      text: 'first part<hr />second part',
    })
    const state = wrapper.vm.$.setupState
    expect(state.trailText).toBe('second part')
  })

  it('returns empty trailText when no hr tag', () => {
    const wrapper = mountComp({
      type: 'note',
      text: 'simple text',
    })
    const state = wrapper.vm.$.setupState
    expect(state.trailText).toBe('')
  })

  it('returns full text as latestText when no hr tag', () => {
    const wrapper = mountComp({
      type: 'note',
      text: 'simple text',
    })
    const state = wrapper.vm.$.setupState
    expect(state.latestText).toBe('simple text')
  })

  it('computes allowSubject for forward_notification', () => {
    const wrapper = mountComp({ type: 'forward_notification' })
    const state = wrapper.vm.$.setupState
    expect(state.allowSubject).toBe(true)
  })

  it('computes allowSubject as false for note', () => {
    const wrapper = mountComp({ type: 'note' })
    const state = wrapper.vm.$.setupState
    expect(state.allowSubject).toBe(false)
  })

  it('computes allowEmail for technician_to_requester', () => {
    const wrapper = mountComp({ type: 'technician_to_requester' })
    const state = wrapper.vm.$.setupState
    expect(state.allowEmail).toBe(true)
  })

  it('computes canDeleteNote correctly', () => {
    const wrapper = mountComp({
      type: 'note',
      canDelete: true,
      disabled: false,
      isDeletable: true,
    })
    const state = wrapper.vm.$.setupState
    expect(state.canDeleteNote).toBe(true)
  })

  it('canDeleteNote is false when disabled', () => {
    const wrapper = mountComp({
      type: 'note',
      canDelete: true,
      disabled: true,
    })
    const state = wrapper.vm.$.setupState
    expect(state.canDeleteNote).toBe(false)
  })

  it('toggleTrail toggles trailExpanded', () => {
    const wrapper = mountComp({ type: 'note' })
    const state = wrapper.vm.$.setupState
    expect(state.trailExpanded).toBe(false)
    state.toggleTrail()
    expect(state.trailExpanded).toBe(true)
    state.toggleTrail()
    expect(state.trailExpanded).toBe(false)
  })

  it('handleEdit emits edit when inlineEdit is false', async () => {
    const wrapper = mountComp({ type: 'note', inlineEdit: false })
    const state = wrapper.vm.$.setupState
    state.handleEdit()
    expect(wrapper.emitted('edit')).toBeTruthy()
  })

  it('handleEdit sets isEditing when inlineEdit is true', () => {
    const wrapper = mountComp({
      type: 'note',
      inlineEdit: true,
      text: 'hello',
    })
    const state = wrapper.vm.$.setupState
    state.handleEdit()
    expect(state.isEditing).toBe(true)
  })

  it('handleClose resets editing state', () => {
    const wrapper = mountComp({ type: 'note' })
    const state = wrapper.vm.$.setupState
    state.isEditing = true
    state.handleClose()
    expect(state.isEditing).toBe(false)
    expect(wrapper.emitted('remove')).toBeTruthy()
  })

  it('updateConversation throws when no update function', () => {
    const wrapper = mountComp({ type: 'note' })
    const state = wrapper.vm.$.setupState
    expect(() => state.updateConversation({})).toThrow('update function not found for conversation')
  })

  it('updateConversation calls update fn and sets processing', async () => {
    const updateFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComp({ type: 'note', update: updateFn })
    const state = wrapper.vm.$.setupState
    state.updateConversation({ text: 'updated' })
    expect(state.processing).toBe(true)
    expect(updateFn).toHaveBeenCalledWith({ text: 'updated' })
  })

  it('sentiment computed returns null when prop not set', () => {
    const wrapper = mountComp({ type: 'note' })
    const state = wrapper.vm.$.setupState
    expect(state.sentiment).toBeNull()
  })

  it('sentiment computed lowercases the value', () => {
    const wrapper = mountComp({ type: 'note', sentiment: 'POSITIVE' })
    const state = wrapper.vm.$.setupState
    expect(state.sentiment).toBe('positive')
  })

  describe('reply / forward actions (form-rule disable)', () => {
    const mountWithIcons = (props) =>
      mount(Conversation, {
        props: { attachments: [], createdAt: Date.now(), usePrivateIndicator: false, ...props },
        global: {
          stubs: {
            MComment: { template: '<div><slot name="content" /></div>' },
            MTooltip: { template: '<span><slot name="trigger" /></span>' },
            MIcon: { props: ['name'], template: '<i class="m-icon" :data-name="name" />' },
          },
        },
      })
    const actionIconNames = (wrapper) =>
      wrapper
        .findAll('.m-icon')
        .map((i) => i.attributes('data-name'))
        .filter((n) => n === 'reply' || n === 'lucide-forward')

    it.each([
      'technician_to_requester',
      'requestor_to_technician',
      'forward_notification',
      'other_user_to_requster',
    ])('shows reply and forward for %s when not disabled', (type) => {
      const wrapper = mountWithIcons({ type, disabled: false })
      expect(actionIconNames(wrapper)).toEqual(['reply', 'lucide-forward'])
    })

    it.each([
      'technician_to_requester',
      'requestor_to_technician',
      'forward_notification',
      'other_user_to_requster',
    ])('hides reply and forward for %s when disabled', (type) => {
      const wrapper = mountWithIcons({ type, disabled: true })
      expect(actionIconNames(wrapper)).toEqual([])
    })

    // Improvement 47535: the container passes the role's Create Conversations permission.
    it('shows reply and forward on a published reply by default', () => {
      const wrapper = mountWithIcons({ type: 'technician_to_requester' })
      expect(actionIconNames(wrapper)).toEqual(['reply', 'lucide-forward'])
    })

    it('hides reply when canReply is false', () => {
      const wrapper = mountWithIcons({ type: 'technician_to_requester', canReply: false })
      expect(actionIconNames(wrapper)).toEqual(['lucide-forward'])
    })

    it('hides forward when canForward is false', () => {
      const wrapper = mountWithIcons({ type: 'forward_notification', canForward: false })
      expect(actionIconNames(wrapper)).toEqual(['reply'])
    })

    it('shows the edit button only when canEdit is true', () => {
      const pencil = (wrapper) => wrapper.findAll('.m-icon[data-name="lucide-square-pen"]')
      expect(pencil(mountWithIcons({ type: 'note', canEdit: true }))).toHaveLength(1)
      expect(pencil(mountWithIcons({ type: 'note', canEdit: false }))).toHaveLength(0)
    })
  })
})

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, defineComponent, h } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'

const ctl = vi.hoisted(() => ({ portal: null, ai: null }))
const tagStyle = vi.hoisted(() => vi.fn(() => ({ color: 'red' })))

vi.mock('@/utils/color', () => ({ getTagStyleFromColor: tagStyle }))
vi.mock('../conversation-types', () => {
  const mk = (type, activeBgClass, extra = {}) => ({
    type,
    name: `${type}-name`,
    borderClass: `border-${type}`,
    activeBgClass,
    textClass: `text-${type}`,
    ...extra,
  })
  return {
    ConversationType: () => ({
      note: mk('note', 'bg-neutral'),
      technician_to_requester: mk('technician_to_requester', 'bg-secondary-orangeDark'),
      requestor_to_technician: mk('requestor_to_technician', 'bg-primary-alt'),
      forward_notification: mk('forward_notification', 'bg-secondary-red'),
      other_user_to_requster: mk('other_user_to_requster', 'bg-neutral'),
      review: mk('review', 'bg-neutral'),
      feedback: mk('feedback', 'bg-neutral'),
    }),
  }
})
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ctl.portal }),
}))
vi.mock('@/state/technician', () => ({
  useTechnicianComputed: () => ({ technician: { value: (id) => ({ id, name: `Tech ${id}` }) } }),
  useTechnicianMethods: () => ({}),
}))
vi.mock('@/state/preference', () => ({ usePreferenceComputed: () => ({ theme: 'dark' }) }))
vi.mock('@/filters/datetime', () => ({ default: () => 'DATE' }))
vi.mock('@/filters/timeago', () => ({ default: () => 'AGO' }))
vi.mock('@/state/auth/authStore', () => ({ useAuthStore: () => ({ isRtl: false }) }))
vi.mock('@/data/ticket', () => ({ SENTIMENT_CONFIG: {} }))
vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ hasAiLicense: ctl.ai }),
}))

const AddBox = defineComponent({
  name: 'AddBox',
  inheritAttrs: false,
  emits: ['submit', 'remove'],
  setup:
    (_, { slots, attrs }) =>
    () =>
      h(
        'div',
        { class: 'add-box', 'data-attrs': JSON.stringify(Object.keys(attrs)) },
        slots['editor-actions']?.()
      ),
})
const Sentiment = defineComponent({
  name: 'SentimentIndicator',
  props: ['sentiment', 'model', 'resourceId'],
  emits: ['retry-success'],
  setup: () => () => h('i', { class: 'sentiment' }),
})
const DeleteBtn = defineComponent({
  name: 'FlotoDeleteBtn',
  props: ['message'],
  emits: ['confirm'],
  setup: () => () => h('b', { class: 'del' }),
})
const Feedback = defineComponent({
  name: 'Feedback',
  props: ['feedback'],
  setup: () => () => h('div', { class: 'feedback' }),
})

import Conversation from '../conversation.vue'

const wrappers = []
let errors
beforeEach(() => {
  ctl.portal = ref(false)
  ctl.ai = ref(false)
  tagStyle.mockClear()
  errors = []
})
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  expect(errors).toEqual([])
})

function mountCmp(props = {}) {
  const w = mount(Conversation, {
    props: {
      type: 'note',
      attachments: [],
      createdAt: 1700000000000,
      usePrivateIndicator: false,
      ...props,
    },
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: {
        MComment: slotStub('MComment'),
        MTooltip: slotStub('MTooltip'),
        AddBox,
        SentimentIndicator: Sentiment,
        FlotoDeleteBtn: DeleteBtn,
        Feedback,
        FlotoRichEditor: defineComponent({
          name: 'FlotoRichEditor',
          props: ['modelValue'],
          setup: (p) => () => h('div', { class: 'editor' }, p.modelValue),
        }),
        FlotoTagsPicker: defineComponent({
          name: 'FlotoTagsPicker',
          props: ['modelValue'],
          setup: (p) => () => h('span', { class: 'tags' }, (p.modelValue || []).join(',')),
        }),
        FlotoAnchorLink: defineComponent({
          name: 'FlotoAnchorLink',
          emits: ['click'],
          setup:
            (_, { slots }) =>
            () =>
              h('a', { class: 'anchor' }, slots.default?.()),
        }),
        FlotoFormItemReadOnly: slotStub('FlotoFormItemReadOnly'),
      },
    },
  })
  wrappers.push(w)
  return w
}

describe('Conversation behaviour', () => {
  describe('delete button permissions', () => {
    it.each([
      ['note', { canDelete: true, isDeletable: true }, true],
      ['note', { canDelete: true, isDeletable: false }, true],
      ['note', { canDelete: false, isDeletable: false }, false],
      ['note', { canDelete: true, isDeletable: false, disabled: true }, false],
      ['forward_notification', { canDelete: true, isDeletable: true }, true],
      ['forward_notification', { canDelete: true, isDeletable: false }, false],
      ['forward_notification', { canDelete: false, isDeletable: true }, false],
      ['review', { canDelete: true, isDeletable: false }, true],
    ])('type %s with %j shows delete: %s', (type, props, shown) => {
      const w = mountCmp({ type, ...props })
      expect(w.findComponent(DeleteBtn).exists()).toBe(shown)
    })

    it('confirming the delete emits delete with a message naming the item', async () => {
      const w = mountCmp({ type: 'note', canDelete: true })
      const btn = w.findComponent(DeleteBtn)
      expect(btn.props('message')).toBe('confirm_remove_item')
      await btn.vm.$emit('confirm')
      expect(w.emitted('delete')).toHaveLength(1)
    })
  })

  describe('tooltip text', () => {
    it('explains a technician reply from the portal side', () => {
      ctl.portal = ref(true)
      const w = mountCmp({ type: 'technician_to_requester' })
      expect(w.vm.$.setupState.toolTipText).toBe('reply_from_technician')
      expect(w.find('.pill').text()).toBe('reply_from_technician')
    })

    it('explains a requester reply from the technician side', () => {
      const w = mountCmp({ type: 'requestor_to_technician' })
      expect(w.vm.$.setupState.toolTipText).toBe('reply_from_requester')
    })

    it.each([
      ['requestor_to_technician', true],
      ['technician_to_requester', false],
    ])('falls back to the type name for %s when portal=%s', (type, portal) => {
      ctl.portal = ref(portal)
      const w = mountCmp({ type })
      expect(w.vm.$.setupState.toolTipText).toBe(`${type}-name`)
    })
  })

  describe('pill colour', () => {
    it.each([
      ['note', 'neutral-darker'],
      ['technician_to_requester', 'secondary-orange-dark'],
      ['requestor_to_technician', 'primary-alt'],
    ])('resolves the css variable for %s', (type, cssVar) => {
      document.documentElement.style.setProperty(`--${cssVar}`, '#123456')
      mountCmp({ type })
      expect(tagStyle).toHaveBeenCalledWith('#123456', 'dark')
      document.documentElement.style.removeProperty(`--${cssVar}`)
    })
  })

  describe('header', () => {
    it('shows a draft marker and a red border for drafts', () => {
      const w = mountCmp({ isDraft: true })
      expect(w.find('.draft-text').text()).toBe('[draft]')
      expect(w.find('.box-container').classes()).toContain('border-secondary-red')
    })

    it('uses the conversation border for published items and shows date and age', () => {
      const w = mountCmp({ type: 'note' })
      expect(w.find('.draft-text').exists()).toBe(false)
      expect(w.find('.box-container').classes()).toContain('border-note')
      expect(w.text()).toContain('DATE (AGO)')
    })

    it.each([
      ['licensed technician', true, false, true],
      ['no AI licence', false, false, false],
      ['portal user', true, true, false],
    ])('sentiment indicator for %s: %s', (_n, ai, portal, shown) => {
      ctl.ai = ref(ai)
      ctl.portal = ref(portal)
      const w = mountCmp({ sentiment: 'POSITIVE', id: 7 })
      expect(w.findComponent(Sentiment).exists()).toBe(shown)
    })

    it('passes the lower-cased sentiment and re-emits a successful retry only', async () => {
      ctl.ai = ref(true)
      const w = mountCmp({ sentiment: 'NEGATIVE', id: 7 })
      const s = w.findComponent(Sentiment)
      expect(s.props()).toMatchObject({
        sentiment: 'negative',
        model: 'conversation',
        resourceId: 7,
      })
      await s.vm.$emit('retry-success', { sentiment: 'x' })
      await s.vm.$emit('retry-success', null)
      expect(w.emitted('retry-sentiment')).toEqual([[{ sentiment: 'x' }]])
    })

    it('shows the edit button only when enabled and clicking it emits edit', async () => {
      const w = mountCmp({ canEdit: true })
      await w.find('a.text-neutral').trigger('click')
      expect(w.emitted('edit')).toHaveLength(1)
      expect(mountCmp({ canEdit: true, disabled: true }).find('a.text-neutral').exists()).toBe(
        false
      )
    })
  })

  describe('email conversations', () => {
    const base = {
      type: 'technician_to_requester',
      subject: 'Hello',
      emailIds: ['a@x.com'],
      ccEmailIds: ['c@x.com'],
      owner: 9,
      text: 'body',
      attachments: [{ id: 1 }],
    }

    it('lists subject, recipients and copied recipients', () => {
      const w = mountCmp(base)
      expect(w.find('h6').text()).toBe('Hello')
      const tags = w.findAll('.tags').map((t) => t.text())
      expect(tags).toEqual(['a@x.com', 'c@x.com'])
    })

    it('omits recipient blocks when no addresses are present', () => {
      const w = mountCmp({ ...base, emailIds: [], ccEmailIds: [] })
      expect(w.findAll('.tags')).toHaveLength(0)
    })

    it('clicking reply and forward emits the message snapshot', async () => {
      const w = mountCmp(base)
      const icons = w.findAll('[class*="cursor-pointer"]')
      await icons[0].trigger('click')
      await icons[1].trigger('click')
      expect(w.emitted('reply')[0][0]).toEqual({
        text: 'body',
        attachments: [{ id: 1 }],
        createdAt: 1700000000000,
        owner: 9,
        emailIds: ['a@x.com'],
        ccEmailIds: ['c@x.com'],
      })
      expect(w.emitted('forward')[0][0]).toEqual({
        text: 'body',
        attachments: [{ id: 1 }],
        createdAt: 1700000000000,
        owner: 9,
      })
    })

    it.each([
      ['drafts', { isDraft: true }],
      ['portal users', null],
    ])('hides reply and forward for %s', (_n, extra) => {
      if (!extra) ctl.portal = ref(true)
      const w = mountCmp({ ...base, ...(extra || {}) })
      expect(w.findAll('[class*="cursor-pointer"]')).toHaveLength(0)
    })
  })

  describe('trailing quoted text', () => {
    it('collapses text after an hr and expands on demand', async () => {
      const w = mountCmp({ text: 'new<hr/>old' })
      expect(w.findAll('.editor').map((e) => e.text())).toEqual(['new'])
      expect(w.find('.anchor').exists()).toBe(true)
      await w.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
      expect(w.findAll('.editor').map((e) => e.text())).toEqual(['new', 'old'])
      expect(w.find('.trail-text').exists()).toBe(true)
    })

    it('shows no toggle when there is no quoted text', () => {
      const w = mountCmp({ text: 'only' })
      expect(w.find('.anchor').exists()).toBe(false)
    })

    it('treats an undefined text as empty', () => {
      const w = mountCmp({ text: undefined })
      expect(w.vm.$.setupState.trailText).toBe('')
    })
  })

  it('renders the feedback view for feedback conversations', () => {
    const w = mountCmp({ type: 'feedback' })
    expect(w.find('.feedback').exists()).toBe(true)
    expect(w.find('.editor').exists()).toBe(false)
  })

  describe('inline edit', () => {
    const editProps = {
      type: 'forward_notification',
      inlineEdit: true,
      text: 'body',
      subject: 'S',
      emailIds: ['a@x.com'],
      ccEmailIds: ['c@x.com'],
      attachments: [{ id: 1, name: 'f' }],
      defaultEmailSendConfigId: 5,
      canEdit: true,
    }

    it('opens the add box with a copy of the editable fields', async () => {
      const w = mountCmp(editProps)
      await w.find('a.text-neutral').trigger('click')
      const box = w.findComponent(AddBox)
      expect(box.exists()).toBe(true)
      expect(w.emitted('edit')).toBeUndefined()
      const data = w.vm.$.setupState.formData
      expect(data).toEqual({
        value: 'body',
        fileAttachments: [{ id: 1, name: 'f' }],
        subject: 'S',
        emailIds: ['a@x.com'],
        ccEmailIds: ['c@x.com'],
        emailSendConfigId: 5,
      })
      expect(data.fileAttachments[0]).not.toBe(editProps.attachments[0])
    })

    it('a note edits only its text and attachments', async () => {
      const w = mountCmp({ type: 'note', inlineEdit: true, text: 't', canEdit: true })
      await w.find('a.text-neutral').trigger('click')
      expect(Object.keys(w.vm.$.setupState.formData).sort()).toEqual(['fileAttachments', 'value'])
    })

    it('submitting calls update, leaves edit mode and clears processing', async () => {
      const update = vi.fn().mockResolvedValue({ ok: true })
      const w = mountCmp({ ...editProps, update })
      await w.find('a.text-neutral').trigger('click')
      w.findComponent(AddBox).vm.$emit('submit', { value: 'new' })
      expect(update).toHaveBeenCalledWith({ value: 'new' })
      expect(w.vm.$.setupState.processing).toBe(true)
      await flushPromises()
      expect(w.vm.$.setupState.processing).toBe(false)
      expect(w.findComponent(AddBox).exists()).toBe(false)
    })

    it('remove from the add box returns to read mode without emitting', async () => {
      const w = mountCmp(editProps)
      await w.find('a.text-neutral').trigger('click')
      w.findComponent(AddBox).vm.$emit('remove')
      await flushPromises()
      expect(w.findComponent(AddBox).exists()).toBe(false)
      expect(w.emitted('remove')).toBeUndefined()
    })

    it('the floating cancel button closes the editor and tells the parent', async () => {
      const w = mountCmp(editProps)
      await w.find('a.text-neutral').trigger('click')
      const closeBtn = w.findAll('.floating-actions .stub-MButton')
      await closeBtn.at(-1).trigger('click')
      expect(w.emitted('remove')).toHaveLength(1)
      expect(w.findComponent(AddBox).exists()).toBe(false)
    })
  })
})

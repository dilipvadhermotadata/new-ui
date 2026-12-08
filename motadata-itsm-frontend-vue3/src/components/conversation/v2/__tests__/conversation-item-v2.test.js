import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'

const isPortalLogin = ref(false)
const hasAiLicense = ref(false)

const { copyToClipboard, successNotification } = vi.hoisted(() => ({
  copyToClipboard: vi.fn(),
  successNotification: vi.fn(),
}))

// Same shape the real helper returns — it has no myAllowedModules.
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ isPortalLogin }) }))
vi.mock('@/state/technician', () => ({
  useTechnicianComputed: () => ({ technician: ref((id) => ({ id, name: `Tech ${id}` })) }),
}))
vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ hasAiLicense }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successNotification }),
}))
vi.mock('@/utils/copy-to-clipboard', () => ({ copyToClipboard }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k) => k,
  }),
}))
vi.mock('@/utils/get-module-translator', async (importOriginal) => ({
  ...(await importOriginal()),
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `at ${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `${v} ago` }))

// Hoisted: the vi.mock factories below run before this file's own top-level code.
const { propsStub } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    propsStub: (name, props, render = () => null) =>
      defineComponent({
        name,
        props,
        setup: (p, ctx) => () => h('div', { class: `stub-${name}` }, render(p, ctx)),
      }),
  }
})

vi.mock('../../conversation-add-box.vue', () => ({
  default: propsStub(
    'AddBox',
    [
      'id',
      'processing',
      'conversationType',
      'allowSaveInDraft',
      'isPrivate',
      'allowSubject',
      'allowEmail',
      'allowCcEmail',
      'allowOutgoingEmail',
      'formData',
      'isDraft',
      'value',
      'fileAttachments',
      'subject',
      'emailIds',
      'ccEmailIds',
      'emailSendConfigId',
    ],
    (p, { slots }) => slots['editor-actions']?.()
  ),
}))
vi.mock('../../feedback.vue', () => ({ default: propsStub('Feedback', ['feedback']) }))
vi.mock('../../../sentiment-indicator.vue', () => ({
  default: propsStub('SentimentIndicator', ['sentiment', 'model', 'resourceId']),
}))
vi.mock('@/components/attachments/attachment-chip.vue', () => ({
  default: propsStub('AttachmentChip', ['file'], (p) => p.file.realName),
}))

import ConversationItemV2 from '../conversation-item-v2.vue'

const errors = []
const mountItem = (props = {}) =>
  mount(ConversationItemV2, {
    props: {
      id: 11,
      type: 'technician_to_requester',
      text: '<p>Hello</p>',
      attachments: [],
      createdAt: 1000,
      owner: 5,
      usePrivateIndicator: true,
      ...props,
    },
    global: {
      stubs: {
        MTooltip: slotStub('MTooltip'),
        FlotoReadMore: propsStub('FlotoReadMore', ['height'], (p, { slots }) => slots.default?.()),
        FlotoUserDrawer: propsStub('FlotoUserDrawer', ['userId', 'user', 'disabled']),
        FlotoUserAvatar: propsStub('FlotoUserAvatar', ['userId', 'disabled']),
        FlotoDeleteBtn: propsStub('FlotoDeleteBtn', ['message']),
      },
      config: { errorHandler: (e) => errors.push(e) },
    },
  })

const actionIcons = (wrapper) =>
  wrapper
    .findAll('.cv2-item-actions .stub-MIcon, .cv2-item-actions .stub-FlotoDeleteBtn')
    .map((n) => (n.classes('stub-FlotoDeleteBtn') ? 'delete' : n.attributes('name')))
const clickAction = (wrapper, icon) =>
  wrapper.find(`.cv2-item-actions .stub-MIcon[name="${icon}"]`).element.parentElement.click()

describe('ConversationItemV2', () => {
  beforeEach(() => {
    isPortalLogin.value = false
    hasAiLicense.value = false
    errors.length = 0
    copyToClipboard.mockClear()
    successNotification.mockClear()
  })

  afterEach(() => expect(errors).toEqual([]))

  describe('header', () => {
    it('names the requester by id and a technician by their record', () => {
      const fromRequester = mountItem({ type: 'requestor_to_technician', owner: 8 })
      expect(fromRequester.findComponent({ name: 'FlotoUserDrawer' }).props()).toMatchObject({
        userId: 8,
        user: undefined,
      })

      const fromTechnician = mountItem({ owner: 5 })
      expect(fromTechnician.findComponent({ name: 'FlotoUserDrawer' }).props('user')).toEqual({
        id: 5,
        name: 'Tech 5',
      })
      expect(fromTechnician.findComponent({ name: 'FlotoUserAvatar' }).props('userId')).toBe(5)
    })

    it.each([
      [false, false],
      [true, true],
    ])('portal login %s disables the profile links: %s', (portal, disabled) => {
      isPortalLogin.value = portal
      const wrapper = mountItem()

      expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).props('disabled')).toBe(disabled)
      expect(wrapper.findComponent({ name: 'FlotoUserAvatar' }).props('disabled')).toBe(disabled)
    })

    it('shows relative time with the full date on hover, and a draft marker', () => {
      const wrapper = mountItem({ isDraft: true })

      expect(wrapper.find('.cv2-item-time').text()).toBe('1000 ago')
      expect(wrapper.find('.cv2-item-head').text()).toContain('at 1000')
      expect(wrapper.find('.cv2-badge-draft').text()).toBe('[draft]')
      expect(mountItem().find('.cv2-badge-draft').exists()).toBe(false)
    })

    // badge colour comes from the type's bg class; hueless ones borrow the detail blue
    it.each([
      ['note', 'note', '--secondary-red-dark', 'cv2-bubble-internal'],
      ['diagnosis', 'diagnosis', '--detail-accent', 'cv2-bubble-internal'],
      ['collaborate', 'collaborate', '--secondary-yellow', 'cv2-bubble-internal'],
      ['comment_on_task', null, null, 'cv2-bubble-internal'],
      ['technician_to_requester', null, null, 'cv2-bubble-public'],
    ])('%s: type badge %s, colour %s, %s', (type, label, colour, bubble) => {
      const wrapper = mountItem({ type })
      const badge = wrapper.find('.cv2-badge:not(.cv2-badge-draft):not(.cv2-badge-internal)')

      expect(badge.exists()).toBe(label !== null)
      if (label) {
        expect(badge.text()).toBe(label)
        expect(badge.attributes('style')).toContain(`color: var(${colour})`)
      }
      expect(wrapper.find('.cv2-bubble').classes()).toContain(bubble)
    })

    it.each([
      [{ isPrivate: true, usePrivateIndicator: true }, true],
      [{ isPrivate: true, usePrivateIndicator: false }, false],
      [{ isPrivate: false, usePrivateIndicator: true }, false],
    ])('internal badge for %o: %s', (props, shown) => {
      expect(mountItem(props).find('.cv2-badge-internal').exists()).toBe(shown)
    })

    it.each([
      [false, false, false],
      [true, true, false],
      [true, false, true],
    ])('AI licence %s, portal %s shows sentiment: %s', (ai, portal, shown) => {
      hasAiLicense.value = ai
      isPortalLogin.value = portal
      const wrapper = mountItem({ sentiment: 'POSITIVE' })

      const indicator = wrapper.findComponent({ name: 'SentimentIndicator' })
      expect(indicator.exists()).toBe(shown)
      if (shown) {
        expect(indicator.props()).toEqual({
          sentiment: 'positive',
          model: 'conversation',
          resourceId: 11,
        })
      }
    })

    it('passes a retried sentiment up, ignoring an empty result', async () => {
      hasAiLicense.value = true
      const wrapper = mountItem()
      const indicator = wrapper.findComponent({ name: 'SentimentIndicator' })

      expect(indicator.props('sentiment')).toBeNull()
      await indicator.vm.$emit('retry-success', null)
      await indicator.vm.$emit('retry-success', { sentiment: 'NEGATIVE' })

      expect(wrapper.emitted('retry-sentiment')).toEqual([[{ sentiment: 'NEGATIVE' }]])
    })
  })

  describe('recipients and subject', () => {
    const recipients = { emailIds: ['a@x.io', 'b@x.io'], ccEmailIds: ['c@x.io'] }

    it('summarises who a reply went to on one line', () => {
      const wrapper = mountItem(recipients)

      expect(wrapper.find('.cv2-item-recipients').text()).toBe(
        'Replied to a@x.io, b@x.io, cc_recipients:{"emails":"c@x.io"}'
      )
    })

    it('says forwarded for a forward, and leaves cc off when there is none', () => {
      const wrapper = mountItem({ type: 'forward_notification', emailIds: ['a@x.io'] })

      expect(wrapper.find('.cv2-item-recipients').text()).toBe('Forwarded to a@x.io')
      expect(wrapper.findAll('.cv2-recipients-group')).toHaveLength(1)
    })

    it.each([
      ['note', recipients],
      ['technician_to_requester', { emailIds: [], ccEmailIds: [] }],
    ])('%s with %o has no recipients line', (type, props) => {
      expect(
        mountItem({ type, ...props })
          .find('.cv2-item-recipients')
          .exists()
      ).toBe(false)
    })

    it('copies any address from the popup and names it in the toast', async () => {
      const wrapper = mountItem(recipients)
      const mails = wrapper.findAll('.cv2-recipients-mail')
      expect(mails.map((m) => m.text())).toEqual(['a@x.io', 'b@x.io', 'c@x.io'])

      await mails[1].trigger('click')
      await mails[2].trigger('click')

      expect(copyToClipboard.mock.calls).toEqual([['b@x.io'], ['c@x.io']])
      expect(successNotification).toHaveBeenLastCalledWith({
        message: 'Copied c@x.io',
        duration: 2,
      })
    })

    it.each([
      ['forward_notification', true],
      ['note', false],
    ])('%s shows its subject: %s', (type, shown) => {
      expect(mountItem({ type, subject: 'Laptop issue' }).find('.cv2-item-subject').exists()).toBe(
        shown
      )
    })
  })

  describe('body', () => {
    it('renders feedback through the feedback component instead of a bubble', () => {
      const wrapper = mountItem({ type: 'feedback', rating: 4 })

      expect(wrapper.find('.cv2-rich').exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'Feedback' }).props('feedback')).toMatchObject({
        type: 'feedback',
        rating: 4,
      })
    })

    it('sanitises the message and sizes the read-more box from richBoxRows', () => {
      const wrapper = mountItem({
        text: '<p>Hi</p><img src="x" onerror="alert(1)"><script>alert(2)</script>',
        richBoxRows: 3,
      })

      const html = wrapper.find('.cv2-rich').html()
      expect(html).toContain('<p>Hi</p>')
      expect(html).not.toContain('onerror')
      expect(html).not.toContain('<script')
      expect(wrapper.findComponent({ name: 'FlotoReadMore' }).props('height')).toBe(60)
    })

    it('splits quoted email history after the <hr> behind a toggle', async () => {
      const wrapper = mountItem({
        text: '<p>New reply</p><hr class="q"><p>Old 1</p><hr><p>Old 2</p>',
      })

      expect(wrapper.find('.cv2-rich').html()).toContain('New reply')
      expect(wrapper.find('.cv2-rich').html()).not.toContain('Old 1')
      expect(wrapper.find('.cv2-trail-text').exists()).toBe(false)

      await wrapper.find('.cv2-trail .stub-FlotoAnchorLink').trigger('click')
      expect(wrapper.find('.cv2-trail-text').text()).toBe('Old 1Old 2')
      expect(wrapper.find('.cv2-trail').text()).toContain('hide_expanded_content')

      await wrapper.find('.cv2-trail .stub-FlotoAnchorLink').trigger('click')
      expect(wrapper.find('.cv2-trail-text').exists()).toBe(false)
    })

    it('shows no toggle when there is no history', () => {
      const wrapper = mountItem({ text: '<hr><p>Only text</p>' })

      expect(wrapper.find('.cv2-trail').exists()).toBe(false)
      expect(wrapper.find('.cv2-rich').text()).toBe('Only text')
    })

    it('lists one chip per attachment', () => {
      const wrapper = mountItem({
        attachments: [{ refFileName: 'r1', realName: 'log.txt' }, { realName: 'shot.png' }],
      })

      expect(wrapper.findAll('.stub-AttachmentChip').map((c) => c.text())).toEqual([
        'log.txt',
        'shot.png',
      ])
      expect(mountItem().find('.cv2-attachments').exists()).toBe(false)
    })
  })

  describe('row actions', () => {
    it.each([
      ['technician_to_requester', {}, ['reply', 'lucide-forward']],
      ['forward_notification', {}, ['reply', 'lucide-forward']],
      ['technician_to_requester', { isDraft: true }, []],
      ['note', {}, []],
    ])('%s %o offers %o', (type, props, icons) => {
      expect(actionIcons(mountItem({ type, ...props }))).toEqual(icons)
    })

    it('offers no reply or forward to a portal user', () => {
      isPortalLogin.value = true
      expect(actionIcons(mountItem())).toEqual([])
    })

    it('replies and forwards with the message, recipients and subject', () => {
      const attachments = [{ realName: 'a.txt' }]
      const wrapper = mountItem({
        attachments,
        emailIds: ['a@x.io'],
        ccEmailIds: ['c@x.io'],
        subject: 'Re: VPN',
      })

      clickAction(wrapper, 'reply')
      clickAction(wrapper, 'lucide-forward')

      expect(wrapper.emitted('reply')).toEqual([
        [
          {
            text: '<p>Hello</p>',
            attachments,
            createdAt: 1000,
            owner: 5,
            emailIds: ['a@x.io'],
            ccEmailIds: ['c@x.io'],
          },
        ],
      ])
      expect(wrapper.emitted('forward')).toEqual([
        [{ text: '<p>Hello</p>', attachments, createdAt: 1000, owner: 5, subject: 'Re: VPN' }],
      ])
    })

    it.each([
      [{ canEdit: true }, true],
      [{ canEdit: true, disabled: true }, false],
      [{ canEdit: false }, false],
    ])('edit with %o shown: %s', (props, shown) => {
      expect(actionIcons(mountItem({ type: 'note', ...props })).includes('lucide-square-pen')).toBe(
        shown
      )
    })

    it('asks the parent to edit when inline editing is off', async () => {
      const wrapper = mountItem({ type: 'note', canEdit: true })

      clickAction(wrapper, 'lucide-square-pen')
      await flushPromises()

      expect(wrapper.emitted('edit')).toHaveLength(1)
      expect(wrapper.findComponent({ name: 'AddBox' }).exists()).toBe(false)
    })

    // Note is the one type that stays deletable when the thread marks items undeletable.
    it.each([
      ['note', { canDelete: true, isDeletable: false }, true],
      ['technician_to_requester', { canDelete: true, isDeletable: false }, false],
      ['technician_to_requester', { canDelete: true }, true],
      ['note', { canDelete: true, disabled: true }, false],
      ['note', { canDelete: false }, false],
      ['review', { canDelete: true }, true],
    ])('%s with %o deletable: %s', (type, props, shown) => {
      expect(actionIcons(mountItem({ type, ...props })).includes('delete')).toBe(shown)
    })

    it('confirms delete with the item label, then emits delete', async () => {
      isPortalLogin.value = true
      const wrapper = mountItem({ canDelete: true })
      const button = wrapper.findComponent({ name: 'FlotoDeleteBtn' })

      expect(button.props('message')).toBe('confirm_remove_item:{"item":"reply_from_technician"}')
      await button.vm.$emit('confirm')

      expect(wrapper.emitted('delete')).toHaveLength(1)
    })

    it('labels a requester reply for the technician', () => {
      const wrapper = mountItem({ type: 'requestor_to_technician', canDelete: true })

      expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).props('message')).toBe(
        'confirm_remove_item:{"item":"reply_from_requester"}'
      )
    })
  })

  describe('inline edit', () => {
    const startEdit = async (props) => {
      const wrapper = mountItem({ canEdit: true, inlineEdit: true, ...props })
      clickAction(wrapper, 'lucide-square-pen')
      await flushPromises()
      return wrapper
    }
    const box = (wrapper) => wrapper.findComponent({ name: 'AddBox' })

    it('prefills a forward with subject, recipients and the send config', async () => {
      const attachments = [{ realName: 'a.txt' }]
      const wrapper = await startEdit({
        type: 'forward_notification',
        attachments,
        subject: 'Fwd: VPN',
        emailIds: ['a@x.io'],
        ccEmailIds: ['c@x.io'],
        defaultEmailSendConfigId: 3,
        allowSaveInDraft: true,
      })

      expect(wrapper.find('.cv2-item').exists()).toBe(false)
      expect(box(wrapper).props()).toMatchObject({
        id: 11,
        value: '<p>Hello</p>',
        fileAttachments: attachments,
        subject: 'Fwd: VPN',
        emailIds: ['a@x.io'],
        ccEmailIds: ['c@x.io'],
        emailSendConfigId: 3,
        allowSubject: true,
        allowEmail: true,
        allowSaveInDraft: true,
      })
      // attachments are copied so editing them cannot mutate the displayed message
      expect(box(wrapper).props('fileAttachments')[0]).not.toBe(attachments[0])
    })

    it('prefills only text and files for a note, and never offers a draft', async () => {
      const wrapper = await startEdit({ type: 'note', subject: 'x', allowSaveInDraft: true })

      expect(box(wrapper).props()).toMatchObject({
        value: '<p>Hello</p>',
        subject: undefined,
        emailIds: undefined,
        emailSendConfigId: undefined,
        allowSubject: false,
        allowEmail: false,
        allowSaveInDraft: false,
      })
    })

    it.each([
      [true, true],
      [false, false],
    ])('private %s shows the not-visible lock: %s', async (isPrivate, shown) => {
      const wrapper = await startEdit({ type: 'note', isPrivate })

      expect(wrapper.find('.cv2-edit-actions').text().includes('not_visible_to_requester')).toBe(
        shown
      )
      expect(box(wrapper).props('isPrivate')).toBe(shown)
    })

    it('saves through update, busy until it resolves, then shows the message again', async () => {
      let finish
      const update = vi.fn(() => new Promise((resolve) => (finish = resolve)))
      const wrapper = await startEdit({ type: 'note', update })

      await box(wrapper).vm.$emit('submit', { value: '<p>Edited</p>' })

      expect(update).toHaveBeenCalledWith({ value: '<p>Edited</p>' })
      expect(box(wrapper).props('processing')).toBe(true)

      finish({})
      await flushPromises()

      expect(wrapper.findComponent({ name: 'AddBox' }).exists()).toBe(false)
      expect(wrapper.find('.cv2-item').exists()).toBe(true)
    })

    it('reports a missing update function instead of saving silently', async () => {
      const wrapper = await startEdit({ type: 'note' })

      await box(wrapper).vm.$emit('submit', { value: 'x' })

      expect(errors.splice(0).map((e) => e.message)).toEqual([
        'update function not found for conversation',
      ])
      expect(box(wrapper).props('processing')).toBe(false)
    })

    it('discards the edit when the box is removed, without telling the parent', async () => {
      const wrapper = await startEdit({ type: 'note' })

      await box(wrapper).vm.$emit('remove')

      expect(wrapper.find('.cv2-item').exists()).toBe(true)
      expect(wrapper.emitted('remove')).toBeUndefined()
    })

    it('cancel closes the editor and tells the parent', async () => {
      const wrapper = await startEdit({ type: 'note' })
      const cancel = wrapper.find('.cv2-edit-actions .stub-MIcon[name="lucide-x"]')

      cancel.element.parentElement.click()
      await flushPromises()

      expect(wrapper.find('.cv2-item').exists()).toBe(true)
      expect(wrapper.emitted('remove')).toHaveLength(1)
    })
  })
})

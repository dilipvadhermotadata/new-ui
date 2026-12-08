/**
 * Test type: Component — email-action-input.vue
 * Template wiring: every picker's v-model, the to/from ladders, the template
 * picker trigger and the keyword popups, driven through the child stubs.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'

const ctl = vi.hoisted(() => ({ toggle: vi.fn() }))

vi.mock('@/utils/id', () => ({ generateId: () => 'g1' }))

vi.mock('@/components/data-picker/email-notification-picker.vue', () => ({
  default: {
    name: 'EmailNotificationPicker',
    props: ['moduleName', 'serviceCatalogId'],
    emits: ['selected'],
    template: '<div class="enp"><slot name="trigger" :toggle="toggle" /></div>',
    setup: () => ({ toggle: (...a) => ctl.toggle(...a) }),
  },
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    props: ['moduleName', 'onlyEmailPlaceholder'],
    emits: ['selected', 'hide', 'is-open'],
    template: '<div class="ks"><slot /></div>',
    setup: () => ({ hide: vi.fn(), handleClose: vi.fn() }),
  },
}))

vi.mock('@/components/placeholder-configure/placeholder-configure-input.vue', () => ({
  default: { name: 'PlaceholderConfigureInput', props: ['modelValue'], template: '<div />' },
}))

import EmailActionInput from '../email-action-input.vue'

const popupStubs = {
  FlotoTagsPicker: slotStub('FlotoTagsPicker'),
  FlotoFormItem: slotStub('FlotoFormItem'),
}
const wrappers = []
const cleanups = []
function build(props = {}, global = {}, attachTo) {
  const w = mount(EmailActionInput, {
    props: { useEmailContent: true, modelValue: {}, ...props },
    global,
    attachTo,
  })
  wrappers.push(w)
  return w
}
const last = (w) => w.emitted('update:modelValue').at(-1)[0]
const state = (w) => w.vm.$.setupState

describe('email-action-input behaviour', () => {
  beforeEach(() => ctl.toggle.mockClear())
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    cleanups.splice(0).forEach((fn) => fn())
  })

  describe('template picker', () => {
    it.each([
      ['request module', { moduleName: 'request' }, true],
      ['no module', {}, false],
      ['admin module', { moduleName: 'admin' }, false],
      ['auto ticket create', { moduleName: 'auto_ticket_create' }, false],
      ['templates disabled', { moduleName: 'request', useEmailNotificationTemplate: false }, false],
      ['no email content', { moduleName: 'request', useEmailContent: false }, false],
    ])('%s -> picker shown: %s', (_, props, shown) => {
      expect(build(props).findComponent({ name: 'EmailNotificationPicker' }).exists()).toBe(shown)
    })

    it('renders the insert link in the trigger slot and toggles the picker on click', async () => {
      const w = build({ moduleName: 'request' })
      const link = w.find('.stub-FlotoAnchorLink')
      expect(link.text()).toBe('insert_from_template')
      expect(link.attributes('aria-label')).toBe('insert_from_template')
      await link.trigger('click')
      expect(ctl.toggle).toHaveBeenCalledTimes(1)
    })

    it.each([true, false])('positions the link for showLabels=%s', (showLabels) => {
      const w = build({ moduleName: 'request', showLabels })
      const style = w.find('.stub-FlotoAnchorLink').attributes('style')
      expect(style).toContain(showLabels ? '-58px' : '-44px')
    })

    it('inserts the chosen template and re-renders the editor, keeping other fields', async () => {
      const w = build({ moduleName: 'request', modelValue: { emails: ['a@b.c'] } })
      const before = state(w).contentRenderCount
      w.findComponent({ name: 'EmailNotificationPicker' }).vm.$emit('selected', {
        content: '<p>c</p>',
        subject: 's',
        configurableKeywordListEmail: ['k'],
      })
      await nextTick()
      expect(last(w)).toEqual({
        emails: ['a@b.c'],
        content: '<p>c</p>',
        subject: 's',
        configurableKeywordForEmail: ['k'],
      })
      expect(state(w).contentRenderCount).toBe(before + 1)
    })

    it('selects a template when the model is undefined', () => {
      const w = build({ modelValue: undefined })
      state(w).handleSelectedEmailNotification({ content: 'c', subject: 's' })
      expect(last(w)).toMatchObject({ content: 'c', subject: 's' })
    })
  })

  describe('emails ladder', () => {
    it('hides the emails block unless takeEmails', () => {
      expect(build().find('[vid="g1-emails"]').exists()).toBe(false)
      expect(build({ takeEmails: true }).find('[vid="g1-emails"]').exists()).toBe(true)
    })

    it('"to" mode: writes emails from the outer item, inner item and tags picker', async () => {
      const w = build({ takeEmails: true })
      await emitModel(w, 'FlotoFormItem', ['a@x.com'], { index: 0 })
      expect(last(w).emails).toEqual(['a@x.com'])
      await emitModel(w, 'FlotoFormItem', ['b@x.com'], { index: 1 })
      expect(last(w).emails).toEqual(['b@x.com'])
      await emitModel(w, 'FlotoTagsPicker', ['c@x.com'])
      expect(last(w).emails).toEqual(['c@x.com'])
      expect(w.findComponent({ name: 'FlotoTagsPicker' }).exists()).toBe(true)
    })

    it('switching the action type to "from" is emitted', async () => {
      const w = build({ takeEmails: true })
      await emitModel(w, 'FlotoDropdownPicker', 'from', { index: 0 })
      expect(last(w).emailSetActionType).toBe('from')
    })

    it('"from" mode: swaps in the dropdown picker', async () => {
      const w = build({
        takeEmails: true,
        modelValue: { emailSetActionType: 'from' },
        fieldDetailsMap: { emails: [{ id: 1 }] },
      })
      expect(w.findComponent({ name: 'FlotoTagsPicker' }).exists()).toBe(false)
      await emitModel(w, 'FlotoDropdownPicker', 'requester', { index: 1 })
      expect(last(w).emails).toBe('requester')
      await emitModel(w, 'FlotoFormItem', 'x', { index: 1 })
      expect(last(w).emails).toBe('x')
    })

    it('inserts a keyword through the email keyword popup', async () => {
      const w = build(
        { takeEmails: true, moduleName: 'request', modelValue: { emails: ['a@x.com'] } },
        { stubs: popupStubs }
      )
      const [email] = w.findAllComponents({ name: 'KeywordSelector' })
      expect(email.props('onlyEmailPlaceholder')).not.toBeUndefined()
      email.vm.$emit('selected', { keyword: '${req}' })
      await nextTick()
      expect(last(w).emails).toEqual(['a@x.com', '${req}'])
      expect(email.vm.hide).toHaveBeenCalled()
    })

    it('starts the list from nothing when inserting the first keyword', () => {
      const w = build({ takeEmails: true, moduleName: 'request' }, { stubs: popupStubs })
      state(w).insertKeywordForEmail({ keyword: 'k' })
      expect(last(w).emails).toEqual(['k'])
    })

    it('omits the email keyword popup without a module or when keywords are disallowed', () => {
      const stubs = popupStubs
      const noModule = build({ takeEmails: true }, { stubs })
      expect(noModule.findAllComponents({ name: 'KeywordSelector' })).toHaveLength(0)
      const blocked = build(
        { takeEmails: true, moduleName: 'request', allowedKeyword: false },
        { stubs }
      )
      expect(blocked.findAllComponents({ name: 'KeywordSelector' })).toHaveLength(0)
    })

    it('opening the email popup closes the subject and content popups', () => {
      const w = build({ takeEmails: true, moduleName: 'request' }, { stubs: popupStubs })
      const [email, subject, content] = w.findAllComponents({ name: 'KeywordSelector' })
      email.vm.$emit('is-open', true)
      expect(subject.vm.handleClose).toHaveBeenCalled()
      expect(content.vm.handleClose).toHaveBeenCalled()
    })

    it('does nothing when a popup reports it closed', () => {
      const w = build({ takeEmails: true, moduleName: 'request' }, { stubs: popupStubs })
      const [email, subject, content] = w.findAllComponents({ name: 'KeywordSelector' })
      email.vm.$emit('is-open', false)
      subject.vm.$emit('is-open', false)
      content.vm.$emit('is-open', false)
      ;[email, subject, content].forEach((c) => expect(c.vm.handleClose).not.toHaveBeenCalled())
    })

    it('opening the subject popup closes content and (when taking emails) email popups', () => {
      const w = build({ takeEmails: true, moduleName: 'request' }, { stubs: popupStubs })
      const [email, subject, content] = w.findAllComponents({ name: 'KeywordSelector' })
      subject.vm.$emit('is-open', true)
      expect(content.vm.handleClose).toHaveBeenCalled()
      expect(email.vm.handleClose).toHaveBeenCalled()
    })

    it('opening the content popup skips the email popup when emails are not taken', () => {
      const w = build({ moduleName: 'request' }, { stubs: popupStubs })
      const [subject, content] = w.findAllComponents({ name: 'KeywordSelector' })
      content.vm.$emit('is-open', true)
      expect(subject.vm.handleClose).toHaveBeenCalled()
    })
  })

  describe('space key on the add-placeholder tag', () => {
    const open = () => build({ takeEmails: true, moduleName: 'request' }, { stubs: popupStubs })

    it('activates the tag on space and prevents scrolling', () => {
      const w = open()
      const click = vi.fn()
      state(w).keyboardSelectorRef = { $el: { click } }
      const e = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
      state(w).handleKeyDown(e)
      expect(e.defaultPrevented).toBe(true)
      expect(click).toHaveBeenCalled()
    })

    it('ignores other keys', () => {
      const w = open()
      const click = vi.fn()
      state(w).keyboardSelectorRef = { $el: { click } }
      state(w).handleKeyDown(new KeyboardEvent('keydown', { key: 'a' }))
      expect(click).not.toHaveBeenCalled()
    })

    it('ignores non-keyboard events and a missing tag', () => {
      const w = open()
      expect(() => state(w).handleKeyDown({ key: ' ' })).not.toThrow()
      state(w).keyboardSelectorRef = null
      const e = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
      expect(() => state(w).handleKeyDown(e)).not.toThrow()
      expect(e.defaultPrevented).toBe(true)
    })

    it('wires keydown on the rendered tag', async () => {
      const w = open()
      const click = vi.fn()
      state(w).keyboardSelectorRef = { $el: { click } }
      await w.find('.stub-MTag').element.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))
      expect(click).toHaveBeenCalled()
    })
  })

  describe('cc emails ladder', () => {
    const cc = { action: 'send_an_email' }

    it.each([
      ['hidden without useCcEmail', { useCcEmail: false, modelValue: cc }, false],
      ['hidden for another action', { useCcEmail: true, modelValue: { action: 'x' } }, false],
      ['shown for send_an_email', { useCcEmail: true, modelValue: cc }, true],
    ])('%s', (_, props, shown) => {
      expect(build(props).find('[vid="g1-cc-emails"]').exists()).toBe(shown)
    })

    it('"to" mode writes ccEmails from every control', async () => {
      const w = build({ useCcEmail: true, modelValue: cc })
      await emitModel(w, 'FlotoFormItem', ['a'], { index: 0 })
      expect(last(w).ccEmails).toEqual(['a'])
      await emitModel(w, 'FlotoFormItem', ['b'], { index: 1 })
      expect(last(w).ccEmails).toEqual(['b'])
      await emitModel(w, 'FlotoTagsPicker', ['c'])
      expect(last(w).ccEmails).toEqual(['c'])
      await emitModel(w, 'FlotoDropdownPicker', 'from', { index: 0 })
      expect(last(w).ccEmailSetActionType).toBe('from')
      expect(last(w).action).toBe('send_an_email')
    })

    it('"from" mode uses the cc dropdown', async () => {
      const w = build({
        useCcEmail: true,
        modelValue: { ...cc, ccEmailSetActionType: 'from' },
      })
      await emitModel(w, 'FlotoDropdownPicker', 'mgr', { index: 1 })
      expect(last(w).ccEmails).toBe('mgr')
      await emitModel(w, 'FlotoFormItem', 'z', { index: 1 })
      expect(last(w).ccEmails).toBe('z')
    })
  })

  describe('technician group ladder', () => {
    it('"to" mode writes groups from the form item, type picker and group picker', async () => {
      const w = build({ takeTechnicianGroup: true })
      await emitModel(w, 'FlotoFormItem', [1], { index: 0 })
      expect(last(w).technicianGroups).toEqual([1])
      await emitModel(w, 'FlotoTechnicianGroupPicker', [2])
      expect(last(w).technicianGroups).toEqual([2])
      await emitModel(w, 'FlotoDropdownPicker', 'from', { index: 0 })
      expect(last(w).groupSetActionType).toBe('from')
    })

    it('"from" mode uses the dropdown instead of the group picker', async () => {
      const w = build({
        takeTechnicianGroup: true,
        modelValue: { groupSetActionType: 'from' },
      })
      expect(w.findComponent({ name: 'FlotoTechnicianGroupPicker' }).exists()).toBe(false)
      await emitModel(w, 'FlotoDropdownPicker', 7, { index: 1 })
      expect(last(w).technicianGroups).toBe(7)
      await emitModel(w, 'FlotoFormItem', 8, { index: 1 })
      expect(last(w).technicianGroups).toBe(8)
    })
  })

  describe('subject and content', () => {
    it('writes subject and content from their form items and the rich editor', async () => {
      const w = build()
      await emitModel(w, 'FlotoFormItem', 'Hi', { index: 0 })
      expect(last(w).subject).toBe('Hi')
      await emitModel(w, 'FlotoFormItem', '<p>x</p>', { index: 1 })
      expect(last(w).content).toBe('<p>x</p>')
      await emitModel(w, 'FlotoRichEditor', '<p>y</p>')
      expect(last(w).content).toBe('<p>y</p>')
    })

    it('shows the placeholder-configuration input only for asset movement', async () => {
      const w = build({ moduleName: 'asset_movement' })
      expect(w.findComponent({ name: 'PlaceholderConfigureInput' }).exists()).toBe(true)
      await emitModel(w, 'PlaceholderConfigureInput', ['k'])
      expect(last(w).configurableKeywordForEmail).toEqual(['k'])
      expect(
        build({ moduleName: 'request' })
          .findComponent({ name: 'PlaceholderConfigureInput' })
          .exists()
      ).toBe(false)
    })

    it('inserts a keyword into the editor, and refocuses it when the popup hides', () => {
      const w = build({ moduleName: 'request' }, { stubs: popupStubs })
      const add = vi.fn()
      const focus = vi.fn()
      state(w).emailContent = { addContentAtCurrentPosition: add, focus }
      const content = w.findAllComponents({ name: 'KeywordSelector' }).at(-1)
      content.vm.$emit('selected', { keyword: '${a}' })
      content.vm.$emit('hide')
      expect(add).toHaveBeenCalledWith('${a}')
      expect(focus).toHaveBeenCalled()
    })

    it('uses the content-popup placement and sub-module props', () => {
      const w = build({ moduleName: 'request', subModuleName: 'sub' }, { stubs: popupStubs })
      expect(w.findAllComponents({ name: 'KeywordSelector' })).toHaveLength(2)
    })
  })

  describe('subject keyword insertion', () => {
    const withInput = (value, caret) => {
      const w = build({ moduleName: 'request' }, { stubs: popupStubs })
      // slotStub drops attrs, so provide the id'd container the source queries by hand
      const host = document.createElement('div')
      host.id = 'subject-g1'
      document.body.appendChild(host)
      cleanups.push(() => host.remove())
      const input = document.createElement('input')
      input.value = value
      host.appendChild(input)
      input.setSelectionRange(caret, caret)
      return { w, input }
    }

    it('splices the keyword at the caret and restores focus after it', async () => {
      const { w, input } = withInput('ab', 1)
      const [subjectPopup] = w.findAllComponents({ name: 'KeywordSelector' })
      subjectPopup.vm.$emit('selected', { keyword: 'KW' })
      expect(last(w).subject).toBe('a KW b')
      await nextTick()
      expect(document.activeElement).toBe(input)
    })

    it('refocuses the subject input when its popup hides', () => {
      const { w, input } = withInput('ab', 0)
      w.findAllComponents({ name: 'KeywordSelector' })[0].vm.$emit('hide')
      expect(document.activeElement).toBe(input)
    })

    it('does nothing when the subject input is not in the DOM', () => {
      const w = build({ moduleName: 'request' })
      expect(() => state(w).subjectKeywordSelectorHide()).not.toThrow()
      state(w).insertKeywordForSubject({ keyword: 'KW' })
      expect(w.emitted('update:modelValue')).toBeUndefined()
    })
  })

  describe('validation rules', () => {
    const rule = (props, key) => state(build(props))[key].required

    it.each([
      [{ takeEmails: true, modelValue: { emails: [] } }, true],
      [
        { takeEmails: true, takeTechnicianGroup: true, modelValue: { technicianGroups: [1] } },
        false,
      ],
      [{ takeEmails: true, takeTechnicianGroup: true, modelValue: {} }, true],
      [{ takeEmails: true, useCcEmail: true, modelValue: { ccEmails: ['c'] } }, false],
      [{ takeEmails: true, useCcEmail: true, modelValue: { technicianGroups: [1] } }, false],
    ])('emailsValidation %o -> required %s', (props, expected) => {
      expect(rule(props, 'emailsValidation')).toBe(expected)
    })

    it.each([
      [{ takeTechnicianGroup: true, modelValue: { emails: [] } }, true],
      [{ takeEmails: true, modelValue: { emails: ['a'] } }, false],
      [{ takeEmails: true, modelValue: { emails: [] } }, true],
      [{ useCcEmail: true, modelValue: { ccEmails: ['c'] } }, false],
    ])('technicianGroupsValidation %o -> required %s', (props, expected) => {
      expect(rule(props, 'technicianGroupsValidation')).toBe(expected)
    })

    it.each([
      [{ takeEmails: true, modelValue: { emails: ['a'], technicianGroups: [] } }, false],
      [{ modelValue: { technicianGroups: [1], emails: [] } }, false],
      [{ modelValue: { technicianGroups: [], emails: [] } }, true],
      [{ takeEmails: true, modelValue: { emails: [], technicianGroups: [1] } }, false],
    ])('ccEmailValidation %o -> required %s', (props, expected) => {
      expect(rule(props, 'ccEmailValidation')).toBe(expected)
    })
  })

  describe('undefined model', () => {
    it('reads every field as empty and defaults the action types', () => {
      const w = build({ modelValue: undefined })
      expect(state(w).emails).toBeUndefined()
      expect(state(w).emailSetActionType).toBe('to')
      expect(state(w).ccEmailSetActionType).toBe('to')
    })

    it('emits from an undefined model', () => {
      const w = build({ modelValue: undefined })
      state(w).emails = ['a']
      state(w).technicianGroups = [1]
      expect(last(w)).toEqual({ technicianGroups: [1] })
    })
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick, h } from 'vue'

// base-tags-picker.test.js drives the script directly; the template — which is
// where most of this component's branching lives (closable/rounded/margins per
// type, the truncation, the two input arms, the submit bar) — is unreached,
// as are the validation-failure and always-text-mode paths.

const apiGet = vi.hoisted(() => vi.fn())
const throttled = vi.hoisted(() => [])

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, a) => (a ? `${k}:${Object.values(a)[0]}` : k),
    tc: (k) => k,
  }),
}))
vi.mock('@/api', () => ({ default: { get: apiGet } }))
const auth = vi.hoisted(() => ({ loggedIn: false, portal: true }))
vi.mock('@utils/auth', () => ({
  isLoggedIn: () => auth.loggedIn,
  isPortalLogin: () => auth.portal,
}))
// The real throttle would swallow every call after the first within 650ms.
vi.mock('lodash/throttle', () => ({
  default: (fn) => {
    throttled.push(fn)
    return fn
  },
}))
vi.mock('vee-validate', () => ({
  Field: {
    name: 'VField',
    props: ['rules', 'name', 'mode', 'modelValue', 'slim'],
    emits: ['update:model-value'],
    setup(props, { slots, expose }) {
      const validate = vi.fn().mockResolvedValue({ valid: true })
      const setErrors = vi.fn()
      const handleBlur = vi.fn()
      expose({ validate, setErrors })
      return () =>
        h('div', { class: 'field' }, [
          slots.default?.({
            errors: [],
            meta: { validated: true, valid: true },
            handleBlur,
            validate,
          }),
        ])
    },
  },
}))

import TagsPicker from '../_base-tags-picker.vue'

const slotStub = (name, cls, extra = {}) => ({
  name,
  inheritAttrs: false,
  ...extra,
  setup(props, { slots, attrs }) {
    return () =>
      h('div', { ...attrs, class: [cls, attrs.class] }, [
        slots.trigger?.(),
        slots['confirm-title']?.(),
        slots.submit?.(),
        slots.options?.(),
        slots.default?.(),
      ])
  },
})

const MTag = {
  name: 'MTag',
  inheritAttrs: false,
  props: {
    closable: Boolean,
    confirmable: Boolean,
    rounded: Boolean,
    variant: String,
    okText: String,
    cancelText: String,
  },
  emits: ['close'],
  setup(props, { slots, attrs }) {
    return () =>
      h('div', { ...attrs, class: ['tag', attrs.class] }, [
        slots['confirm-title']?.(),
        slots.default?.(),
      ])
  },
}

const stubs = {
  MTag,
  MTooltip: slotStub('MTooltip', 'tip'),
  FlotoForm: {
    name: 'FlotoForm',
    emits: ['submit'],
    setup(_, { slots }) {
      return () => h('form', { class: 'form' }, [slots.default?.(), slots.submit?.()])
    },
  },
  MFormItem: slotStub('MFormItem', 'form-item', {
    props: { error: String, validateStatus: String },
  }),
  MAutoComplete: {
    name: 'MAutoComplete',
    props: { value: null, options: null, loading: Boolean, placeholder: String, backfill: Boolean },
    emits: ['pressEnter', 'change', 'select', 'search', 'blur'],
    setup(_, { slots }) {
      return () => h('div', { class: 'auto' }, [slots.options?.()])
    },
  },
  MSelectOption: slotStub('MSelectOption', 'opt', { props: { value: null } }),
  FlotoRequesterEmail: {
    name: 'FlotoRequesterEmail',
    props: { modelValue: null, isEmail: Boolean, showHint: Boolean, advancedSearchable: Boolean },
    emits: ['pressEnter', 'blur', 'update:modelValue'],
    template: '<div class="email-input" />',
  },
  MButton: slotStub('MButton', 'btn', { props: { variant: String, type: String } }),
  MIcon: { name: 'MIcon', props: { name: String }, template: '<i :class="`icon-${name}`" />' },
}

const st = (w) => w.vm.$.setupState

const factory = (props = {}, opts = {}) => mount(TagsPicker, { props, global: { stubs }, ...opts })

beforeEach(() => {
  vi.clearAllMocks()
  apiGet.mockResolvedValue(['alpha', 'beta'])
})

describe('FlotoTagsPicker — showing the tags', () => {
  it('shows one chip per tag', () => {
    expect(factory({ modelValue: ['a', 'b', 'c'] }).findAll('.tag')).toHaveLength(4)
  })

  it('shows only the add button when there are no tags', () => {
    const w = factory()
    expect(w.findAll('.tag')).toHaveLength(1)
    expect(w.find('.add-tag-button').exists()).toBe(true)
  })

  // A long tag would blow out the row width, so it is cut with an ellipsis and
  // the full text moves to the tooltip.
  it('cuts a tag longer than twenty characters', () => {
    const long = 'x'.repeat(30)
    const w = factory({ modelValue: [long] })
    expect(w.findAll('.tag')[0].text()).toContain(`${'x'.repeat(20)}...`)
  })

  it('shows a twenty-character tag in full', () => {
    const w = factory({ modelValue: ['y'.repeat(20)] })
    expect(w.findAll('.tag')[0].text()).toContain('y'.repeat(20))
    expect(w.findAll('.tag')[0].text()).not.toContain('...')
  })

  it('names the removal action for a screen reader', () => {
    const w = factory({ modelValue: ['urgent'] })
    expect(w.findAll('.tag')[0].attributes('aria-label')).toBe('remove_tag:urgent')
  })

  it('falls back to the generic noun for an empty tag', () => {
    const w = factory({ modelValue: [''] })
    expect(w.findAll('.tag')[0].attributes('aria-label')).toBe('remove_tag:tag')
  })

  it('shows a dash when a disabled picker has nothing to show', () => {
    expect(factory({ disabled: true, showEmpty: true }).text()).toContain('---')
  })

  it('shows nothing when the empty state is not wanted', () => {
    expect(factory({ disabled: true }).text()).not.toContain('---')
  })
})

describe('FlotoTagsPicker — whether a tag can be removed', () => {
  const first = (w) => w.findAllComponents(MTag)[0]

  it('lets a tag be closed normally', () => {
    expect(first(factory({ modelValue: ['a'] })).props('closable')).toBe(true)
  })

  it('locks the tags of a disabled picker', () => {
    expect(first(factory({ modelValue: ['a'], disabled: true })).props('closable')).toBe(false)
  })

  // Removing the last one would leave a required field empty.
  it('locks the last tag of a required picker', () => {
    expect(first(factory({ modelValue: ['a'], required: true })).props('closable')).toBe(false)
  })

  it('still allows removal while a required picker has more than one', () => {
    expect(first(factory({ modelValue: ['a', 'b'], required: true })).props('closable')).toBe(true)
  })

  it('takes a locked tag out of the tab order', () => {
    const w = factory({ modelValue: ['a'], disabled: true })
    expect(w.findAll('.tag')[0].attributes('tabindex')).toBe('-1')
  })

  it('keeps a removable tag in the tab order', () => {
    const w = factory({ modelValue: ['a'] })
    expect(w.findAll('.tag')[0].attributes('tabindex')).toBe('0')
  })

  it('marks a removable tag for the focus outline', () => {
    expect(
      factory({ modelValue: ['a'] })
        .find('.removable-tag')
        .exists()
    ).toBe(true)
  })

  it('asks before removing when the caller wants a confirmation', () => {
    expect(
      first(factory({ modelValue: ['a'], confirmBeforeRemove: true })).props('confirmable')
    ).toBe(true)
  })

  it('names what is being removed in the confirmation', () => {
    const w = factory({ modelValue: ['a'], confirmBeforeRemove: true, title: 'Recipient' })
    expect(w.text()).toContain('confirm_remove_item:Recipient')
  })

  it('falls back to the generic noun in the confirmation', () => {
    const w = factory({ modelValue: ['a'], confirmBeforeRemove: true })
    expect(w.text()).toContain('confirm_remove_item:tag')
  })

  it('uses the default confirmation button labels', () => {
    expect(first(factory({ modelValue: ['a'] })).props('okText')).toBe('yes')
    expect(first(factory({ modelValue: ['a'] })).props('cancelText')).toBe('cancel')
  })

  it('uses the labels the caller supplied', () => {
    const w = factory({ modelValue: ['a'], okText: 'Remove', cancelText: 'Keep' })
    expect(first(w).props('okText')).toBe('Remove')
    expect(first(w).props('cancelText')).toBe('Keep')
  })

  it('drops the tag the user closed', async () => {
    const w = factory({ modelValue: ['a', 'b'] })
    await first(w).vm.$emit('close')
    await nextTick()
    expect(w.emitted('update:modelValue')[0]).toEqual([['b']])
    expect(w.emitted('change')[0]).toEqual([['b']])
    expect(w.emitted('blur')).toHaveLength(1)
  })

  it('drops the tag the user pressed enter on', async () => {
    const w = factory({ modelValue: ['a', 'b'] })
    await w.findAll('.tag')[1].trigger('keydown.enter')
    await nextTick()
    expect(w.emitted('update:modelValue')[0]).toEqual([['a']])
  })

  it('drops nothing for an index past the end', async () => {
    const w = factory({ modelValue: ['a'] })
    st(w).handleTagRemove(5)
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('FlotoTagsPicker — the chip shape per type', () => {
  const first = (w) => w.findAllComponents(MTag)[0]

  it('rounds an email chip', () => {
    expect(first(factory({ modelValue: ['a'], type: 'email' })).props('rounded')).toBe(true)
  })

  it('rounds an sms chip', () => {
    expect(first(factory({ modelValue: ['a'], type: 'sms' })).props('rounded')).toBe(true)
  })

  it('leaves a tag chip square unless asked otherwise', () => {
    expect(first(factory({ modelValue: ['a'] })).props('rounded')).toBe(false)
  })

  it('rounds a tag chip when the caller asks', () => {
    expect(first(factory({ modelValue: ['a'], rounded: true })).props('rounded')).toBe(true)
  })

  it('spaces email chips below', () => {
    expect(
      factory({ modelValue: ['a'], type: 'email' })
        .findAll('.tag')[0]
        .classes()
    ).toContain('!mb-1')
  })

  it('spaces chips vertically when asked', () => {
    expect(
      factory({ modelValue: ['a'], useYMargin: true })
        .findAll('.tag')[0]
        .classes()
    ).toContain('!my-1')
  })

  it('carries the caller-chosen variant', () => {
    expect(first(factory({ modelValue: ['a'], variant: 'primary' })).props('variant')).toBe(
      'primary'
    )
  })
})

describe('FlotoTagsPicker — the add button', () => {
  it('is offered while the picker is editable', () => {
    expect(factory().find('.add-tag-button').exists()).toBe(true)
  })

  it('is withheld from a disabled picker', () => {
    expect(factory({ disabled: true }).find('.add-tag-button').exists()).toBe(false)
  })

  it('is still shown for a disabled preview', () => {
    expect(factory({ disabled: true, preview: true }).find('.add-tag-button').exists()).toBe(true)
  })

  it('disappears once the form is open', async () => {
    const w = factory()
    await w.find('.add-tag-button').trigger('click')
    expect(w.find('.add-tag-button').exists()).toBe(false)
  })

  it('opens the form on click', async () => {
    const w = factory()
    await w.find('.add-tag-button').trigger('click')
    expect(w.find('.form').exists()).toBe(true)
  })

  it('does not open the form on a disabled picker', () => {
    const w = factory({ disabled: true, preview: true })
    st(w).handleAddTagMode()
    expect(st(w).isAddMode).toBe(false)
  })

  it('opens the form on space', async () => {
    const w = factory()
    await w.find('.add-tag-button').trigger('keydown', { key: ' ' })
    expect(st(w).isAddMode).toBe(true)
  })

  it('ignores any other key', async () => {
    const w = factory()
    await w.find('.add-tag-button').trigger('keydown', { key: 'a' })
    expect(st(w).isAddMode).toBe(false)
  })

  it('names the type in its tooltip', () => {
    expect(factory({ type: 'email' }).text()).toContain('add_title:email_plural')
  })

  it('names a caller-supplied title in its tooltip', () => {
    expect(factory({ title: 'Recipient' }).text()).toContain('add_title:Recipient')
  })

  it('gives the caller a place for their own add control', () => {
    const w = factory({}, { slots: { 'external-add-btn mx-1': '<b class="own-add" />' } })
    expect(w.find('.own-add').exists()).toBe(true)
  })

  it('hides the caller add control once the form is open', () => {
    const w = factory(
      { alwaysTextMode: true },
      { slots: { 'external-add-btn mx-1': '<b class="own-add" />' } }
    )
    expect(w.find('.own-add').exists()).toBe(false)
  })
})

describe('FlotoTagsPicker — the add form', () => {
  it('stays shut until asked for', () => {
    expect(factory().find('.form').exists()).toBe(false)
  })

  it('is open from the start in always-text mode', () => {
    expect(factory({ alwaysTextMode: true }).find('.form').exists()).toBe(true)
  })

  it('offers an autocomplete for tags', () => {
    const w = factory({ alwaysTextMode: true })
    expect(w.find('.auto').exists()).toBe(true)
    expect(w.find('.email-input').exists()).toBe(false)
  })

  it('offers a requester lookup for emails', () => {
    const w = factory({ alwaysTextMode: true, type: 'email' })
    expect(w.find('.email-input').exists()).toBe(true)
    expect(w.find('.auto').exists()).toBe(false)
  })

  it('does not let the email field open its own directory browser', () => {
    const w = factory({ alwaysTextMode: true, type: 'email' })
    expect(w.findComponent({ name: 'FlotoRequesterEmail' }).props('advancedSearchable')).toBe(false)
  })

  it('forwards the caller attributes to the email field', () => {
    const w = mount(TagsPicker, {
      props: { alwaysTextMode: true, type: 'email' },
      attrs: { class: 'outer', 'data-x': '1' },
      global: { stubs },
    })
    expect(st(w).filteredAttrs.class).toBeUndefined()
    expect(st(w).filteredAttrs['data-x']).toBe('1')
  })

  it('labels the autocomplete with the caller placeholder', () => {
    const w = factory({ alwaysTextMode: true, placeholder: 'Type a tag' })
    expect(w.findComponent({ name: 'MAutoComplete' }).props('placeholder')).toBe('Type a tag')
  })

  it('falls back to the title then to the type name', () => {
    expect(
      factory({ alwaysTextMode: true, title: 'Label' })
        .findComponent({ name: 'MAutoComplete' })
        .props('placeholder')
    ).toBe('Label')
    expect(
      factory({ alwaysTextMode: true, type: 'sms' })
        .findComponent({ name: 'MAutoComplete' })
        .props('placeholder')
    ).toBe('contact_no')
  })

  it('offers each suggestion as an option row', async () => {
    const w = factory({ alwaysTextMode: true })
    st(w).tagOptions = ['alpha', 'beta']
    await nextTick()
    expect(w.findAll('.opt')).toHaveLength(2)
    expect(w.findComponent({ name: 'MAutoComplete' }).props('options')).toEqual([
      { value: 'alpha', label: 'alpha' },
      { value: 'beta', label: 'beta' },
    ])
  })

  it('closes on cancel', async () => {
    const w = factory()
    await w.find('.add-tag-button').trigger('click')
    const cancel = w.findAll('.btn').at(-1)
    await cancel.trigger('click')
    expect(w.find('.form').exists()).toBe(false)
  })

  it('offers no cancel in always-text mode', () => {
    expect(factory({ alwaysTextMode: true }).findAll('.btn')).toHaveLength(1)
  })

  it('clears the pending value when the form is closed', async () => {
    const w = factory()
    st(w).isAddMode = true
    await nextTick()
    st(w).tagValue = 'draft'
    st(w).isAddMode = false
    await nextTick()
    expect(st(w).tagValue).toBeUndefined()
  })

  it('adds the tag when the form is submitted', async () => {
    const w = factory({ alwaysTextMode: true })
    st(w).tagValue = 'new-tag'
    await w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await flushPromises()
    expect(w.emitted('update:modelValue')[0]).toEqual([['new-tag']])
  })
})

describe('FlotoTagsPicker — adding a tag', () => {
  const open = async (props = {}) => {
    const w = factory({ alwaysTextMode: true, ...props })
    await nextTick()
    return w
  }

  it('appends to what is already there', async () => {
    const w = await open({ modelValue: ['a'] })
    st(w).tagValue = 'b'
    await st(w).handleAddTag()
    expect(w.emitted('update:modelValue')[0]).toEqual([['a', 'b']])
    expect(w.emitted('blur')).toHaveLength(1)
  })

  it('adds nothing when the field is empty', async () => {
    const w = await open()
    await st(w).handleAddTag()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('adds nothing when the field does not validate', async () => {
    const w = await open()
    st(w).tagValue = 'bad'
    st(w).tagTextField.validate.mockResolvedValue({ valid: false })
    await st(w).handleAddTag()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('complains instead of adding a tag that is already there', async () => {
    const w = await open({ modelValue: ['dup'] })
    st(w).tagValue = 'dup'
    await st(w).handleAddTag()
    expect(st(w).tagTextField.setErrors).toHaveBeenCalledWith(['same_value_exists:tag'])
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('names the caller title in the duplicate complaint', async () => {
    const w = await open({ modelValue: ['dup'], title: 'Recipient' })
    st(w).tagValue = 'dup'
    await st(w).handleAddTag()
    expect(st(w).tagTextField.setErrors).toHaveBeenCalledWith(['same_value_exists:Recipient'])
  })

  // The form stays open for the next entry, so the box has to be emptied.
  it('empties the box for the next entry in always-text mode', async () => {
    const w = await open()
    st(w).tagValue = 'x'
    await st(w).handleAddTag()
    await nextTick()
    expect(st(w).tagValue).toBeUndefined()
    expect(st(w).isAddMode).toBe(true)
  })

  it('remounts the field so stale validation state does not linger', async () => {
    const w = await open()
    const before = st(w).renderKeyWhenAlwaysTextMode
    st(w).tagValue = 'x'
    await st(w).handleAddTag()
    await nextTick()
    expect(st(w).renderKeyWhenAlwaysTextMode).toBe(before + 1)
  })

  it('closes the form after a one-off add', async () => {
    const w = factory()
    st(w).isAddMode = true
    await nextTick()
    st(w).tagValue = 'x'
    await st(w).handleAddTag()
    expect(st(w).isAddMode).toBe(false)
  })

  it('adds without a mounted field to validate against', async () => {
    const w = factory()
    st(w).tagValue = 'x'
    await st(w).handleAddTag()
    expect(w.emitted('update:modelValue')[0]).toEqual([['x']])
  })
})

describe('FlotoTagsPicker — the autocomplete', () => {
  const open = async (props = {}) => {
    const w = factory({ alwaysTextMode: true, ...props })
    await nextTick()
    return w
  }
  const auto = (w) => w.findComponent({ name: 'MAutoComplete' })

  it('looks up suggestions as the user types', async () => {
    const w = await open()
    await auto(w).vm.$emit('search', 'al')
    await flushPromises()
    expect(apiGet).toHaveBeenCalledWith('/public/searchTags?tag=al')
    expect(st(w).tagOptions).toEqual(['alpha', 'beta'])
  })

  it('looks up suggestions under /cportal once a requester is logged in on the portal', async () => {
    Object.assign(auth, { loggedIn: true, portal: true })
    const w = await open()
    await auto(w).vm.$emit('search', 'al')
    Object.assign(auth, { loggedIn: false, portal: true })
    expect(apiGet).toHaveBeenCalledWith('/cportal/searchTags?tag=al')
  })

  it('keeps /public for a logged-in technician', async () => {
    Object.assign(auth, { loggedIn: true, portal: false })
    const w = await open()
    await auto(w).vm.$emit('search', 'al')
    Object.assign(auth, { loggedIn: false, portal: true })
    expect(apiGet).toHaveBeenCalledWith('/public/searchTags?tag=al')
  })

  it('escapes the term so a slash cannot break the url', async () => {
    const w = await open()
    await auto(w).vm.$emit('search', 'a/b c')
    expect(apiGet).toHaveBeenCalledWith('/public/searchTags?tag=a%2Fb%20c')
  })

  it('shows a spinner while the lookup is in flight', async () => {
    let settle
    apiGet.mockReturnValue(new Promise((r) => (settle = r)))
    const w = await open()
    await auto(w).vm.$emit('search', 'al')
    await nextTick()
    expect(auto(w).props('loading')).toBe(true)
    settle([])
    await flushPromises()
    expect(auto(w).props('loading')).toBe(false)
  })

  it('offers nothing when the lookup does not return a list', async () => {
    apiGet.mockResolvedValue({ oops: true })
    const w = await open()
    await auto(w).vm.$emit('search', 'al')
    await flushPromises()
    expect(st(w).tagOptions).toEqual([])
  })

  it('does not look anything up for an email picker', async () => {
    const w = await open({ type: 'email' })
    st(w).handleAutocompleteSearch('al')
    expect(apiGet).not.toHaveBeenCalled()
  })

  it('does not look anything up when the caller turned it off', async () => {
    const w = await open({ autoCompleteSearch: false })
    await auto(w).vm.$emit('search', 'al')
    expect(apiGet).not.toHaveBeenCalled()
  })

  it('adds the suggestion the user picked', async () => {
    const w = await open()
    await auto(w).vm.$emit('select', 'alpha')
    await flushPromises()
    expect(w.emitted('update:modelValue')[0]).toEqual([['alpha']])
  })

  it('records what the user typed', async () => {
    const w = await open()
    await auto(w).vm.$emit('change', 'typed')
    expect(st(w).tagValue).toBe('typed')
  })

  it('revalidates on change once the field has been validated before', async () => {
    const w = await open()
    const validate = vi.fn()
    st(w).onAutocompleteChange('x', { validated: true }, validate)
    expect(validate).toHaveBeenCalled()
  })

  it('does not revalidate a field the user has not finished with', async () => {
    const w = await open()
    const validate = vi.fn()
    st(w).onAutocompleteChange('x', { validated: false }, validate)
    expect(validate).not.toHaveBeenCalled()
  })

  it('survives a change with no validation state at all', async () => {
    const w = await open()
    expect(() => st(w).onAutocompleteChange('x', undefined, undefined)).not.toThrow()
    expect(st(w).tagValue).toBe('x')
  })

  it('validates on blur', async () => {
    const w = await open()
    const handleBlur = vi.fn()
    const validate = vi.fn()
    st(w).onAutocompleteBlur(handleBlur, validate)
    expect(handleBlur).toHaveBeenCalled()
    expect(validate).toHaveBeenCalled()
  })

  it('survives a blur with no handlers', async () => {
    const w = await open()
    expect(() => st(w).onAutocompleteBlur(undefined, undefined)).not.toThrow()
  })

  it('validates the email field on blur', async () => {
    const w = await open({ type: 'email' })
    const handleBlur = vi.fn()
    const validate = vi.fn().mockResolvedValue({})
    await st(w).onEmailBlur(handleBlur, validate)
    expect(handleBlur).toHaveBeenCalled()
    expect(validate).toHaveBeenCalled()
  })

  it('survives an email blur with no handlers', async () => {
    const w = await open({ type: 'email' })
    await expect(st(w).onEmailBlur(undefined, undefined)).resolves.toBeUndefined()
  })
})

describe('FlotoTagsPicker — pressing enter in the box', () => {
  const open = async (props = {}) => {
    const w = factory({ alwaysTextMode: true, ...props })
    await nextTick()
    return w
  }

  it('adds what is in the box', async () => {
    const w = await open()
    st(w).tagValue = 'typed'
    await st(w).handleEnter({ target: { value: 'typed' } })
    await flushPromises()
    expect(w.emitted('update:modelValue')[0]).toEqual([['typed']])
  })

  // Arrow-key navigation backfills the highlighted option into the DOM input
  // without emitting @change, so the live value has to win over the stale one.
  it('adds the option the user arrowed onto, not what they typed', async () => {
    const w = await open()
    st(w).tagValue = 'al'
    await st(w).handleEnter({ target: { value: 'alpha' } })
    await flushPromises()
    expect(w.emitted('update:modelValue')[0]).toEqual([['alpha']])
  })

  it('keeps the typed value when the box is empty', async () => {
    const w = await open()
    st(w).tagValue = 'typed'
    await st(w).handleEnter({ target: { value: '' } })
    await flushPromises()
    expect(w.emitted('update:modelValue')[0]).toEqual([['typed']])
  })

  it('ignores the live value for an email picker', async () => {
    const w = await open({ type: 'email' })
    st(w).tagValue = 'a@b.com'
    await st(w).handleEnter({ target: { value: 'other@b.com' } })
    await flushPromises()
    expect(w.emitted('update:modelValue')[0]).toEqual([['a@b.com']])
  })

  it('keeps the enter from reaching an enclosing form', async () => {
    const w = await open()
    const stopPropagation = vi.fn()
    await st(w).handleEnter({ stopPropagation, target: { value: 'x' } })
    expect(stopPropagation).toHaveBeenCalled()
  })

  it('survives an enter with no event at all', async () => {
    const w = await open()
    st(w).tagValue = 'x'
    expect(() => st(w).handleEnter()).not.toThrow()
  })
})

describe('FlotoTagsPicker — the broadcast focus catcher', () => {
  it('is absent unless the caller asks for it', () => {
    expect(factory().find('input').exists()).toBe(false)
  })

  it('is present when the caller asks for it', () => {
    expect(factory({ focusEventBrodcast: true }).find('input').exists()).toBe(true)
  })

  it('opens the form when enter reaches it', async () => {
    const w = factory({ focusEventBrodcast: true })
    await w.find('input').trigger('keyup', { key: 'Enter' })
    expect(st(w).isAddMode).toBe(true)
  })

  it('ignores any other key', async () => {
    const w = factory({ focusEventBrodcast: true })
    await w.find('input').trigger('keyup', { key: 'a' })
    expect(st(w).isAddMode).toBe(false)
  })
})

describe('FlotoTagsPicker — the rules it validates against', () => {
  it('requires a value in one-off mode', () => {
    expect(st(factory()).validationRules.required).toBe(true)
  })

  it('does not require one in always-text mode, where blank means done', () => {
    expect(st(factory({ alwaysTextMode: true })).validationRules.required).toBe(false)
  })

  it('checks a contact number', () => {
    expect(st(factory({ type: 'contact_number' })).validationRules.contact_number).toBe(true)
  })

  it('lets the caller override a built-in rule', () => {
    const w = factory({ type: 'tag', rules: { max: 10 } })
    expect(st(w).validationRules.max).toBe(10)
  })
})

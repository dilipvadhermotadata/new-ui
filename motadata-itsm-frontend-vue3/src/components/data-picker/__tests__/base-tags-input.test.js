import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: vi.fn((key, named) => (key === 'add_value' ? `${key}|${named.value}` : key)),
    tc: vi.fn((key) => key),
  })),
}))

const mockApiGet = vi.fn().mockResolvedValue(['existing-tag-1', 'existing-tag-2'])
vi.mock('@api', () => ({ default: { get: (...args) => mockApiGet(...args) } }))
vi.mock('@/api', () => ({ default: { get: (...args) => mockApiGet(...args) } }))

vi.mock('lodash/throttle', () => ({ default: (fn) => fn }))
const auth = vi.hoisted(() => ({ loggedIn: false, portal: true }))
vi.mock('@utils/auth', () => ({
  isLoggedIn: () => auth.loggedIn,
  isPortalLogin: () => auth.portal,
}))

// Registers the real vee-validate rules (max, email, ...) — without this every
// rule is unknown and validation fails open/closed for the wrong reason.
import '@/validations'
import TagsInput from '../_base-tags-input.vue'
// Deliberate direct import: the "against the real FlotoFormItem" suite opts OUT of the
// global stub to prove the stub contract hasn't drifted from _base-form-item.vue.
// nosemgrep: semgrep.no-import-floto-components
import FlotoFormItem from '../../_base-form-item.vue'

// Stands in for the real FlotoFormItem: exposes the same validate()/addError()
// contract (_base-form-item.vue) so the component's use of it is observable.
const fieldValidate = vi.fn(() => Promise.resolve({ valid: true }))
const fieldAddError = vi.fn()
const FlotoFormItemStub = {
  name: 'FlotoFormItem',
  template: '<div class="stub-FlotoFormItem"><slot /></div>',
  props: ['modelValue', 'rules', 'validationLabel', 'mode', 'labelCol', 'wrapperCol'],
  methods: {
    validate: (...a) => fieldValidate(...a),
    addError: (...a) => fieldAddError(...a),
  },
}

describe('FlotoTagsInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fieldValidate.mockResolvedValue({ valid: true })
    setActivePinia(createPinia())
  })

  const factory = (props = {}, { stubs = {}, ...options } = {}) =>
    mount(TagsInput, {
      props,
      ...options,
      global: {
        stubs: {
          FlotoFormItem: FlotoFormItemStub,
          FlotoRequesterEmail: {
            name: 'FlotoRequesterEmail',
            template: '<div class="stub-FlotoRequesterEmail" />',
            props: ['modelValue', 'isEmail', 'showHint', 'size', 'advancedSearchable'],
            emits: ['update:modelValue', 'blur'],
          },
          MAutoComplete: {
            name: 'MAutoComplete',
            template: '<div class="stub-MAutoComplete" />',
            props: ['value', 'options', 'loading', 'placeholder', 'bordered'],
            emits: ['update:value', 'pressEnter', 'select', 'search', 'blur'],
          },
          MTag: { name: 'MTag', template: '<div class="stub-MTag"><slot /></div>' },
          MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /></div>' },
          ...stubs,
        },
      },
    })

  const ac = (wrapper) => wrapper.findComponent({ name: 'MAutoComplete' })

  // Mirrors a real type-then-Enter: v-model:value syncs tagValue, then pressEnter fires.
  const enterWith = async (wrapper, text) => {
    ac(wrapper).vm.$emit('update:value', text)
    await flushPromises()
    ac(wrapper).vm.$emit('pressEnter', { target: { value: text } })
    await flushPromises()
  }

  it('uses FlotoFormItem, not a raw VField', () => {
    const wrapper = factory({ modelValue: [] })
    expect(wrapper.findComponent({ name: 'FlotoFormItem' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'VField' }).exists()).toBe(false)
  })

  // A FlotoForm would render a submit button into the tag box — the whole point of
  // this UX is that the container IS the input, with no inner chrome.
  it('renders no FlotoForm and so no submit button', () => {
    const wrapper = factory({ modelValue: [] })
    expect(wrapper.findComponent({ name: 'FlotoForm' }).exists()).toBe(false)
    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.text().toLowerCase()).not.toContain('submit')
  })

  // The chrome-stripping CSS is written as `__control :deep(...)` because FlotoFormItem's
  // root (a vee-validate Field fragment) never receives the scoped data-v id — rules
  // hung off __field match nothing. That only holds while __field is INSIDE __control.
  it('keeps the field inside the control container', () => {
    const wrapper = factory({ modelValue: ['alpha'] })
    const field = wrapper.find('.floto-tags-input__control .floto-tags-input__field')
    expect(field.exists()).toBe(true)
  })

  it('placeholders the field as an add affordance, not the "Value" title', () => {
    const wrapper = factory({ modelValue: [], title: 'Value' })
    expect(ac(wrapper).props('placeholder')).toBe('add_value|tag...')
  })

  // Parity with the base: type="email" gets the requester picker, not the autocomplete.
  it('swaps in FlotoRequesterEmail for type="email", like the base', () => {
    const email = factory({ type: 'email' })
    expect(email.findComponent({ name: 'FlotoRequesterEmail' }).exists()).toBe(true)
    expect(email.findComponent({ name: 'MAutoComplete' }).exists()).toBe(false)

    const tag = factory({ type: 'tag' })
    expect(tag.findComponent({ name: 'FlotoRequesterEmail' }).exists()).toBe(false)
    expect(tag.findComponent({ name: 'MAutoComplete' }).exists()).toBe(true)
  })

  // Without it the picker's root shrinks to the input's intrinsic ~20ch inside the flex row.
  it('stretches the email picker across the add field', () => {
    const email = factory({ type: 'email' }).findComponent({ name: 'FlotoRequesterEmail' })
    expect(email.classes()).toContain('w-full')
  })

  // v-bind="undefined" no-ops silently, so assert the forwarding actually lands —
  // a missing filteredAttrs would otherwise pass lint and every other test here.
  it('forwards attrs (minus class) to the email picker', () => {
    const wrapper = mount(TagsInput, {
      props: { type: 'email' },
      attrs: { class: 'should-not-leak', 'data-probe': 'yes' },
      global: {
        stubs: {
          FlotoFormItem: FlotoFormItemStub,
          FlotoRequesterEmail: {
            name: 'FlotoRequesterEmail',
            template: '<div class="stub-FlotoRequesterEmail" />',
          },
          MTag: { name: 'MTag', template: '<div><slot /></div>' },
          MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /></div>' },
        },
      },
    })
    const email = wrapper.findComponent({ name: 'FlotoRequesterEmail' })
    expect(email.attributes('data-probe')).toBe('yes')
    expect(email.classes()).not.toContain('should-not-leak')
  })

  it('binds v-model on both the FlotoFormItem and the child control', async () => {
    const wrapper = factory({ modelValue: [] })
    ac(wrapper).vm.$emit('update:value', 'typed')
    await flushPromises()

    // v-model on the child updated tagValue, which must flow into FlotoFormItem so
    // vee-validate sees the value (CLAUDE.md: v-model on BOTH or validation breaks).
    expect(wrapper.findComponent({ name: 'FlotoFormItem' }).props('modelValue')).toBe('typed')
    expect(ac(wrapper).props('value')).toBe('typed')
  })

  it('adds a tag on Enter and emits update:modelValue + change', async () => {
    const wrapper = factory({ modelValue: ['alpha'] })
    await enterWith(wrapper, 'beta')

    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['alpha', 'beta'])
    expect(wrapper.emitted('change')[0][0]).toEqual(['alpha', 'beta'])
  })

  it('trims the typed value before adding', async () => {
    const wrapper = factory({ modelValue: [] })
    await enterWith(wrapper, '  spaced  ')

    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['spaced'])
  })

  it('rejects a duplicate via FlotoFormItem.addError, like the base', async () => {
    const wrapper = factory({ modelValue: ['alpha'] })
    await enterWith(wrapper, 'alpha')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(fieldAddError).toHaveBeenCalledWith('same_value_exists')
  })

  it('does not add when validation fails', async () => {
    fieldValidate.mockResolvedValue({ valid: false })
    const wrapper = factory({ modelValue: [] })
    await enterWith(wrapper, 'too-long')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('ignores an empty/whitespace-only Enter without validating', async () => {
    const wrapper = factory({ modelValue: [] })
    await enterWith(wrapper, '   ')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(fieldValidate).not.toHaveBeenCalled()
  })

  // The `error` event is what the workflow pill consumers (condition-input /
  // update-action-input) render BELOW the box — the picker's inner explain is clipped
  // inside the pill, so this event is the only way the message escapes. These assert the
  // emit contract those consumers depend on.
  const lastError = (wrapper) => {
    const events = wrapper.emitted('error')
    return events ? events[events.length - 1][0] : undefined
  }

  it('emits `error` with the duplicate message on a duplicate', async () => {
    const wrapper = factory({ modelValue: ['alpha'] })
    await enterWith(wrapper, 'alpha')

    expect(lastError(wrapper)).toBe('same_value_exists')
  })

  it('emits `error` with the validation message when validation fails', async () => {
    fieldValidate.mockResolvedValue({ valid: false, errors: ['too_long'] })
    const wrapper = factory({ modelValue: [] })
    await enterWith(wrapper, 'way-too-long')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(lastError(wrapper)).toBe('too_long')
  })

  it('rejects an excludedValues entry case-insensitively, with excludedMessage', async () => {
    const wrapper = factory({
      modelValue: [],
      excludedValues: [' Taken.com'],
      excludedMessage: 'in_other_list',
    })
    await enterWith(wrapper, 'taken.COM')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(fieldAddError).toHaveBeenCalledWith('in_other_list')
    expect(lastError(wrapper)).toBe('in_other_list')
  })

  it('adds a value that is not in excludedValues', async () => {
    const wrapper = factory({ modelValue: [], excludedValues: ['taken.com'] })
    await enterWith(wrapper, 'free.com')

    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['free.com'])
  })

  // The email picker receives both the pressEnter and keydown listeners, so one keypress
  // can call handleEnter twice; the second call must not add (or reject) a second time.
  it('adds once when a single Enter reaches the handler twice', async () => {
    const wrapper = factory({ modelValue: [] })
    ac(wrapper).vm.$emit('update:value', 'alpha')
    await flushPromises()
    ac(wrapper).vm.$emit('pressEnter', { target: { value: 'alpha' } })
    ac(wrapper).vm.$emit('pressEnter', { target: { value: 'alpha' } })
    await flushPromises()

    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    expect(fieldAddError).not.toHaveBeenCalled()
  })

  // The add field remounts to clear its text; without refocusing, the next value typed
  // straight after Enter goes nowhere.
  it('puts focus back in the add field after adding', async () => {
    const wrapper = factory(
      { modelValue: [] },
      {
        attachTo: document.body,
        stubs: {
          MAutoComplete: {
            name: 'MAutoComplete',
            template: '<input class="stub-MAutoComplete" />',
            emits: ['update:value', 'pressEnter', 'select', 'search', 'blur'],
          },
        },
      }
    )
    await enterWith(wrapper, 'alpha')

    expect(document.activeElement).toBe(wrapper.find('input').element)
    wrapper.unmount()
  })

  it('clears the error (emits `error` "") on a successful add', async () => {
    const wrapper = factory({ modelValue: ['alpha'] })
    await enterWith(wrapper, 'beta')

    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['alpha', 'beta'])
    expect(lastError(wrapper)).toBe('')
  })

  it('clears the error (emits `error` "") as soon as the field value changes', async () => {
    const wrapper = factory({ modelValue: ['alpha'] })
    ac(wrapper).vm.$emit('update:value', 'typing-again')
    await flushPromises()

    expect(lastError(wrapper)).toBe('')
  })

  // A consumer-passed `required` means "at least one tag" (bulk "Add tags" gates Apply on
  // it), so it applies only while the collection is empty.
  it('passes a consumer-supplied required rule to the field while there are no tags', () => {
    const wrapper = factory({ modelValue: [], rules: { required: true } })
    const rules = wrapper.findComponent({ name: 'FlotoFormItem' }).props('rules')

    expect(rules).toMatchObject({ required: true, max: 50 })
  })

  it('drops required once a tag exists — an empty add field is legitimate then', () => {
    const wrapper = factory({ modelValue: ['alpha'], rules: { required: true } })
    const rules = wrapper.findComponent({ name: 'FlotoFormItem' }).props('rules')

    expect(rules.required).toBeUndefined()
    expect(rules.max).toBe(50)
  })

  it('exposes validate(), which fails an empty collection and surfaces the message', async () => {
    const wrapper = factory({ modelValue: [], rules: { required: true } })
    const result = await wrapper.vm.validate()

    expect(result).toEqual({ valid: false, message: 'veevalidaion_messages.required' })
    expect(lastError(wrapper)).toBe('veevalidaion_messages.required')
    // Same two channels a rule failure uses, so the box turns red as well.
    expect(fieldAddError).toHaveBeenCalledWith('veevalidaion_messages.required')
  })

  // The regression this split exists for: the field's own `required` is satisfied by typed
  // text, so validate() has to judge the COLLECTION or a consumer's Apply silently no-ops.
  it('validate() still fails when the field holds text that was never committed', async () => {
    fieldValidate.mockResolvedValue({ valid: true })
    const wrapper = factory({ modelValue: [], rules: { required: true } })
    ac(wrapper).vm.$emit('update:value', 'beta')
    await flushPromises()
    const result = await wrapper.vm.validate()

    expect(result.valid).toBe(false)
    expect(lastError(wrapper)).toBe('veevalidaion_messages.required')
  })

  // No field to validate (disabled picker) must not read as "valid" — the consumer would
  // block its submit with nothing on screen.
  it('validate() reports the empty collection even when the add field never mounted', async () => {
    const wrapper = factory({ modelValue: [], rules: { required: true }, disabled: true })
    expect(wrapper.findComponent({ name: 'FlotoFormItem' }).exists()).toBe(false)
    const result = await wrapper.vm.validate()

    expect(result.valid).toBe(false)
    expect(lastError(wrapper)).toBe('veevalidaion_messages.required')
  })

  it('validate() passes to the field rules once a tag exists', async () => {
    fieldValidate.mockResolvedValue({ valid: true })
    const wrapper = factory({ modelValue: ['alpha'], rules: { required: true } })
    const result = await wrapper.vm.validate()

    expect(result.valid).toBe(true)
    expect(fieldValidate).toHaveBeenCalled()
  })

  it('blur with invalid text validates inwardly but leaves the message to Enter', async () => {
    fieldValidate.mockResolvedValue({ valid: false, errors: ['too_long'] })
    const wrapper = factory({ modelValue: [] })
    ac(wrapper).vm.$emit('update:value', 'way-too-long')
    await flushPromises()
    ac(wrapper).vm.$emit('blur')
    await flushPromises()

    expect(fieldValidate).toHaveBeenCalled()
    expect(lastError(wrapper)).toBe('')
  })

  // Focus passing through an empty required field must not push "…is required" under the
  // consumer's box (the workflow pill renders it there); the red border alone is enough.
  it('blur on an empty field validates inwardly without emitting a message', async () => {
    fieldValidate.mockResolvedValue({ valid: false, errors: ['tag_field_is_required'] })
    const wrapper = factory({ modelValue: [], rules: { required: true } })
    ac(wrapper).vm.$emit('blur')
    await flushPromises()

    expect(fieldValidate).toHaveBeenCalled()
    expect(wrapper.emitted('error')).toBeUndefined()
  })

  it('adds the highlighted option on select', async () => {
    const wrapper = factory({ modelValue: [] })
    ac(wrapper).vm.$emit('select', 'existing-tag-1')
    await flushPromises()

    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['existing-tag-1'])
  })

  // The field binds @keydown.capture, which compiles to an onKeydownCapture listener on
  // the control's root element — a component $emit('keydown') would never reach it. So
  // dispatch a real DOM event. The target is then the stub div, which has no `.value`,
  // exercising handleBackspace's fallback to tagValue.
  const pressBackspace = (wrapper) => ac(wrapper).trigger('keydown', { key: 'Backspace' })

  it('Backspace on an empty field removes the last tag', async () => {
    const wrapper = factory({ modelValue: ['alpha', 'beta'] })
    await pressBackspace(wrapper)
    await flushPromises()

    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['alpha'])
  })

  it('Backspace with text present does not remove a tag', async () => {
    const wrapper = factory({ modelValue: ['alpha'] })
    ac(wrapper).vm.$emit('update:value', 'typ')
    await flushPromises()
    await pressBackspace(wrapper)
    await flushPromises()

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('ignores non-Backspace keys', async () => {
    const wrapper = factory({ modelValue: ['alpha'] })
    await ac(wrapper).trigger('keydown', { key: 'a' })
    await flushPromises()

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('hits the same searchTags endpoint as the base', async () => {
    const wrapper = factory({ modelValue: [] })
    ac(wrapper).vm.$emit('search', 'a b')
    await flushPromises()

    expect(mockApiGet).toHaveBeenCalledWith('/public/searchTags?tag=a%20b')
  })

  it('searches under /cportal once a requester is logged in on the portal', async () => {
    Object.assign(auth, { loggedIn: true, portal: true })
    const wrapper = factory({ modelValue: [] })
    ac(wrapper).vm.$emit('search', 'a b')
    await flushPromises()
    Object.assign(auth, { loggedIn: false, portal: true })

    expect(mockApiGet).toHaveBeenCalledWith('/cportal/searchTags?tag=a%20b')
  })

  it('does not search when autoCompleteSearch is off, or for a non-tag type', async () => {
    const off = factory({ autoCompleteSearch: false })
    ac(off).vm.$emit('search', 'x')
    const sms = factory({ type: 'sms' })
    ac(sms).vm.$emit('search', 'x')
    await flushPromises()

    expect(mockApiGet).not.toHaveBeenCalled()
  })

  it('hides the add field and shows --- only when disabled with showEmpty', () => {
    const plain = factory({ disabled: true, modelValue: [] })
    expect(plain.findComponent({ name: 'MAutoComplete' }).exists()).toBe(false)
    expect(plain.text()).not.toContain('---')

    const empty = factory({ disabled: true, modelValue: [], showEmpty: true })
    expect(empty.text()).toContain('---')
  })

  it('renders a chip per tag and removes on close', async () => {
    const wrapper = factory({ modelValue: ['alpha', 'beta'] })
    const chips = wrapper.findAllComponents({ name: 'MTag' })
    expect(chips).toHaveLength(2)

    chips[0].vm.$emit('close')
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['beta'])
  })

  // The stubs above assert we CALL the FlotoFormItem contract; these assert the REAL
  // component honours it, so a stub that drifts from _base-form-item.vue can't hide a break.
  describe('against the real FlotoFormItem', () => {
    const realFactory = (props = {}) =>
      mount(TagsInput, {
        props,
        global: {
          components: { FlotoFormItem },
          stubs: {
            // setup.js stubs FlotoFormItem globally; opt out so the real one runs.
            FlotoFormItem: false,
            MFormItem: {
              name: 'MFormItem',
              template: '<div><slot /></div>',
              props: ['error', 'validateStatus', 'label', 'labelCol', 'wrapperCol', 'required'],
            },
            MInput: { name: 'MInput', template: '<input />' },
            MAutoComplete: {
              name: 'MAutoComplete',
              template: '<div class="stub-MAutoComplete" />',
              props: ['value'],
              emits: ['update:value', 'pressEnter', 'select', 'search', 'blur'],
            },
            MTag: { name: 'MTag', template: '<div><slot /></div>' },
            MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /></div>' },
          },
        },
      })

    const realEnter = async (wrapper, text) => {
      ac(wrapper).vm.$emit('update:value', text)
      await flushPromises()
      ac(wrapper).vm.$emit('pressEnter', { target: { value: text } })
      await flushPromises()
    }

    it('exposes the validate()/addError() the component calls', () => {
      const wrapper = realFactory({ modelValue: [] })
      const item = wrapper.findComponent(FlotoFormItem)
      expect(typeof item.vm.validate).toBe('function')
      expect(typeof item.vm.addError).toBe('function')
    })

    it('adds a valid tag end-to-end through real validation', async () => {
      const wrapper = realFactory({ modelValue: [] })
      await realEnter(wrapper, 'realtag')

      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['realtag'])
    })

    it('blocks a tag longer than the max:50 rule', async () => {
      const wrapper = realFactory({ modelValue: [] })
      await realEnter(wrapper, 'x'.repeat(51))

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })
  })
})

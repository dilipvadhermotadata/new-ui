import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref, reactive } from 'vue'
import { useField } from 'vee-validate'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: vi.fn((key) => key),
    tc: vi.fn((key) => key),
  })),
}))

vi.mock('vee-validate', () => ({
  useField: vi.fn(() => ({
    value: { value: '' },
    errorMessage: { value: '' },
    meta: { touched: false, valid: true },
    validate: vi.fn().mockResolvedValue({ valid: true }),
    resetField: vi.fn(),
  })),
}))

import EmailPicker from '../_base-email-picker.vue'

describe('FlotoEmailPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const factory = (props = {}) =>
    shallowMount(EmailPicker, {
      props,
      global: {
        stubs: {
          FlotoRequesterEmail: {
            name: 'FlotoRequesterEmail',
            template: '<div class="stub-FlotoRequesterEmail" />',
            props: ['modelValue', 'isEmail', 'showHint', 'autoFocus', 'size', 'advancedSearchable', 'placeholder'],
            emits: ['update:modelValue', 'pressEnter', 'blur', 'select'],
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoForm', () => {
    const wrapper = factory()
    const form = wrapper.findComponent({ name: 'FlotoForm' })
    expect(form.exists()).toBe(true)
  })

  it('shows "To :" label when ccEmail is false', () => {
    const wrapper = factory({ ccEmail: false })
    expect(wrapper.text()).toContain('To :')
  })

  it('shows "Cc :" label when ccEmail is true', () => {
    const wrapper = factory({ ccEmail: true })
    expect(wrapper.text()).toContain('Cc :')
    expect(wrapper.text()).not.toContain('To :')
  })

  it('renders MTag for each tag in modelValue', () => {
    const wrapper = factory({ modelValue: ['a@b.com', 'c@d.com'] })
    const tags = wrapper.findAllComponents({ name: 'MTag' })
    expect(tags.length).toBe(2)
  })

  it('emits toggle-cc when cc link is clicked', async () => {
    const wrapper = factory({ ccEmail: false })
    const ccLink = wrapper.find('span.text-neutral-light')
    expect(ccLink.exists()).toBe(true)
    await ccLink.trigger('click')
    expect(wrapper.emitted('toggle-cc')).toBeTruthy()
    expect(wrapper.emitted('toggle-cc')[0][0]).toBe(true)
  })

  it('renders FlotoRequesterEmail for input', () => {
    const wrapper = factory()
    const requesterEmail = wrapper.findComponent({ name: 'FlotoRequesterEmail' })
    expect(requesterEmail.exists()).toBe(true)
  })

  it('does not show closable tags when disabled', () => {
    const wrapper = factory({ disabled: true, modelValue: ['a@b.com'] })
    const tags = wrapper.findAllComponents({ name: 'MTag' })
    expect(tags.length).toBe(1)
    expect(tags[0].attributes('closable')).toBe('false')
  })

  // Regression — Request Work tab Reply/Forward. The error must stay while the
  // input is still invalid, and clear only once it is a valid email or empty.
  // Helper: a useField mock whose validate() reflects the current fieldValue.
  const mockEmailField = () => {
    const errorMessage = ref('')
    const fieldValue = ref('')
    const meta = reactive({ touched: false, valid: true })
    const validate = vi.fn(async () => {
      const v = fieldValue.value
      const valid = !v || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)
      meta.valid = valid
      meta.touched = true
      errorMessage.value = valid ? '' : 'Email field must be a valid email'
      return { valid }
    })
    vi.mocked(useField).mockReturnValueOnce({
      value: fieldValue,
      errorMessage,
      meta,
      validate,
      resetField: vi.fn(() => {
        fieldValue.value = ''
        errorMessage.value = ''
        meta.valid = true
        meta.touched = false
      }),
    })
    return { errorMessage, fieldValue, validate }
  }

  it('clears the validation error once the invalid text is removed', async () => {
    const { errorMessage } = mockEmailField()
    const wrapper = factory()
    const requesterEmail = wrapper.findComponent({ name: 'FlotoRequesterEmail' })

    // Type invalid text and commit (Enter) → validateAndAddTag raises the error.
    requesterEmail.vm.$emit('update:modelValue', 'xyz')
    requesterEmail.vm.$emit('pressEnter')
    await flushPromises()
    expect(errorMessage.value).toBe('Email field must be a valid email')

    // Remove the invalid text → live re-validation clears the error (empty = valid).
    requesterEmail.vm.$emit('update:modelValue', '')
    await flushPromises()
    expect(errorMessage.value).toBe('')
  })

  it('clears the validation error once the input becomes a valid email', async () => {
    const { errorMessage } = mockEmailField()
    const wrapper = factory()
    const requesterEmail = wrapper.findComponent({ name: 'FlotoRequesterEmail' })

    requesterEmail.vm.$emit('update:modelValue', 'xyz')
    requesterEmail.vm.$emit('pressEnter')
    await flushPromises()
    expect(errorMessage.value).toBe('Email field must be a valid email')

    // Edit into a valid email (without fully clearing) → error clears.
    requesterEmail.vm.$emit('update:modelValue', 'user@example.com')
    await flushPromises()
    expect(errorMessage.value).toBe('')
  })

  it('keeps the validation error while the input is still invalid', async () => {
    const { errorMessage } = mockEmailField()
    const wrapper = factory()
    const requesterEmail = wrapper.findComponent({ name: 'FlotoRequesterEmail' })

    requesterEmail.vm.$emit('update:modelValue', 'xyz')
    requesterEmail.vm.$emit('pressEnter')
    await flushPromises()
    expect(errorMessage.value).toBe('Email field must be a valid email')

    // Still-invalid edit → error persists.
    requesterEmail.vm.$emit('update:modelValue', 'xy')
    await flushPromises()
    expect(errorMessage.value).toBe('Email field must be a valid email')
  })

  it('does not validate on input edits before any error is shown', async () => {
    const { validate } = mockEmailField()
    const wrapper = factory()
    const requesterEmail = wrapper.findComponent({ name: 'FlotoRequesterEmail' })

    // No error yet → editing must not trigger live validation (no error-while-typing).
    requesterEmail.vm.$emit('update:modelValue', 'partial')
    requesterEmail.vm.$emit('update:modelValue', 'partial@')
    await flushPromises()
    expect(validate).not.toHaveBeenCalled()
  })

  it('toggleCc emits toggle-cc with showCc value', () => {
    const wrapper = factory({ ccEmail: false })
    wrapper.vm.$.setupState.toggleCc()
    const e = wrapper.emitted('toggle-cc')
    expect(e[0][0]).toBe(true)
  })

  it('getEmailName returns local part', () => {
    expect(factory().vm.$.setupState.getEmailName('foo@bar.com')).toBe('foo')
  })

  it('handleRemoveTag emits modelValue without tag', () => {
    const wrapper = factory({ modelValue: ['a@b.com', 'c@d.com'] })
    wrapper.vm.$.setupState.handleRemoveTag('a@b.com')
    const e = wrapper.emitted('update:modelValue')
    expect(e[0][0]).toEqual(['c@d.com'])
  })

  it('isDuplicate returns true for existing tag', () => {
    const wrapper = factory({ modelValue: ['a@b.com'] })
    expect(wrapper.vm.$.setupState.isDuplicate('a@b.com')).toBe(true)
  })

  it('isDuplicate returns false for new tag', () => {
    const wrapper = factory({ modelValue: ['a@b.com'] })
    expect(wrapper.vm.$.setupState.isDuplicate('z@b.com')).toBe(false)
  })

  it('handleSelect emits updated modelValue when not duplicate', () => {
    const wrapper = factory({ modelValue: ['a@b.com'] })
    wrapper.vm.$.setupState.handleSelect('new@b.com')
    const e = wrapper.emitted('update:modelValue')
    expect(e[0][0]).toEqual(['a@b.com', 'new@b.com'])
  })

  it('handleSelect skips when value is empty', () => {
    const wrapper = factory({ modelValue: [] })
    wrapper.vm.$.setupState.handleSelect('')
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('handleSelect skips duplicates', () => {
    const wrapper = factory({ modelValue: ['a@b.com'] })
    wrapper.vm.$.setupState.handleSelect('a@b.com')
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('handleSelect handles object with value', () => {
    const wrapper = factory({ modelValue: [] })
    wrapper.vm.$.setupState.handleSelect({ value: 'obj@e.com' })
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['obj@e.com'])
  })

  it('handleSelect handles object with label', () => {
    const wrapper = factory({ modelValue: [] })
    wrapper.vm.$.setupState.handleSelect({ label: 'lbl@e.com' })
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['lbl@e.com'])
  })

  it('validateAndAddTag emits when valid', async () => {
    const wrapper = factory({ modelValue: [] })
    const state = wrapper.vm.$.setupState
    state.tagValue = 'a@b.com'
    await state.validateAndAddTag()
    const e = wrapper.emitted('update:modelValue')
    expect(e[0][0]).toEqual(['a@b.com'])
  })

  it('validateAndAddTag returns early for empty', async () => {
    const wrapper = factory()
    await wrapper.vm.$.setupState.validateAndAddTag()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('validateAndAddTag resets on duplicate', async () => {
    const wrapper = factory({ modelValue: ['a@b.com'] })
    wrapper.vm.$.setupState.tagValue = 'a@b.com'
    await wrapper.vm.$.setupState.validateAndAddTag()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('handleAddTag delegates to validateAndAddTag', () => {
    const wrapper = factory()
    expect(() => wrapper.vm.$.setupState.handleAddTag()).not.toThrow()
  })

  it('tags computed returns modelValue', () => {
    const wrapper = factory({ modelValue: ['x@y.com'] })
    expect(wrapper.vm.$.setupState.tags).toEqual(['x@y.com'])
  })

  it('validationRules returns email when default', () => {
    const wrapper = factory()
    expect(wrapper.vm.$.setupState.validationRules).toBe('email')
  })

  it('validationRules returns custom rules object', () => {
    const wrapper = factory({ rules: { max: 100 } })
    expect(wrapper.vm.$.setupState.validationRules).toEqual({ max: 100 })
  })

  it('fieldName differs for ccEmail', () => {
    const w1 = factory({ ccEmail: false })
    const w2 = factory({ ccEmail: true })
    expect(w1.vm.$.setupState.fieldName).toBe('email_tag_input')
    expect(w2.vm.$.setupState.fieldName).toBe('cc_email_tag_input')
  })
})

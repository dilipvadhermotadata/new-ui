import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: vi.fn((key) => key),
    tc: vi.fn((key) => key),
  })),
}))

const mockApiGet = vi.fn().mockResolvedValue(['existing-tag-1', 'existing-tag-2'])
vi.mock('@api', () => ({
  default: { get: (...args) => mockApiGet(...args) },
}))
vi.mock('@/api', () => ({
  default: { get: (...args) => mockApiGet(...args) },
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: { ENTER: 'Enter', SPACE: ' ' },
}))

vi.mock('lodash/throttle', () => ({
  default: (fn) => fn,
}))

vi.mock('@utils/auth', () => ({ isLoggedIn: () => false, isPortalLogin: () => true }))
vi.mock('vee-validate', () => ({
  Field: {
    name: 'VField',
    template:
      '<div><slot :errors="[]" :meta="{}" :handleBlur="() => {}" :validate="() => Promise.resolve({ valid: true })" /></div>',
    props: ['rules', 'name', 'mode', 'slim', 'modelValue'],
    emits: ['update:modelValue'],
  },
}))

import TagsPicker from '../_base-tags-picker.vue'

describe('FlotoTagsPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const factory = (props = {}, opts = {}) =>
    shallowMount(TagsPicker, {
      props,
      global: {
        stubs: {
          MAutoComplete: {
            name: 'MAutoComplete',
            template: '<div class="stub-MAutoComplete"><slot /><slot name="options" /></div>',
            props: ['value', 'options', 'backfill', 'size', 'loading', 'placeholder'],
            emits: ['pressEnter', 'change', 'select', 'search', 'blur'],
          },
          MSelectOption: {
            name: 'MSelectOption',
            template: '<div class="stub-MSelectOption"><slot /></div>',
            props: ['value'],
          },
          FlotoRequesterEmail: {
            name: 'FlotoRequesterEmail',
            template: '<div class="stub-FlotoRequesterEmail" />',
            props: ['modelValue', 'isEmail', 'showHint', 'autoFocus', 'size', 'advancedSearchable'],
            emits: ['update:modelValue', 'pressEnter', 'blur'],
          },
          ...opts.stubs,
        },
      },
      ...opts,
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MTag for each tag in modelValue', () => {
    const wrapper = factory({ modelValue: ['tag1', 'tag2', 'tag3'] })
    expect(wrapper.text()).toContain('tag1')
  })

  it('shows empty state when disabled and no tags', () => {
    const wrapper = factory({ disabled: true, showEmpty: true, modelValue: [] })
    expect(wrapper.text()).toContain('---')
  })

  it('shows add button when not disabled', () => {
    const wrapper = factory({ disabled: false, modelValue: [] })
    const addButton = wrapper
      .findAllComponents({ name: 'MTag' })
      .find((t) => t.attributes('role') === 'button')
    expect(addButton).toBeTruthy()
  })

  it('enters add mode on add button click', async () => {
    const wrapper = factory({ disabled: false, modelValue: [] })
    const addButton = wrapper
      .findAllComponents({ name: 'MTag' })
      .find((t) => t.attributes('role') === 'button')
    await addButton.trigger('click')
    await flushPromises()
    const form = wrapper.findComponent({ name: 'FlotoForm' })
    expect(form.exists()).toBe(true)
  })

  it('does not show add button when disabled', () => {
    const wrapper = factory({ disabled: true, modelValue: [] })
    const addButton = wrapper
      .findAllComponents({ name: 'MTag' })
      .find((t) => t.attributes('role') === 'button')
    expect(addButton).toBeFalsy()
  })

  it('computes tagType as email_plural when type is email', () => {
    const wrapper = factory({ type: 'email', modelValue: [], alwaysTextMode: true })
    const vfield = wrapper.findComponent({ name: 'VField' })
    expect(vfield.attributes('name')).toBe('email_plural')
  })

  it('computes tagType as contact_no when type is sms', () => {
    const wrapper = factory({ type: 'sms', modelValue: [], alwaysTextMode: true })
    const vfield = wrapper.findComponent({ name: 'VField' })
    expect(vfield.attributes('name')).toBe('contact_no')
  })

  it('computes tagType as contact_no when type is contact_number', () => {
    const wrapper = factory({ type: 'contact_number', modelValue: [], alwaysTextMode: true })
    const vfield = wrapper.findComponent({ name: 'VField' })
    expect(vfield.attributes('name')).toBe('contact_no')
  })

  it('computes tagType as tag for default', () => {
    const wrapper = factory({ type: 'tag', modelValue: [], alwaysTextMode: true })
    const vfield = wrapper.findComponent({ name: 'VField' })
    expect(vfield.attributes('name')).toBe('tag')
  })

  it('passes variant prop', () => {
    const wrapper = factory({ modelValue: ['test'], variant: 'primary' })
    expect(wrapper.props('variant')).toBe('primary')
  })

  it('alwaysTextMode shows form on render', () => {
    const wrapper = factory({ alwaysTextMode: true, modelValue: [] })
    const form = wrapper.findComponent({ name: 'FlotoForm' })
    expect(form.exists()).toBe(true)
  })

  it('hides empty state when showEmpty=false', () => {
    const wrapper = factory({ disabled: true, showEmpty: false, modelValue: [] })
    expect(wrapper.text()).not.toContain('---')
  })

  it('validationRules has email rule when type=email', () => {
    const wrapper = factory({ type: 'email', modelValue: [] })
    const rules = wrapper.vm.$.setupState.validationRules
    expect(rules.email).toBe(true)
  })

  it('validationRules has numeric rule when type=sms', () => {
    const wrapper = factory({ type: 'sms', modelValue: [] })
    const rules = wrapper.vm.$.setupState.validationRules
    expect(rules.numeric).toBe(true)
  })

  it('validationRules has domain rule when type=domain', () => {
    const wrapper = factory({ type: 'domain', modelValue: [] })
    const rules = wrapper.vm.$.setupState.validationRules
    expect(rules.domain).toBe(true)
  })

  it('validationRules has max=50 for tag', () => {
    const wrapper = factory({ type: 'tag', modelValue: [] })
    const rules = wrapper.vm.$.setupState.validationRules
    expect(rules.max).toBe(50)
  })

  it('validationRules merges custom rules', () => {
    const wrapper = factory({ type: 'tag', modelValue: [], rules: { min: 3 } })
    const rules = wrapper.vm.$.setupState.validationRules
    expect(rules.min).toBe(3)
  })

  it('isDuplicate returns true for existing tag', () => {
    const wrapper = factory({ modelValue: ['existing'] })
    expect(wrapper.vm.$.setupState.isDuplicate('existing')).toBe(true)
  })

  it('isDuplicate returns false for new tag', () => {
    const wrapper = factory({ modelValue: ['existing'] })
    expect(wrapper.vm.$.setupState.isDuplicate('new')).toBe(false)
  })

  it('handleAddTag does nothing when tagValue empty', async () => {
    const wrapper = factory({ modelValue: ['existing'] })
    const state = wrapper.vm.$.setupState
    state.tagValue = ''
    await state.handleAddTag()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('handleAddTag emits update with appended tag', async () => {
    const wrapper = factory({ modelValue: ['existing'] })
    const state = wrapper.vm.$.setupState
    state.tagValue = 'newone'
    state.tagTextField = {
      validate: vi.fn().mockResolvedValue({ valid: true }),
      setErrors: vi.fn(),
    }
    await state.handleAddTag()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleAddTag rejects duplicates', async () => {
    const wrapper = factory({ modelValue: ['dup'] })
    const state = wrapper.vm.$.setupState
    state.tagValue = 'dup'
    const setErrors = vi.fn()
    state.tagTextField = { validate: vi.fn().mockResolvedValue({ valid: true }), setErrors }
    await state.handleAddTag()
    expect(setErrors).toHaveBeenCalled()
  })

  it('handleRemoveTag emits update without removed tag', async () => {
    const wrapper = factory({ modelValue: ['a', 'b'] })
    const state = wrapper.vm.$.setupState
    state.handleRemoveTag('a')
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['b'])
  })

  it('handleTagRemove removes by index', async () => {
    const wrapper = factory({ modelValue: ['a', 'b', 'c'] })
    const state = wrapper.vm.$.setupState
    state.handleTagRemove(1)
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['a', 'c'])
  })

  describe('maxVisible chip collapsing', () => {
    const sixTags = ['a@x.com', 'b@x.com', 'c@x.com', 'd@x.com', 'e@x.com', 'f@y.com']

    it('renders every tag and no overflow badge when maxVisible is unset', () => {
      const wrapper = factory({ modelValue: sixTags })
      const state = wrapper.vm.$.setupState
      expect(state.visibleTags).toEqual(sixTags)
      expect(state.hiddenCount).toBe(0)
    })

    it('keeps the first N tags visible in insertion order and counts the rest', () => {
      const wrapper = factory({ modelValue: sixTags, maxVisible: 5 })
      const state = wrapper.vm.$.setupState
      expect(state.visibleTags).toEqual(sixTags.slice(0, 5))
      expect(state.hiddenCount).toBe(1)
    })

    it('does not collapse while the tag count is within maxVisible', () => {
      const wrapper = factory({ modelValue: ['a@x.com', 'b@x.com'], maxVisible: 5 })
      const state = wrapper.vm.$.setupState
      expect(state.visibleTags).toEqual(['a@x.com', 'b@x.com'])
      expect(state.hiddenCount).toBe(0)
    })

    it('removes the collapsed-list tag the index points at, not the full-list one', async () => {
      const wrapper = factory({ modelValue: sixTags, maxVisible: 5 })
      wrapper.vm.$.setupState.handleTagRemove(0)
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([
        'b@x.com',
        'c@x.com',
        'd@x.com',
        'e@x.com',
        'f@y.com',
      ])
    })

    it('overflow search filters the full list, not just the visible chips', () => {
      const wrapper = factory({ modelValue: sixTags, maxVisible: 5 })
      const state = wrapper.vm.$.setupState

      expect(state.searchedTags).toEqual(sixTags)

      state.overflowSearch = 'y.com'
      expect(state.searchedTags).toEqual(['f@y.com'])

      // 'f@y.com' is the collapsed-away tag — search must still reach it.
      state.overflowSearch = 'f@'
      expect(state.searchedTags).toEqual(['f@y.com'])
    })

    it('overflow search is case-insensitive and ignores surrounding spaces', () => {
      const wrapper = factory({ modelValue: sixTags, maxVisible: 5 })
      const state = wrapper.vm.$.setupState
      state.overflowSearch = '  B@X.COM  '
      expect(state.searchedTags).toEqual(['b@x.com'])
    })

    it('overflow search yields nothing when no tag matches', () => {
      const wrapper = factory({ modelValue: sixTags, maxVisible: 5 })
      const state = wrapper.vm.$.setupState
      state.overflowSearch = 'nope'
      expect(state.searchedTags).toEqual([])
    })
  })

  describe('maxItems ceiling', () => {
    const addButton = (wrapper) =>
      wrapper.findAllComponents({ name: 'MTag' }).find((t) => t.attributes('role') === 'button')

    it('is unlimited when maxItems is unset', () => {
      const wrapper = factory({ modelValue: ['a', 'b', 'c'] })
      expect(wrapper.vm.$.setupState.isAtLimit).toBe(false)
      expect(addButton(wrapper).attributes('aria-disabled')).toBe('false')
    })

    it('stays open below the ceiling', () => {
      const wrapper = factory({ modelValue: ['a', 'b'], maxItems: 3 })
      expect(wrapper.vm.$.setupState.isAtLimit).toBe(false)
    })

    it('disables the add button once the ceiling is reached', () => {
      const wrapper = factory({ modelValue: ['a', 'b', 'c'], maxItems: 3 })
      expect(wrapper.vm.$.setupState.isAtLimit).toBe(true)
      const button = addButton(wrapper)
      expect(button.attributes('aria-disabled')).toBe('true')
      expect(button.attributes('tabindex')).toBe('-1')
      expect(button.classes()).toContain('cursor-not-allowed')
    })

    it('does not open the add field when clicked at the ceiling', async () => {
      const wrapper = factory({ modelValue: ['a', 'b', 'c'], maxItems: 3 })
      await addButton(wrapper).trigger('click')
      await flushPromises()
      expect(wrapper.vm.$.setupState.isAddMode).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoForm' }).exists()).toBe(false)
    })

    it('refuses an add committed from an always-visible field at the ceiling', async () => {
      const wrapper = factory({ modelValue: ['a', 'b', 'c'], maxItems: 3, alwaysTextMode: true })
      const state = wrapper.vm.$.setupState
      state.tagValue = 'd'
      state.tagTextField = {
        validate: vi.fn().mockResolvedValue({ valid: true }),
        setErrors: vi.fn(),
      }
      await state.handleAddTag()
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    it('still allows removal at the ceiling, so the limit is not a trap', async () => {
      const wrapper = factory({ modelValue: ['a', 'b', 'c'], maxItems: 3 })
      wrapper.vm.$.setupState.handleRemoveTag('b')
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['a', 'c'])
    })

    it('re-opens the add button after dropping below the ceiling', async () => {
      const wrapper = factory({ modelValue: ['a', 'b', 'c'], maxItems: 3 })
      expect(wrapper.vm.$.setupState.isAtLimit).toBe(true)
      await wrapper.setProps({ modelValue: ['a', 'b'] })
      expect(wrapper.vm.$.setupState.isAtLimit).toBe(false)
      expect(addButton(wrapper).attributes('aria-disabled')).toBe('false')
    })
  })

  it('handleAutocompleteSelect calls handleAddTag', async () => {
    const wrapper = factory({ modelValue: [] })
    const state = wrapper.vm.$.setupState
    state.tagTextField = {
      validate: vi.fn().mockResolvedValue({ valid: true }),
      setErrors: vi.fn(),
    }
    state.handleAutocompleteSelect('value-x')
    await flushPromises()
    expect(state.tagValue).toBe('value-x')
  })

  it('handleAutocompleteSearch fetches options', async () => {
    const wrapper = factory({ type: 'tag', modelValue: [] })
    const state = wrapper.vm.$.setupState
    state.handleAutocompleteSearch('test')
    await flushPromises()
    expect(mockApiGet).toHaveBeenCalled()
  })

  it('handleAutocompleteSearch is no-op when type not tag', async () => {
    const wrapper = factory({ type: 'email', modelValue: [] })
    const state = wrapper.vm.$.setupState
    state.handleAutocompleteSearch('test')
    await flushPromises()
    expect(mockApiGet).not.toHaveBeenCalled()
  })

  it('handleEnter prevents propagation and adds tag', async () => {
    const wrapper = factory({ modelValue: [] })
    const state = wrapper.vm.$.setupState
    const e = { stopPropagation: vi.fn() }
    state.handleEnter(e)
    await flushPromises()
    expect(e.stopPropagation).toHaveBeenCalled()
  })

  it('Enter adds the highlighted dropdown option, not the typed text', async () => {
    const wrapper = factory({ modelValue: [] })
    const state = wrapper.vm.$.setupState
    state.tagValue = 'aws'
    state.tagTextField = {
      validate: vi.fn().mockResolvedValue({ valid: true }),
      setErrors: vi.fn(),
    }
    const option = document.createElement('div')
    option.id = 'rc_select_1_list_0'
    option.textContent = 'aws ec2'
    document.body.appendChild(option)
    const input = document.createElement('input')
    input.value = 'aws'
    input.setAttribute('aria-expanded', 'true')
    input.setAttribute('aria-activedescendant', option.id)
    state.handleEnter({ stopPropagation: vi.fn(), target: input })
    await flushPromises()
    option.remove()
    expect(wrapper.emitted('update:modelValue').at(-1)[0]).toEqual(['aws ec2'])
  })

  it('handleAddTagMode opens add mode', () => {
    const wrapper = factory({ disabled: false, modelValue: [] })
    wrapper.vm.$.setupState.handleAddTagMode()
    expect(wrapper.vm.$.setupState.isAddMode).toBe(true)
  })

  it('handleAddTagMode skipped when disabled', () => {
    const wrapper = factory({ disabled: true, modelValue: [] })
    wrapper.vm.$.setupState.handleAddTagMode()
    expect(wrapper.vm.$.setupState.isAddMode).toBe(false)
  })

  it('handleKeyDown space triggers add mode', () => {
    const wrapper = factory({ disabled: false, modelValue: [] })
    const state = wrapper.vm.$.setupState
    state.handleKeyDown({ key: ' ', preventDefault: vi.fn() })
    expect(state.isAddMode).toBe(true)
  })

  it('handleFocus enter triggers add mode', () => {
    const wrapper = factory({ modelValue: [] })
    const state = wrapper.vm.$.setupState
    state.handleFocus({ key: 'Enter' })
    expect(state.isAddMode).toBe(true)
  })

  it('onEmailBlur invokes handlers', async () => {
    const wrapper = factory({ modelValue: [] })
    const state = wrapper.vm.$.setupState
    const handleBlur = vi.fn()
    const validate = vi.fn().mockResolvedValue({ valid: true })
    await state.onEmailBlur(handleBlur, validate)
    expect(handleBlur).toHaveBeenCalled()
    expect(validate).toHaveBeenCalled()
  })

  it('onAutocompleteChange updates tagValue and revalidates', () => {
    const wrapper = factory({ modelValue: [] })
    const state = wrapper.vm.$.setupState
    const validate = vi.fn()
    state.onAutocompleteChange('v', { validated: true }, validate)
    expect(state.tagValue).toBe('v')
    expect(validate).toHaveBeenCalled()
  })

  it('onAutocompleteBlur invokes handlers', () => {
    const wrapper = factory({ modelValue: [] })
    const state = wrapper.vm.$.setupState
    const handleBlur = vi.fn()
    const validate = vi.fn()
    state.onAutocompleteBlur(handleBlur, validate)
    expect(handleBlur).toHaveBeenCalled()
    expect(validate).toHaveBeenCalled()
  })

  it('isAddMode watcher clears tagValue when disabled', async () => {
    const wrapper = factory({ disabled: false, modelValue: [], alwaysTextMode: true })
    const state = wrapper.vm.$.setupState
    state.tagValue = 'something'
    state.isAddMode = false
    await flushPromises()
    expect(state.tagValue).toBeUndefined()
  })
})

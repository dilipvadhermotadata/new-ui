import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    props: ['moduleName', 'subModuleName', 'placement', 'availableKeywords'],
    emits: ['selected', 'hide'],
    template: '<div class="keyword-selector" />',
  },
}))

const { slotProps } = vi.hoisted(() => ({ slotProps: {} }))

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItems',
    props: ['modelValue', 'buttonSize', 'showIcon', 'addBtnText'],
    emits: ['update:modelValue'],
    setup: () => ({ slotProps }),
    template:
      '<div class="multiple-form-items"><slot name="add-item" :add="slotProps.add" /><slot v-bind="slotProps" /></div>',
  },
}))

import InputMapping from '../input-mapping.vue'

describe('InputMapping (integration-plugin-mapping)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(slotProps, {
      item: { guid: 'g1', key: '', value: '' },
      remove: vi.fn(),
      add: vi.fn(),
      update: vi.fn(),
    })
  })

  const defaultProps = {
    modelValue: [],
    inputMappingOptions: [{ key: 'key1', text: 'Key One', possibleValues: [] }],
  }

  it('renders without errors', () => {
    const wrapper = mount(InputMapping, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads inputMapping from modelValue', () => {
    const wrapper = mount(InputMapping, {
      props: { ...defaultProps, modelValue: [{ key: 'k1', value: 'v1' }] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.inputMapping).toEqual([{ key: 'k1', value: 'v1' }])
  })

  it('emits update:modelValue when inputMapping is set', async () => {
    const wrapper = mount(InputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.inputMapping = [{ key: 'k2', value: 'v2' }]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([{ key: 'k2', value: 'v2' }])
  })

  it('defaults to empty array when modelValue is undefined', () => {
    const wrapper = mount(InputMapping, { props: { ...defaultProps, modelValue: undefined } })
    const state = wrapper.vm.$.setupState
    expect(state.inputMapping).toEqual([])
  })

  it('possibleValues returns undefined when item key not found in options', () => {
    const wrapper = mount(InputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.possibleValues({ key: 'unknown' })).toBeUndefined()
  })

  it('possibleValues returns mapped options when item key found and has possibleValues', () => {
    const wrapper = mount(InputMapping, {
      props: {
        ...defaultProps,
        inputMappingOptions: [{ key: 'key1', text: 'Key One', possibleValues: ['a', 'b'] }],
      },
    })
    const state = wrapper.vm.$.setupState
    const result = state.possibleValues({ key: 'key1' })
    expect(result).toEqual([
      { key: 'a', text: 'a' },
      { key: 'b', text: 'b' },
    ])
  })

  it('possibleValues returns undefined when option has empty possibleValues', () => {
    const wrapper = mount(InputMapping, {
      props: {
        ...defaultProps,
        inputMappingOptions: [{ key: 'key1', text: 'Key One', possibleValues: [] }],
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.possibleValues({ key: 'key1' })).toBeUndefined()
  })

  it('disabled is false by default', () => {
    const wrapper = mount(InputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.disabled).toBe(false)
  })

  it('insertKeywordForSubject calls updateFn with subject when input element found', async () => {
    const wrapper = mount(InputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const updateFn = vi.fn()
    const item = { guid: 'integ-guid' }
    const container = document.createElement('div')
    container.id = 'subject-integ-guid'
    const input = document.createElement('input')
    input.value = 'foo bar'
    Object.defineProperty(input, 'selectionStart', { value: 3, writable: true })
    container.appendChild(input)
    document.body.appendChild(container)
    state.insertKeywordForSubject({ keyword: 'mykw' }, updateFn, item)
    expect(updateFn).toHaveBeenCalledWith({ value: expect.stringContaining('mykw') })
    document.body.removeChild(container)
  })

  it('insertKeywordForSubject does nothing when input element not found', () => {
    const wrapper = mount(InputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const updateFn = vi.fn()
    state.insertKeywordForSubject({ keyword: 'kw' }, updateFn, { guid: 'no-such-id' })
    expect(updateFn).not.toHaveBeenCalled()
  })

  it('subjectKeywordSelectorHide focuses input when element found', () => {
    const wrapper = mount(InputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const container = document.createElement('div')
    container.id = 'subject-integ-key'
    const input = document.createElement('input')
    const focusSpy = vi.spyOn(input, 'focus')
    container.appendChild(input)
    document.body.appendChild(container)
    state.subjectKeywordSelectorHide({ key: 'integ-key' })
    expect(focusSpy).toHaveBeenCalled()
    document.body.removeChild(container)
  })

  it('subjectKeywordSelectorHide does nothing when input not found', () => {
    const wrapper = mount(InputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    // Should not throw
    expect(() => state.subjectKeywordSelectorHide({ key: 'missing' })).not.toThrow()
  })

  it('handleChange calls updateFn with empty value', () => {
    const wrapper = mount(InputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const updateFn = vi.fn()
    state.handleChange('some-value', updateFn, { key: 'k1' })
    expect(updateFn).toHaveBeenCalledWith({ value: '' })
  })

  describe('rendered row', () => {
    const FormItemStub = {
      name: 'FlotoFormItem',
      template: '<div class="fi"><slot name="before-input" /><slot /></div>',
    }
    const global = { stubs: { FlotoFormItem: FormItemStub } }

    it('add link calls the add callback', () => {
      const wrapper = mount(InputMapping, { props: defaultProps, global })
      wrapper.findAllComponents({ name: 'FlotoAnchorLink' })[0].vm.$emit('click')
      expect(slotProps.add).toHaveBeenCalledTimes(1)
    })

    it('remove link calls the remove callback', () => {
      const wrapper = mount(InputMapping, { props: defaultProps, global })
      wrapper.findAllComponents({ name: 'FlotoAnchorLink' })[1].vm.$emit('click')
      expect(slotProps.remove).toHaveBeenCalledTimes(1)
    })

    it('changing the key clears the row value', () => {
      const wrapper = mount(InputMapping, { props: defaultProps, global })
      wrapper.findComponent({ name: 'MAutoComplete' }).vm.$emit('change', 'key1')
      expect(slotProps.update).toHaveBeenCalledWith({ value: '' })
    })

    it('renders a dropdown picker with the allowed values when the key has fixed values', () => {
      slotProps.item = { guid: 'g1', key: 'key1', value: '' }
      const wrapper = mount(InputMapping, {
        global,
        props: {
          ...defaultProps,
          inputMappingOptions: [{ key: 'key1', text: 'Key One', possibleValues: ['a', 'b'] }],
        },
      })
      const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
      expect(picker.exists()).toBe(true)
      expect(picker.vm.$attrs.options).toEqual([
        { key: 'a', text: 'a' },
        { key: 'b', text: 'b' },
      ])
      expect(wrapper.findComponent({ name: 'KeywordSelector' }).exists()).toBe(false)
    })

    it('renders the keyword selector for free-text values when keywords are allowed', () => {
      const wrapper = mount(InputMapping, {
        global,
        props: { ...defaultProps, moduleName: 'request', allowedKeyword: true },
      })
      expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(false)
      const selector = wrapper.findComponent({ name: 'KeywordSelector' })
      expect(selector.props('moduleName')).toBe('request')
    })

    it('omits the keyword selector when keywords are not allowed', () => {
      const wrapper = mount(InputMapping, {
        global,
        props: { ...defaultProps, moduleName: 'request' },
      })
      expect(wrapper.findComponent({ name: 'KeywordSelector' }).exists()).toBe(false)
    })

    it('inserting a keyword updates the row value', () => {
      const wrapper = mount(InputMapping, {
        global,
        props: { ...defaultProps, moduleName: 'request', allowedKeyword: true },
        attachTo: document.body,
      })
      const input = document.createElement('input')
      input.value = 'ab'
      wrapper.find('#subject-g1').element.appendChild(input)
      const selector = wrapper.findComponent({ name: 'KeywordSelector' })
      selector.vm.$emit('selected', { keyword: '{#x#}' })
      expect(slotProps.update).toHaveBeenCalledWith({ value: expect.stringContaining('{#x#}') })
      wrapper.unmount()
    })

    it('writes edits from the key, value and picker controls back onto the row item', () => {
      slotProps.item = { guid: 'g1', key: 'key1', value: '' }
      const wrapper = mount(InputMapping, {
        global,
        props: {
          ...defaultProps,
          inputMappingOptions: [{ key: 'key1', text: 'Key One', possibleValues: ['a'] }],
        },
      })
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      const keyItem = items.find((i) => i.vm.$attrs.label === 'key')
      keyItem.vm.$emit('update:modelValue', 'key2')
      expect(slotProps.item.key).toBe('key2')
      wrapper.findComponent({ name: 'MAutoComplete' }).vm.$emit('update:modelValue', 'key3')
      expect(slotProps.item.key).toBe('key3')
      const valueItem = items.find((i) => i.vm.$attrs.label === 'value')
      valueItem.vm.$emit('update:modelValue', 'a')
      expect(slotProps.item.value).toBe('a')
      wrapper.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'b')
      expect(slotProps.item.value).toBe('b')
    })

    it('writes free-text values back onto the row item', () => {
      const wrapper = mount(InputMapping, { global, props: defaultProps })
      const valueItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.vm.$attrs.label === 'value')
      valueItem.vm.$emit('update:modelValue', 'free')
      expect(slotProps.item.value).toBe('free')
    })
  })
})

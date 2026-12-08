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

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItems',
    props: ['modelValue', 'buttonSize', 'showIcon', 'addBtnText'],
    emits: ['update:modelValue'],
    template:
      '<div class="multiple-form-items"><slot :item="{guid: \'g1\', key: \'\', value: \'\'}" :remove="() => {}" :add="() => {}" :update="() => {}" /></div>',
  },
}))

import InputMapping from '../input-mapping.vue'

describe('InputMapping (plugin-mapping)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultProps = {
    modelValue: [],
    inputMappingOptions: [{ key: 'key1', text: 'Key One' }],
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

  it('emits update:modelValue with inputMapping when set', async () => {
    const wrapper = mount(InputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.inputMapping = [{ key: 'k2', value: 'v2' }]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([{ key: 'k2', value: 'v2' }])
  })

  it('defaults inputMapping to empty array when modelValue is undefined', () => {
    const wrapper = mount(InputMapping, { props: { ...defaultProps, modelValue: undefined } })
    const state = wrapper.vm.$.setupState
    expect(state.inputMapping).toEqual([])
  })

  it('emits empty array when setting inputMapping to null', async () => {
    const wrapper = mount(InputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.inputMapping = null
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([])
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
    const item = { guid: 'test-guid' }
    // Create a fake input in the DOM
    const container = document.createElement('div')
    container.id = 'subject-test-guid'
    const input = document.createElement('input')
    input.value = 'hello world'
    Object.defineProperty(input, 'selectionStart', { value: 5, writable: true })
    container.appendChild(input)
    document.body.appendChild(container)
    state.insertKeywordForSubject({ keyword: 'kw' }, updateFn, item)
    expect(updateFn).toHaveBeenCalledWith({ value: expect.stringContaining('kw') })
    document.body.removeChild(container)
  })

  it('insertKeywordForSubject does nothing when input element not found', () => {
    const wrapper = mount(InputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const updateFn = vi.fn()
    state.insertKeywordForSubject({ keyword: 'kw' }, updateFn, { guid: 'no-such-id' })
    expect(updateFn).not.toHaveBeenCalled()
  })

  it('subjectKeywordSelectorHide focuses the input when element found', () => {
    const wrapper = mount(InputMapping, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const container = document.createElement('div')
    container.id = 'subject-my-key'
    const input = document.createElement('input')
    const focusSpy = vi.spyOn(input, 'focus')
    container.appendChild(input)
    document.body.appendChild(container)
    state.subjectKeywordSelectorHide({ key: 'my-key' })
    expect(focusSpy).toHaveBeenCalled()
    document.body.removeChild(container)
  })
})

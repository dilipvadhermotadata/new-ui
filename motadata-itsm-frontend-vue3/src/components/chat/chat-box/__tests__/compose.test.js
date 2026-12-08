import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    props: [
      'modelValue',
      'disabled',
      'placeholder',
      'minRows',
      'maxHeight',
      'affixToolbar',
      'disallowedExtensions',
    ],
    emits: ['update:model-value', 'enter'],
    template: '<div class="mock-editor" />',
  },
}))

import Compose from '../compose.vue'

const mountComp = (props = {}) =>
  mount(Compose, {
    props: { ...props },
  })

describe('Compose', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('disabled defaults to false', () => {
    const wrapper = mountComp()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('hasFile defaults to false', () => {
    const wrapper = mountComp()
    expect(wrapper.props('hasFile')).toBe(false)
  })

  it('idleTimeout defaults to 3000', () => {
    const wrapper = mountComp()
    expect(wrapper.props('idleTimeout')).toBe(3000)
  })

  it('value initializes as empty string', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.value).toBe('')
  })

  it('renderCount initializes as 1', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.renderCount).toBe(1)
  })

  it('editorVisible initializes as true', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.editorVisible).toBe(true)
  })

  it('isDisabled is true when value is empty and no file', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled).toBe(true)
  })

  it('isDisabled is false when hasFile is true', () => {
    const wrapper = mountComp({ hasFile: true })
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled).toBe(false)
  })

  it('isDisabled is true when disabled prop is true and no file', () => {
    const wrapper = mountComp({ disabled: true })
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled).toBe(true)
  })

  it('isDisabled is false when value has plain text', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.value = '<p>hello</p>'
    expect(state.isDisabled).toBe(false)
  })

  it('isDisabled is true when value only has empty paragraph wrappers', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.value = '<p></p>'
    expect(state.isDisabled).toBe(true)
  })

  it('sendMessage emits send-message with the raw rich-text value and clears state', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.value = '<p>Hello world</p>'
    state.sendMessage()
    expect(wrapper.emitted('send-message')).toBeTruthy()
    expect(wrapper.emitted('send-message')[0][0]).toBe('<p>Hello world</p>')
    expect(state.value).toBe('')
  })

  it('sendMessage does not emit when value is empty after stripping markup', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.value = '<p>   </p>'
    state.sendMessage()
    expect(wrapper.emitted('send-message')).toBeFalsy()
  })

  it('sendMessage increments renderCount to force a remount', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.value = '<p>hi</p>'
    const before = state.renderCount
    state.sendMessage()
    expect(state.renderCount).toBe(before + 1)
  })

  it('sendMessage toggles editorVisible off (re-mounts the editor)', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.value = '<p>hi</p>'
    state.sendMessage()
    expect(state.editorVisible).toBe(false)
  })

  it('handleInputChange updates value', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleInputChange('<p>new text</p>')
    expect(state.value).toBe('<p>new text</p>')
  })

  it('handleInputChange emits start-typing on first non-empty input', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleInputChange('a')
    expect(wrapper.emitted('start-typing')).toBeTruthy()
  })

  it('handleInputChange emits stop-typing after idle timeout', () => {
    vi.useFakeTimers()
    const wrapper = mountComp({ idleTimeout: 1000 })
    const state = wrapper.vm.$.setupState
    state.handleInputChange('a')
    vi.advanceTimersByTime(1001)
    expect(wrapper.emitted('stop-typing')).toBeTruthy()
    vi.useRealTimers()
  })

  it('onEnter calls preventDefault and sends', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.value = '<p>hello</p>'
    const evt = { preventDefault: vi.fn() }
    state.onEnter(evt)
    expect(evt.preventDefault).toHaveBeenCalled()
    expect(wrapper.emitted('send-message')).toBeTruthy()
  })
})

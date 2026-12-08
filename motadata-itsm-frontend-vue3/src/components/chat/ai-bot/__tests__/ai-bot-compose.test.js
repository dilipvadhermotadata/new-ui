import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    isRtl: false,
  }),
}))

vi.mock('@/utils/keyevents', () => ({
  keyEvents: { ENTER: 'Enter' },
}))

import AIBotCompose from '../ai-bot-compose.vue'

const mountComp = (props = {}) =>
  mount(AIBotCompose, {
    props,
  })

describe('AIBotCompose', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('props have correct defaults', () => {
    const wrapper = mountComp()
    expect(wrapper.props('idleTimeout')).toBe(3000)
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('hasFile')).toBe(false)
    expect(wrapper.props('confirmationMessage')).toBeUndefined()
  })

  it('value initializes as empty string', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.value).toBe('')
  })

  it('isRtl computed returns false from store', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isRtl).toBe(false)
  })

  it('isDisabled returns true when value is empty and not disabled and no file', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled).toBe(true)
  })

  it('isDisabled returns false when hasFile is true', () => {
    const wrapper = mountComp({ hasFile: true })
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled).toBe(false)
  })

  it('isDisabled returns false when value has content', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.value = 'hello'
    expect(state.isDisabled).toBe(false)
  })

  it('sendMessage emits send-message with value (HTML stripped)', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.value = ' hello world '
    state.sendMessage()
    expect(wrapper.emitted('send-message')).toBeTruthy()
    // The component strips HTML tags but does not trim whitespace
    expect(wrapper.emitted('send-message')[0][0]).toEqual({
      message: ' hello world ',
    })
  })

  it('sendMessage does not emit when value is empty', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.value = '   '
    state.sendMessage()
    expect(wrapper.emitted('send-message')).toBeFalsy()
  })

  it('sendMessage strips HTML tags from value', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.value = '<b>hello</b>'
    state.sendMessage()
    expect(wrapper.emitted('send-message')[0][0]).toEqual({
      message: 'hello',
    })
  })

  it('onKeyUp calls sendMessage on Enter key', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.value = 'test'
    state.onKeyUp({ key: 'Enter' })
    expect(wrapper.emitted('send-message')).toBeTruthy()
  })

  it('onKeyUp does not call sendMessage on non-Enter key', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.value = 'test'
    state.onKeyUp({ key: 'a' })
    expect(wrapper.emitted('send-message')).toBeFalsy()
  })
})

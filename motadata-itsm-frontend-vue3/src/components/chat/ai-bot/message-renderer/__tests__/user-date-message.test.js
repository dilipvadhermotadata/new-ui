import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val, _fmt, showTime) =>
    showTime ? `${val}-with-time` : `${val}-date-only`
  ),
}))

import UserDateMessage from '../user-date-message.vue'

const defaultProps = {
  message: { message: '<p>Pick a date</p>', inputType: 'date', chatBrainId: 'b1' },
}

const mountComp = (props = {}) =>
  mount(UserDateMessage, {
    props: { ...defaultProps, ...props },
  })

describe('UserDateMessage', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isMyMessage defaults to false', () => {
    const wrapper = mountComp()
    expect(wrapper.props('isMyMessage')).toBe(false)
  })

  it('applies my-message class when isMyMessage is true', () => {
    const wrapper = mountComp({ isMyMessage: true })
    expect(wrapper.find('.content').classes()).toContain('my-message')
  })

  it('renders message HTML via v-html', () => {
    const wrapper = mountComp()
    const el = wrapper.find('.content div')
    expect(el.element.innerHTML).toContain('<p>Pick a date</p>')
  })

  it('showTime is false when inputType is date', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.showTime).toBe(false)
  })

  it('showTime is true when inputType is date_time', () => {
    const wrapper = mountComp({
      message: { message: '', inputType: 'date_time', chatBrainId: 'b2' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.showTime).toBe(true)
  })

  it('emits send-message on handleChange', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleChange('2025-01-01')
    expect(wrapper.emitted('send-message')).toBeTruthy()
    const payload = wrapper.emitted('send-message')[0][0]
    expect(payload).toHaveProperty('chatBrainId', 'b1')
    expect(payload).toHaveProperty('chatBrainValue', '2025-01-01')
  })

  it('formData initializes as empty object', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.formData).toEqual({})
  })
})

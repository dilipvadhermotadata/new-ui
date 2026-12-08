import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import UserStaticChoiceMessage from '../user-static-choice-message.vue'

const defaultProps = {
  message: {
    message: '<p>Pick one</p>',
    chatBrainId: 'b1',
    options: [
      {
        response: [
          { key: 'k1', text: 'Yes' },
          { key: 'k2', text: 'No' },
        ],
      },
    ],
  },
}

const mountComp = (props = {}) =>
  mount(UserStaticChoiceMessage, {
    props: { ...defaultProps, ...props },
  })

describe('UserStaticChoiceMessage', () => {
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
    const content = wrapper.find('.content')
    expect(content.element.innerHTML).toContain('<p>Pick one</p>')
  })

  it('renders static choice option buttons', () => {
    const wrapper = mountComp()
    const options = wrapper.findAll('.static-choice-option')
    expect(options).toHaveLength(2)
    expect(options[0].text()).toBe('Yes')
    expect(options[1].text()).toBe('No')
  })

  it('emits send-message when an option is clicked', async () => {
    const wrapper = mountComp()
    await wrapper.findAll('.static-choice-option')[0].trigger('click')
    const emitted = wrapper.emitted('send-message')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({
      message: 'Yes',
      chatBrainValue: 'k1',
      chatBrainId: 'b1',
    })
  })

  it('selectedValue initializes as null', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.selectedValue).toBeNull()
  })

  it('handleSelect sets selectedValue', async () => {
    const wrapper = mountComp()
    await wrapper.findAll('.static-choice-option')[1].trigger('click')
    const state = wrapper.vm.$.setupState
    expect(state.selectedValue).toEqual({ key: 'k2', text: 'No' })
  })
})

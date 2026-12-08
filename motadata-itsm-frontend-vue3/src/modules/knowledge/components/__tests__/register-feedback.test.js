import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import RegisterFeedback from '../register-feedback.vue'

describe('RegisterFeedback', () => {
  it('renders two buttons with helpful/not_helpful labels', () => {
    const wrapper = mount(RegisterFeedback)
    const buttons = wrapper.findAll('.stub-MButton')
    expect(buttons).toHaveLength(2)
    expect(buttons[0].text()).toContain('helpful')
    expect(buttons[1].text()).toContain('not_helpful')
  })

  it('emits "like" when no feedback given and helpful is clicked', async () => {
    const wrapper = mount(RegisterFeedback)
    await wrapper.findAll('.stub-MButton')[0].trigger('click')
    expect(wrapper.emitted('like')).toHaveLength(1)
  })

  it('emits "dislike" when no feedback given and not-helpful is clicked', async () => {
    const wrapper = mount(RegisterFeedback)
    await wrapper.findAll('.stub-MButton')[1].trigger('click')
    expect(wrapper.emitted('dislike')).toHaveLength(1)
  })

  it('emits "removed" when helpful is clicked while positive feedback is active', async () => {
    const wrapper = mount(RegisterFeedback, {
      props: { feedbackGiven: true, feedback: true },
    })
    await wrapper.findAll('.stub-MButton')[0].trigger('click')
    expect(wrapper.emitted('removed')).toHaveLength(1)
  })

  it('emits "removed" when not-helpful is clicked while negative feedback is active', async () => {
    const wrapper = mount(RegisterFeedback, {
      props: { feedbackGiven: true, feedback: false },
    })
    await wrapper.findAll('.stub-MButton')[1].trigger('click')
    expect(wrapper.emitted('removed')).toHaveLength(1)
  })

  it('emits "dislike" when not-helpful is clicked while POSITIVE feedback is active', async () => {
    const wrapper = mount(RegisterFeedback, {
      props: { feedbackGiven: true, feedback: true },
    })
    await wrapper.findAll('.stub-MButton')[1].trigger('click')
    expect(wrapper.emitted('dislike')).toHaveLength(1)
  })

  it('emits "like" when helpful is clicked while NEGATIVE feedback is active', async () => {
    const wrapper = mount(RegisterFeedback, {
      props: { feedbackGiven: true, feedback: false },
    })
    await wrapper.findAll('.stub-MButton')[0].trigger('click')
    expect(wrapper.emitted('like')).toHaveLength(1)
  })
})

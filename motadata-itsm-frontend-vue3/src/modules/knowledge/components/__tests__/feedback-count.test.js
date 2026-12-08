import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FeedbackCount from '../feedback-count.vue'

describe('FeedbackCount', () => {
  it('renders with default props (zeros)', () => {
    const wrapper = mount(FeedbackCount)
    expect(wrapper.text()).toContain('0')
    expect(wrapper.findAll('small')).toHaveLength(2)
    expect(wrapper.findAll('small')[0].text()).toBe('0')
    expect(wrapper.findAll('small')[1].text()).toBe('0')
  })

  it('renders custom positive and negative counts', () => {
    const wrapper = mount(FeedbackCount, {
      props: { positiveFeedback: 12, negativeFeedback: 3 },
    })
    const smalls = wrapper.findAll('small')
    expect(smalls[0].text()).toBe('12')
    expect(smalls[1].text()).toBe('3')
  })

  it('renders thumbs-up and thumbs-down icons', () => {
    const wrapper = mount(FeedbackCount, {
      props: { positiveFeedback: 1, negativeFeedback: 1 },
    })
    expect(wrapper.findAll('.stub-MIcon')).toHaveLength(2)
  })

  it('coerces props to numbers per type definition', () => {
    const wrapper = mount(FeedbackCount, {
      props: { positiveFeedback: 5, negativeFeedback: 0 },
    })
    expect(wrapper.props('positiveFeedback')).toBe(5)
    expect(wrapper.props('negativeFeedback')).toBe(0)
  })
})

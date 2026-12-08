import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('ant-design-vue', () => ({
  Progress: {
    name: 'AProgress',
    props: ['percent', 'type', 'size', 'format', 'strokeColor', 'strokeWidth'],
    template: '<div class="a-progress" />',
  },
}))

import ProgressViewer from '../progress-viewer.vue'

describe('ProgressViewer (progress-viewer.vue)', () => {
  const mountComp = (props = {}) =>
    mount(ProgressViewer, {
      props: { modelValue: 50, ...props },
    })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default prop values', () => {
    const wrapper = mountComp()
    expect(wrapper.props('type')).toBe('circle')
    expect(wrapper.props('size')).toBe(40)
    expect(wrapper.props('strokeWidth')).toBe(10)
    expect(wrapper.props('strokeColor')).toBe('')
    expect(wrapper.props('format')).toBeUndefined()
  })

  it('passes percent as Number(modelValue) to AProgress', () => {
    const wrapper = mountComp({ modelValue: '75' })
    const progress = wrapper.findComponent({ name: 'AProgress' })
    expect(progress.props('percent')).toBe(75)
  })

  it('passes type prop through to AProgress', () => {
    const wrapper = mountComp({ type: 'line' })
    const progress = wrapper.findComponent({ name: 'AProgress' })
    expect(progress.props('type')).toBe('line')
  })

  it('passes size prop through to AProgress', () => {
    const wrapper = mountComp({ size: 80 })
    const progress = wrapper.findComponent({ name: 'AProgress' })
    expect(progress.props('size')).toBe(80)
  })

  it('passes strokeColor prop through to AProgress', () => {
    const wrapper = mountComp({ strokeColor: '#ff0000' })
    const progress = wrapper.findComponent({ name: 'AProgress' })
    expect(progress.props('strokeColor')).toBe('#ff0000')
  })

  it('passes strokeWidth prop through to AProgress', () => {
    const wrapper = mountComp({ strokeWidth: 5 })
    const progress = wrapper.findComponent({ name: 'AProgress' })
    expect(progress.props('strokeWidth')).toBe(5)
  })

  it('passes format function prop through to AProgress', () => {
    const formatFn = (percent) => `${percent}%`
    const wrapper = mountComp({ format: formatFn })
    const progress = wrapper.findComponent({ name: 'AProgress' })
    expect(progress.props('format')).toBe(formatFn)
  })

  it('handles string modelValue by converting to number', () => {
    const wrapper = mountComp({ modelValue: '42' })
    const progress = wrapper.findComponent({ name: 'AProgress' })
    expect(progress.props('percent')).toBe(42)
  })

  it('handles zero modelValue', () => {
    const wrapper = mountComp({ modelValue: 0 })
    const progress = wrapper.findComponent({ name: 'AProgress' })
    expect(progress.props('percent')).toBe(0)
  })

  it('defaults modelValue to 0', () => {
    const wrapper = mount(ProgressViewer)
    const progress = wrapper.findComponent({ name: 'AProgress' })
    expect(progress.props('percent')).toBe(0)
  })
})

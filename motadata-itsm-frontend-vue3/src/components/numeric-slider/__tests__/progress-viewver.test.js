import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

// progress-viewver.vue uses MProgress (globally registered M-prefixed component)
// No need to import it — but we must stub it for tests
import ProgressViewver from '../progress-viewver.vue'

describe('ProgressViewver (progress-viewver.vue)', () => {
  const mountComp = (props = {}) =>
    mount(ProgressViewver, {
      props: { modelValue: 50, ...props },
      global: {
        stubs: {
          MProgress: {
            name: 'MProgress',
            props: ['percent', 'type', 'size', 'format', 'strokeColor', 'strokeWidth'],
            template: '<div class="m-progress" />',
          },
        },
      },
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

  it('normalizedValue clamps to 0-100 range', () => {
    const wrapper = mountComp({ modelValue: 150 })
    const state = wrapper.vm.$.setupState
    expect(state.normalizedValue).toBe(100)
  })

  it('normalizedValue clamps negative values to 0', () => {
    const wrapper = mountComp({ modelValue: -10 })
    const state = wrapper.vm.$.setupState
    expect(state.normalizedValue).toBe(0)
  })

  it('normalizedValue returns 0 for NaN input', () => {
    const wrapper = mountComp({ modelValue: 'abc' })
    const state = wrapper.vm.$.setupState
    expect(state.normalizedValue).toBe(0)
  })

  it('normalizedValue passes through valid number', () => {
    const wrapper = mountComp({ modelValue: 75 })
    const state = wrapper.vm.$.setupState
    expect(state.normalizedValue).toBe(75)
  })

  it('normalizedValue converts string to number', () => {
    const wrapper = mountComp({ modelValue: '42' })
    const state = wrapper.vm.$.setupState
    expect(state.normalizedValue).toBe(42)
  })

  it('passes normalizedValue as percent to MProgress', () => {
    const wrapper = mountComp({ modelValue: 60 })
    const progress = wrapper.findComponent({ name: 'MProgress' })
    expect(progress.props('percent')).toBe(60)
  })

  it('passes type prop through to MProgress', () => {
    const wrapper = mountComp({ type: 'dashboard' })
    const progress = wrapper.findComponent({ name: 'MProgress' })
    expect(progress.props('type')).toBe('dashboard')
  })

  it('type prop validator accepts valid types', () => {
    const typeProp = ProgressViewver.props.type
    expect(typeProp.validator('line')).toBe(true)
    expect(typeProp.validator('circle')).toBe(true)
    expect(typeProp.validator('dashboard')).toBe(true)
  })

  it('type prop validator rejects invalid types', () => {
    const typeProp = ProgressViewver.props.type
    expect(typeProp.validator('invalid')).toBe(false)
  })

  it('defaults modelValue to 0', () => {
    const wrapper = mount(ProgressViewver, {
      global: {
        stubs: {
          MProgress: {
            name: 'MProgress',
            props: ['percent', 'type', 'size', 'format', 'strokeColor', 'strokeWidth'],
            template: '<div class="m-progress" />',
          },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.normalizedValue).toBe(0)
  })

  it('normalizedValue handles boundary value 0', () => {
    const wrapper = mountComp({ modelValue: 0 })
    const state = wrapper.vm.$.setupState
    expect(state.normalizedValue).toBe(0)
  })

  it('normalizedValue handles boundary value 100', () => {
    const wrapper = mountComp({ modelValue: 100 })
    const state = wrapper.vm.$.setupState
    expect(state.normalizedValue).toBe(100)
  })

  it('accepts a [width, height] array size without a prop-type warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountComp({ type: 'line', size: [300, 12] })
    const progress = wrapper.findComponent({ name: 'MProgress' })
    expect(progress.props('size')).toEqual([300, 12])
    expect(warn.mock.calls.some((c) => String(c[0]).includes('Invalid prop'))).toBe(false)
    warn.mockRestore()
  })
})

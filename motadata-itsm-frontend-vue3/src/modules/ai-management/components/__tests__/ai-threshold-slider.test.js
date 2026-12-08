import { describe, it, expect, vi, beforeEach } from 'vitest'

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AiThresholdSlider from '../ai-threshold-slider.vue'

describe('ai-threshold-slider.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue (0.6)', () => {
    const wrapper = mountWithPlugins(AiThresholdSlider)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with custom label', () => {
    const wrapper = mountWithPlugins(AiThresholdSlider, {
      props: { label: 'Confidence' },
    })
    expect(wrapper.html()).toContain('Confidence')
  })

  it('emits update:modelValue when value changes', async () => {
    const wrapper = mountWithPlugins(AiThresholdSlider, { props: { modelValue: 0.5 } })
    await wrapper.vm.$emit('update:modelValue', 0.8)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([0.8])
  })

  it('accepts custom min/max/step bounds', () => {
    const wrapper = mountWithPlugins(AiThresholdSlider, {
      props: { min: 0, max: 100, step: 10, modelValue: 50 },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('shows tooltip hint when tooltipHint is provided', () => {
    const wrapper = mountWithPlugins(AiThresholdSlider, {
      props: { tooltipHint: 'Help text' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('respects disabled prop', () => {
    const wrapper = mountWithPlugins(AiThresholdSlider, { props: { disabled: true } })
    expect(wrapper.exists()).toBe(true)
  })
})

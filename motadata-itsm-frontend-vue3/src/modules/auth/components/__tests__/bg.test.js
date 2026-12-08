import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import Background from '../bg.vue'

describe('Background (bg.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders a div with class "background"', () => {
    const wrapper = shallowMount(Background)
    expect(wrapper.find('.background').exists()).toBe(true)
  })

  it('has component name "Background"', () => {
    const wrapper = shallowMount(Background)
    expect(wrapper.vm.$options.name).toBe('Background')
  })
})

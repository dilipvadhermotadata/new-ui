import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import GenericResultRenderer from '../tool-results/GenericResultRenderer.vue'

describe('GenericResultRenderer', () => {
  it('renders without errors', () => {
    const wrapper = mount(GenericResultRenderer, { props: { result: null } })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders string result as text', () => {
    const wrapper = mount(GenericResultRenderer, { props: { result: 'hello' } })
    expect(wrapper.text()).toContain('hello')
  })

  it('renders object result as JSON', () => {
    const wrapper = mount(GenericResultRenderer, { props: { result: { a: 1 } } })
    expect(wrapper.find('pre').exists()).toBe(true)
    expect(wrapper.text()).toContain('"a": 1')
  })

  it('renders number result', () => {
    const wrapper = mount(GenericResultRenderer, { props: { result: 42 } })
    expect(wrapper.text()).toContain('42')
  })

  it('renders array as JSON', () => {
    const wrapper = mount(GenericResultRenderer, { props: { result: [1, 2] } })
    expect(wrapper.find('pre').exists()).toBe(true)
  })
})

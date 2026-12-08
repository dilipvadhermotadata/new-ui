import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import ErrorResultRenderer from '../tool-results/ErrorResultRenderer.vue'

describe('ErrorResultRenderer', () => {
  it('renders without errors', () => {
    const wrapper = mount(ErrorResultRenderer, { props: { result: null } })
    expect(wrapper.exists()).toBe(true)
  })

  it('shows default message for null result', () => {
    const wrapper = mount(ErrorResultRenderer, { props: { result: null } })
    expect(wrapper.text()).toContain('unknown_error_occurred')
  })

  it('shows string error directly', () => {
    const wrapper = mount(ErrorResultRenderer, { props: { result: 'Some error' } })
    expect(wrapper.text()).toContain('Some error')
  })

  it('extracts userMessage from object', () => {
    const wrapper = mount(ErrorResultRenderer, {
      props: { result: { userMessage: 'User facing error' } },
    })
    expect(wrapper.text()).toContain('User facing error')
  })

  it('extracts error from MCP tool format', () => {
    const wrapper = mount(ErrorResultRenderer, {
      props: { result: "Error from MCP tool 'test': Something went wrong" },
    })
    expect(wrapper.text()).toContain('Something went wrong')
  })

  it('extracts text from TextContent format', () => {
    const wrapper = mount(ErrorResultRenderer, {
      props: { result: "Error from MCP tool 'test': [TextContent(type='text', text='Bad input')]" },
    })
    expect(wrapper.text()).toContain('Bad input')
  })

  it('handles JSON string with message', () => {
    const wrapper = mount(ErrorResultRenderer, {
      props: { result: JSON.stringify({ message: 'JSON error' }) },
    })
    expect(wrapper.text()).toContain('JSON error')
  })

  it('handles object with error field', () => {
    const wrapper = mount(ErrorResultRenderer, {
      props: { result: { error: 'Field error' } },
    })
    expect(wrapper.text()).toContain('Field error')
  })
})

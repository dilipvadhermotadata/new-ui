import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('../components/error-page-shell.vue', () => ({
  default: {
    name: 'ErrorPageShell',
    props: ['code', 'tag', 'heading', 'description', 'ctaText'],
    template: '<div class="shell" />',
  },
}))

import PageTimeout from '../_timeout.vue'

const shell = () => shallowMount(PageTimeout).findComponent({ name: 'ErrorPageShell' })

describe('_timeout.vue', () => {
  it('renders the shared error shell', () => {
    expect(shell().exists()).toBe(true)
  })

  it('uses 408 as the status code, not a 404 or 500', () => {
    expect(shell().props('code')).toBe('408')
  })

  it('labels the page from the timeout translation keys', () => {
    const s = shell()
    expect(s.props('tag')).toBe('error_timeout_tag')
    expect(s.props('heading')).toBe('error_timeout_heading')
    expect(s.props('description')).toBe('error_timeout_description')
  })

  it('leaves the cta to the shell default', () => {
    expect(shell().props('ctaText')).toBeUndefined()
  })

  it('takes no props of its own — the page is entirely static', () => {
    expect(Object.keys(PageTimeout.props || {})).toHaveLength(0)
  })
})

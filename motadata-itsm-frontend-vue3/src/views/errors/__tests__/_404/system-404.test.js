import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('../../components/error-page-shell.vue', () => ({
  default: {
    name: 'ErrorPageShell',
    props: ['code', 'tag', 'heading', 'description', 'ctaText'],
    template: '<div class="shell" />',
  },
}))

import System404 from '../../_404/system-404.vue'

const shell = () => shallowMount(System404).findComponent({ name: 'ErrorPageShell' })

describe('system-404.vue', () => {
  it('renders the shared error shell with the 404 code', () => {
    expect(shell().props('code')).toBe('404')
  })

  it('labels the page from the 404 translation keys', () => {
    const s = shell()
    expect(s.props('tag')).toBe('error_404_tag')
    expect(s.props('heading')).toBe('error_404_heading')
    expect(s.props('description')).toBe('error_404_description')
  })

  it('leaves the cta to the shell default', () => {
    expect(shell().props('ctaText')).toBeUndefined()
  })

  it('accepts an optional resource prop without changing the shell', () => {
    const s = shallowMount(System404, { props: { resource: 'ticket' } }).findComponent({
      name: 'ErrorPageShell',
    })
    expect(s.props('code')).toBe('404')
  })
})

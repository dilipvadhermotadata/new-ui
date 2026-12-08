import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const currentRoute = vi.hoisted(() => ({ query: {} }))

vi.mock('vue-router', () => ({ useRoute: () => currentRoute }))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('../../components/error-page-shell.vue', () => ({
  default: {
    name: 'ErrorPageShell',
    props: ['code', 'tag', 'heading', 'description', 'ctaText'],
    template: '<div class="shell" />',
  },
}))

import System500 from '../../_500/system-500.vue'

const shell = () => shallowMount(System500).findComponent({ name: 'ErrorPageShell' })

describe('system-500.vue', () => {
  beforeEach(() => {
    currentRoute.query = {}
  })

  it('renders the shared error shell with the 500 code', () => {
    expect(shell().props('code')).toBe('500')
  })

  it('heads the page with the 500 key', () => {
    expect(shell().props('heading')).toBe('oops')
  })

  it('falls back to the standard 500 message when the url carries none', () => {
    expect(shell().props('description')).toBe('500_message')
  })

  it('prefers a message passed in the url, so callers can explain the outcome', () => {
    currentRoute.query = { message: 'Your export is ready.' }
    expect(shell().props('description')).toBe('Your export is ready.')
  })

  it('ignores an empty message and keeps the standard one', () => {
    currentRoute.query = { message: '' }
    expect(shell().props('description')).toBe('500_message')
  })

  it('overrides the cta with the go-home label', () => {
    expect(shell().props('ctaText')).toBe('go_to_home')
  })
})

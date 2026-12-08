import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockLogo = vi.hoisted(() => ({ value: '/images/tenant-logo.png' }))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    get logo() {
      return mockLogo.value
    },
  }),
}))

import AuthPageShell from '../auth-page-shell.vue'

const stubs = {
  FlotoLink: {
    name: 'FlotoLink',
    props: { to: { type: [String, Object], default: undefined } },
    template: '<a class="floto-link"><slot /></a>',
  },
}

const mountShell = (props = {}, slots = {}) =>
  shallowMount(AuthPageShell, { props, slots, global: { stubs } })

describe('AuthPageShell', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockLogo.value = '/images/tenant-logo.png'
  })

  it('renders its default slot inside the card', () => {
    const wrapper = mountShell({}, { default: '<p class="page-body">Sign in</p>' })
    const card = wrapper.find('.auth-card')
    expect(card.exists()).toBe(true)
    expect(card.find('.page-body').text()).toBe('Sign in')
  })

  it('defaults the card width to 440px', () => {
    const wrapper = mountShell()
    expect(wrapper.find('.auth-card').attributes('style')).toBe('max-width: 440px;')
  })

  it('honours an explicit card width', () => {
    const wrapper = mountShell({ maxWidth: 480 })
    expect(wrapper.find('.auth-card').attributes('style')).toBe('max-width: 480px;')
  })

  it('shows the tenant logo above the card by default', () => {
    const wrapper = mountShell()
    const logo = wrapper.find('.auth-logo img')
    expect(logo.exists()).toBe(true)
    expect(logo.attributes('src')).toBe('/images/tenant-logo.png')
    expect(logo.attributes('alt')).toBe('logo')
  })

  it('links the logo back to the home route', () => {
    const wrapper = mountShell()
    expect(wrapper.findComponent({ name: 'FlotoLink' }).props('to')).toBe('/')
  })

  it('falls back to the Motadata logo when the tenant has none', () => {
    mockLogo.value = null
    const wrapper = mountShell()
    expect(wrapper.find('.auth-logo img').attributes('src')).toBe('/images/motadata_full.png')
  })

  it('hides the logo when the page asks for it to be suppressed', () => {
    const wrapper = mountShell({ showLogo: false })
    expect(wrapper.find('.auth-logo').exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
    expect(wrapper.find('.auth-card').exists()).toBe(true)
  })

  it('renders the decorative background pattern behind the content', () => {
    const wrapper = mountShell()
    expect(wrapper.find('.auth-bg').attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('svg.auth-bg-pattern').exists()).toBe(true)
  })
})

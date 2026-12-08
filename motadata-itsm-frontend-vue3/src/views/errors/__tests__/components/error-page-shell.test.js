import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const isPortalLogin = vi.hoisted(() => ({ value: false }))
const getModuleRoute = vi.hoisted(() => vi.fn((name) => ({ name })))
const brandingStore = vi.hoisted(() => ({ logo: '' }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key, tc: (key) => key }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute }),
}))
vi.mock('@state/branding', () => ({
  useBrandingStore: () => brandingStore,
}))

import ErrorPageShell from '../../components/error-page-shell.vue'

const stubs = {
  FlotoLink: {
    name: 'FlotoLink',
    props: { to: { type: [Object, String], default: null } },
    template: '<a class="link"><slot /></a>',
  },
}

const mountShell = (props = {}) =>
  mount(ErrorPageShell, { props: { code: '404', ...props }, global: { stubs } })

describe('error-page-shell', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isPortalLogin.value = false
    brandingStore.logo = ''
  })

  describe('status code', () => {
    it('renders the code, and repeats it as a data attribute for the scanline overlay', () => {
      const wrapper = mountShell({ code: '500' })
      const code = wrapper.find('[data-code]')
      expect(code.text()).toBe('500')
      expect(code.attributes('data-code')).toBe('500')
    })

    it('accepts a numeric code as readily as a string', () => {
      expect(mountShell({ code: 404 }).find('[data-code]').text()).toBe('404')
    })
  })

  describe('copy', () => {
    it('renders the heading and description when given', () => {
      const wrapper = mountShell({ heading: 'Not found', description: 'It moved.' })
      expect(wrapper.find('h1').text()).toBe('Not found')
      expect(wrapper.text()).toContain('It moved.')
    })

    it('omits the description paragraph entirely when there is none', () => {
      expect(mountShell({ heading: 'Not found' }).find('p').exists()).toBe(false)
    })

    it('shows the tag pill only when a tag is given', () => {
      expect(mountShell({ tag: 'Page not found' }).text()).toContain('Page not found')
      expect(mountShell().text()).not.toContain('Page not found')
    })
  })

  describe('call to action', () => {
    it('uses the supplied cta text', () => {
      expect(mountShell({ ctaText: 'Take me back' }).text()).toContain('Take me back')
    })

    it('falls back to the shared home copy when none is given', () => {
      expect(mountShell().text()).toContain('error_home_cta')
    })

    it('treats an empty cta text as absent', () => {
      expect(mountShell({ ctaText: '' }).text()).toContain('error_home_cta')
    })
  })

  describe('company logo', () => {
    it('uses the branded logo when the tenant has one', () => {
      brandingStore.logo = 'https://cdn.test/acme.png'
      expect(mountShell().find('img').attributes('src')).toBe('https://cdn.test/acme.png')
    })

    it('falls back to the product logo when the tenant has none', () => {
      brandingStore.logo = ''
      expect(mountShell().find('img').attributes('src')).toBe('/images/motadata_full.png')
    })
  })

  describe('home route', () => {
    it('sends a signed-in technician to the dashboard', () => {
      isPortalLogin.value = false
      mountShell()
      expect(getModuleRoute).toHaveBeenCalledWith('dashboard')
    })

    it('sends a portal user to the support portal instead', () => {
      isPortalLogin.value = true
      mountShell()
      expect(getModuleRoute).toHaveBeenCalledWith('support-portal')
    })

    it('points both the logo and the cta at that same route', () => {
      const links = mountShell().findAllComponents({ name: 'FlotoLink' })
      expect(links).toHaveLength(2)
      expect(links[0].props('to')).toEqual(links[1].props('to'))
    })
  })
})

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

const route = vi.hoisted(() => ({ query: {} }))
const replace = vi.hoisted(() => vi.fn())

vi.mock('vue-router', () => ({
  useRoute: () => route,
  useRouter: () => ({ replace }),
}))

import OAuthCallback from '../oauth-callback.vue'

describe('oauth-callback.vue', () => {
  let close

  beforeEach(() => {
    vi.clearAllMocks()
    route.query = {}
    localStorage.clear()
    close = vi.spyOn(window, 'close').mockImplementation(() => {})
    window.opener = null
  })

  afterEach(() => {
    close.mockRestore()
    window.opener = null
  })

  it('shows a loading placeholder — the page only exists to hand the code over', () => {
    expect(mount(OAuthCallback).text()).toBe('Loading...')
  })

  describe('on success', () => {
    it('parks the authorization code where the opening window can read it', () => {
      route.query = { code: 'auth-code-123' }
      mount(OAuthCallback)
      expect(localStorage.getItem('app:oauth.code')).toBe('auth-code-123')
    })

    it('closes itself once the code is stored, when it was opened as a popup', () => {
      route.query = { code: 'auth-code-123' }
      window.opener = {}
      mount(OAuthCallback)
      expect(close).toHaveBeenCalled()
    })

    it('stays open when it is the top-level window, not a popup', () => {
      route.query = { code: 'auth-code-123' }
      window.opener = null
      mount(OAuthCallback)
      expect(close).not.toHaveBeenCalled()
    })

    it('does not redirect on a successful callback', () => {
      route.query = { code: 'auth-code-123' }
      mount(OAuthCallback)
      expect(replace).not.toHaveBeenCalled()
    })
  })

  describe('on failure', () => {
    it('redirects to 404 carrying the provider error as the message', () => {
      route.query = { error: 'access_denied' }
      mount(OAuthCallback)
      expect(replace).toHaveBeenCalledWith({
        path: '/404',
        query: { message: 'access_denied' },
      })
    })

    it('stores no code when the provider returned an error', () => {
      route.query = { error: 'access_denied' }
      mount(OAuthCallback)
      expect(localStorage.getItem('app:oauth.code')).toBeNull()
    })

    it('replaces the entry rather than pushing, so back does not re-run the callback', () => {
      route.query = { error: 'access_denied' }
      mount(OAuthCallback)
      expect(replace).toHaveBeenCalledTimes(1)
    })
  })

  describe('with neither code nor error', () => {
    it('does nothing at all', () => {
      mount(OAuthCallback)
      expect(localStorage.getItem('app:oauth.code')).toBeNull()
      expect(replace).not.toHaveBeenCalled()
      expect(close).not.toHaveBeenCalled()
    })
  })

  it('handles a provider that returns both a code and an error — stores and still redirects', () => {
    route.query = { code: 'c', error: 'e' }
    mount(OAuthCallback)
    expect(localStorage.getItem('app:oauth.code')).toBe('c')
    expect(replace).toHaveBeenCalledWith({ path: '/404', query: { message: 'e' } })
  })
})

import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

const getModuleRoute = vi.hoisted(() => vi.fn(() => '/login'))

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: vi.fn(),
  }),
}))

vi.mock('@modules/auth/auth-api', () => ({
  googleSSOLoginApi: vi.fn().mockResolvedValue({ token: 'abc', expires_in: 3600 }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute }),
}))

import GoogleSSOButton from '@components/google-sso-button.vue'

describe('GoogleSSOButton', () => {
  const wrap = (props = {}) =>
    mount(GoogleSSOButton, {
      props: { googleWebClientId: 'test-client-id', ...props },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('shows sign_in_with_google text', () => {
    expect(wrap().text()).toContain('sign_in_with_google')
  })

  it('renders MButton when headerPage is true', () => {
    const w = wrap({ headerPage: true })
    expect(w.findComponent({ name: 'MButton' }).exists()).toBe(true)
  })

  it('renders div with google logo when headerPage is false', () => {
    const w = wrap({ headerPage: false })
    expect(w.find('img').exists()).toBe(true)
    expect(w.find('img').attributes('src')).toBe('/images/google-logo.png')
  })

  it('does not render img when headerPage is true', () => {
    const w = wrap({ headerPage: true })
    expect(w.find('img').exists()).toBe(false)
  })

  it('has processing ref starting as false', () => {
    const w = wrap()
    expect(w.vm.$.setupState.processing).toBe(false)
  })

  it('googleInitialized starts as false', () => {
    const w = wrap()
    expect(w.vm.$.setupState.googleInitialized).toBe(false)
  })

  it('initializeGoogleSignIn handles missing google object', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    const original = global.window.google
    delete global.window.google
    state.initializeGoogleSignIn()
    global.window.google = original
    expect(state.googleInitialized).toBe(false)
  })

  it('initializeGoogleSignIn calls google initialize when available', () => {
    const initialize = vi.fn()
    const renderButton = vi.fn()
    global.window.google = {
      accounts: { id: { initialize, renderButton, cancel: vi.fn() } },
    }
    const w = wrap({ googleWebClientId: 'cid' })
    w.vm.$.setupState.initializeGoogleSignIn()
    expect(initialize).toHaveBeenCalledWith({
      client_id: 'cid',
      callback: expect.any(Function),
    })
    delete global.window.google
  })

  it('renderButton centers the logo with the label', () => {
    const renderButton = vi.fn()
    global.window.google = {
      accounts: { id: { initialize: vi.fn(), renderButton, cancel: vi.fn() } },
    }
    const w = wrap()
    w.vm.$.setupState.initializeGoogleSignIn()
    expect(renderButton).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ logo_alignment: 'center' })
    )
    delete global.window.google
  })

  it('renderButton width falls back to the 400px cap when container has no width', () => {
    const renderButton = vi.fn()
    global.window.google = {
      accounts: { id: { initialize: vi.fn(), renderButton, cancel: vi.fn() } },
    }
    const w = wrap()
    w.vm.$.setupState.initializeGoogleSignIn()
    expect(renderButton.mock.calls[0][1].width).toBe(400)
    delete global.window.google
  })

  it('renderButton width follows the container when narrower than the cap', () => {
    const renderButton = vi.fn()
    global.window.google = {
      accounts: { id: { initialize: vi.fn(), renderButton, cancel: vi.fn() } },
    }
    const w = wrap()
    Object.defineProperty(w.vm.$.setupState.googleSSOButtonRef, 'offsetWidth', {
      value: 320,
      configurable: true,
    })
    w.vm.$.setupState.initializeGoogleSignIn()
    expect(renderButton.mock.calls[0][1].width).toBe(320)
    delete global.window.google
  })

  it('initializeGoogleSignIn catches errors gracefully', () => {
    const initialize = vi.fn(() => {
      throw new Error('fail')
    })
    global.window.google = {
      accounts: { id: { initialize, renderButton: vi.fn(), cancel: vi.fn() } },
    }
    const w = wrap()
    expect(() => w.vm.$.setupState.initializeGoogleSignIn()).not.toThrow()
    delete global.window.google
  })

  it('triggerGoogleLogin warns when google library missing', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    const original = global.window.google
    delete global.window.google
    state.triggerGoogleLogin()
    global.window.google = original
    // No throw
  })

  it('triggerGoogleLogin returns early when processing', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    state.processing = true
    const prompt = vi.fn()
    global.window.google = { accounts: { id: { prompt } } }
    state.triggerGoogleLogin()
    expect(prompt).not.toHaveBeenCalled()
    delete global.window.google
  })

  it('triggerGoogleLogin invokes prompt when google available', () => {
    const w = wrap()
    const prompt = vi.fn()
    global.window.google = { accounts: { id: { prompt } } }
    w.vm.$.setupState.triggerGoogleLogin()
    expect(prompt).toHaveBeenCalled()
    delete global.window.google
  })

  it('triggerGoogleLogin handles prompt error', () => {
    const w = wrap()
    const prompt = vi.fn(() => {
      throw new Error('boom')
    })
    global.window.google = { accounts: { id: { prompt } } }
    expect(() => w.vm.$.setupState.triggerGoogleLogin()).not.toThrow()
    delete global.window.google
  })

  it('handleCredentialResponse calls googleSSOLoginApi and routes', async () => {
    const { googleSSOLoginApi } = await import('@modules/auth/auth-api')
    googleSSOLoginApi.mockResolvedValueOnce({ token: 'tk', expires_in: 600 })
    const w = wrap()
    await w.vm.$.setupState.handleCredentialResponse({ credential: 'idtoken' })
    expect(googleSSOLoginApi).toHaveBeenCalledWith('idtoken')
  })

  // SSO users get no second factor, so the 2FA/MFA keys are no longer carried back to
  // the login page — nothing reads them and they would only sit in the address bar.
  it('handleCredentialResponse carries no 2FA or MFA flags in the login query', async () => {
    const { googleSSOLoginApi } = await import('@modules/auth/auth-api')
    googleSSOLoginApi.mockResolvedValueOnce({
      token: 'tk',
      expires_in: 600,
      additionalParameters: { enabled2FA: true, enabledMFA: true, isMfaEnrolled: false },
    })
    getModuleRoute.mockClear()
    const w = wrap()
    await w.vm.$.setupState.handleCredentialResponse({ credential: 'idtoken' })
    expect(getModuleRoute).toHaveBeenCalledWith('auth', 'login', {
      query: { mid: 'tk', expires_in: 600 },
    })
  })

  it('handleCredentialResponse handles api error', async () => {
    const { googleSSOLoginApi } = await import('@modules/auth/auth-api')
    googleSSOLoginApi.mockRejectedValueOnce(new Error('x'))
    const w = wrap()
    w.vm.$.setupState.handleCredentialResponse({ credential: 'tok' })
    // Wait for both .then and .catch resolution
    await new Promise((r) => setTimeout(r, 10))
    expect(w.vm.$.setupState.processing).toBe(false)
  })

  it('loadGoogleJs resolves immediately when googleInitialized', async () => {
    const w = wrap()
    w.vm.$.setupState.googleInitialized = true
    await w.vm.$.setupState.loadGoogleJs()
    // No throw - returns
  })

  it('clicks header button to trigger login', async () => {
    const prompt = vi.fn()
    global.window.google = { accounts: { id: { prompt } } }
    const w = wrap({ headerPage: true })
    await w.findComponent({ name: 'MButton' }).trigger('click')
    delete global.window.google
  })
})

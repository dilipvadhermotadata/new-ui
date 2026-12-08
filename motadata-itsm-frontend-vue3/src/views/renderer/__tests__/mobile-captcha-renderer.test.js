import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const route = vi.hoisted(() => ({ query: {} }))
const execute = vi.hoisted(() => vi.fn())
const load = vi.hoisted(() => vi.fn())

vi.mock('vue-router', () => ({ useRoute: () => route }))
vi.mock('recaptcha-v3', () => ({ load }))

import MobileCaptchaRenderer from '../mobile-captcha-renderer.vue'

describe('mobile-captcha-renderer.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    route.query = { site_key: 'site-key-1' }
    execute.mockResolvedValue('captcha-token')
    load.mockResolvedValue({ execute })
    window.Recaptcha = { postMessage: vi.fn() }
  })

  afterEach(() => {
    delete window.Recaptcha
  })

  it('renders nothing visible — the page exists only to run the captcha', () => {
    expect(mount(MobileCaptchaRenderer).text()).toBe('')
  })

  it('loads recaptcha with the site key handed over by the mobile app', async () => {
    mount(MobileCaptchaRenderer)
    await flushPromises()
    expect(load).toHaveBeenCalledWith('site-key-1')
  })

  it('executes the submit action once recaptcha has loaded', async () => {
    mount(MobileCaptchaRenderer)
    await flushPromises()
    expect(execute).toHaveBeenCalledWith('submit')
  })

  it('posts the token back to the native webview bridge', async () => {
    mount(MobileCaptchaRenderer)
    await flushPromises()
    expect(window.Recaptcha.postMessage).toHaveBeenCalledWith('captcha-token')
  })

  it('does nothing without a site key, rather than loading recaptcha undefined', async () => {
    route.query = {}
    mount(MobileCaptchaRenderer)
    await flushPromises()
    expect(load).not.toHaveBeenCalled()
  })

  it('survives a webview that exposes no bridge — the token is simply not posted', async () => {
    delete window.Recaptcha
    const wrapper = mount(MobileCaptchaRenderer)
    await flushPromises()
    expect(execute).toHaveBeenCalledWith('submit')
    expect(wrapper.vm.$.setupState.token).toBe('captcha-token')
  })

  it('keeps the loaded instance and the token on the component', async () => {
    const wrapper = mount(MobileCaptchaRenderer)
    await flushPromises()
    expect(wrapper.vm.$.setupState.token).toBe('captcha-token')
    expect(wrapper.vm.$.setupState.recaptcha).toEqual({ execute })
  })

  it('starts with an empty token before recaptcha answers', () => {
    load.mockReturnValue(new Promise(() => {}))
    const wrapper = mount(MobileCaptchaRenderer)
    expect(wrapper.vm.$.setupState.token).toBe('')
    expect(wrapper.vm.$.setupState.recaptcha).toBeUndefined()
  })
})

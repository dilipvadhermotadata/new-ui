import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const ctl = vi.hoisted(() => ({
  saas: null,
  base: null,
  notify: { errorNotification: null, successNotification: null },
}))
vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  ctl.saas = ref(false)
  return { useLicenseComputed: () => ({ isSaasApplication: ctl.saas }) }
})
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  ctl.base = ref({ baseUrl: { value: 'https://app.example.com' } })
  return { usePreferenceComputed: () => ({ tenantPrefrences: ctl.base }) }
})
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: (...a) => ctl.notify.errorNotification(...a),
    successNotification: (...a) => ctl.notify.successNotification(...a),
  }),
}))
const api = vi.hoisted(() => ({ createCredentialsApi: vi.fn(), testCredentialsApi: vi.fn() }))
vi.mock('@/modules/asset-management/api/credentials-api', () => api)

const { TestBtn, FormStub, DrawerStub, actionProps } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  const actionProps = {
    submit: null,
    hide: null,
    validate: null,
    validateSilently: null,
    processing: false,
  }
  return {
    actionProps,
    TestBtn: defineComponent({
      name: 'TestConnectionBtn',
      props: [
        'validate',
        'validateSilently',
        'testConnection',
        'item',
        'credentialType',
        'processing',
      ],
      setup: () => () => h('div', { class: 'test-btn' }),
    }),
    FormStub: defineComponent({
      name: 'CredentialsForm',
      props: ['formData', 'resetForm', 'oauthUrl', 'scope'],
      setup: () => () => h('div', { class: 'cred-form' }),
    }),
    DrawerStub: defineComponent({
      name: 'FlotoDrawerForm',
      props: ['open'],
      emits: ['cancel', 'submit'],
      setup:
        (_, { slots }) =>
        () =>
          h('div', { class: 'drawer' }, [
            slots.header?.(),
            slots.default?.(),
            slots.actions?.(actionProps),
          ]),
    }),
  }
})
vi.mock(
  '@/modules/asset-management/components/discovery-component/test-connection-btn.vue',
  () => ({ __esModule: true, default: TestBtn })
)
vi.mock('@/modules/asset-management/components/discovery-component/credentials-form.vue', () => ({
  __esModule: true,
  default: FormStub,
}))

import CredentialDrawer from '../credential-drawer.vue'

let wrappers = []
let errors = []
const mountIt = () => {
  const wrapper = mount(CredentialDrawer, {
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: { FlotoDrawerForm: DrawerStub },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}
const drawer = (w) => w.findComponent(DrawerStub)
const form = (w) => w.findComponent(FormStub)
const saveBtn = (w) => w.findAll('.stub-MButton').find((b) => b.text() === 'save')
const open = async (w) => {
  await w.find('.stub-FlotoAnchorLink').trigger('click')
  vi.advanceTimersByTime(400)
  await flushPromises()
}

beforeEach(() => {
  vi.useFakeTimers()
  errors = []
  localStorage.clear()
  ctl.saas.value = false
  ctl.base.value = { baseUrl: { value: 'https://app.example.com' } }
  ctl.notify.errorNotification = vi.fn()
  ctl.notify.successNotification = vi.fn()
  api.createCredentialsApi.mockReset().mockResolvedValue({ id: 5 })
  api.testCredentialsApi.mockReset().mockResolvedValue({ discovered: true })
  actionProps.submit = vi.fn()
  actionProps.hide = vi.fn()
  actionProps.validate = vi.fn(() => Promise.resolve())
  actionProps.validateSilently = vi.fn()
  vi.spyOn(window, 'open')
    .mockImplementation(() => null)
    .mockClear()
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  vi.useRealTimers()
  vi.restoreAllMocks()
  expect(errors).toEqual([])
})

describe('opening', () => {
  it('opens after the trigger animation with a fresh WMI default', async () => {
    const w = mountIt()
    await w.find('.stub-FlotoAnchorLink').trigger('click')
    expect(drawer(w).props('open')).toBe(false)
    expect(form(w).props('formData')).toEqual({
      discoveryType: 'wmi',
      securityLevel: 'private_authentication',
    })
    vi.advanceTimersByTime(400)
    await flushPromises()
    expect(drawer(w).props('open')).toBe(true)
  })

  it('links to the credentials guide', () => {
    expect(mountIt().find('#credential-drawer-docs-link').attributes('href')).toContain(
      'docs.motadata.com'
    )
  })

  it('cancel closes the drawer', async () => {
    const w = mountIt()
    await open(w)
    drawer(w).vm.$emit('cancel')
    await flushPromises()
    expect(drawer(w).props('open')).toBe(false)
  })

  it('builds the OAuth redirect from the tenant base URL, tolerating a missing one', () => {
    expect(form(mountIt()).props('oauthUrl')).toBe('https://app.example.com/oauth/callback')
    ctl.base.value = {}
    expect(form(mountIt()).props('oauthUrl')).toBe('/oauth/callback')
  })
})

describe('saving', () => {
  it('creates the credential, closes, and hands it to the parent', async () => {
    const w = mountIt()
    await open(w)
    drawer(w).vm.$emit('submit')
    await flushPromises()
    expect(api.createCredentialsApi).toHaveBeenCalledWith({
      discoveryType: 'wmi',
      securityLevel: 'private_authentication',
    })
    expect(w.emitted('refresh')[0][0]).toEqual({ id: 5 })
    expect(drawer(w).props('open')).toBe(false)
  })

  it('stays open when saving fails', async () => {
    api.createCredentialsApi.mockRejectedValue(new Error('dup'))
    const w = mountIt()
    await open(w)
    drawer(w).vm.$emit('submit')
    await flushPromises()
    expect(w.emitted('refresh')).toBeUndefined()
    expect(drawer(w).props('open')).toBe(true)
    expect(errors).toHaveLength(1)
    errors = []
  })

  it('Save submits the form straight away for ordinary credential types', async () => {
    const w = mountIt()
    await open(w)
    await saveBtn(w).trigger('click')
    expect(actionProps.submit).toHaveBeenCalledTimes(1)
    expect(window.open).not.toHaveBeenCalled()
  })

  it('Cancel hides the drawer', async () => {
    const w = mountIt()
    await open(w)
    await w
      .findAll('.stub-MButton')
      .find((b) => b.text() === 'cancel')
      .trigger('click')
    expect(actionProps.hide).toHaveBeenCalled()
  })

  it('form edits replace the working credential', async () => {
    const w = mountIt()
    await open(w)
    form(w).props('resetForm')({ discoveryType: 'ssh', name: 'box' })
    await flushPromises()
    drawer(w).vm.$emit('submit')
    await flushPromises()
    expect(api.createCredentialsApi).toHaveBeenCalledWith({ discoveryType: 'ssh', name: 'box' })
  })
})

describe('OAuth credentials', () => {
  const oauth = {
    discoveryType: 'oauth',
    authUrl: 'https://idp/auth',
    clientId: 'cid',
    scope: 'a b',
  }

  it('opens the provider consent page, waits for the code, then submits with it', async () => {
    const popup = { close: vi.fn() }
    window.open.mockReturnValue(popup)
    const w = mountIt()
    await open(w)
    form(w).props('resetForm')(oauth)
    await flushPromises()
    await saveBtn(w).trigger('click')
    await flushPromises()
    expect(actionProps.validate).toHaveBeenCalled()
    const [url, target] = window.open.mock.calls[0]
    expect(target).toBe('_blank')
    expect(url).toContain('https://idp/auth?client_id=cid')
    expect(url).toContain('redirect_uri=https://app.example.com/oauth/callback')
    expect(url).toContain('scope=a%20b')
    expect(url).toContain('response_type=code')
    expect(actionProps.submit).not.toHaveBeenCalled()
    expect(w.vm.$.setupState.submitProcessing).toBe(true)

    vi.advanceTimersByTime(2000)
    await flushPromises()
    expect(actionProps.submit).not.toHaveBeenCalled()
    localStorage.setItem('app:oauth.code', 'CODE123')
    vi.advanceTimersByTime(2000)
    await flushPromises()
    expect(popup.close).toHaveBeenCalled()
    expect(actionProps.submit).toHaveBeenCalledTimes(1)
    expect(w.vm.$.setupState.formData.code).toBe('CODE123')
    expect(w.vm.$.setupState.submitProcessing).toBe(false)
  })

  it('clears a stale code before starting', async () => {
    localStorage.setItem('app:oauth.code', 'OLD')
    window.open.mockReturnValue({ close: vi.fn() })
    const w = mountIt()
    await open(w)
    form(w).props('resetForm')(oauth)
    await saveBtn(w).trigger('click')
    await flushPromises()
    expect(localStorage.getItem('app:oauth.code')).toBeNull()
  })
})

describe('test connection', () => {
  it('offers it for testable types on non-SaaS installs', async () => {
    const w = mountIt()
    await open(w)
    expect(w.findComponent(TestBtn).props('credentialType')).toBe('wmi')
    expect(w.findComponent(TestBtn).props('validate')).toBe(actionProps.validate)
  })

  it.each([
    ['SaaS installs', () => (ctl.saas.value = true), 'wmi'],
    ['non-testable types', () => {}, 'google_workspace'],
  ])('is hidden for %s', async (_n, setup, type) => {
    setup()
    const w = mountIt()
    await open(w)
    form(w).props('resetForm')({ discoveryType: type })
    await flushPromises()
    expect(w.findComponent(TestBtn).exists()).toBe(false)
  })

  const run = async (response) => {
    api.testCredentialsApi.mockResolvedValue(response)
    const w = mountIt()
    await open(w)
    w.findComponent(TestBtn).props('testConnection')({
      item: { user: 'u' },
      ipAddress: '10.0.0.1',
      pollerId: 3,
    })
    expect(w.vm.$.setupState.testProcessing).toBe(true)
    await flushPromises()
    expect(api.testCredentialsApi).toHaveBeenCalledWith({
      credentialRest: { user: 'u' },
      ipAddress: '10.0.0.1',
      pollerId: 3,
    })
    expect(w.vm.$.setupState.testProcessing).toBe(false)
    return w
  }

  it('reports a successful connection', async () => {
    await run({ discovered: true })
    expect(ctl.notify.successNotification).toHaveBeenCalledWith({ message: 'connection_success' })
  })

  it('reports the server error for a failed connection', async () => {
    await run({ discovered: false, errorMsg: 'timeout' })
    expect(ctl.notify.errorNotification).toHaveBeenCalledWith({
      message: 'no_data_message',
      description: 'timeout',
    })
  })

  it('falls back to a dash when the server gives no reason', async () => {
    await run({ discovered: false })
    expect(ctl.notify.errorNotification).toHaveBeenCalledWith({
      message: 'no_data_message',
      description: '---',
    })
  })
})

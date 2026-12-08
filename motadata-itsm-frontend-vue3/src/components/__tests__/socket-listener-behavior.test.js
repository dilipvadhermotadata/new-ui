import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const h = vi.hoisted(() => {
  const stores = {}
  const mk = (extra = {}) => ({ fetch: vi.fn().mockResolvedValue(), ...extra })
  Object.assign(stores, {
    preference: mk({ fetchTenantPreference: vi.fn().mockResolvedValue() }),
    branding: mk(),
    currency: mk({ fetch: undefined, fetchAll: vi.fn().mockResolvedValue() }),
    aiGovernance: mk({ fetchConfig: vi.fn().mockResolvedValue() }),
    organization: mk({ fetch: vi.fn().mockRejectedValue(new Error('boom')) }),
    form: mk(),
    status: mk(),
    category: mk(),
    page: mk(),
    userGroup: mk(),
    fieldMapping: mk(),
  })
  const store = (name) => () => stores[name]
  return {
    stores,
    store,
    push: vi.fn(),
    stomp: { subscribe: vi.fn(), disconnect: vi.fn(), connect: vi.fn(), debug: null },
    auth: { user: { id: 7 }, logout: vi.fn() },
    link: { link: null },
  }
})

vi.mock('sockjs-client', () => ({
  default: vi.fn(function (url) {
    this.url = url
  }),
}))
vi.mock('webstomp-client', () => ({ default: { over: vi.fn(() => h.stomp) } }))
vi.mock('@utils/emitter', () => ({ default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() } }))
vi.mock('@utils/desktop-notifications', () => ({
  getNotificationPermission: vi.fn(),
  showDesktopNotification: vi.fn(),
}))
vi.mock('@data/notification', () => ({
  transformNotification: vi.fn((b) => ({ refModel: 'request', linkId: b.id, type: 'x' })),
}))
vi.mock('@utils/get-module-detail-link', () => ({ getDetailLinkForModule: vi.fn(() => h.link) }))
vi.mock('@utils/auth', () => ({
  token: vi.fn(() => 'tok'),
  isLoggedIn: vi.fn(() => true),
  getCurrentUser: vi.fn(() => ({ id: 7 })),
}))
vi.mock('@modules/auth/auth-api', () => ({ getMtdtHandshakeTokenApi: vi.fn() }))
vi.mock('@/state/auth/authStore', () => ({ useAuthStore: () => h.auth }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: h.push }) }))

vi.mock('@/state/preference/preferenceStore', () => ({
  usePreferenceStore: h.store('preference'),
}))
vi.mock('@/state/branding/brandingStore', () => ({ useBrandingStore: h.store('branding') }))
vi.mock('@/state/currency/currencyStore', () => ({
  useCurrencyStore: h.store('currency'),
}))
vi.mock('@/state/ai-governance/aiGovernanceStore', () => ({
  useAiGovernanceStore: h.store('aiGovernance'),
}))
vi.mock('@/state/organization/organizationStore', () => ({
  useOrganizationStore: h.store('organization'),
}))
vi.mock('@/state/form/formStore', () => ({ useFormStore: h.store('form') }))
vi.mock('@/state/status/statusStore', () => ({ useStatusStore: h.store('status') }))
vi.mock('@/state/category/categoryStore', () => ({ useCategoryStore: h.store('category') }))
vi.mock('@/state/page/pageStore', () => ({ usePageStore: h.store('page') }))
vi.mock('@/state/user-group/userGroupStore', () => ({ useUserGroupStore: h.store('userGroup') }))
vi.mock('@/state/field-mapping/fieldMappingStore', () => ({
  useFieldMappingStore: h.store('fieldMapping'),
}))

import SocketListener from '@components/socket-listener.vue'
import Constants from '@constants'
import SockJS from 'sockjs-client'
import Bus from '@utils/emitter'
import { isLoggedIn, getCurrentUser } from '@utils/auth'
import { getMtdtHandshakeTokenApi } from '@modules/auth/auth-api'
import { getNotificationPermission, showDesktopNotification } from '@utils/desktop-notifications'

const FORCE = { force: true, skipidlecheck: true }
let wrappers = []

const settle = async () => {
  for (let i = 0; i < 10; i++) await flushPromises()
}

const mountConnected = async (props = {}) => {
  const w = mount(SocketListener, {
    props,
    slots: {
      default: '<template #default="{ connected }"><i class="c">{{ connected }}</i></template>',
    },
  })
  wrappers.push(w)
  await settle()
  const onConnect = h.stomp.connect.mock.calls.at(-1)?.[1]
  if (onConnect) onConnect({})
  await settle()
  return w
}

const handler = (channel) => h.stomp.subscribe.mock.calls.find(([c]) => c === channel)[1]
const KEY = '/users/refreshvuex/key'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval', 'clearTimeout', 'clearInterval'] })
  vi.clearAllMocks()
  Object.values(h.stores).forEach((s) => Object.values(s).forEach((fn) => fn?.mockClear?.()))
  h.auth.user = { id: 7 }
  h.link = { link: null }
  isLoggedIn.mockReturnValue(true)
  getMtdtHandshakeTokenApi.mockResolvedValue({ token: 'mt' })
  getNotificationPermission.mockResolvedValue(true)
})

afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  vi.useRealTimers()
})

describe('SocketListener connection lifecycle', () => {
  it('opens a socket with the handshake token and Bearer header, then reports connected', async () => {
    const w = await mountConnected()
    expect(SockJS).toHaveBeenCalledWith(`${window.location.origin}/api/public/mtdtsocket?mtdt=mt`)
    expect(h.stomp.connect.mock.calls[0][0]).toEqual({ Authorization: 'Bearer tok' })
    expect(Bus.emit).toHaveBeenCalledWith('socket_connected')
    expect(w.find('.c').text()).toBe('true')
    expect(h.stomp.subscribe.mock.calls.map(([c]) => c)).toEqual([
      KEY,
      '/users/refreshvuex/chat',
      '/users/refreshvuex/pendingChatCount',
      '/users/refreshvuex/webnotification',
      '/users/refreshvuex/webnotification/count',
      '/users/refreshvuex/downloadhistory/status',
    ])
  })

  it('does not open a socket for a logged-out user', async () => {
    isLoggedIn.mockReturnValue(false)
    await mountConnected()
    expect(getMtdtHandshakeTokenApi).not.toHaveBeenCalled()
    expect(h.stomp.connect).not.toHaveBeenCalled()
  })

  it('retries after 2s when the handshake token cannot be fetched', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    getMtdtHandshakeTokenApi.mockRejectedValueOnce(new Error('down'))
    const w = await mountConnected()
    expect(w.find('.c').text()).toBe('false')
    expect(getMtdtHandshakeTokenApi).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(2000)
    await settle()
    expect(getMtdtHandshakeTokenApi).toHaveBeenCalledTimes(2)
    expect(h.stomp.connect).toHaveBeenCalledTimes(1)
  })

  it('retries after 2s when the STOMP connection is rejected', async () => {
    const w = await mountConnected()
    h.stomp.connect.mock.calls[0][2](new Error('closed'))
    await settle()
    expect(w.find('.c').text()).toBe('false')
    await vi.advanceTimersByTimeAsync(2000)
    await settle()
    expect(h.stomp.connect).toHaveBeenCalledTimes(2)
  })

  it('disconnects and stops the batch timer on unmount', async () => {
    const w = await mountConnected()
    w.vm.$.setupState.executableActionMap.set('branding', { eventType: 'branding' })
    w.unmount()
    wrappers = []
    expect(h.stomp.disconnect).toHaveBeenCalled()
    expect(Bus.off).toHaveBeenCalledWith('auth:logout', Bus.on.mock.calls[0][1])
    await vi.advanceTimersByTimeAsync(120000)
    await settle()
    expect(h.stores.branding.fetch).not.toHaveBeenCalled()
  })

  it('an auth:logout bus event closes the connection', async () => {
    const w = await mountConnected()
    Bus.on.mock.calls.find(([e]) => e === 'auth:logout')[1]()
    expect(h.stomp.disconnect).toHaveBeenCalled()
    await settle()
    expect(w.find('.c').text()).toBe('false')
  })
})

describe('SocketListener server refresh events', () => {
  it('queues events and refetches the store with a forced payload on the next batch tick', async () => {
    await mountConnected()
    handler(KEY)({ body: 'branding|' })
    await settle()
    expect(h.stores.branding.fetch).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(60000)
    await settle()
    expect(h.stores.branding.fetch).toHaveBeenCalledTimes(1)
    expect(h.stores.branding.fetch).toHaveBeenCalledWith(FORCE)
  })

  it('collapses duplicate events for the same key into one fetch', async () => {
    await mountConnected()
    handler(KEY)({ body: 'branding|' })
    handler(KEY)({ body: 'branding|' })
    await vi.advanceTimersByTimeAsync(60000)
    await settle()
    expect(h.stores.branding.fetch).toHaveBeenCalledTimes(1)
  })

  it('delays an event that carries an execution offset by that many seconds', async () => {
    await mountConnected()
    handler(KEY)({ body: 'branding|90' })
    await vi.advanceTimersByTimeAsync(60000)
    await settle()
    expect(h.stores.branding.fetch).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(90000)
    await settle()
    expect(h.stores.branding.fetch).toHaveBeenCalledTimes(1)
  })

  it('with immediate sync on, refetches straight away without queueing', async () => {
    const w = await mountConnected()
    w.vm.$.setupState.immediateSync = true
    handler(KEY)({ body: 'branding' })
    await settle()
    expect(h.stores.branding.fetch).toHaveBeenCalledWith(FORCE)
    expect(w.vm.$.setupState.executableActionMap.size).toBe(0)
  })

  it('concurrent-logout events bypass the queue and notify with the current user', async () => {
    const w = await mountConnected()
    handler(KEY)({ body: 'logoutconcurrent-tok|' })
    await settle()
    expect(Bus.emit).toHaveBeenCalledWith('logout_concurrent', { id: 7 })
    expect(h.auth.logout).not.toHaveBeenCalled()
    expect(w.vm.$.setupState.executableActionMap.size).toBe(0)
  })

  it('ignores a concurrent-logout event addressed to another session token', async () => {
    await mountConnected()
    handler(KEY)({ body: 'logoutconcurrent-other|' })
    await settle()
    expect(Bus.emit).not.toHaveBeenCalledWith('logout_concurrent', expect.anything())
  })

  it('logout event logs the user out and announces auth:logout', async () => {
    const w = await mountConnected()
    await w.vm.$.setupState.triggerAction('logout')
    expect(h.auth.logout).toHaveBeenCalledTimes(1)
    expect(Bus.emit).toHaveBeenCalledWith('auth:logout', getCurrentUser())
  })

  it.each([
    ['BRANDING', 'branding', 'fetch'],
    ['tenantpreference', 'preference', 'fetchTenantPreference'],
    ['ai_governance_config', 'aiGovernance', 'fetchConfig'],
  ])('server key %s calls %s.%s with the forced payload', async (key, store, method) => {
    const w = await mountConnected()
    await w.vm.$.setupState.triggerAction(key)
    expect(h.stores[store][method]).toHaveBeenCalledWith(FORCE)
  })

  it('falls back to fetchAll for stores without fetch', async () => {
    const w = await mountConnected()
    await w.vm.$.setupState.triggerAction('currency')
    expect(h.stores.currency.fetchAll).toHaveBeenCalledWith(FORCE)
  })

  it.each([
    ['form_request', 'form', Constants.REQUEST],
    ['form_msp_company', 'form', Constants.MSP_COMPANY],
    ['status_change', 'status', Constants.CHANGE],
    ['category_release', 'category', Constants.RELEASE],
    ['savedqualification_asset_hardware', 'page', Constants.ASSET_HARDWARE],
    ['group', 'userGroup', undefined],
    ['field_mapping', 'fieldMapping', Constants.REQUEST],
  ])('dynamic key %s refetches %s for module %s', async (key, store, module) => {
    const w = await mountConnected()
    await w.vm.$.setupState.triggerAction(key)
    if (store === 'userGroup') {
      expect(h.stores.userGroup.fetch.mock.calls.map((c) => c[0]).sort()).toEqual([
        'requester',
        'technician',
      ])
    } else {
      expect(h.stores[store].fetch).toHaveBeenCalledWith(module, FORCE)
    }
  })

  it('only dispatches actions listed in supportedVuexActions', async () => {
    const w = await mountConnected({ supportedVuexActions: ['branding'] })
    await w.vm.$.setupState.triggerAction('branding')
    await w.vm.$.setupState.triggerAction('form_request')
    expect(h.stores.branding.fetch).toHaveBeenCalledTimes(1)
    expect(h.stores.form.fetch).not.toHaveBeenCalled()
  })

  it('a failing store does not stop the remaining work or throw', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const w = await mountConnected()
    await expect(w.vm.$.setupState.triggerAction('organization')).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Could not dispatch fetch to store organization'),
      'boom'
    )
  })

  it('warns and skips a key with no store mapping or an unknown dynamic store type', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const w = await mountConnected()
    await w.vm.$.setupState.dispatchToPiniaStore('nope', 'fetch')
    await w.vm.$.setupState.dispatchToPiniaStore('weird/thing', 'fetch')
    expect(warn).toHaveBeenCalledWith('No Pinia store mapping found for Vuex key: nope')
    expect(warn).toHaveBeenCalledWith('Unknown dynamic store type: weird')
  })

  it('calls a non-fetch dynamic action by name with the module and forced payload', async () => {
    const w = await mountConnected()
    h.stores.form.refresh = vi.fn().mockResolvedValue()
    await w.vm.$.setupState.dispatchToPiniaStore('form/request', 'refresh')
    expect(h.stores.form.refresh).toHaveBeenCalledWith('request', FORCE)
  })
})

describe('SocketListener realtime channels', () => {
  it.each([
    ['chat', '{"a":1}', 'chat_channel_updated', { a: 1 }],
    ['chat', { a: 2 }, 'chat_channel_updated', { a: 2 }],
    ['webnotification/count', '{"n":3}', 'ui_notification_count_updated', { n: 3 }],
    ['downloadhistory/status', '{"s":"done"}', 'download_status_updated', { s: 'done' }],
    ['downloadhistory/status', { s: 'x' }, 'download_status_updated', { s: 'x' }],
  ])('%s payload %j emits %s', async (channel, body, event, expected) => {
    await mountConnected()
    handler(`/users/refreshvuex/${channel}`)({ body })
    expect(Bus.emit).toHaveBeenCalledWith(event, expected)
  })

  it('parses the pending chat count as an integer', async () => {
    await mountConnected()
    handler('/users/refreshvuex/pendingChatCount')({ body: '12' })
    expect(Bus.emit).toHaveBeenCalledWith('pending_chat_count_updated', 12)
  })

  describe('web notifications', () => {
    const NOTIF = '/users/refreshvuex/webnotification'
    const body = JSON.stringify({ id: 5, userId: 7, title: 'Hello' })

    it('shows a desktop notification for the current user and opens the detail link on click', async () => {
      h.link = { link: { name: 'detail' } }
      await mountConnected()
      handler(NOTIF)({ body })
      await settle()
      expect(showDesktopNotification).toHaveBeenCalledWith('', 'Hello', expect.any(Function))
      showDesktopNotification.mock.calls[0][2]()
      expect(h.push).toHaveBeenCalledWith({ name: 'detail' })
    })

    it('does not navigate when the notification has no detail link', async () => {
      await mountConnected()
      handler(NOTIF)({ body })
      await settle()
      showDesktopNotification.mock.calls[0][2]()
      expect(h.push).not.toHaveBeenCalled()
    })

    it('ignores notifications addressed to a different user', async () => {
      h.auth.user = { id: 99 }
      await mountConnected()
      handler(NOTIF)({ body })
      await settle()
      expect(showDesktopNotification).not.toHaveBeenCalled()
      expect(Bus.emit).not.toHaveBeenCalledWith('ui_notification_updated', expect.anything())
    })

    it('falls back to the in-app notification event when desktop permission is denied', async () => {
      getNotificationPermission.mockRejectedValue(new Error('denied'))
      await mountConnected()
      handler(NOTIF)({ body: { id: 5, userId: 7, title: 'Hello' } })
      await settle()
      expect(showDesktopNotification).not.toHaveBeenCalled()
      expect(Bus.emit).toHaveBeenCalledWith('ui_notification_updated', {
        id: 5,
        userId: 7,
        title: 'Hello',
      })
    })
  })
})

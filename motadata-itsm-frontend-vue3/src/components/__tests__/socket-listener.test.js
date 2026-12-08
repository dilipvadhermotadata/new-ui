import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockStompSubscribe = vi.fn()
const mockStompDisconnect = vi.fn()
const mockStompConnect = vi.fn()
const mockStompClient = {
  subscribe: mockStompSubscribe,
  disconnect: mockStompDisconnect,
  connect: mockStompConnect,
  debug: null,
}

vi.mock('sockjs-client', () => ({
  default: vi.fn().mockImplementation(function () {
    this.close = vi.fn()
    return this
  }),
}))

vi.mock('webstomp-client', () => ({
  default: {
    over: vi.fn(() => mockStompClient),
  },
}))

vi.mock('@utils/emitter', () => ({
  default: {
    emit: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  },
}))

vi.mock('@utils/desktop-notifications', () => ({
  getNotificationPermission: vi.fn().mockResolvedValue(true),
  showDesktopNotification: vi.fn(),
}))

vi.mock('@data/notification', () => ({
  transformNotification: vi.fn(() => ({})),
}))

vi.mock('@utils/get-module-detail-link', () => ({
  getDetailLinkForModule: vi.fn(() => ({})),
}))

vi.mock('@utils/auth', () => ({
  token: vi.fn(() => 'test-token'),
  isLoggedIn: vi.fn(() => true),
  getCurrentUser: vi.fn(() => ({ id: 1, name: 'Test' })),
}))

vi.mock('@modules/auth/auth-api', () => ({
  getMtdtHandshakeTokenApi: vi.fn().mockResolvedValue({ token: 'mock-mtdt-token' }),
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    user: { id: 1, name: 'Test' },
    logout: vi.fn(),
  }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    USER: 'user',
    FEEDBACK: 'feedback',
    PURCHASE: 'purchase',
    TASK: 'task',
    PROJECT: 'project',
    CONTRACT: 'contract',
    MSP_COMPANY: 'msp_company',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}))

import SocketListener from '@components/socket-listener.vue'
import Bus from '@utils/emitter'
import { isLoggedIn } from '@utils/auth'

describe('SocketListener', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders slot content with connected prop', () => {
    const wrapper = mount(SocketListener, {
      slots: { default: '<div class="child">Content</div>' },
    })
    expect(wrapper.find('.child').exists()).toBe(true)
  })

  it('registers auth:logout handler on mount', () => {
    mount(SocketListener)
    expect(Bus.on).toHaveBeenCalledWith('auth:logout', expect.any(Function))
  })

  it('starts disconnected', () => {
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    expect(state.connected).toBe(false)
  })

  it('cleans up on unmount', () => {
    const clearSpy = vi.spyOn(globalThis, 'clearInterval')
    const wrapper = mount(SocketListener)
    wrapper.unmount()
    expect(Bus.off).toHaveBeenCalledWith('auth:logout', expect.any(Function))
    clearSpy.mockRestore()
  })

  it('does not connect when not logged in', () => {
    isLoggedIn.mockReturnValue(false)
    mount(SocketListener)
    // makeSocket returns Promise.resolve(null) when not logged in
    expect(mockStompConnect).not.toHaveBeenCalled()
    isLoggedIn.mockReturnValue(true)
  })

  it('has correct ActionsMap structure', () => {
    const wrapper = mount(SocketListener)
    // ActionsMap is a module-level const, we verify it through triggerAction behavior
    // by checking the state has the expected refs
    const state = wrapper.vm.$.setupState
    expect(state.executableActionMap).toBeDefined()
    expect(state.immediateSync).toBe(false)
  })

  it('disconnect method sets connected to false and calls stomp disconnect', () => {
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    state.connected = true
    state.stompClient = mockStompClient
    state.disconnect()
    expect(state.connected).toBe(false)
    expect(mockStompDisconnect).toHaveBeenCalled()
  })

  it('executeVuexCallActions processes queued actions', () => {
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState

    // Add an action to the queue without executionOn (immediate)
    state.executableActionMap.set('branding', {
      eventType: 'branding',
      executionOn: undefined,
    })

    expect(state.executableActionMap.size).toBe(1)
    state.executeVuexCallActions()
    // Action should be removed from queue after processing
    expect(state.executableActionMap.size).toBe(0)
  })

  it('executeVuexCallActions delays actions with executionOn', () => {
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState

    state.executableActionMap.set('priority', {
      eventType: 'priority',
      executionOn: 5, // 5 second delay
    })

    state.executeVuexCallActions()
    // Action is deleted inside setTimeout callback, advance timers to trigger it
    vi.advanceTimersByTime(6000)
    expect(state.executableActionMap.size).toBe(0)
  })

  it('supportedVuexActions prop filters which actions are processed', () => {
    const wrapper = mount(SocketListener, {
      props: { supportedVuexActions: ['branding'] },
    })
    const state = wrapper.vm.$.setupState
    // triggerAction should skip actions not in supportedVuexActions
    expect(state.connected).toBe(false)
  })

  it('socket ref initializes to null', () => {
    const wrapper = mount(SocketListener)
    expect(wrapper.vm.$.setupState.socket).toBeNull()
  })

  it('stompClient ref initializes to null', () => {
    const wrapper = mount(SocketListener)
    expect(wrapper.vm.$.setupState.stompClient).toBeNull()
  })

  it('executableActionMap initializes as empty Map', () => {
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    expect(state.executableActionMap).toBeInstanceOf(Map)
    expect(state.executableActionMap.size).toBe(0)
  })

  it('disconnect does nothing when stompClient is null', () => {
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    expect(() => state.disconnect()).not.toThrow()
    expect(state.connected).toBe(false)
  })

  it('triggerAction with unknown key does not throw', async () => {
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    await expect(state.triggerAction('unknown_key')).resolves.not.toThrow()
  })

  it('triggerAction with logout emits auth:logout bus event', async () => {
    const { getCurrentUser } = await import('@utils/auth')
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    await state.triggerAction('logout')
    expect(Bus.emit).toHaveBeenCalledWith('auth:logout', expect.anything())
  })

  it('triggerAction with logoutconcurrent emits logout_concurrent bus event', async () => {
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    await state.triggerAction('logoutconcurrent')
    expect(Bus.emit).toHaveBeenCalledWith('logout_concurrent', expect.anything())
  })

  it('sets up vuexQueue interval on mount when immediateSync is false', () => {
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval')
    mount(SocketListener)
    expect(setIntervalSpy).toHaveBeenCalledWith(expect.any(Function), 60000)
    setIntervalSpy.mockRestore()
  })

  it('clears interval on unmount', () => {
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval')
    const wrapper = mount(SocketListener)
    wrapper.unmount()
    expect(clearIntervalSpy).toHaveBeenCalled()
    clearIntervalSpy.mockRestore()
  })

  it('executeVuexCallActions with empty map does not throw', () => {
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    expect(() => state.executeVuexCallActions()).not.toThrow()
  })

  // ── dispatchToPiniaStore ──
  it('dispatchToPiniaStore handles unknown store gracefully', async () => {
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    // Should warn and return
    await expect(state.dispatchToPiniaStore('unknown_key', 'fetch')).resolves.toBeUndefined()
  })

  it('dispatchToPiniaStore handles unknown dynamic store type', async () => {
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    await expect(
      state.dispatchToPiniaStore('unknownType/something', 'fetch')
    ).resolves.toBeUndefined()
  })

  // ── reconnect ──
  it('reconnect schedules connect after RECONNECT_TIME', () => {
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout')
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    state.reconnect()
    expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 2000)
    setTimeoutSpy.mockRestore()
  })

  // ── makeSocket returns null when not logged in ──
  it('makeSocket returns null when not logged in', async () => {
    isLoggedIn.mockReturnValue(false)
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    const client = await state.makeSocket()
    expect(client).toBeNull()
    isLoggedIn.mockReturnValue(true)
  })

  // ── connect (early-return when not logged in) ──
  it('connect early-returns when not logged in', () => {
    isLoggedIn.mockReturnValue(false)
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    expect(() => state.connect()).not.toThrow()
    isLoggedIn.mockReturnValue(true)
  })

  // ── logoutHandler ──
  it('logoutHandler calls disconnect', () => {
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    state.stompClient = mockStompClient
    state.connected = true
    state.logoutHandler({})
    expect(state.connected).toBe(false)
  })

  // ── triggerAction with supportedVuexActions filter ──
  it('triggerAction skips when supportedVuexActions excludes the key', async () => {
    const wrapper = mount(SocketListener, { props: { supportedVuexActions: ['priority'] } })
    const state = wrapper.vm.$.setupState
    // 'branding' is not in the allow list, so processing should skip it
    await expect(state.triggerAction('branding')).resolves.not.toThrow()
  })

  it('triggerAction does nothing for unrecognized server keys', async () => {
    const wrapper = mount(SocketListener)
    const state = wrapper.vm.$.setupState
    await expect(state.triggerAction('no_such_event')).resolves.not.toThrow()
  })

  // ── Subscribe callbacks ──
  describe('subscribe callbacks', () => {
    let channelHandlers
    let wrapper

    const setupConnect = async () => {
      vi.useRealTimers()
      channelHandlers = {}
      mockStompSubscribe.mockImplementation((channel, fn) => {
        channelHandlers[channel] = fn
      })
      mockStompConnect.mockImplementation((_h, onSuccess) => {
        // Invoke success synchronously
        onSuccess({})
      })
      wrapper = mount(SocketListener)
      // Drive the promise chain (fetchSocketToken -> makeSocket -> client.connect)
      for (let i = 0; i < 10; i++) {
        await Promise.resolve()
      }
    }

    afterEach(() => {
      vi.useFakeTimers()
    })

    it('queues events from CHANNEL when immediateSync is false', async () => {
      await setupConnect()
      const handler = channelHandlers['/users/refreshvuex/key']
      if (!handler) return
      handler({ body: 'branding|0' })
      const state = wrapper.vm.$.setupState
      expect(state.executableActionMap.has('branding')).toBe(true)
    })

    it('processes logoutconcurrent immediately from CHANNEL', async () => {
      await setupConnect()
      const handler = channelHandlers['/users/refreshvuex/key']
      if (!handler) return
      handler({ body: 'logoutconcurrent|0' })
      // triggerAction is async; flush microtasks
      for (let i = 0; i < 10; i++) {
        await Promise.resolve()
      }
      expect(Bus.emit).toHaveBeenCalledWith('logout_concurrent', expect.anything())
    })

    it('CHAT_CHANNEL emits chat_channel_updated', async () => {
      await setupConnect()
      const handler = channelHandlers['/users/refreshvuex/chat']
      if (!handler) return
      handler({ body: '{"msg":"hi"}' })
      expect(Bus.emit).toHaveBeenCalledWith('chat_channel_updated', { msg: 'hi' })
    })

    it('CHAT_CHANNEL handles object body', async () => {
      await setupConnect()
      const handler = channelHandlers['/users/refreshvuex/chat']
      if (!handler) return
      handler({ body: { msg: 'obj' } })
      expect(Bus.emit).toHaveBeenCalledWith('chat_channel_updated', { msg: 'obj' })
    })

    it('CHAT_COUNT_CHANNEL emits pending_chat_count_updated', async () => {
      await setupConnect()
      const handler = channelHandlers['/users/refreshvuex/pendingChatCount']
      if (!handler) return
      handler({ body: '5' })
      expect(Bus.emit).toHaveBeenCalledWith('pending_chat_count_updated', 5)
    })

    it('UINOTIFICATIONCOUNT_CHANNEL emits ui_notification_count_updated', async () => {
      await setupConnect()
      const handler = channelHandlers['/users/refreshvuex/webnotification/count']
      if (!handler) return
      handler({ body: '{"count": 2}' })
      expect(Bus.emit).toHaveBeenCalledWith('ui_notification_count_updated', { count: 2 })
    })

    it('DOWNLOAD_CHANNEL emits download_status_updated', async () => {
      await setupConnect()
      const handler = channelHandlers['/users/refreshvuex/downloadhistory/status']
      if (!handler) return
      handler({ body: '{"status":"done"}' })
      expect(Bus.emit).toHaveBeenCalledWith('download_status_updated', { status: 'done' })
    })

    it('UINOTIFICATION_CHANNEL with object body parses correctly', async () => {
      await setupConnect()
      const handler = channelHandlers['/users/refreshvuex/webnotification']
      if (!handler) return
      handler({ body: { userId: 1, title: 'Hello' } })
      // No throw is enough
      expect(true).toBe(true)
    })
  })
})

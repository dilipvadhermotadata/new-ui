import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockSocketOn = vi.fn()
const mockSocketOff = vi.fn()
const mockSocketDisconnect = vi.fn()
const mockSocket = {
  on: mockSocketOn,
  off: mockSocketOff,
  disconnect: mockSocketDisconnect,
  connected: false,
}

vi.mock('socket.io-client', () => ({
  default: vi.fn(() => mockSocket),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1, name: 'Test User' } },
    accessToken: { value: 'test-token' },
  }),
}))

vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: () => ({
    multiTenantEnvironment: { value: false },
  }),
}))

vi.mock('@utils/emitter', () => ({
  default: {
    emit: vi.fn(),
  },
}))

import ChatSocketProvider from '@components/chat-socket-provider.vue'
import io from 'socket.io-client'
import Bus from '@utils/emitter'

describe('ChatSocketProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSocket.connected = false
  })

  it('renders slot content', () => {
    const wrapper = mount(ChatSocketProvider, {
      props: { socketPath: '/chat' },
      slots: { default: '<div class="child">Hello</div>' },
    })
    expect(wrapper.find('.child').exists()).toBe(true)
  })

  it('creates socket.io connection on mount', () => {
    mount(ChatSocketProvider, {
      props: { socketPath: '/chat' },
    })
    expect(io).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        path: expect.stringContaining('/chat'),
        reconnectionAttempts: 5,
        query: expect.objectContaining({
          id: 1,
          name: 'Test User',
        }),
        // auth is now the socket.io auth-callback form: (cb) => cb({ token })
        auth: expect.any(Function),
      })
    )

    // Verify the auth callback still yields the access token
    const authFn = io.mock.calls[0][1].auth
    const authCb = vi.fn()
    authFn(authCb)
    expect(authCb).toHaveBeenCalledWith(expect.objectContaining({ token: 'test-token' }))
  })

  it('registers connect and disconnect handlers', () => {
    mount(ChatSocketProvider, {
      props: { socketPath: '/chat' },
    })
    expect(mockSocketOn).toHaveBeenCalledWith('connect', expect.any(Function))
    expect(mockSocketOn).toHaveBeenCalledWith('disconnect', expect.any(Function))
    expect(mockSocketOn).toHaveBeenCalledWith('connect_error', expect.any(Function))
  })

  it('emits socket_connected on connect', () => {
    mount(ChatSocketProvider, {
      props: { socketPath: '/chat' },
    })
    // Find and call the connect handler
    const connectCall = mockSocketOn.mock.calls.find((c) => c[0] === 'connect')
    connectCall[1]()
    expect(Bus.emit).toHaveBeenCalledWith('socket_connected')
  })

  it('emits socket_disconnected on disconnect', () => {
    mount(ChatSocketProvider, {
      props: { socketPath: '/chat' },
    })
    const disconnectCall = mockSocketOn.mock.calls.find((c) => c[0] === 'disconnect')
    disconnectCall[1]()
    expect(Bus.emit).toHaveBeenCalledWith('socket_disconnected')
  })

  it('disconnects socket on unmount', () => {
    const wrapper = mount(ChatSocketProvider, {
      props: { socketPath: '/chat' },
    })
    wrapper.unmount()
    expect(mockSocketOff).toHaveBeenCalledWith('connect', expect.any(Function))
    expect(mockSocketOff).toHaveBeenCalledWith('disconnect', expect.any(Function))
    expect(mockSocketOff).toHaveBeenCalledWith('connect_error', expect.any(Function))
    expect(mockSocketDisconnect).toHaveBeenCalled()
  })

  it('provides socketIOClientContext', () => {
    const wrapper = mount(ChatSocketProvider, {
      props: { socketPath: '/chat' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.socketIOClientContext).toBeDefined()
    expect(state.socketIOClientContext.socketExists).toBe(true)
    expect(state.socketIOClientContext.connected).toBe(false)
  })
})

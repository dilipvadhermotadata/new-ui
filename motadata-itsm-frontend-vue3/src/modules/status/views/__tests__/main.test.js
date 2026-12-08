import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

// Capture leave guard registered by onBeforeRouteLeave so we can call it.
let registeredLeaveGuard = null
const mockRoute = ref({ query: {} })

vi.mock('vue-router', () => ({
  onBeforeRouteLeave: vi.fn((guard) => {
    registeredLeaveGuard = guard
  }),
  useRoute: () => mockRoute.value,
}))

const fetchRequestStatus = vi.fn()
const fetchTaskStatus = vi.fn()
const fetchAssetStatus = vi.fn()

vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({
    fetchRequestStatus,
    fetchTaskStatus,
    fetchAssetStatus,
  }),
}))

import Main from '../main.vue'

function mountMain() {
  return mount(Main, {
    global: {
      mocks: {
        $route: { path: '/admin/status' },
      },
      stubs: {
        FlotoModule: { template: '<div class="floto-module"><slot /></div>' },
        RouterView: { template: '<div class="router-view" />' },
      },
    },
  })
}

describe('views/main.vue', () => {
  beforeEach(() => {
    registeredLeaveGuard = null
    mockRoute.value = { query: {} }
    fetchRequestStatus.mockClear()
    fetchTaskStatus.mockClear()
    fetchAssetStatus.mockClear()
  })

  it('renders the FlotoModule wrapper with a RouterView slot', () => {
    const wrapper = mountMain()
    expect(wrapper.find('.floto-module').exists()).toBe(true)
    expect(wrapper.find('.router-view').exists()).toBe(true)
  })

  it('registers an onBeforeRouteLeave guard at setup time', () => {
    mountMain()
    expect(typeof registeredLeaveGuard).toBe('function')
  })

  it('calls fetch{Capitalize}Status method when from.query.type matches a known method', () => {
    mountMain()
    registeredLeaveGuard({}, { query: { type: 'request' } })
    expect(fetchRequestStatus).toHaveBeenCalledTimes(1)
  })

  it('capitalizes module name to find the matching method (task → fetchTaskStatus)', () => {
    mountMain()
    registeredLeaveGuard({}, { query: { type: 'task' } })
    expect(fetchTaskStatus).toHaveBeenCalledTimes(1)
    expect(fetchRequestStatus).not.toHaveBeenCalled()
  })

  it('does nothing when from.query.type is missing', () => {
    mountMain()
    registeredLeaveGuard({}, { query: {} })
    expect(fetchRequestStatus).not.toHaveBeenCalled()
    expect(fetchTaskStatus).not.toHaveBeenCalled()
    expect(fetchAssetStatus).not.toHaveBeenCalled()
  })

  it('silently no-ops when the resolved fetch method does not exist', () => {
    mountMain()
    expect(() =>
      registeredLeaveGuard({}, { query: { type: 'unknown_module' } })
    ).not.toThrow()
    expect(fetchRequestStatus).not.toHaveBeenCalled()
  })
})

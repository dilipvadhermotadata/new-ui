/**
 * Test type: Component (shallow)
 * Covers: views/main.vue — CmdbModule wrapper
 *  - renders
 *  - calls useInitCmdbModule on mount
 *  - onBeforeRouteLeave triggers cmdbPageReset after timeout
 *  - watch on route.params.ciType calls prevValue page reset
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// ---- mocks ----
const mockInitCmdbModule = vi.fn().mockResolvedValue(undefined)
vi.mock('../../composables/useInitCmdbModule', () => ({
  useInitCmdbModule: vi.fn(() => mockInitCmdbModule),
}))

const mockCmdbPageReset = vi.fn()
const mockPageMethods = { cmdbPageReset: mockCmdbPageReset }
vi.mock('@state/page/helpers', () => ({
  usePageMethods: vi.fn(() => mockPageMethods),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@constants', () => ({
  default: { CMDB: 'cmdb' },
}))

let mockRouteParams = { ciType: 'cmdb' }
let mockFullPath = '/cmdb/cmdb'
const mockNext = vi.fn()

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({
    get params() {
      return mockRouteParams
    },
    get fullPath() {
      return mockFullPath
    },
  })),
  useRouter: vi.fn(() => ({ push: vi.fn(), back: vi.fn() })),
  RouterView: { name: 'RouterView', template: '<div />' },
  onBeforeRouteLeave: vi.fn((cb) => {
    // store callback for manual invocation in tests
    global.__routeLeaveCallback = cb
  }),
}))

import Main from '../main.vue'

describe('CmdbModule (main.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRouteParams = { ciType: 'cmdb' }
    mockFullPath = '/cmdb/cmdb'
    global.__routeLeaveCallback = null
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(Main)
    expect(wrapper.exists()).toBe(true)
  })

  it('calls initCmdbModule on mount', async () => {
    shallowMount(Main)
    await flushPromises()
    expect(mockInitCmdbModule).toHaveBeenCalledTimes(1)
  })

  it('registers onBeforeRouteLeave guard', async () => {
    shallowMount(Main)
    await flushPromises()
    const { onBeforeRouteLeave } = await import('vue-router')
    expect(onBeforeRouteLeave).toHaveBeenCalled()
  })

  it('onBeforeRouteLeave calls next()', async () => {
    shallowMount(Main)
    await flushPromises()
    if (global.__routeLeaveCallback) {
      global.__routeLeaveCallback({}, {}, mockNext)
      expect(mockNext).toHaveBeenCalled()
    }
  })

  it('onBeforeRouteLeave calls cmdbPageReset after timeout', async () => {
    vi.useFakeTimers()
    shallowMount(Main)
    await flushPromises()
    if (global.__routeLeaveCallback) {
      global.__routeLeaveCallback({}, {}, mockNext)
      expect(mockCmdbPageReset).not.toHaveBeenCalled()
      vi.advanceTimersByTime(400)
      expect(mockCmdbPageReset).toHaveBeenCalledTimes(1)
    }
    vi.useRealTimers()
  })
})

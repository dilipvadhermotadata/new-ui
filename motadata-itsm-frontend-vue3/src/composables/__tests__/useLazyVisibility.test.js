import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, ref, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import Bus from '@utils/emitter'
import { useLazyVisibility } from '../useLazyVisibility'

// ──────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────
// Mount the composable inside a tiny host so it gets real lifecycle
// hooks (onMounted / onBeforeUnmount), a real template ref, and an
// inject() context. The host exposes the composable's return value
// plus the IntersectionObserver instances it created.

let observerInstances
let originalIO
let originalRaf
let originalCaf

function installSyncRaf() {
  // Run requestAnimationFrame callbacks synchronously so the double-RAF
  // arming inside the composable resolves within mount(), making every
  // assertion deterministic instead of timer-dependent.
  global.requestAnimationFrame = vi.fn((cb) => {
    cb()
    return 1
  })
  global.cancelAnimationFrame = vi.fn()
}

function installObserverMock() {
  observerInstances = []
  global.IntersectionObserver = vi.fn(function (callback, options) {
    const instance = {
      callback,
      options,
      observe: vi.fn(),
      disconnect: vi.fn(),
    }
    observerInstances.push(instance)
    return instance
  })
}

function lastObserver() {
  return observerInstances[observerInstances.length - 1]
}

function mountComposable({ options, provide } = {}) {
  let api
  const Host = defineComponent({
    setup() {
      const rootEl = ref(null)
      api = useLazyVisibility(rootEl, options)
      return () => h('div', { ref: rootEl }, 'content')
    },
  })
  const wrapper = mount(Host, provide ? { global: { provide } } : undefined)
  return { wrapper, getApi: () => api }
}

describe('useLazyVisibility', () => {
  beforeEach(() => {
    originalIO = global.IntersectionObserver
    originalRaf = global.requestAnimationFrame
    originalCaf = global.cancelAnimationFrame
    installSyncRaf()
    installObserverMock()
  })

  afterEach(() => {
    global.IntersectionObserver = originalIO
    global.requestAnimationFrame = originalRaf
    global.cancelAnimationFrame = originalCaf
    vi.clearAllMocks()
  })

  it('starts hidden and arms an observer on the element', () => {
    const { getApi } = mountComposable()
    const { isVisible, hasBeenVisible } = getApi()

    expect(isVisible.value).toBe(false)
    expect(hasBeenVisible.value).toBe(false)
    expect(observerInstances).toHaveLength(1)
    expect(lastObserver().observe).toHaveBeenCalledTimes(1)
  })

  it('creates the observer with default options when none are passed', () => {
    mountComposable()
    expect(lastObserver().options).toEqual({
      root: null,
      rootMargin: '150px',
      threshold: 0,
    })
  })

  it('honours custom rootMargin / threshold options', () => {
    mountComposable({ options: { rootMargin: '0px', threshold: 0.5 } })
    expect(lastObserver().options.rootMargin).toBe('0px')
    expect(lastObserver().options.threshold).toBe(0.5)
  })

  it('uses the injected getLazyScrollRoot result as the observer root', () => {
    const fakeRoot = document.createElement('div')
    mountComposable({
      provide: { getLazyScrollRoot: () => fakeRoot },
    })
    expect(lastObserver().options.root).toBe(fakeRoot)
  })

  it('becomes visible and disconnects once the element intersects (once=true default)', () => {
    const { getApi } = mountComposable()
    const { isVisible, hasBeenVisible } = getApi()

    lastObserver().callback([{ isIntersecting: true }])

    expect(isVisible.value).toBe(true)
    expect(hasBeenVisible.value).toBe(true)
    // once=true → the observer tears itself down after first hit
    expect(lastObserver().disconnect).toHaveBeenCalledTimes(1)
  })

  it('stays hidden and keeps observing for non-intersecting entries (once=true)', () => {
    const { getApi } = mountComposable()
    const { isVisible, hasBeenVisible } = getApi()

    lastObserver().callback([{ isIntersecting: false }])

    expect(isVisible.value).toBe(false)
    expect(hasBeenVisible.value).toBe(false)
    expect(lastObserver().disconnect).not.toHaveBeenCalled()
  })

  it('marks visible if any of multiple entries is intersecting', () => {
    const { getApi } = mountComposable()
    const { hasBeenVisible } = getApi()

    lastObserver().callback([{ isIntersecting: false }, { isIntersecting: true }])

    expect(hasBeenVisible.value).toBe(true)
  })

  describe('once=false (re-observe mode)', () => {
    it('toggles isVisible off when leaving but keeps hasBeenVisible and the observer alive', () => {
      const { getApi } = mountComposable({ options: { once: false } })
      const { isVisible, hasBeenVisible } = getApi()

      lastObserver().callback([{ isIntersecting: true }])
      expect(isVisible.value).toBe(true)
      expect(hasBeenVisible.value).toBe(true)
      expect(lastObserver().disconnect).not.toHaveBeenCalled()

      lastObserver().callback([{ isIntersecting: false }])
      expect(isVisible.value).toBe(false)
      // sticky: once seen, hasBeenVisible never flips back
      expect(hasBeenVisible.value).toBe(true)
      expect(lastObserver().disconnect).not.toHaveBeenCalled()
    })

    it('repeatedly toggles isVisible as element enters and leaves viewport', () => {
      const { getApi } = mountComposable({ options: { once: false } })
      const { isVisible } = getApi()

      lastObserver().callback([{ isIntersecting: true }])
      expect(isVisible.value).toBe(true)

      lastObserver().callback([{ isIntersecting: false }])
      expect(isVisible.value).toBe(false)

      lastObserver().callback([{ isIntersecting: true }])
      expect(isVisible.value).toBe(true)
    })
  })

  describe('frame-paced release', () => {
    // Hand out rAF manually so the pacing is observable — installSyncRaf would drain the
    // whole queue inside the observer callback and hide it.
    function installManualRaf() {
      const frames = []
      global.requestAnimationFrame = vi.fn((cb) => {
        frames.push(cb)
        return frames.length
      })
      return () => frames.splice(0).forEach((cb) => cb())
    }

    it('releases at most two tiles per frame instead of all at once', () => {
      const flushFrame = installManualRaf()
      const tiles = Array.from({ length: 5 }, () => {
        const { getApi } = mountComposable()
        return getApi()
      })
      // arming itself is two rAFs deep, so drain those before the observers exist
      flushFrame()
      flushFrame()

      observerInstances.forEach((observer) => observer.callback([{ isIntersecting: true }]))
      expect(tiles.filter((t) => t.hasBeenVisible.value)).toHaveLength(0)

      flushFrame()
      expect(tiles.filter((t) => t.hasBeenVisible.value)).toHaveLength(2)

      flushFrame()
      expect(tiles.filter((t) => t.hasBeenVisible.value)).toHaveLength(4)

      flushFrame()
      expect(tiles.filter((t) => t.hasBeenVisible.value)).toHaveLength(5)
    })

    it('never costs a fetch for a tile that leaves the band before its turn', () => {
      const flushFrame = installManualRaf()
      const { getApi } = mountComposable({ options: { once: false } })
      flushFrame()
      flushFrame()

      lastObserver().callback([{ isIntersecting: true }])
      lastObserver().callback([{ isIntersecting: false }])
      flushFrame()

      expect(getApi().hasBeenVisible.value).toBe(false)
    })
  })

  describe('IntersectionObserver unsupported', () => {
    it('falls back to eagerly visible when IntersectionObserver is undefined', () => {
      global.IntersectionObserver = undefined
      const { getApi } = mountComposable()
      const { isVisible, hasBeenVisible } = getApi()

      expect(isVisible.value).toBe(true)
      expect(hasBeenVisible.value).toBe(true)
    })

    it('does not throw when IntersectionObserver is undefined', () => {
      global.IntersectionObserver = undefined
      expect(() => mountComposable()).not.toThrow()
    })
  })

  describe('lazyRefreshToken', () => {
    it('resets visibility and re-arms a fresh observer when the token changes', async () => {
      const token = ref(1)
      const { getApi } = mountComposable({
        provide: { lazyRefreshToken: token },
      })
      const { isVisible, hasBeenVisible } = getApi()

      // Become visible first
      lastObserver().callback([{ isIntersecting: true }])
      expect(hasBeenVisible.value).toBe(true)
      expect(observerInstances).toHaveLength(1)

      // Bump the refresh token
      token.value++
      await nextTick()

      // Visibility is reset and a brand-new observer is observing again
      expect(isVisible.value).toBe(false)
      expect(hasBeenVisible.value).toBe(false)
      expect(observerInstances).toHaveLength(2)
      expect(lastObserver().observe).toHaveBeenCalledTimes(1)
    })

    it('disconnects the old observer before arming a new one on refresh', async () => {
      const token = ref(1)
      mountComposable({ options: { once: false }, provide: { lazyRefreshToken: token } })

      const firstObserver = lastObserver()
      // Make sure it's active (once=false keeps observer alive)
      firstObserver.callback([{ isIntersecting: true }])
      expect(firstObserver.disconnect).not.toHaveBeenCalled()

      token.value++
      await nextTick()

      // Old observer must be disconnected before the new one starts
      expect(firstObserver.disconnect).toHaveBeenCalled()
      expect(observerInstances).toHaveLength(2)
    })

    it('multiple token bumps each produce a fresh observer', async () => {
      const token = ref(0)
      mountComposable({ provide: { lazyRefreshToken: token } })

      token.value++
      await nextTick()
      token.value++
      await nextTick()
      token.value++
      await nextTick()

      // 1 initial + 3 from token bumps
      expect(observerInstances).toHaveLength(4)
    })

    it('does not watch a refresh token when none is provided', async () => {
      const { getApi } = mountComposable()
      const { hasBeenVisible } = getApi()

      lastObserver().callback([{ isIntersecting: true }])
      await nextTick()

      // No token → only the original observer ever exists
      expect(observerInstances).toHaveLength(1)
      expect(hasBeenVisible.value).toBe(true)
    })
  })

  describe('widgets:export Bus event', () => {
    it('forcibly marks visible and hasBeenVisible when widgets:export is emitted', () => {
      const { getApi } = mountComposable()
      const { isVisible, hasBeenVisible } = getApi()

      expect(isVisible.value).toBe(false)
      expect(hasBeenVisible.value).toBe(false)

      Bus.emit('widgets:export')

      expect(isVisible.value).toBe(true)
      expect(hasBeenVisible.value).toBe(true)
    })

    it('cleans up the observer when forced visible for export', () => {
      mountComposable()
      const observer = lastObserver()

      Bus.emit('widgets:export')

      expect(observer.disconnect).toHaveBeenCalledTimes(1)
    })

    it('forces visible even if element had not been in the viewport yet', () => {
      const { getApi } = mountComposable()
      const { isVisible, hasBeenVisible } = getApi()

      // No intersection happened — still hidden
      expect(hasBeenVisible.value).toBe(false)

      Bus.emit('widgets:export')

      expect(isVisible.value).toBe(true)
      expect(hasBeenVisible.value).toBe(true)
    })

    it('unregisters the widgets:export listener on unmount', () => {
      const { wrapper, getApi } = mountComposable()
      const { isVisible } = getApi()

      wrapper.unmount()

      // Emitting after unmount must not flip the (now detached) ref
      Bus.emit('widgets:export')

      // isVisible.value would be true if the handler was still registered;
      // because it's been removed it stays false.
      expect(isVisible.value).toBe(false)
    })
  })

  describe('cleanup', () => {
    it('disconnects the observer on unmount', () => {
      const { wrapper } = mountComposable()
      const observer = lastObserver()

      wrapper.unmount()

      expect(observer.disconnect).toHaveBeenCalled()
    })

    it('disconnects an active (once=false) observer on unmount', () => {
      const { wrapper } = mountComposable({ options: { once: false } })
      const observer = lastObserver()

      lastObserver().callback([{ isIntersecting: true }])
      expect(observer.disconnect).not.toHaveBeenCalled()

      wrapper.unmount()
      expect(observer.disconnect).toHaveBeenCalled()
    })

    it('cancels pending rAF handles when cleanup is called', () => {
      // Use async RAF so handles are tracked before the observer fires
      const pendingRafs = []
      global.requestAnimationFrame = vi.fn((cb) => {
        const id = pendingRafs.length + 1
        // Store but do not call — simulates a pending frame
        pendingRafs.push({ id, cb })
        return id
      })

      const { wrapper } = mountComposable()
      wrapper.unmount()

      // cancelAnimationFrame must have been called for each scheduled frame
      expect(global.cancelAnimationFrame).toHaveBeenCalled()
    })
  })
})

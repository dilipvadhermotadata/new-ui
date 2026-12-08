import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import ScrollableExport from '@components/scrollable-export.vue'

// ──────────────────────────────────────────────────────────────
// Module mocks
// vi.mock is hoisted before variable declarations, so we must not
// reference top-level let/const variables inside the factory.
// Instead we use vi.fn() inline and grab the references afterwards.
// ──────────────────────────────────────────────────────────────
vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('@utils/capture-scrollable-element', () => ({
  default: vi.fn().mockResolvedValue(undefined),
}))

// Grab references AFTER the mock factory has run
import Bus from '@utils/emitter'
import exportScrollableElement from '@utils/capture-scrollable-element'

// ──────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────
function wrap(slotFn) {
  const mockBlock = vi.fn()
  const mockUnblock = vi.fn()

  const wrapper = mount(ScrollableExport, {
    global: {
      provide: {
        ScreenBlockerContext: { block: mockBlock, unblock: mockUnblock },
      },
    },
    slots: {
      default: slotFn || (({ convertToImage }) => 'Export Slot'),
    },
  })

  return { wrapper, mockBlock, mockUnblock }
}

/** Build a container DOM node whose skeleton presence can be controlled. */
function makeContainer({ withSkeleton = false } = {}) {
  const el = document.createElement('div')
  if (withSkeleton) {
    const sk = document.createElement('div')
    sk.className = 'skeleton-loader'
    el.appendChild(sk)
  }
  return el
}

describe('ScrollableExport', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    Bus.emit.mockClear()
    exportScrollableElement.mockClear()
    Bus.off.mockClear()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  // ──────────────── Rendering ────────────────────────────────

  describe('rendering', () => {
    it('renders without errors', () => {
      const { wrapper } = wrap()
      expect(wrapper.exists()).toBe(true)
    })

    it('renders slot content', () => {
      const { wrapper } = wrap()
      expect(wrapper.text()).toContain('Export Slot')
    })

    it('exposes capture function via slot', () => {
      let captureRef
      mount(ScrollableExport, {
        global: {
          provide: {
            ScreenBlockerContext: { block: vi.fn(), unblock: vi.fn() },
          },
        },
        slots: {
          default: ({ convertToImage }) => {
            captureRef = convertToImage
            return 'slot'
          },
        },
      })
      expect(typeof captureRef).toBe('function')
    })
  })

  // ──────────────── capture() – Bus event ────────────────────

  describe('capture() – Bus event', () => {
    it('emits widgets:export on Bus when capture is called', async () => {
      let captureRef
      mount(ScrollableExport, {
        global: {
          provide: {
            ScreenBlockerContext: { block: vi.fn(), unblock: vi.fn() },
          },
        },
        slots: {
          default: ({ convertToImage }) => {
            captureRef = convertToImage
            return 'slot'
          },
        },
      })

      const container = makeContainer()
      const promise = captureRef(container, 'test.png', 'Exporting...')
      vi.runAllTimers()
      await promise

      expect(Bus.emit).toHaveBeenCalledWith('widgets:export')
    })
  })

  // ──────────────── capture() – Screen blocker ───────────────

  describe('capture() – ScreenBlocker integration', () => {
    async function runCapture(blockMsg) {
      let captureRef
      const mockBlock = vi.fn()
      const mockUnblock = vi.fn()

      mount(ScrollableExport, {
        global: {
          provide: {
            ScreenBlockerContext: { block: mockBlock, unblock: mockUnblock },
          },
        },
        slots: {
          default: ({ convertToImage }) => {
            captureRef = convertToImage
            return 'slot'
          },
        },
      })

      const container = makeContainer()
      const promise = captureRef(container, 'test.png', blockMsg)
      vi.runAllTimers()
      await promise

      return { mockBlock, mockUnblock }
    }

    it('calls ScreenBlockerContext.block with the provided message', async () => {
      const { mockBlock } = await runCapture('Exporting dashboard…')
      expect(mockBlock).toHaveBeenCalledWith('Exporting dashboard…')
    })

    it('defaults the block message to "Exporting..." when none provided', async () => {
      const { mockBlock } = await runCapture(undefined)
      expect(mockBlock).toHaveBeenCalledWith('Exporting...')
    })

    it('always calls ScreenBlockerContext.unblock after export', async () => {
      const { mockUnblock } = await runCapture('Exporting...')
      expect(mockUnblock).toHaveBeenCalledTimes(1)
    })

    it('calls unblock even when exportScrollableElement rejects', async () => {
      exportScrollableElement.mockRejectedValueOnce(new Error('canvas error'))

      let captureRef
      const mockBlock = vi.fn()
      const mockUnblock = vi.fn()

      mount(ScrollableExport, {
        global: {
          provide: {
            ScreenBlockerContext: { block: mockBlock, unblock: mockUnblock },
          },
        },
        slots: {
          default: ({ convertToImage }) => {
            captureRef = convertToImage
            return 'slot'
          },
        },
      })

      const container = makeContainer()
      const promise = captureRef(container, 'fail.png', 'Exporting...').catch(() => {})
      vi.runAllTimers()
      await promise

      expect(mockUnblock).toHaveBeenCalledTimes(1)
    })
  })

  // ──────────────── capture() – Button visibility ─────────────

  describe('capture() – create-widget-btn visibility', () => {
    async function runCaptureWithButtons() {
      // Insert buttons into the document
      const btn1 = document.createElement('div')
      btn1.className = 'create-widget-btn'
      btn1.style.display = 'block'
      document.body.appendChild(btn1)

      const btn2 = document.createElement('div')
      btn2.className = 'create-widget-btn'
      btn2.style.display = 'block'
      document.body.appendChild(btn2)

      let captureRef
      const mockBlock = vi.fn()
      const mockUnblock = vi.fn()

      mount(ScrollableExport, {
        global: {
          provide: {
            ScreenBlockerContext: { block: mockBlock, unblock: mockUnblock },
          },
        },
        slots: {
          default: ({ convertToImage }) => {
            captureRef = convertToImage
            return 'slot'
          },
        },
      })

      const container = makeContainer()

      // Kick off capture but don't await yet — inspect mid-flight state
      const capturePromise = captureRef(container, 'test.png', 'Exporting...')

      // Buttons should now be hidden (synchronously set before awaiting skeletons)
      const hiddenDuringCapture = [...document.querySelectorAll('.create-widget-btn')].every(
        (el) => el.style.display === 'none'
      )

      vi.runAllTimers()
      await capturePromise

      const restoredAfterCapture = [...document.querySelectorAll('.create-widget-btn')].every(
        (el) => el.style.display === 'block'
      )

      // Clean up DOM
      btn1.remove()
      btn2.remove()

      return { hiddenDuringCapture, restoredAfterCapture }
    }

    it('hides .create-widget-btn elements during export', async () => {
      const { hiddenDuringCapture } = await runCaptureWithButtons()
      expect(hiddenDuringCapture).toBe(true)
    })

    it('restores .create-widget-btn elements to display:block after export', async () => {
      const { restoredAfterCapture } = await runCaptureWithButtons()
      expect(restoredAfterCapture).toBe(true)
    })
  })

  // ──────────────── capture() – exportScrollableElement call ─

  describe('capture() – export utility', () => {
    async function callCapture(opts = {}) {
      let captureRef
      mount(ScrollableExport, {
        global: {
          provide: {
            ScreenBlockerContext: { block: vi.fn(), unblock: vi.fn() },
          },
        },
        slots: {
          default: ({ convertToImage }) => {
            captureRef = convertToImage
            return 'slot'
          },
        },
      })

      const container = makeContainer()
      const promise = captureRef(
        container,
        opts.fileName || 'out.png',
        'Exporting...',
        opts.options
      )
      vi.runAllTimers()
      await promise
      return captureRef
    }

    it('calls exportScrollableElement with the provided element and fileName', async () => {
      await callCapture({ fileName: 'dashboard.png' })
      expect(exportScrollableElement).toHaveBeenCalledTimes(1)
      const [el, name] = exportScrollableElement.mock.calls[0]
      expect(el).toBeInstanceOf(HTMLElement)
      expect(name).toBe('dashboard.png')
    })

    it('passes extra options through to exportScrollableElement', async () => {
      const extraOptions = { scale: 2 }
      await callCapture({ options: extraOptions })
      const [, , opts] = exportScrollableElement.mock.calls[0]
      expect(opts).toEqual(extraOptions)
    })
  })

  // ──────────────── waitForWidgetsToLoad ──────────────────────

  describe('waitForWidgetsToLoad – skeleton polling', () => {
    it('resolves immediately with settle delay when no skeleton elements are present', async () => {
      let captureRef
      const mockBlock = vi.fn()
      const mockUnblock = vi.fn()

      mount(ScrollableExport, {
        global: {
          provide: {
            ScreenBlockerContext: { block: mockBlock, unblock: mockUnblock },
          },
        },
        slots: {
          default: ({ convertToImage }) => {
            captureRef = convertToImage
            return 'slot'
          },
        },
      })

      const container = makeContainer({ withSkeleton: false })
      const promise = captureRef(container, 'out.png', 'Loading...')

      // Advance the settle delay (500 ms by default)
      vi.advanceTimersByTime(500)
      await promise

      expect(exportScrollableElement).toHaveBeenCalledTimes(1)
    })

    it('waits for skeleton to disappear before calling export', async () => {
      let captureRef
      const mockBlock = vi.fn()
      const mockUnblock = vi.fn()

      mount(ScrollableExport, {
        global: {
          provide: {
            ScreenBlockerContext: { block: mockBlock, unblock: mockUnblock },
          },
        },
        slots: {
          default: ({ convertToImage }) => {
            captureRef = convertToImage
            return 'slot'
          },
        },
      })

      const container = makeContainer({ withSkeleton: true })
      const skeletonEl = container.querySelector('[class*="skeleton"]')

      const promise = captureRef(container, 'out.png', 'Loading...')

      // Export must NOT have been called yet — skeleton still present
      vi.advanceTimersByTime(400)
      expect(exportScrollableElement).not.toHaveBeenCalled()

      // Remove the skeleton to unblock polling
      skeletonEl.remove()

      // Advance polling interval + settle delay
      vi.advanceTimersByTime(200 + 500)
      await promise

      expect(exportScrollableElement).toHaveBeenCalledTimes(1)
    })

    it('resolves after timeout even if skeletons never disappear', async () => {
      let captureRef
      const mockBlock = vi.fn()
      const mockUnblock = vi.fn()

      mount(ScrollableExport, {
        global: {
          provide: {
            ScreenBlockerContext: { block: mockBlock, unblock: mockUnblock },
          },
        },
        slots: {
          default: ({ convertToImage }) => {
            captureRef = convertToImage
            return 'slot'
          },
        },
      })

      // Container always has a skeleton (never cleared)
      const container = makeContainer({ withSkeleton: true })
      const promise = captureRef(container, 'out.png', 'Loading...')

      // The polling loop uses recursive setTimeout internally; drain ALL
      // pending timers (including re-scheduled ones) then flush the
      // resolved microtask queue before asserting.
      await vi.runAllTimersAsync()
      await promise

      // Export should have been called once the timeout triggered
      expect(exportScrollableElement).toHaveBeenCalledTimes(1)
    }, 30000)

    it('resolves immediately when container is null/undefined', async () => {
      let captureRef
      mount(ScrollableExport, {
        global: {
          provide: {
            ScreenBlockerContext: { block: vi.fn(), unblock: vi.fn() },
          },
        },
        slots: {
          default: ({ convertToImage }) => {
            captureRef = convertToImage
            return 'slot'
          },
        },
      })

      const promise = captureRef(null, 'out.png', 'Loading...')
      vi.runAllTimers()
      await promise

      // Should still call export — waitForWidgetsToLoad resolves when container is null
      expect(exportScrollableElement).toHaveBeenCalledTimes(1)
    })
  })
})

/**
 * Test type: Component (logic) — driver.js is mocked
 * driver.js loads via dynamic import, so assertions await flushPromises(), not nextTick().
 *   - component mounts and renders the hidden host span
 *   - buildDriverSteps maps step.target → element selector and popover fields
 *   - renderPopover injects eyebrow when step.eyebrow is set
 *   - renderPopover injects bullet-point list when step.points is non-empty
 *   - renderPopover localises the step counter
 *   - handleFinish emits update:open=false and finish, de-duped by finishing flag
 *   - stop() calls driver.destroy when active
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// ── driver.js mock ────────────────────────────────────────────────────────────
const mockDrive = vi.fn()
const mockDestroy = vi.fn()
const mockIsActive = vi.fn(() => false)
let capturedDriverConfig = null

vi.mock('driver.js', () => ({
  driver: vi.fn((config) => {
    capturedDriverConfig = config
    return {
      drive: mockDrive,
      destroy: mockDestroy,
      isActive: mockIsActive,
    }
  }),
}))

// Silence CSS import
vi.mock('driver.js/dist/driver.css', () => ({}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key, params) => (params ? `${key}(${JSON.stringify(params)})` : key),
  }),
}))

// ── helpers ───────────────────────────────────────────────────────────────────

const sampleSteps = [
  {
    target: 'search',
    title: 'Step 1 Title',
    body: 'Step 1 body.',
    eyebrow: 'EYEBROW TEXT',
    side: 'right',
    align: 'center',
  },
  {
    target: 'sidebar',
    title: 'Step 2 Title',
    body: 'Step 2 body.',
    points: [
      { icon: '<svg/>', text: 'Point one' },
      { icon: '<svg/>', text: 'Point two' },
    ],
  },
]

const mountTour = (props = {}) =>
  shallowMount(GuidedTour, {
    props: { open: false, steps: sampleSteps, ...props },
  })

// Import after mocks are set up
import GuidedTour from '../guided-tour.vue'

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('components/guided-tour.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsActive.mockReturnValue(false)
    capturedDriverConfig = null
    // Reset requestAnimationFrame to synchronous so start() runs instantly
    vi.stubGlobal('requestAnimationFrame', (fn) => {
      fn()
      return 1
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    // Ensure document.querySelector finds the selector immediately
    vi.spyOn(document, 'querySelector').mockReturnValue(document.body)
  })

  it('renders the hidden host span', () => {
    const wrapper = mountTour()
    expect(wrapper.find('.admin-tour-host').exists()).toBe(true)
    expect(wrapper.find('.admin-tour-host').attributes('hidden')).toBeDefined()
  })

  it('does not call driver.drive when open is false', async () => {
    mountTour({ open: false })
    await flushPromises()
    expect(mockDrive).not.toHaveBeenCalled()
  })

  it('calls driver.drive when open is true on mount', async () => {
    mountTour({ open: true })
    await flushPromises()
    expect(mockDrive).toHaveBeenCalledTimes(1)
  })

  it('buildDriverSteps maps step.target to element selector', async () => {
    mountTour({ open: true })
    await flushPromises()
    const { driver } = await import('driver.js')
    expect(driver).toHaveBeenCalled()
    const steps = capturedDriverConfig.steps
    expect(steps[0].element).toBe('[data-tour="search"]')
    expect(steps[1].element).toBe('[data-tour="sidebar"]')
  })

  it('buildDriverSteps copies title and description to popover', async () => {
    mountTour({ open: true })
    await flushPromises()
    const steps = capturedDriverConfig.steps
    expect(steps[0].popover.title).toBe('Step 1 Title')
    expect(steps[0].popover.description).toBe('Step 1 body.')
  })

  it('buildDriverSteps hides the Back button on the first step', async () => {
    mountTour({ open: true })
    await flushPromises()
    const steps = capturedDriverConfig.steps
    expect(steps[0].popover.showButtons).toEqual(['next'])
    expect(steps[1].popover.showButtons).toEqual(['previous', 'next'])
  })

  it('buildDriverSteps applies compact popover class when step.compact is true', async () => {
    const compactSteps = [{ ...sampleSteps[0], compact: true }]
    mountTour({ open: true, steps: compactSteps })
    await flushPromises()
    const steps = capturedDriverConfig.steps
    expect(steps[0].popover.popoverClass).toContain('admin-tour-popover--compact')
  })

  it('renderPopover injects an eyebrow element when step.eyebrow is set', async () => {
    mountTour({ open: true })
    await flushPromises()
    // Simulate a popover DOM for step 0 (which has an eyebrow)
    const titleEl = document.createElement('span')
    const wrapper = document.createElement('div')
    wrapper.appendChild(titleEl)
    const fakePop = {
      title: titleEl,
      description: document.createElement('span'),
      footer: document.createElement('div'),
      footerButtons: document.createElement('div'),
      previousButton: document.createElement('button'),
      nextButton: document.createElement('button'),
      progress: null,
      wrapper,
    }
    capturedDriverConfig.onPopoverRender(fakePop, { state: { activeIndex: 0 } })
    expect(wrapper.querySelector('.admin-tour-eyebrow')).toBeTruthy()
    expect(wrapper.querySelector('.admin-tour-eyebrow').textContent).toBe('EYEBROW TEXT')
  })

  it('renderPopover injects bullet-point list when step.points is non-empty', async () => {
    mountTour({ open: true })
    await flushPromises()
    const footerEl = document.createElement('div')
    const wrapper = document.createElement('div')
    wrapper.appendChild(footerEl)
    const fakePop = {
      title: document.createElement('span'),
      description: document.createElement('span'),
      footer: footerEl,
      footerButtons: document.createElement('div'),
      previousButton: document.createElement('button'),
      nextButton: document.createElement('button'),
      progress: null,
      wrapper,
    }
    // Step index 1 has points
    capturedDriverConfig.onPopoverRender(fakePop, { state: { activeIndex: 1 } })
    const list = wrapper.querySelector('.admin-tour-points')
    expect(list).toBeTruthy()
    expect(list.querySelectorAll('li').length).toBe(2)
    expect(list.querySelectorAll('li')[0].textContent).toContain('Point one')
  })

  it('renderPopover bolds a bullet label and joins it to the text with an em dash', async () => {
    mountTour({
      open: true,
      steps: [
        { target: 'a', title: 'T', body: 'B' },
        {
          target: 'b',
          title: 'T',
          body: 'B',
          points: [{ icon: '<svg/>', label: 'Search', text: 'Find it' }],
        },
      ],
    })
    await flushPromises()
    const footerEl = document.createElement('div')
    const wrapper = document.createElement('div')
    wrapper.appendChild(footerEl)
    const fakePop = {
      title: document.createElement('span'),
      description: document.createElement('span'),
      footer: footerEl,
      footerButtons: document.createElement('div'),
      previousButton: document.createElement('button'),
      nextButton: document.createElement('button'),
      progress: null,
      wrapper,
    }
    capturedDriverConfig.onPopoverRender(fakePop, { state: { activeIndex: 1 } })
    const li = wrapper.querySelector('.admin-tour-points li')
    expect(li.querySelector('strong').textContent).toBe('Search')
    expect(li.textContent).toBe('Search — Find it')
  })

  it('renders plain white bullet icons instead of tiles in the detail variant', async () => {
    mountTour({
      open: true,
      variant: 'detail',
      steps: [
        { target: 'a', title: 'T', body: 'B' },
        { target: 'b', title: 'T', body: 'B', points: [{ icon: '<svg/>', text: 'Plain' }] },
      ],
    })
    await flushPromises()
    const footerEl = document.createElement('div')
    const wrapper = document.createElement('div')
    wrapper.appendChild(footerEl)
    const fakePop = {
      title: document.createElement('span'),
      description: document.createElement('span'),
      footer: footerEl,
      footerButtons: document.createElement('div'),
      previousButton: document.createElement('button'),
      nextButton: document.createElement('button'),
      progress: null,
      wrapper,
    }
    capturedDriverConfig.onPopoverRender(fakePop, { state: { activeIndex: 1 } })
    const icon = wrapper.querySelector('.admin-tour-points .ti')
    expect(icon.classList.contains('text-white/80')).toBe(true)
    expect(icon.classList.contains('bg-white/10')).toBe(false)
  })

  it('renderPopover localises the step counter when progress element exists', async () => {
    mountTour({ open: true })
    await flushPromises()
    const titleEl = document.createElement('span')
    const progressEl = document.createElement('span')
    const wrapper = document.createElement('div')
    // title must be a child of wrapper so insertBefore(eyebrow, title) works
    wrapper.appendChild(titleEl)
    const fakePop = {
      title: titleEl,
      description: document.createElement('span'),
      footer: document.createElement('div'),
      footerButtons: document.createElement('div'),
      previousButton: document.createElement('button'),
      nextButton: document.createElement('button'),
      progress: progressEl,
      wrapper,
    }
    capturedDriverConfig.onPopoverRender(fakePop, { state: { activeIndex: 0 } })
    // t() mock returns 'admin_tour_step_count({"current":1,"total":2})'
    expect(progressEl.textContent).toContain('admin_tour_step_count')
  })

  it('emits finish and update:open=false when the driver is destroyed', async () => {
    const wrapper = mountTour({ open: true })
    await flushPromises()
    // Trigger onDestroyed callback
    capturedDriverConfig.onDestroyed()
    await flushPromises()
    expect(wrapper.emitted('finish')).toBeTruthy()
    expect(wrapper.emitted('update:open')?.[0]).toEqual([false])
  })

  it('handleFinish is de-duped — finish is only emitted once on double call', async () => {
    const wrapper = mountTour({ open: true })
    await flushPromises()
    capturedDriverConfig.onDestroyed()
    capturedDriverConfig.onDestroyed()
    await flushPromises()
    expect(wrapper.emitted('finish')?.length).toBe(1)
  })

  it('stop() calls driver.destroy when the tour is active', async () => {
    mockIsActive.mockReturnValue(true)
    const wrapper = mountTour({ open: true })
    await flushPromises()
    await wrapper.setProps({ open: false })
    await flushPromises()
    expect(mockDestroy).toHaveBeenCalled()
  })

  describe('variants', () => {
    const twoSteps = [
      { target: 'a', title: 'T', body: 'B', compact: true },
      { target: 'b', title: 'T', body: 'B', points: [{ icon: '<svg/>', text: 'P' }] },
    ]
    const fakePopover = () => {
      const wrapper = document.createElement('div')
      const footer = document.createElement('div')
      const progress = document.createElement('span')
      wrapper.appendChild(footer)
      return {
        title: document.createElement('span'),
        description: document.createElement('span'),
        footer,
        footerButtons: document.createElement('div'),
        previousButton: document.createElement('button'),
        nextButton: document.createElement('button'),
        progress,
        wrapper,
      }
    }

    it('admin keeps the compact first card, its own class hook and the localised counter', async () => {
      mountTour({ open: true, steps: twoSteps })
      await flushPromises()
      const [first] = capturedDriverConfig.steps
      expect(first.popover.popoverClass).toContain('admin-tour-popover--admin')
      expect(first.popover.popoverClass).toContain('admin-tour-popover--compact')
      expect(capturedDriverConfig.doneBtnText).toBe('admin_tour_finish')
      const pop = fakePopover()
      capturedDriverConfig.onPopoverRender(pop, { state: { activeIndex: 0 } })
      expect(pop.progress.textContent).toContain('admin_tour_step_count')
    })

    it('detail drops the compact override, counts as n/total and finishes with Get started', async () => {
      mountTour({ open: true, steps: twoSteps, variant: 'detail' })
      await flushPromises()
      const [first] = capturedDriverConfig.steps
      expect(first.popover.popoverClass).toContain('admin-tour-popover--detail')
      expect(first.popover.popoverClass).not.toContain('compact')
      expect(capturedDriverConfig.doneBtnText).toBe('detail_tour_get_started')
      const pop = fakePopover()
      capturedDriverConfig.onPopoverRender(pop, { state: { activeIndex: 1 } })
      expect(pop.progress.textContent).toBe('2/2')
    })
  })
})

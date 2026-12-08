import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    SERVICE_CATALOG: 'service_catalog',
  },
}))
vi.mock('@/composables/useDetailLayout', () => ({
  useDetailLayout: () => ({
    sidebarWidth: { value: 320 },
    isResizing: { value: false },
    activePanel: { value: 'properties' },
    setActivePanel: vi.fn(),
    startResize: vi.fn(),
  }),
}))
vi.mock('@/state/change-type/helpers', () => ({
  useChangeTypeComputed: () => ({ changeTypes: { value: [] } }),
  useChangeTypeMethods: () => ({ fetchChangeTypes: vi.fn() }),
}))
vi.mock('@/state/release-type/helpers', () => ({
  useReleaseTypeComputed: () => ({ releaseTypes: { value: [] } }),
  useReleaseTypeMethods: () => ({ fetchReleaseTypes: vi.fn() }),
}))
vi.mock('@/composables/useSanitize', () => ({ sanitizeHtml: (v) => v }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
// Identity transform: these tests care about which files reach the list, not
// how a raw payload is reshaped into one (that is data/attachment's own test).
vi.mock('@/data/attachment', () => ({
  transformAttachment: (a) => ({ ...a }),
}))

import DetailV2 from '@/modules/ticket/components/detail/detail-v2.vue'

const baseResource = { id: 1, statusId: 5, priorityId: 2, subject: 'S', name: 'CHG-1' }

const FILES = [
  { refFileName: 'a.pdf', realName: 'a.pdf', size: 10 },
  { refFileName: 'b.png', realName: 'b.png', size: 20 },
]

let wrappers = []

// focusAttachments() drives the real FlotoReadMore through its exposed
// expand(); shallowMount's auto-stub has no such method, so the ref needs one
// that does.
const ReadMoreStub = {
  name: 'FlotoReadMore',
  template: '<div><slot /></div>',
  methods: {
    expand() {},
  },
}

function mountDetail(props = {}) {
  const wrapper = shallowMount(DetailV2, {
    props: { resource: baseResource, updateApi: vi.fn(), ...props },
    global: { stubs: { FlotoReadMore: ReadMoreStub } },
  })
  wrappers.push(wrapper)
  return wrapper
}

const state = (wrapper) => wrapper.vm.$.setupState

afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
})

describe('DetailV2 — description attachments', () => {
  it('counts the resource-level attachments', () => {
    expect(state(mountDetail()).attachmentCount).toBe(0)
    const wrapper = mountDetail({ resource: { ...baseResource, fileAttachments: FILES } })
    expect(state(wrapper).attachmentCount).toBe(2)
  })

  // The list lives inside FlotoReadMore's slot, so it is gated on expansion —
  // collapsed, the paperclip count is the only way in.
  it('keeps the list hidden until the description is expanded', () => {
    const wrapper = mountDetail({ resource: { ...baseResource, fileAttachments: FILES } })
    expect(state(wrapper).showDescAttachments).toBe(false)
    state(wrapper).descExpanded = true
    expect(state(wrapper).showDescAttachments).toBe(true)
  })

  it('stays hidden when expanded with nothing attached', () => {
    const wrapper = mountDetail()
    state(wrapper).descExpanded = true
    expect(state(wrapper).showDescAttachments).toBe(false)
  })

  it('detaches through updateApi, keeping the other files', () => {
    const updateApi = vi.fn()
    const wrapper = mountDetail({
      resource: { ...baseResource, fileAttachments: FILES },
      updateApi,
    })
    state(wrapper).removeDescAttachment({ refFileName: 'a.pdf' })
    expect(updateApi).toHaveBeenCalledWith({ fileAttachments: [FILES[1]] })
  })
})

describe('DetailV2 — focusAttachments', () => {
  // jsdom implements neither, and the component calls both.
  let scrollIntoView

  beforeEach(() => {
    vi.useFakeTimers()
    scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
  })
  afterEach(() => {
    vi.useRealTimers()
    delete Element.prototype.scrollIntoView
  })

  it('expands the description and flashes the list, then clears the flash', async () => {
    const wrapper = mountDetail({ resource: { ...baseResource, fileAttachments: FILES } })
    state(wrapper).focusAttachments()
    await nextTick()

    expect(state(wrapper).descExpanded).toBe(true)
    expect(state(wrapper).showDescAttachments).toBe(true)
    expect(state(wrapper).descAttachmentsHighlighted).toBe(true)

    // Deferred past FlotoReadMore's own 450ms re-measure, which mounting the
    // list triggers — scrolling before it lands on a stale position.
    vi.advanceTimersByTime(450)
    expect(scrollIntoView).not.toHaveBeenCalled()
    vi.advanceTimersByTime(100)
    expect(scrollIntoView).toHaveBeenCalledOnce()

    // Self-clearing, so the flash reads as a pointer rather than a selection.
    vi.advanceTimersByTime(3000)
    expect(state(wrapper).descAttachmentsHighlighted).toBe(false)
  })

  it('restarts rather than stacks its timers when clicked twice', async () => {
    const wrapper = mountDetail({ resource: { ...baseResource, fileAttachments: FILES } })
    state(wrapper).focusAttachments()
    vi.advanceTimersByTime(400)
    state(wrapper).focusAttachments()
    await nextTick()

    // The first click's scroll was cancelled, so only the second one's fires.
    vi.advanceTimersByTime(600)
    expect(scrollIntoView).toHaveBeenCalledOnce()
  })

  // Both timers are held so a second click restarts them rather than stacking,
  // and so unmount can cancel them — a stray callback would otherwise scroll or
  // write state after the component is gone.
  it('cancels its pending timers on unmount', () => {
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout')
    const wrapper = mountDetail({ resource: { ...baseResource, fileAttachments: FILES } })
    state(wrapper).focusAttachments()
    clearSpy.mockClear()

    wrapper.unmount()
    wrappers = wrappers.filter((w) => w !== wrapper)

    // One for the scroll timer, one for the highlight timer.
    expect(clearSpy.mock.calls.length).toBeGreaterThanOrEqual(2)
    clearSpy.mockRestore()
  })
})

describe('DetailV2 — sidebar events', () => {
  it('relays the sidebar edit control as edit-request-info-tab', () => {
    const wrapper = mountDetail()
    wrapper.findComponent({ name: 'SidebarV2' }).vm.$emit('edit')
    expect(wrapper.emitted('edit-request-info-tab')).toHaveLength(1)
  })
})

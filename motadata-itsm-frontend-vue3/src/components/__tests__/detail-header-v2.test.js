import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockPush = vi.hoisted(() => vi.fn())
const mockResolve = vi.hoisted(() => vi.fn(() => ({ href: '/patch/view/1' })))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, resolve: mockResolve }),
}))

const mockGetModuleRoute = vi.hoisted(() =>
  vi.fn((moduleName, routeName, args) => ({
    name: `${moduleName}.${routeName}`,
    params: args?.params,
  }))
)
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: mockGetModuleRoute }),
}))

const mockNavigatePanel = vi.hoisted(() => vi.fn())
const mockOpenPanels = vi.hoisted(() => ({ value: [] }))
vi.mock('@/composables/useOpenPanels', () => ({
  useOpenPanels: () => ({
    openPanels: mockOpenPanels,
    navigatePanel: mockNavigatePanel,
    panelKey: (id, moduleName) => `${moduleName}:${id}`,
  }),
}))

const mockPageComputed = vi.hoisted(() => ({
  patchPreviousItemId: vi.fn(() => undefined),
  patchNextItemId: vi.fn(() => undefined),
}))
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => mockPageComputed,
}))

const mockCopyToClipboard = vi.hoisted(() => vi.fn())
vi.mock('@/utils/copy-to-clipboard', () => ({
  copyToClipboard: mockCopyToClipboard,
}))

const mockBusHandlers = vi.hoisted(() => ({}))
const mockBusOn = vi.hoisted(() =>
  vi.fn((event, handler) => {
    mockBusHandlers[event] = handler
  })
)
const mockBusOff = vi.hoisted(() => vi.fn())
vi.mock('@/utils/emitter', () => ({
  default: { on: mockBusOn, off: mockBusOff },
}))

let mockInApproval = false
vi.mock('@/composables/useApprovalDetailHost', () => ({
  useIsApprovalDetailHost: () => mockInApproval,
}))

import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

const baseResource = { id: 20, name: 'PATCH-20', title: 'Security Patch', status: 'draft' }

function mountHeader(props = {}) {
  return mount(DetailHeaderV2, {
    props: {
      resource: baseResource,
      moduleName: 'patch',
      pillText: baseResource.name,
      titleText: baseResource.title,
      ...props,
    },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: {
          template: '<button :aria-label="ariaLabel" @click="$emit(\'click\')"><slot /></button>',
          props: ['ariaLabel'],
        },
        MIcon: { template: '<i />' },
      },
    },
  })
}

describe('DetailHeaderV2', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockOpenPanels.value = []
    mockPageComputed.patchPreviousItemId.mockReturnValue(undefined)
    mockPageComputed.patchNextItemId.mockReturnValue(undefined)
  })

  it('renders the pill and title text as passed in', () => {
    const wrapper = mountHeader()
    expect(wrapper.find('.resource-name-pill').text()).toBe('PATCH-20')
    expect(wrapper.find('.detail-v2-title').text()).toBe('Security Patch')
  })

  it('hides the previous/next buttons when adjacent ids are unavailable', () => {
    const wrapper = mountHeader()
    const buttons = wrapper.findAll('button')
    expect(buttons.some((b) => b.attributes('aria-label') === 'previous')).toBe(false)
    expect(buttons.some((b) => b.attributes('aria-label') === 'next')).toBe(false)
  })

  it('shows the previous/next buttons when adjacent ids are available', () => {
    mockPageComputed.patchPreviousItemId.mockReturnValue(19)
    mockPageComputed.patchNextItemId.mockReturnValue(21)
    const wrapper = mountHeader()
    const buttons = wrapper.findAll('button')
    expect(buttons.some((b) => b.attributes('aria-label') === 'previous')).toBe(true)
    expect(buttons.some((b) => b.attributes('aria-label') === 'next')).toBe(true)
  })

  it('hides previous/next buttons in portal mode even with adjacent ids', () => {
    mockPageComputed.patchPreviousItemId.mockReturnValue(19)
    const wrapper = mountHeader({ isPortal: true })
    expect(wrapper.findAll('button').some((b) => b.attributes('aria-label') === 'previous')).toBe(
      false
    )
  })

  it('drops prev/next, their shortcuts and the copy-link on the approval screen', () => {
    mockInApproval = true
    try {
      mockPageComputed.patchPreviousItemId.mockReturnValue(19)
      mockPageComputed.patchNextItemId.mockReturnValue(21)
      const wrapper = mountHeader({ copyableLink: true })
      expect(wrapper.find('.detail-v2-nav-group').exists()).toBe(false)
      // Only the copyable ID pill is left.
      expect(wrapper.findAll('button')).toHaveLength(0)
      mockBusHandlers['next-page']()
      mockBusHandlers['previous-page']()
      expect(mockPush).not.toHaveBeenCalled()
      expect(mockNavigatePanel).not.toHaveBeenCalled()
    } finally {
      mockInApproval = false
    }
  })

  it('navigates within the panel when the resource is open in a split panel', () => {
    mockOpenPanels.value = [{ id: 20, moduleName: 'patch' }]
    mockPageComputed.patchNextItemId.mockReturnValue(21)
    const wrapper = mountHeader()
    wrapper
      .findAll('button')
      .find((b) => b.attributes('aria-label') === 'next')
      .trigger('click')
    expect(mockNavigatePanel).toHaveBeenCalledWith(20, 'patch', 21)
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('navigates by route (using routeName override) when not in an open panel', async () => {
    mockPageComputed.patchNextItemId.mockReturnValue(21)
    const wrapper = mountHeader({ routeName: 'ticket', routeParams: { ticketType: 'patch' } })
    await wrapper
      .findAll('button')
      .find((b) => b.attributes('aria-label') === 'next')
      .trigger('click')
    expect(mockGetModuleRoute).toHaveBeenCalledWith('ticket', 'view', {
      params: { ticketType: 'patch', id: 21 },
    })
    expect(mockPush).toHaveBeenCalled()
  })

  it('defaults routeName to moduleName when not provided', async () => {
    mockPageComputed.patchNextItemId.mockReturnValue(21)
    const wrapper = mountHeader()
    await wrapper
      .findAll('button')
      .find((b) => b.attributes('aria-label') === 'next')
      .trigger('click')
    expect(mockGetModuleRoute).toHaveBeenCalledWith('patch', 'view', { params: { id: 21 } })
  })

  // A long ID broke after the hyphen once the title ran out of room.
  it('keeps the ID pill on one line in both variants', () => {
    for (const copyablePill of [true, false]) {
      const pill = mountHeader({ copyablePill }).find('.resource-name-pill')
      expect(pill.classes()).toEqual(expect.arrayContaining(['whitespace-nowrap', 'shrink-0']))
    }
  })

  it('renders a plain (non-interactive) pill when copyablePill is false', () => {
    const wrapper = mountHeader({ copyablePill: false })
    const pill = wrapper.find('.resource-name-pill')
    expect(pill.attributes('role')).toBeUndefined()
  })

  it('copies the pill text on click when copyablePill is true', async () => {
    const wrapper = mountHeader({ copyablePill: true })
    await wrapper.find('.resource-name-pill').trigger('click')
    expect(mockCopyToClipboard).toHaveBeenCalledWith('PATCH-20')
  })

  it('does not render the copy-link button when copyableLink is false', () => {
    const withLink = mountHeader({ copyableLink: true })
    const withoutLink = mountHeader({ copyableLink: false })
    expect(withoutLink.findAll('button').length).toBe(withLink.findAll('button').length - 1)
  })

  it('copies the resolved resource URL when the link button is clicked (copyableLink true)', async () => {
    const wrapper = mountHeader({ copyableLink: true })
    const linkBtn = wrapper.findAll('button')[wrapper.findAll('button').length - 1]
    await linkBtn.trigger('click')
    expect(mockCopyToClipboard).toHaveBeenCalledWith(`${window.location.origin}/patch/view/1`)
  })

  // The acknowledgement used to clear on mouseleave, which never fires for a
  // keyboard copy or a pointer that stays put.
  it('marks the copy button as copied for a beat, then clears it on its own', async () => {
    vi.useFakeTimers()
    try {
      const wrapper = mountHeader({ copyableLink: true })
      const linkBtn = wrapper.findAll('button')[wrapper.findAll('button').length - 1]
      await linkBtn.trigger('click')
      expect(linkBtn.classes()).toContain('!text-secondary-green')

      vi.advanceTimersByTime(1500)
      await wrapper.vm.$nextTick()
      expect(linkBtn.classes()).not.toContain('!text-secondary-green')
    } finally {
      vi.useRealTimers()
    }
  })

  it('falls back to window.location.href when the route cannot be resolved', async () => {
    mockGetModuleRoute.mockImplementationOnce(() => {
      throw new Error('route not registered')
    })
    const wrapper = mountHeader({ copyableLink: true })
    const linkBtn = wrapper.findAll('button')[wrapper.findAll('button').length - 1]
    await linkBtn.trigger('click')
    expect(mockCopyToClipboard).toHaveBeenCalledWith(window.location.href)
  })

  it('registers next-page/previous-page Bus listeners on mount and removes them on unmount', () => {
    const wrapper = mountHeader()
    expect(mockBusOn).toHaveBeenCalledWith('next-page', expect.any(Function))
    expect(mockBusOn).toHaveBeenCalledWith('previous-page', expect.any(Function))
    wrapper.unmount()
    expect(mockBusOff).toHaveBeenCalledWith('next-page', expect.any(Function))
    expect(mockBusOff).toHaveBeenCalledWith('previous-page', expect.any(Function))
  })

  it('navigates to the next/previous record when the global next-page/previous-page shortcut fires', async () => {
    mockPageComputed.patchPreviousItemId.mockReturnValue(19)
    mockPageComputed.patchNextItemId.mockReturnValue(21)
    mountHeader()

    mockBusHandlers['next-page']()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('patch', 'view', { params: { id: 21 } })

    mockGetModuleRoute.mockClear()
    mockBusHandlers['previous-page']()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('patch', 'view', { params: { id: 19 } })
  })

  it('does nothing when the shortcut fires with no adjacent id in that direction', () => {
    mountHeader()
    mockBusHandlers['next-page']()
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('renders slot content passed into before-title, title-append, and actions', () => {
    const wrapper = mount(DetailHeaderV2, {
      props: {
        resource: baseResource,
        moduleName: 'patch',
        pillText: baseResource.name,
        titleText: baseResource.title,
      },
      slots: {
        'before-title': '<span class="before-title-slot" />',
        'title-append': '<span class="title-append-slot" />',
        actions: '<span class="actions-slot" />',
      },
      global: {
        stubs: {
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MButton: { template: '<button><slot /></button>' },
          MIcon: { template: '<i />' },
        },
      },
    })
    expect(wrapper.find('.before-title-slot').exists()).toBe(true)
    expect(wrapper.find('.title-append-slot').exists()).toBe(true)
    expect(wrapper.find('.actions-slot').exists()).toBe(true)
  })
})

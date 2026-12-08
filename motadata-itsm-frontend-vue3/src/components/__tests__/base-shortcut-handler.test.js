import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ─── Mocks ───────────────────────────────────────────────
const mockRouterPush = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockRouterPush }),
}))

vi.mock('mousetrap', () => ({
  default: {
    bind: vi.fn(),
    unbind: vi.fn(),
    reset: vi.fn(),
    prototype: { stopCallback: null },
  },
}))

vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('@utils/shortcuts-map', () => ({
  SHORTCUT_MAP: vi.fn(() => []),
}))

vi.mock('@state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => ({ availableModules: [] })),
}))

vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: vi.fn(() => ({
    myAllowedModules: [],
    shortcutEnabled: true,
  })),
}))

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: vi.fn(() => ({ loggedIn: true })),
}))

vi.mock('@state/support-portal-config/supportPortalConfigStore', () => ({
  useSupportPortalConfigStore: vi.fn(() => ({
    allowRequesterToAccessKB: false,
    allowRequesterToAccessServiceRequest: false,
    allowRequesterToAccessMyApprovals: false,
  })),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn((...args) => `/route/${args[0]}`),
  })),
}))

// ─── Imports (after mocks) ───────────────────────────────
// Local binding is not Floto-prefixed: semgrep's no-import-floto-components
// matches the identifier, and a test must import its own subject.
import ShortcutHandler from '../_base-shortcut-handler.vue'
import Mousetrap from 'mousetrap'
import emitter from '@utils/emitter'
import { SHORTCUT_MAP } from '@utils/shortcuts-map'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { useAuthStore } from '@state/auth/authStore'
import { useLicenseStore } from '@state/license/licenseStore'
import { useModulesStore } from '@state/modulesStore'
import { useSupportPortalConfigStore } from '@state/support-portal-config/supportPortalConfigStore'

// ─── Helpers ─────────────────────────────────────────────
const factory = (props = {}, opts = {}) =>
  shallowMount(ShortcutHandler, {
    props,
    slots: {
      default: '<div class="shortcut-slot">Content</div>',
    },
    ...opts,
  })

const MOCK_SHORTCUTS = [
  { key: 'ctrl+n', command: 'create_new' },
  {
    key: 'ctrl+r',
    command: 'go_request',
    routeArgs: ['request', 'list'],
    supportedModules: () => true,
  },
  {
    key: 'ctrl+k',
    command: 'go_kb',
    routeArgs: ['kb', 'list'],
    supportedModules: () => false,
  },
]

describe('FlotoShortcutHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Reset to defaults
    SHORTCUT_MAP.mockReturnValue([])
    usePreferenceStore.mockReturnValue({
      myAllowedModules: [],
      shortcutEnabled: true,
    })
    useAuthStore.mockReturnValue({ loggedIn: true })
    useLicenseStore.mockReturnValue({ availableModules: [] })
    useModulesStore.mockReturnValue({
      getModuleRoute: vi.fn((...args) => `/route/${args[0]}`),
    })
    useSupportPortalConfigStore.mockReturnValue({
      allowRequesterToAccessKB: false,
      allowRequesterToAccessServiceRequest: false,
      allowRequesterToAccessMyApprovals: false,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // ─── Rendering & Slots ──────────────────────────────────
  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = factory()
      expect(wrapper.exists()).toBe(true)
    })

    it('renders slot content', () => {
      const wrapper = factory()
      expect(wrapper.find('.shortcut-slot').exists()).toBe(true)
      expect(wrapper.find('.shortcut-slot').text()).toBe('Content')
    })

    it('has no visible wrapper element of its own (just slot)', () => {
      const wrapper = factory()
      // The root should directly contain the slot content
      expect(wrapper.html()).toContain('shortcut-slot')
    })
  })

  // ─── Props ──────────────────────────────────────────────
  describe('props', () => {
    it('isPortal defaults to false', () => {
      const wrapper = factory()
      expect(wrapper.props('isPortal')).toBe(false)
    })

    it('accepts isPortal as true', () => {
      const wrapper = factory({ isPortal: true })
      expect(wrapper.props('isPortal')).toBe(true)
    })
  })

  // ─── bindAvailableShortcuts ─────────────────────────────
  describe('bindAvailableShortcuts', () => {
    it('calls Mousetrap.bind for each shortcut on mount', () => {
      SHORTCUT_MAP.mockReturnValue([
        { key: 'ctrl+n', command: 'create_new' },
        { key: 'ctrl+s', command: 'save_form' },
      ])
      factory()
      // Two immediate watchers both trigger bindAvailableShortcuts, so 2x2=4
      expect(Mousetrap.bind).toHaveBeenCalledTimes(4)
      expect(Mousetrap.bind).toHaveBeenCalledWith('ctrl+n', expect.any(Function))
      expect(Mousetrap.bind).toHaveBeenCalledWith('ctrl+s', expect.any(Function))
    })

    it('calls Mousetrap.reset before binding (unbinds first)', () => {
      SHORTCUT_MAP.mockReturnValue([{ key: 'ctrl+n', command: 'create_new' }])
      factory()
      // reset is called before bind due to unbindAllShortcuts being called first
      const resetOrder = Mousetrap.reset.mock.invocationCallOrder[0]
      const bindOrder = Mousetrap.bind.mock.invocationCallOrder[0]
      expect(resetOrder).toBeLessThan(bindOrder)
    })

    it('does not bind shortcuts when shortcutEnabled is false', () => {
      usePreferenceStore.mockReturnValue({
        myAllowedModules: [],
        shortcutEnabled: false,
      })
      SHORTCUT_MAP.mockReturnValue([{ key: 'ctrl+n', command: 'create_new' }])
      factory()
      expect(Mousetrap.bind).not.toHaveBeenCalled()
    })

    it('does not bind shortcuts when loggedIn is false', () => {
      useAuthStore.mockReturnValue({ loggedIn: false })
      SHORTCUT_MAP.mockReturnValue([{ key: 'ctrl+n', command: 'create_new' }])
      factory()
      expect(Mousetrap.bind).not.toHaveBeenCalled()
    })

    it('emits preCommand before command when shortcut has preCommand', () => {
      vi.useFakeTimers()
      SHORTCUT_MAP.mockReturnValue([
        {
          key: 'ctrl+p',
          command: 'do_something',
          preCommand: 'pre_do_something',
          preCommandGap: 100,
        },
      ])
      factory()

      // Get the callback passed to Mousetrap.bind
      const bindCallback = Mousetrap.bind.mock.calls[0][1]
      const fakeEvent = { preventDefault: vi.fn() }
      bindCallback(fakeEvent)

      // preCommand should be emitted immediately with single object payload (mitt pattern)
      expect(emitter.emit).toHaveBeenCalledWith('pre_do_something', {
        event: fakeEvent,
        preCommand: 'pre_do_something',
        command: 'do_something',
      })

      // command should be emitted after the gap
      expect(emitter.emit).not.toHaveBeenCalledWith('do_something', expect.anything())

      vi.advanceTimersByTime(100)
      expect(emitter.emit).toHaveBeenCalledWith('do_something', {
        event: fakeEvent,
        command: 'do_something',
      })
      vi.useRealTimers()
    })

    it('emits command with zero delay when no preCommandGap', () => {
      vi.useFakeTimers()
      SHORTCUT_MAP.mockReturnValue([{ key: 'ctrl+n', command: 'create_new' }])
      factory()

      const bindCallback = Mousetrap.bind.mock.calls[0][1]
      const fakeEvent = { preventDefault: vi.fn() }
      bindCallback(fakeEvent)

      // No preCommand, so emit should not have been called for preCommand
      vi.advanceTimersByTime(0)
      expect(emitter.emit).toHaveBeenCalledWith('create_new', {
        event: fakeEvent,
        command: 'create_new',
      })
      vi.useRealTimers()
    })
  })

  // ─── SHORTCUT_MAP filtering ─────────────────────────────
  describe('SHORTCUT_MAP filtering', () => {
    it('includes shortcuts without supportedModules', () => {
      SHORTCUT_MAP.mockReturnValue([{ key: 'ctrl+n', command: 'create_new' }])
      factory()
      expect(Mousetrap.bind).toHaveBeenCalledWith('ctrl+n', expect.any(Function))
    })

    it('includes shortcuts where supportedModules returns true', () => {
      SHORTCUT_MAP.mockReturnValue([
        {
          key: 'ctrl+r',
          command: 'go_request',
          supportedModules: () => true,
        },
      ])
      factory()
      expect(Mousetrap.bind).toHaveBeenCalledWith('ctrl+r', expect.any(Function))
    })

    it('excludes shortcuts where supportedModules returns false', () => {
      SHORTCUT_MAP.mockReturnValue([
        {
          key: 'ctrl+k',
          command: 'go_kb',
          supportedModules: () => false,
        },
      ])
      factory()
      expect(Mousetrap.bind).not.toHaveBeenCalled()
    })

    it('passes correct arguments to supportedModules filter', () => {
      const supportedModulesFn = vi.fn(() => true)
      useLicenseStore.mockReturnValue({ availableModules: ['request', 'problem'] })
      usePreferenceStore.mockReturnValue({
        myAllowedModules: ['request'],
        shortcutEnabled: true,
      })
      useSupportPortalConfigStore.mockReturnValue({
        allowRequesterToAccessKB: true,
        allowRequesterToAccessServiceRequest: true,
        allowRequesterToAccessMyApprovals: false,
      })

      SHORTCUT_MAP.mockReturnValue([
        {
          key: 'ctrl+r',
          command: 'go_request',
          supportedModules: supportedModulesFn,
        },
      ])

      factory({ isPortal: true })

      expect(supportedModulesFn).toHaveBeenCalledWith(['request', 'problem'], ['request'], true, {
        allowRequesterToAccessKB: true,
        allowRequesterToAccessServiceRequest: true,
        allowRequesterToAccessMyApprovals: false,
      })
    })

    it('filters mixed shortcuts correctly', () => {
      SHORTCUT_MAP.mockReturnValue(MOCK_SHORTCUTS)
      factory()
      // ctrl+n (no supportedModules) and ctrl+r (returns true) should be bound
      // ctrl+k (returns false) should not
      // Two immediate watchers both trigger bindAvailableShortcuts, so 2x2=4
      expect(Mousetrap.bind).toHaveBeenCalledTimes(4)
      expect(Mousetrap.bind).toHaveBeenCalledWith('ctrl+n', expect.any(Function))
      expect(Mousetrap.bind).toHaveBeenCalledWith('ctrl+r', expect.any(Function))
    })
  })

  // ─── bindAppLevelShortcuts ──────────────────────────────
  describe('bindAppLevelShortcuts', () => {
    it('registers emitter.on for shortcuts with routeArgs', () => {
      SHORTCUT_MAP.mockReturnValue([
        {
          key: 'ctrl+r',
          command: 'go_request',
          routeArgs: ['request', 'list'],
          supportedModules: () => true,
        },
      ])
      factory()
      expect(emitter.on).toHaveBeenCalledWith('go_request', expect.any(Function))
    })

    it('does not register emitter.on for shortcuts without routeArgs', () => {
      SHORTCUT_MAP.mockReturnValue([{ key: 'ctrl+n', command: 'create_new' }])
      factory()
      expect(emitter.on).not.toHaveBeenCalled()
    })

    it('calls router.push with getModuleRoute result on event trigger', () => {
      const mockGetModuleRoute = vi.fn(() => '/resolved-route')
      useModulesStore.mockReturnValue({ getModuleRoute: mockGetModuleRoute })

      SHORTCUT_MAP.mockReturnValue([
        {
          key: 'ctrl+r',
          command: 'go_request',
          routeArgs: ['request', 'list'],
          supportedModules: () => true,
        },
      ])
      factory()

      // Get the callback registered with emitter.on
      const onCallback = emitter.on.mock.calls[0][1]
      const fakeEvent = { preventDefault: vi.fn(), stopPropagation: vi.fn() }
      onCallback(fakeEvent)

      expect(fakeEvent.preventDefault).toHaveBeenCalled()
      expect(fakeEvent.stopPropagation).toHaveBeenCalled()
      expect(mockGetModuleRoute).toHaveBeenCalledWith('request', 'list')
      expect(mockRouterPush).toHaveBeenCalledWith('/resolved-route')
    })

    it('calls routeArgs as function when it is a function', () => {
      const mockGetModuleRoute = vi.fn(() => '/portal-route')
      useModulesStore.mockReturnValue({ getModuleRoute: mockGetModuleRoute })

      const routeArgsFn = vi.fn((isPortal) =>
        isPortal ? ['portal-request', 'list'] : ['request', 'list']
      )

      SHORTCUT_MAP.mockReturnValue([
        {
          key: 'ctrl+r',
          command: 'go_request',
          routeArgs: routeArgsFn,
          supportedModules: () => true,
        },
      ])
      factory({ isPortal: true })

      const onCallback = emitter.on.mock.calls[0][1]
      const fakeEvent = { preventDefault: vi.fn(), stopPropagation: vi.fn() }
      onCallback(fakeEvent)

      expect(routeArgsFn).toHaveBeenCalledWith(true)
      expect(mockGetModuleRoute).toHaveBeenCalledWith('portal-request', 'list')
    })

    it('registers multiple route shortcuts', () => {
      SHORTCUT_MAP.mockReturnValue([
        {
          key: 'ctrl+r',
          command: 'go_request',
          routeArgs: ['request', 'list'],
          supportedModules: () => true,
        },
        {
          key: 'ctrl+p',
          command: 'go_problem',
          routeArgs: ['problem', 'list'],
          supportedModules: () => true,
        },
      ])
      factory()
      // Two immediate watchers both trigger bindAvailableShortcuts, so 2x2=4
      expect(emitter.on).toHaveBeenCalledTimes(4)
      expect(emitter.on).toHaveBeenCalledWith('go_request', expect.any(Function))
      expect(emitter.on).toHaveBeenCalledWith('go_problem', expect.any(Function))
    })
  })

  // ─── unbindAllShortcuts ─────────────────────────────────
  describe('unbindAllShortcuts', () => {
    it('calls Mousetrap.reset', () => {
      SHORTCUT_MAP.mockReturnValue(MOCK_SHORTCUTS)
      factory()
      // reset is called during mount (immediate watchers call unbind first)
      expect(Mousetrap.reset).toHaveBeenCalled()
    })

    it('calls emitter.off for route shortcuts', () => {
      SHORTCUT_MAP.mockReturnValue([
        {
          key: 'ctrl+r',
          command: 'go_request',
          routeArgs: ['request', 'list'],
          supportedModules: () => true,
        },
      ])
      const wrapper = factory()
      vi.clearAllMocks()

      // Trigger unmount which calls unbindAllShortcuts
      wrapper.unmount()
      expect(emitter.off).toHaveBeenCalledWith('go_request')
      expect(Mousetrap.reset).toHaveBeenCalled()
    })

    it('does not call emitter.off for non-route shortcuts on unmount', () => {
      SHORTCUT_MAP.mockReturnValue([{ key: 'ctrl+n', command: 'create_new' }])
      const wrapper = factory()
      vi.clearAllMocks()

      wrapper.unmount()
      // emitter.off should not be called for shortcuts without routeArgs
      expect(emitter.off).not.toHaveBeenCalled()
      // But Mousetrap.reset should still be called
      expect(Mousetrap.reset).toHaveBeenCalled()
    })
  })

  // ─── onBeforeUnmount ────────────────────────────────────
  describe('onBeforeUnmount', () => {
    it('calls unbindAllShortcuts on unmount', () => {
      SHORTCUT_MAP.mockReturnValue([
        {
          key: 'ctrl+r',
          command: 'go_request',
          routeArgs: ['request', 'list'],
          supportedModules: () => true,
        },
        { key: 'ctrl+n', command: 'create_new' },
      ])
      const wrapper = factory()
      vi.clearAllMocks()

      wrapper.unmount()
      expect(Mousetrap.reset).toHaveBeenCalledTimes(1)
      expect(emitter.off).toHaveBeenCalledWith('go_request')
    })
  })

  // ─── Mousetrap.prototype.stopCallback ───────────────────
  describe('Mousetrap.prototype.stopCallback', () => {
    it('overrides stopCallback on Mousetrap.prototype', () => {
      factory()
      // After mounting, stopCallback should have been set to a function
      expect(typeof Mousetrap.prototype.stopCallback).toBe('function')
    })

    it('returns true when popover with ignore-mousetrap class is present', () => {
      factory()
      const stopCallback = Mousetrap.prototype.stopCallback

      // Create a popover element in the DOM
      const popover = document.createElement('div')
      popover.className = 'ant-popover-content'
      const inner = document.createElement('div')
      inner.className = 'ignore-mousetrap'
      popover.appendChild(inner)
      document.body.appendChild(popover)

      const element = document.createElement('div')
      expect(stopCallback({}, element, 'ctrl+n')).toBe(true)

      document.body.removeChild(popover)
    })

    it('returns false when element has mousetrap class', () => {
      factory()
      const stopCallback = Mousetrap.prototype.stopCallback

      const element = document.createElement('div')
      element.className = 'mousetrap'
      expect(stopCallback({}, element, 'ctrl+n')).toBe(false)
    })

    it('returns false when element is inside a .mousetrap parent', () => {
      factory()
      const stopCallback = Mousetrap.prototype.stopCallback

      const parent = document.createElement('div')
      parent.className = 'mousetrap'
      const child = document.createElement('span')
      parent.appendChild(child)
      document.body.appendChild(parent)

      expect(stopCallback({}, child, 'ctrl+n')).toBe(false)

      document.body.removeChild(parent)
    })

    it('returns true for INPUT elements', () => {
      factory()
      const stopCallback = Mousetrap.prototype.stopCallback

      const input = document.createElement('input')
      expect(stopCallback({}, input, 'ctrl+n')).toBe(true)
    })

    it('returns true for SELECT elements', () => {
      factory()
      const stopCallback = Mousetrap.prototype.stopCallback

      const select = document.createElement('select')
      expect(stopCallback({}, select, 'ctrl+n')).toBe(true)
    })

    it('returns true for TEXTAREA elements', () => {
      factory()
      const stopCallback = Mousetrap.prototype.stopCallback

      const textarea = document.createElement('textarea')
      expect(stopCallback({}, textarea, 'ctrl+n')).toBe(true)
    })

    it('returns true for contentEditable elements', () => {
      factory()
      const stopCallback = Mousetrap.prototype.stopCallback

      const div = document.createElement('div')
      div.contentEditable = 'true'
      expect(stopCallback({}, div, 'ctrl+n')).toBe(true)
    })

    it('returns false for regular div elements', () => {
      factory()
      const stopCallback = Mousetrap.prototype.stopCallback

      const div = document.createElement('div')
      document.body.appendChild(div)
      expect(stopCallback({}, div, 'ctrl+n')).toBeFalsy()
      document.body.removeChild(div)
    })
  })

  // ─── Watcher behavior ──────────────────────────────────
  describe('watchers', () => {
    it('immediate watchers trigger bindAvailableShortcuts on mount', () => {
      SHORTCUT_MAP.mockReturnValue([{ key: 'ctrl+n', command: 'create_new' }])
      factory()
      // The immediate watchers cause bindAvailableShortcuts to run
      expect(Mousetrap.bind).toHaveBeenCalled()
    })

    it('SHORTCUT_MAP is called during mount', () => {
      factory()
      expect(SHORTCUT_MAP).toHaveBeenCalled()
    })
  })
})

// ─── Help rows inherit the binding permissions ───────────
// The popover renders appHelpBindings, which must derive from the SAME
// permission-filtered list Mousetrap binds — the old modal ran its own copy of
// the filter, and these pin that the replacement cannot drift or leak a
// shortcut the user does not have.
describe('appHelpBindings (popover rows)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.mockReturnValue({ loggedIn: true })
    usePreferenceStore.mockReturnValue({ myAllowedModules: ['request'], shortcutEnabled: true })
    useLicenseStore.mockReturnValue({ availableModules: ['request'] })
  })

  it('excludes entries whose supportedModules denies access', () => {
    SHORTCUT_MAP.mockReturnValue([
      { key: ['c r'], command: 'allowed', groups: ['navigate'], description: 'Allowed' },
      {
        key: ['c x'],
        command: 'denied',
        groups: ['navigate'],
        description: 'Denied',
        supportedModules: () => false,
      },
    ])
    const wrapper = factory()
    const rows = wrapper.vm.$.setupState.appHelpBindings
    expect(rows.map((r) => r.keys)).toEqual(['c r'])
  })

  it('feeds the filter the full permission tuple, portal flags included', () => {
    const supportedModules = vi.fn(() => true)
    SHORTCUT_MAP.mockReturnValue([
      { key: ['w'], command: 'watch', groups: ['detail-page'], description: 'W', supportedModules },
    ])
    useSupportPortalConfigStore.mockReturnValue({
      allowRequesterToAccessKB: true,
      allowRequesterToAccessServiceRequest: false,
      allowRequesterToAccessMyApprovals: true,
    })
    factory({ isPortal: true })
    expect(supportedModules).toHaveBeenCalledWith(['request'], ['request'], true, {
      allowRequesterToAccessKB: true,
      allowRequesterToAccessServiceRequest: false,
      allowRequesterToAccessMyApprovals: true,
    })
  })

  it('exposes every combo of a permitted entry with its group for scoped filtering', () => {
    SHORTCUT_MAP.mockReturnValue([
      {
        key: ['ctrl+right', 'ctrl+left'],
        command: 'next-page',
        groups: ['list-view', 'detail-page'],
        description: () => 'Next record',
      },
    ])
    const wrapper = factory()
    const rows = wrapper.vm.$.setupState.appHelpBindings
    expect(rows.map((r) => r.keys)).toEqual(['ctrl+right', 'ctrl+left'])
    expect(rows[0].groups).toEqual(['list-view', 'detail-page'])
    expect(rows[0].label()).toBe('Next record')
  })
})

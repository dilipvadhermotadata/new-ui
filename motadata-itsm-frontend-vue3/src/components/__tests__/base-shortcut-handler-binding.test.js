import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

// base-shortcut-handler.test.js covers the happy binding path; the gating
// watchers, the preCommand delay and the route-shortcut wiring are what it
// never reaches.

const bind = vi.hoisted(() => vi.fn())
const reset = vi.hoisted(() => vi.fn())
const emit = vi.hoisted(() => vi.fn())
const on = vi.hoisted(() => vi.fn())
const off = vi.hoisted(() => vi.fn())
const push = vi.hoisted(() => vi.fn())
const getModuleRoute = vi.hoisted(() => vi.fn((...a) => ({ name: a.join('.') })))
const shortcuts = vi.hoisted(() => ({ list: [] }))
const stores = vi.hoisted(() => ({}))

vi.mock('mousetrap', () => ({
  default: { bind, reset, prototype: {} },
}))
vi.mock('@utils/emitter', () => ({ default: { emit, on, off } }))
vi.mock('@utils/shortcuts-map', () => ({ SHORTCUT_MAP: () => shortcuts.list }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@state/modulesStore', () => ({ useModulesStore: () => ({ getModuleRoute }) }))

vi.mock('@state/license/licenseStore', async () => {
  const { reactive } = await import('vue')
  stores.license = reactive({ availableModules: ['request'] })
  return { useLicenseStore: () => stores.license }
})
vi.mock('@state/preference/preferenceStore', async () => {
  const { reactive } = await import('vue')
  stores.pref = reactive({ myAllowedModules: ['request'], shortcutEnabled: true })
  return { usePreferenceStore: () => stores.pref }
})
vi.mock('@state/auth/authStore', async () => {
  const { reactive } = await import('vue')
  stores.auth = reactive({ loggedIn: true })
  return { useAuthStore: () => stores.auth }
})
vi.mock('@state/support-portal-config/supportPortalConfigStore', async () => {
  const { reactive } = await import('vue')
  stores.portal = reactive({
    allowRequesterToAccessKB: true,
    allowRequesterToAccessServiceRequest: false,
    allowRequesterToAccessMyApprovals: false,
  })
  return { useSupportPortalConfigStore: () => stores.portal }
})

import ShortcutHandler from '../_base-shortcut-handler.vue'

const PLAIN = { key: 'g h', command: 'go-home' }
const WITH_PRE = { key: 'g p', command: 'go-p', preCommand: 'pre-p', preCommandGap: 300 }
const WITH_ROUTE = { key: 'g t', command: 'go-t', routeArgs: ['ticket', 'list'] }
const GATED = {
  key: 'g k',
  command: 'go-kb',
  supportedModules: (lic, allowed, isPortal, portalCfg) => portalCfg.allowRequesterToAccessKB,
}

const st = (w) => w.vm.$.setupState

// Mounted wrappers keep watching the shared store, so a later beforeEach that
// mutates it would re-fire their watchers and pollute the next test's counts.
const mounted = []
const factory = (props = {}) => {
  const w = shallowMount(ShortcutHandler, { props })
  mounted.push(w)
  return w
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  shortcuts.list = [PLAIN]
  stores.license.availableModules = ['request']
  stores.pref.myAllowedModules = ['request']
  stores.pref.shortcutEnabled = true
  stores.auth.loggedIn = true
  stores.portal.allowRequesterToAccessKB = true
})

afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})

describe('FlotoShortcutHandler — gating', () => {
  it('binds shortcuts for a logged-in user with shortcuts enabled', () => {
    factory()
    expect(bind).toHaveBeenCalledWith('g h', expect.any(Function))
  })

  it('binds nothing when shortcuts are switched off', () => {
    stores.pref.shortcutEnabled = false
    const w = factory()
    expect(bind).not.toHaveBeenCalled()
    expect(st(w).boundShortcuts).toEqual([])
  })

  it('binds nothing for a signed-out user', () => {
    stores.auth.loggedIn = false
    factory()
    expect(bind).not.toHaveBeenCalled()
  })

  it('keeps a shortcut with no module restriction', () => {
    const w = factory()
    expect(st(w).boundShortcuts).toEqual([PLAIN])
  })

  it('drops a shortcut whose module check fails', () => {
    shortcuts.list = [GATED]
    stores.portal.allowRequesterToAccessKB = false
    const w = factory()
    expect(st(w).boundShortcuts).toEqual([])
  })

  it('passes the licence, permissions, portal flag and portal config to the check', () => {
    const supportedModules = vi.fn(() => true)
    shortcuts.list = [{ key: 'g x', command: 'go-x', supportedModules }]
    factory({ isPortal: true })
    expect(supportedModules).toHaveBeenCalledWith(['request'], ['request'], true, {
      allowRequesterToAccessKB: true,
      allowRequesterToAccessServiceRequest: false,
      allowRequesterToAccessMyApprovals: false,
    })
  })
})

describe('FlotoShortcutHandler — firing a shortcut', () => {
  const fire = (w, event = {}) => {
    const handler = bind.mock.calls.at(-1)[1]
    handler(event)
    return handler
  }

  it('emits the command when the keys are pressed', () => {
    const w = factory()
    fire(w, { key: 'h' })
    vi.advanceTimersByTime(0)
    expect(emit).toHaveBeenCalledWith('go-home', { event: { key: 'h' }, command: 'go-home' })
  })

  it('emits the pre-command immediately, before the command', () => {
    shortcuts.list = [WITH_PRE]
    const w = factory()
    fire(w)
    expect(emit).toHaveBeenCalledWith('pre-p', expect.objectContaining({ preCommand: 'pre-p' }))
    expect(emit).toHaveBeenCalledTimes(1)
  })

  it('delays the command by the configured gap', () => {
    shortcuts.list = [WITH_PRE]
    const w = factory()
    fire(w)
    vi.advanceTimersByTime(299)
    expect(emit).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
    expect(emit).toHaveBeenCalledWith('go-p', expect.objectContaining({ command: 'go-p' }))
  })

  it('fires straight away when no gap is configured', () => {
    const w = factory()
    fire(w)
    vi.advanceTimersByTime(0)
    expect(emit).toHaveBeenCalledWith('go-home', expect.anything())
  })
})

describe('FlotoShortcutHandler — route shortcuts', () => {
  it('subscribes only the shortcuts that carry route args', () => {
    shortcuts.list = [PLAIN, WITH_ROUTE]
    factory()
    // two immediate watchers each bind once, so assert on the set, not the count
    expect(new Set(on.mock.calls.map((c) => c[0]))).toEqual(new Set(['go-t']))
  })

  it('navigates to the mapped route when the command fires', () => {
    shortcuts.list = [WITH_ROUTE]
    factory()
    on.mock.calls[0][1]({ event: {} })
    expect(getModuleRoute).toHaveBeenCalledWith('ticket', 'list')
    expect(push).toHaveBeenCalledWith({ name: 'ticket.list' })
  })

  it('resolves route args from a function, passing the portal flag', () => {
    const routeArgs = vi.fn(() => ['support-portal', 'list'])
    shortcuts.list = [{ key: 'g s', command: 'go-s', routeArgs }]
    factory({ isPortal: true })
    on.mock.calls[0][1]({ event: {} })
    expect(routeArgs).toHaveBeenCalledWith(true)
    expect(push).toHaveBeenCalledWith({ name: 'support-portal.list' })
  })

  it('swallows the key event so the browser does not act on it', () => {
    shortcuts.list = [WITH_ROUTE]
    factory()
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() }
    on.mock.calls[0][1]({ event })
    expect(event.preventDefault).toHaveBeenCalled()
    expect(event.stopPropagation).toHaveBeenCalled()
  })

  it('accepts a bare event payload as well as the wrapped one', () => {
    shortcuts.list = [WITH_ROUTE]
    factory()
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() }
    on.mock.calls[0][1](event)
    expect(event.preventDefault).toHaveBeenCalled()
  })

  it('navigates even when the payload carries no event', () => {
    shortcuts.list = [WITH_ROUTE]
    factory()
    expect(() => on.mock.calls[0][1](undefined)).not.toThrow()
    expect(push).toHaveBeenCalled()
  })
})

describe('FlotoShortcutHandler — rebinding and teardown', () => {
  it('rebinds when the licence changes', async () => {
    factory()
    bind.mockClear()
    stores.license.availableModules = ['request', 'change']
    await nextTick()
    expect(bind).toHaveBeenCalled()
  })

  it('rebinds when the permission set changes', async () => {
    factory()
    bind.mockClear()
    stores.pref.myAllowedModules = ['request', 'asset']
    await nextTick()
    expect(bind).toHaveBeenCalled()
  })

  it('unbinds everything when shortcuts are switched off', async () => {
    factory()
    reset.mockClear()
    stores.pref.shortcutEnabled = false
    await nextTick()
    expect(reset).toHaveBeenCalled()
  })

  it('re-subscribes the route shortcuts when switched back on', async () => {
    shortcuts.list = [WITH_ROUTE]
    factory()
    stores.pref.shortcutEnabled = false
    await nextTick()
    on.mockClear()
    stores.pref.shortcutEnabled = true
    await nextTick()
    expect(on).toHaveBeenCalledWith('go-t', expect.any(Function))
  })

  it('unbinds everything on sign-out', async () => {
    factory()
    reset.mockClear()
    stores.auth.loggedIn = false
    await nextTick()
    expect(reset).toHaveBeenCalled()
  })

  it('leaves bindings alone when loggedIn flips to true', async () => {
    stores.auth.loggedIn = false
    factory()
    reset.mockClear()
    stores.auth.loggedIn = true
    await nextTick()
    expect(reset).not.toHaveBeenCalled()
  })

  it('releases the route subscriptions when rebinding', async () => {
    shortcuts.list = [WITH_ROUTE]
    factory()
    off.mockClear()
    stores.license.availableModules = ['request', 'change']
    await nextTick()
    expect(off).toHaveBeenCalledWith('go-t')
  })

  it('unbinds everything on unmount', () => {
    const w = factory()
    reset.mockClear()
    w.unmount()
    expect(reset).toHaveBeenCalled()
  })
})

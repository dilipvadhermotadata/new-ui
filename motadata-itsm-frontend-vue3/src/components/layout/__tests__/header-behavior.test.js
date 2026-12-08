import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

const R = vi.hoisted(() => (fn) => ({
  __v_isRef: true,
  get value() {
    return fn()
  },
}))

const S = vi.hoisted(() => ({
  loggedIn: true,
  isPortalLogin: false,
  cxo: false,
  theme: 'light_theme',
  allowed: ['request', 'admin'],
  available: ['request'],
  chatEnabled: true,
  canShowAskAi: true,
  allowRegistration: false,
  tenantPref: false,
  logo: '/l.png',
  darkLogo: '/d.png',
  linkback: undefined,
  alignTech: undefined,
  alignPortal: undefined,
  branding: {},
  technician: () => undefined,
  user: { id: 1 },
}))

const fns = vi.hoisted(() => ({
  getModuleRoute: vi.fn((m, a, o) => ({ name: `${m}-${a || 'index'}`, o })),
  toggleOpen: vi.fn(),
  fetchGov: vi.fn(),
  info: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  showFile: vi.fn(),
  getPending: vi.fn(),
  getCount: vi.fn(),
  getDelegate: vi.fn(),
  getGlobalUser: vi.fn(),
  reDownload: vi.fn(),
  detailLink: vi.fn(),
  transform: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@utils/auth', () => ({ isCxoTechnician: () => S.cxo }))
vi.mock('@utils/emitter', () => ({ default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() } }))
vi.mock('@data/notification', () => ({ transformNotification: fns.transform }))
vi.mock('@utils/get-module-detail-link', () => ({ getDetailLinkForModule: fns.detailLink }))
vi.mock('@components/chat/chat-api', () => ({ getPendingCountApi: fns.getPending }))
vi.mock('@components/notification-container/notification-support-api', () => ({
  getNotificationCountApi: fns.getCount,
}))
vi.mock('@components/layout/profile/api', () => ({ getDelegateApprovalApi: fns.getDelegate }))
vi.mock('@modules/users/users-api.js', () => ({ getGlobalUserApi: fns.getGlobalUser }))
vi.mock('@modules/downloads/downloads-api', () => ({ reDownloadApi: fns.reDownload }))
vi.mock('@/filters/datetime', () => ({ default: () => 'DATE' }))
vi.mock('@/constants', () => ({ default: { REQUEST: 'request', AI_STUDIO: 'ai_studio' } }))
vi.mock('@state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    motadataCompanyLogo: R(() => S.logo),
    darkThemeLogo: R(() => S.darkLogo),
    linkbackUrl: R(() => S.linkback),
    technicianPortalLogoAlignment: R(() => S.alignTech),
    supportPortalLogoAlignment: R(() => S.alignPortal),
    get branding() {
      return S.branding
    },
  }),
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    theme: R(() => S.theme),
    myAllowedModules: R(() => S.allowed),
    getSingleTenantPrefrence: () => S.tenantPref,
    chatEnabled: R(() => S.chatEnabled),
  }),
}))
vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    loggedIn: R(() => S.loggedIn),
    user: R(() => S.user),
    isPortalLogin: R(() => S.isPortalLogin),
  }),
  useAuthMethods: () => ({}),
}))
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    license: { value: {} },
    availableModules: R(() => S.available),
  }),
  useLicenseMethods: () => ({}),
}))
vi.mock('@state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({
    allowRegistration: R(() => S.allowRegistration),
  }),
}))
vi.mock('@state/sso-config/helpers', () => ({ useSsoConfigComputed: () => ({}) }))
vi.mock('@state/user-security-config/helpers', () => ({
  useUserSecurityConfigComputed: () => ({}),
}))
vi.mock('@state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technician: R(() => S.technician),
  }),
}))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: fns.getModuleRoute }),
}))
vi.mock('@composables/useNotifications', () => ({
  useNotifications: () => ({
    infoNotification: fns.info,
    successNotification: fns.success,
    errorNotification: fns.error,
  }),
}))
vi.mock('@utils/notification-helpers', () => ({ showFileGenerationNotification: fns.showFile }))
vi.mock('@/components/ai-chatbot/composables/useAiPanelMode', () => ({
  useAiPanelMode: () => ({ toggleOpen: fns.toggleOpen }),
}))
vi.mock('@/state/ai-governance/helpers', () => ({
  useAiGovernanceComputed: () => ({
    canShowAskAi: R(() => () => S.canShowAskAi),
  }),
  useAiGovernanceMethods: () => ({ fetchAiGovernanceConfig: fns.fetchGov }),
}))

import Header from '../header.vue'
import emitter from '@utils/emitter'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { template: '<div />' } }],
})

const stubs = {
  MLayoutHeader: { template: '<div><slot /></div>' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  UserDropdown: {
    name: 'UserDropdown',
    props: ['portalMode', 'customerPortalTitle', 'technicianPortalTitle'],
    template: '<i />',
  },
  CreateDropdown: { name: 'CreateDropdown', props: ['portalMode'], template: '<i />' },
  KeyboardShortcutHelper: true,
  NotificationSupport: true,
  FontSizeHandler: true,
  DownloadsDrawer: true,
  AiGradientIcon: true,
  FlotoLink: { name: 'FlotoLink', props: ['to', 'asButton'], template: '<a><slot /></a>' },
}

const wrappers = []
const mountHeader = (props = {}, chatCtx = { enabled: true, viewUserChatHistory: true }) => {
  const w = shallowMount(Header, {
    props,
    global: { plugins: [router], stubs, provide: { chatConfig: { value: chatCtx } } },
  })
  wrappers.push(w)
  return w
}
const st = (w) => w.vm.$.setupState
const handler = (event) => emitter.on.mock.calls.findLast(([e]) => e === event)[1]

const defaults = { ...S }
beforeEach(() => {
  Object.assign(S, defaults)
  vi.clearAllMocks()
  fns.getPending.mockResolvedValue(3)
  fns.getCount.mockResolvedValue(5)
  fns.getDelegate.mockResolvedValue({})
  fns.getGlobalUser.mockResolvedValue({ name: 'Remote' })
  fns.detailLink.mockReturnValue({})
  fns.transform.mockImplementation((p) => p)
})
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})

describe('Header branding and layout', () => {
  it.each([
    ['light_theme', '/l.png'],
    ['dark_theme', '/d.png'],
  ])('uses the %s logo', (theme, src) => {
    S.theme = theme
    expect(mountHeader().find('img').attributes('src')).toBe(src)
  })

  it('falls back to the bundled logo when branding has none', () => {
    S.logo = ''
    expect(mountHeader().find('img').attributes('src')).toBe('/images/motadata_full.png')
  })

  it('links the logo out to the linkback url in a new tab', () => {
    S.linkback = 'https://example.com'
    const a = mountHeader().find('a[aria-label="logo"]')
    expect(a.attributes()).toMatchObject({ href: 'https://example.com', target: '_blank' })
  })

  it('links the logo to the portal home for portal sessions and dashboard otherwise', () => {
    expect(st(mountHeader()).homeRoute).toEqual(
      expect.objectContaining({ name: 'dashboard-index' })
    )
    S.isPortalLogin = true
    expect(st(mountHeader()).homeRoute).toEqual(
      expect.objectContaining({ name: 'support-portal-index' })
    )
  })

  it.each([
    [false, 'right', undefined, 'left'],
    [false, undefined, 'center', 'center'],
    [true, 'right', 'bogus', 'right'],
    [true, undefined, 'center', 'left'],
  ])('portalMode=%s portal=%s tech=%s gives %s alignment', (portalMode, portal, tech, expected) => {
    S.alignPortal = portal
    S.alignTech = tech
    const w = mountHeader({ portalMode })
    expect(st(w).logoAlignment).toBe(expected)
  })

  it.each([
    [false, 'panel-left-open', 'expand'],
    [true, 'panel-left-close', 'collapse'],
  ])('pinned=%s toggle emits the inverse', async (pinned, _icon, label) => {
    const w = mountHeader({ pinned })
    const toggle = w.find(`a[aria-label="${label}"]`)
    await toggle.trigger('click')
    expect(w.emitted('change')[0]).toEqual([!pinned])
  })

  it('hides the pin toggle when logged out', () => {
    S.loggedIn = false
    expect(mountHeader().find('a[aria-label="expand"]').exists()).toBe(false)
  })

  it('swaps the broken logo for the default', () => {
    const event = { target: { src: 'broken' } }
    st(mountHeader()).handleLogoError(event)
    expect(event.target.src).toBe('/images/motadata_full.png')
  })
})

describe('Header gated items', () => {
  it.each([
    [
      'technician with chat',
      {},
      ['#calendar', '#chat', '#admin', '#downloads-support', '#user-dropdown'],
      ['#home', '#my-chat'],
    ],
    [
      'portal user',
      { isPortalLogin: true, allowed: ['request'] },
      ['#home', '#my-chat', '#user-dropdown'],
      ['#calendar', '#chat', '#admin', '#downloads-support'],
    ],
    [
      'cxo technician',
      { cxo: true },
      ['#admin', '#user-dropdown'],
      ['#calendar', '#chat', '#notification-support', '#shortcut-helper'],
    ],
    [
      'logged out',
      { loggedIn: false },
      [],
      ['#calendar', '#admin', '#user-dropdown', '#ai-assistant'],
    ],
    ['chat disabled in preferences', { chatEnabled: false }, ['#calendar'], ['#chat']],
    ['request module unlicensed', { available: [] }, ['#calendar'], ['#chat']],
  ])('%s', (_n, patch, present, absent) => {
    Object.assign(S, patch)
    const w = mountHeader()
    present.forEach((sel) => expect(w.find(sel).exists(), sel).toBe(true))
    absent.forEach((sel) => expect(w.find(sel).exists(), sel).toBe(false))
  })

  it('disables chat when the chat config context is off', () => {
    const w = mountHeader({}, { enabled: false })
    expect(w.find('#chat').exists()).toBe(false)
  })

  it.each([
    [{ viewUserChatHistory: false }, false],
    [{ viewUserChatHistory: true }, true],
  ])('portal my-chats with %o shows=%s', (ctx, shown) => {
    S.isPortalLogin = true
    const w = mountHeader({}, { enabled: true, ...ctx })
    expect(w.find('#my-chat').exists()).toBe(shown)
  })

  it.each([
    [{ allowed: ['admin'] }, false],
    [{ allowed: ['asset'] }, true],
    [{ allowed: ['cmdb'] }, true],
    [{ allowed: ['project'] }, true],
    [{ allowed: ['change'] }, true],
    [{ allowed: [] }, false],
  ])('notification bell for %o is %s', (patch, shown) => {
    Object.assign(S, patch)
    expect(mountHeader().find('#notification-support').exists()).toBe(shown)
  })

  it.each([
    [{ portalMode: true }, false],
    [{ portalMode: false, allowed: [] }, false],
    [{ portalMode: false }, true],
  ])('admin link %o is %s', (props, shown) => {
    if (!shown && !props.portalMode) S.allowed = []
    expect(mountHeader({ portalMode: props.portalMode }).find('#admin').exists()).toBe(shown)
  })

  it('shows the font-size handler only when the tenant enables accessibility', () => {
    expect(mountHeader().findComponent({ name: 'FontSizeHandler' }).exists()).toBe(false)
    S.tenantPref = true
    expect(mountHeader().findComponent({ name: 'FontSizeHandler' }).exists()).toBe(true)
  })

  it.each([
    ['unlicensed', { available: ['request'] }, false],
    ['governance blocks', { available: ['ai_studio'], canShowAskAi: false }, false],
    ['logged out', { available: ['ai_studio'], loggedIn: false }, false],
    ['allowed', { available: ['ai_studio'] }, true],
  ])('ask-AI button when %s -> %s', (_n, patch, shown) => {
    Object.assign(S, patch)
    expect(mountHeader().find('#ai-assistant').exists()).toBe(shown)
  })

  it('opens the AI panel from the ask-AI button', async () => {
    S.available = ['ai_studio']
    await mountHeader().find('#ai-assistant-btn').trigger('click')
    expect(fns.toggleOpen).toHaveBeenCalledOnce()
  })

  it('passes the portal titles and mode to the user dropdown', () => {
    S.branding = { customerPortalTitle: 'C', technicianPortalTitle: 'T' }
    const dd = mountHeader({ portalMode: true }).findComponent({ name: 'UserDropdown' })
    expect(dd.props()).toEqual({
      portalMode: true,
      customerPortalTitle: 'C',
      technicianPortalTitle: 'T',
    })
  })
})

describe('Header help links', () => {
  it.each([
    [
      'portal url',
      {
        isPortalLogin: true,
        branding: { helpViewEnable: true, helpViewType: 'url', helpViewUrlLink: 'http://p' },
      },
      'http://p',
    ],
    [
      'technician url',
      {
        branding: {
          helpViewEnableForTechnician: true,
          helpViewTypeForTechnician: 'url',
          helpViewUrlLinkForTechnician: 'http://t',
        },
      },
      'http://t',
    ],
  ])('%s help opens in a new tab', (_n, patch, href) => {
    Object.assign(S, patch)
    const a = mountHeader().find('#help-view a')
    expect(a.attributes()).toMatchObject({ href, target: '_blank' })
  })

  it.each([
    [
      'portal',
      {
        isPortalLogin: true,
        branding: {
          helpViewEnable: true,
          helpViewType: 'file',
          helpViewAttachment: [{ realName: 'a.pdf', refFileName: 'ref1' }],
        },
      },
      '/public/download/file/ref1',
      'a.pdf',
    ],
    [
      'technician',
      {
        branding: {
          helpViewEnableForTechnician: true,
          helpViewTypeForTechnician: 'file',
          helpViewAttachmentForTechnician: [{ realName: 'b.pdf', refFileName: 'ref2' }],
        },
      },
      'public/download/file/ref2',
      'b.pdf',
    ],
  ])('%s file help downloads the attachment', (_n, patch, url, fileName) => {
    Object.assign(S, patch)
    const w = shallowMount(Header, {
      global: {
        plugins: [router],
        stubs: {
          ...stubs,
          FlotoDownloadLink: {
            name: 'FlotoDownloadLink',
            props: ['url', 'fileName'],
            template: '<i />',
          },
        },
        provide: { chatConfig: { value: {} } },
      },
    })
    wrappers.push(w)
    expect(w.findComponent({ name: 'FlotoDownloadLink' }).props()).toEqual({ url, fileName })
  })

  it('shows no help button when disabled', () => {
    S.isPortalLogin = true
    expect(mountHeader().find('#help-view').exists()).toBe(false)
  })
})

describe('Header logged-out portal', () => {
  it.each([
    [false, 0],
    [true, 1],
  ])('allowRegistration=%s renders %s signup link', (allow, signups) => {
    S.loggedIn = false
    S.allowRegistration = allow
    const w = mountHeader({ portalMode: true })
    const links = w.findAllComponents({ name: 'FlotoLink' })
    expect(links.filter((l) => l.props('to')?.name === 'auth-signup')).toHaveLength(signups)
    expect(links.some((l) => l.props('to')?.name === 'auth-login')).toBe(true)
  })

  it('does not render login links for a non-portal header', () => {
    S.loggedIn = false
    expect(mountHeader({ portalMode: false }).text()).not.toContain('login')
  })
})

describe('Header data loading', () => {
  it('loads chat and notification counts when logged in', async () => {
    const w = mountHeader()
    await flushPromises()
    expect(st(w).pendingCount).toBe(3)
    expect(st(w).notificationCount).toBe(5)
  })

  it('skips count APIs and governance fetch when logged out', async () => {
    S.loggedIn = false
    mountHeader()
    await flushPromises()
    expect(fns.getPending).not.toHaveBeenCalled()
    expect(fns.getCount).not.toHaveBeenCalled()
    expect(fns.fetchGov).not.toHaveBeenCalled()
  })

  it('fetches AI governance config on mount when logged in', () => {
    mountHeader()
    expect(fns.fetchGov).toHaveBeenCalledOnce()
  })

  it('navigates to the module route', () => {
    const push = vi.spyOn(router, 'push').mockResolvedValue()
    st(mountHeader()).handleNavigation('admin', 'users')
    expect(push).toHaveBeenCalledWith(expect.objectContaining({ name: 'admin-users' }))
    push.mockRestore()
  })
})

describe('Header socket events', () => {
  it('updates the pending chat badge', () => {
    const w = mountHeader()
    handler('pending_chat_count_updated')(9)
    expect(st(w).pendingCount).toBe(9)
  })

  it('unsubscribes every handler on unmount', () => {
    const w = mountHeader()
    w.unmount()
    ;[
      'pending_chat_count_updated',
      'ui_notification_updated',
      'download_status_updated',
      'ui_notification_count_updated',
      'logout_concurrent',
    ].forEach((e) => expect(emitter.off).toHaveBeenCalledWith(e, expect.any(Function)))
  })

  describe('ui_notification_updated', () => {
    it('stores the payload for the current user and ignores duplicate titles for 5s', () => {
      vi.useFakeTimers()
      const w = mountHeader()
      const h = handler('ui_notification_updated')
      h({ userId: 1, title: 'A B' })
      h({ userId: 1, title: 'AB', extra: 1 })
      expect(st(w).notification).toEqual({ userId: 1, title: 'A B' })
      expect(Object.keys(st(w).pendingNotifications)).toEqual(['AB'])
      vi.advanceTimersByTime(5000)
      h({ userId: 1, title: 'AB', extra: 2 })
      expect(st(w).notification.extra).toBe(2)
    })

    it.each([
      ['another user', false, { userId: 2, title: 'x' }],
      ['portal session without portal support', true, { userId: 1, title: 'x' }],
    ])('ignores %s', (_n, portal, payload) => {
      S.isPortalLogin = portal
      const w = mountHeader()
      handler('ui_notification_updated')(payload)
      expect(st(w).notification).toEqual({})
    })

    it('accepts portal-supported notifications for portal sessions', () => {
      S.isPortalLogin = true
      const w = mountHeader()
      handler('ui_notification_updated')({ userId: 1, cPortalSupportedNotification: true })
      expect(st(w).notification.cPortalSupportedNotification).toBe(true)
    })
  })

  describe('download_status_updated', () => {
    it('shows a failure notice with the tracking id', () => {
      mountHeader()
      handler('download_status_updated')({ downloadState: 'failed', trackingId: 'T1' })
      expect(fns.showFile).toHaveBeenCalledWith(
        fns.info,
        'download_failed',
        'T1',
        { referenceId: 'reference_id', copy: 'copy', copied: 'copied' },
        'info-notification'
      )
      expect(fns.reDownload).not.toHaveBeenCalled()
    })

    it('re-downloads a completed file', () => {
      mountHeader()
      handler('download_status_updated')({
        downloadState: 'completed',
        id: 7,
        downloadSource: 'rpt',
      })
      expect(fns.reDownload).toHaveBeenCalledWith(7, 'rpt')
    })

    it('does nothing for in-progress downloads', () => {
      mountHeader()
      handler('download_status_updated')({ downloadState: 'running' })
      expect(fns.reDownload).not.toHaveBeenCalled()
      expect(fns.showFile).not.toHaveBeenCalled()
    })
  })

  it('shows an error and requests logout on a concurrent login', () => {
    mountHeader()
    const u = { id: 1 }
    handler('logout_concurrent')(u)
    expect(fns.error).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'error', description: 'concurrent_logout' })
    )
    expect(emitter.emit).toHaveBeenCalledWith('auth:logout', u)
  })
})

describe('Header notification click', () => {
  it('navigates to the detail link of the notification', () => {
    const push = vi.spyOn(router, 'push').mockResolvedValue()
    fns.transform.mockReturnValue({ linkId: 5, refModel: 'request', type: 'x' })
    fns.detailLink.mockReturnValue({ link: '/tickets/5' })
    st(mountHeader()).handleNotificationClick({})
    expect(fns.detailLink).toHaveBeenCalledWith('request', 5, expect.anything(), 'x')
    expect(push).toHaveBeenCalledWith('/tickets/5')
    push.mockRestore()
  })

  it.each([
    ['no linkId', {}, {}],
    ['no resolvable link', { linkId: 5, refModel: 'r' }, {}],
  ])('does not navigate with %s', (_n, notif, link) => {
    const push = vi.spyOn(router, 'push').mockResolvedValue()
    fns.transform.mockReturnValue(notif)
    fns.detailLink.mockReturnValue(link)
    st(mountHeader()).handleNotificationClick({})
    expect(push).not.toHaveBeenCalled()
    push.mockRestore()
  })
})

describe('Header delegate approval notice', () => {
  const NOW = 1_700_000_000_000
  const fire = async () => {
    handler('app:globallyLocaleLoaded')()
    await flushPromises()
  }
  const localeHandlers = () =>
    emitter.on.mock.calls.filter(([e]) => e === 'app:globallyLocaleLoaded')

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
  })

  it('does not listen for locale load in portal sessions', () => {
    S.isPortalLogin = true
    mountHeader()
    expect(localeHandlers()).toHaveLength(0)
  })

  it.each([
    ['active window', { startTime: NOW - 1000, endTime: NOW + 1000 }, 'delegate_start_end_message'],
    ['open-ended', { startTime: NOW - 1000, endTime: 0 }, 'delegate_start_message'],
    ['expired window', { startTime: NOW - 2000, endTime: NOW - 1000 }, ''],
  ])('%s -> message %j', async (_n, window, message) => {
    fns.getDelegate.mockResolvedValue({ enabled: true, createdBy: 1, userId: 9, ...window })
    mountHeader()
    await fire()
    expect(fns.getGlobalUser).toHaveBeenCalledWith(9, { archived: true })
    expect(fns.success).toHaveBeenCalledWith({
      message: 'delegated_approval',
      description: message,
    })
  })

  it.each([
    ['disabled', { enabled: false, createdBy: 1 }],
    ['created by someone else', { enabled: true, createdBy: 2 }],
    ['not started yet', { enabled: true, createdBy: 1, startTime: NOW + 1000 }],
  ])('stays silent when %s', async (_n, data) => {
    fns.getDelegate.mockResolvedValue({ userId: 9, startTime: NOW - 1000, ...data })
    mountHeader()
    await fire()
    expect(fns.success).not.toHaveBeenCalled()
  })

  it('uses the cached technician name instead of calling the API', async () => {
    S.technician = (id) => ({ id, name: 'Cached' })
    fns.getDelegate.mockResolvedValue({
      enabled: true,
      createdBy: 1,
      userId: 9,
      startTime: NOW - 1,
    })
    mountHeader()
    await fire()
    expect(fns.getGlobalUser).not.toHaveBeenCalled()
    expect(fns.success).toHaveBeenCalled()
  })

  it('resolves no name when the delegate has no user id', async () => {
    fns.getDelegate.mockResolvedValue({ enabled: true, createdBy: 1, startTime: NOW - 1 })
    mountHeader()
    await fire()
    expect(fns.getGlobalUser).not.toHaveBeenCalled()
    expect(fns.success).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'delegate_start_message' })
    )
  })
})

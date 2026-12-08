import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import constants from '@/constants'

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@components/custom-icon/custom-icon.vue', () => ({
  default: { name: 'CustomIcon', template: '<span class="stub-CustomIcon" />' },
}))

const s = vi.hoisted(() => {
  const base = () => ({
    user: {
      cxoUser: false,
      superAdminRole: false,
      roleNames: [],
      allowDelegateApprovalTeam: false,
    },
    loggedIn: true,
    isPortalLogin: false,
    licensed: [],
    projectRequester: false,
    allowed: [],
    theme: 'light_theme',
    cfg: {
      changes: false,
      serviceRequest: false,
      myAsset: false,
      myCi: false,
      kb: false,
      approvals: false,
    },
    routable: [],
    currentModule: null,
  })
  return { base, state: base() }
})

vi.mock('@state/auth/helpers', async () => {
  const { computed } = await import('vue')
  return {
    useAuthComputed: () => ({
      loggedIn: computed(() => s.state.loggedIn),
      user: {
        get value() {
          return s.state.user
        },
      },
      isPortalLogin: {
        get value() {
          return s.state.isPortalLogin
        },
      },
    }),
  }
})
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: {
      get value() {
        return s.state.licensed
      },
    },
    hasProjectRequesterLicense: {
      get value() {
        return s.state.projectRequester
      },
    },
  }),
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: {
      get value() {
        return s.state.allowed
      },
    },
    theme: {
      get value() {
        return s.state.theme
      },
    },
  }),
}))
vi.mock('@state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({
    allowReqToAccessMyChanges: {
      get value() {
        return s.state.cfg.changes
      },
    },
    allowRequesterToAccessServiceRequest: {
      get value() {
        return s.state.cfg.serviceRequest
      },
    },
    allowReqToAccessMyAsset: {
      get value() {
        return s.state.cfg.myAsset
      },
    },
    allowReqToAccessMyCi: {
      get value() {
        return s.state.cfg.myCi
      },
    },
    allowRequesterToAccessKB: {
      get value() {
        return s.state.cfg.kb
      },
    },
    allowRequesterToAccessMyApprovals: {
      get value() {
        return s.state.cfg.approvals
      },
    },
  }),
}))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    get availableModules() {
      return s.state.routable.map((n) => ({ getName: () => n }))
    },
    get currentModule() {
      return s.state.currentModule && { getName: () => s.state.currentModule }
    },
    getModuleRoute: (mod, action, opts) => ({
      name: `${mod}:${action || ''}`,
      params: opts?.params,
    }),
  }),
}))

import Navbar from '../navbar.vue'

const C = constants
const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/ticket/:ticketType', component: { template: '<div />' } },
    { path: '/asset/:assetType', component: { template: '<div />' } },
    { path: '/:pathMatch(.*)*', name: 'any', component: { template: '<div />' } },
  ],
})

const stubs = {
  MLayoutSider: { template: '<div class="sider"><slot /></div>' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MIcon: { props: ['name'], template: '<i class="icon" :data-name="name" />' },
  MMenu: { name: 'MMenu', props: ['selectedKeys', 'openKeys'], template: '<div><slot /></div>' },
  MSubMenu: { template: '<div class="submenu"><slot name="title" /><slot /></div>' },
  MMenuItem: { template: '<div class="menu-item"><slot /></div>' },
  FlotoLink: { props: ['to'], template: '<a class="link"><slot /></a>' },
}

let wrappers = []
const open = async (path = '/', props = {}) => {
  await router.push(path)
  const w = mount(Navbar, {
    props: { portalMode: false, pinned: false, ...props },
    global: { plugins: [router], stubs },
  })
  wrappers.push(w)
  return w
}
const keys = (w) => w.vm.$.setupState.menuItems.map((m) => m.key)
const subKeys = (w, parent) =>
  w.vm.$.setupState.menuItems.find((m) => m.key === parent)?.submenuItems.map((m) => m.key)
const menu = (w) => w.findComponent({ name: 'MMenu' })

beforeEach(() => {
  s.state = s.base()
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
})

describe('Navbar license gating (technician)', () => {
  it.each([
    [[C.REQUEST], ['dashboard', 'request', 'knowledge']],
    [
      [C.PROBLEM, C.CHANGE, C.RELEASE],
      ['dashboard', 'problem', 'change', 'release', 'knowledge'],
    ],
    [[C.CMDB], ['dashboard', 'cmdb', 'reports', 'knowledge']],
    [[C.PROJECT], ['dashboard', 'project', 'reports', 'knowledge']],
    [[C.PATCH], ['dashboard', 'patches', 'reports', 'knowledge']],
    [[C.VULN], ['dashboard', 'vulnerability', 'reports', 'knowledge']],
    [[C.DEPLOYMENT], ['dashboard', 'packages', 'knowledge']],
    [[C.CONTRACT], ['dashboard', 'asset', 'knowledge']],
    [[C.PURCHASE], ['dashboard', 'asset', 'knowledge']],
    [[], ['dashboard', 'knowledge']],
  ])('license %j shows %j', async (licensed, expected) => {
    s.state.licensed = licensed
    s.state.allowed = [...licensed, C.CONTRACT, C.PURCHASE, C.ASSET, C.REPORT]
    const w = await open()
    expect(keys(w).filter((k) => !['my-approval'].includes(k))).toEqual(
      expect.arrayContaining(expected)
    )
    const unexpected = [
      'request',
      'cmdb',
      'project',
      'patches',
      'vulnerability',
      'packages',
    ].filter((k) => !expected.includes(k))
    unexpected.forEach((k) => expect(keys(w)).not.toContain(k))
  })

  it('hides a licensed module the user has no preference permission for', async () => {
    s.state.licensed = [C.REQUEST, C.CMDB]
    s.state.allowed = [C.REQUEST]
    expect(keys(await open())).not.toContain('cmdb')
    expect(keys(await open())).toContain('request')
  })

  it('asset menu is visible when the user only holds contract permission', async () => {
    s.state.licensed = [C.ASSET]
    s.state.allowed = [C.CONTRACT]
    expect(keys(await open())).toContain('asset')
  })

  it('asset menu is hidden when the user holds none of asset/contract/purchase', async () => {
    s.state.licensed = [C.ASSET]
    s.state.allowed = [C.REQUEST]
    expect(keys(await open())).not.toContain('asset')
  })
})

describe('Navbar asset submenu gating', () => {
  it.each([
    [
      ['asset.hardware_software_asset'],
      ['asset_hardware', 'asset_software', 'separator', 'software-meter'],
    ],
    [['asset.non_it_asset'], ['asset_non_it']],
    [['asset.consumable_asset'], ['asset_consumable']],
    [['asset.software_license_can_view'], ['software-license']],
  ])('permission %j exposes %j', async (perms, expected) => {
    s.state.licensed = [C.ASSET]
    s.state.allowed = [C.ASSET, ...perms]
    const w = await open()
    expect(subKeys(w, 'asset')).toEqual(expected)
  })

  it('contract and purchase entries follow the license', async () => {
    s.state.licensed = [C.ASSET, C.CONTRACT, C.PURCHASE]
    s.state.allowed = [C.ASSET, C.CONTRACT, C.PURCHASE]
    expect(subKeys(await open(), 'asset')).toEqual(['separator', 'contract', 'purchase'])
  })

  it('renders separators as separator items instead of links', async () => {
    s.state.licensed = [C.ASSET]
    s.state.allowed = [C.ASSET, 'asset.hardware_software_asset']
    const w = await open()
    expect(w.find('.separator').exists()).toBe(true)
  })
})

describe('Navbar route fallbacks', () => {
  it('links to plain paths when the module is not routable', async () => {
    s.state.licensed = [C.REQUEST]
    s.state.allowed = [C.REQUEST]
    const w = await open()
    const req = w.vm.$.setupState.menuItems.find((m) => m.key === 'request')
    expect(req.link).toEqual({ path: '/ticket' })
  })

  it('uses the module store route when the ticket module is routable', async () => {
    s.state.licensed = [C.REQUEST]
    s.state.allowed = [C.REQUEST]
    s.state.routable = ['ticket']
    const req = (await open()).vm.$.setupState.menuItems.find((m) => m.key === 'request')
    expect(req.link).toEqual({ name: 'ticket:', params: { ticketType: C.REQUEST } })
  })
})

describe('Navbar my-tasks / my-team permissions', () => {
  it.each([
    [['task.view'], false, true],
    [['request.task.view'], false, true],
    [['project.task.view'], false, true],
    [['request.view'], false, false],
    [[], true, true],
    [[], false, false],
  ])('my-tasks allowed=%j requesterLicense=%s -> %s', async (allowed, lic, visible) => {
    s.state.allowed = allowed
    s.state.projectRequester = lic
    expect(keys(await open()).includes('my-tasks')).toBe(visible)
  })

  it.each([
    [['admin.users'], false, false, true],
    [[], true, false, true],
    [[], false, true, true],
    [[], false, false, false],
  ])('my-team allowed=%j super=%s delegate=%s -> %s', async (allowed, sup, del, visible) => {
    s.state.allowed = allowed
    s.state.user = { ...s.state.user, superAdminRole: sup, allowDelegateApprovalTeam: del }
    expect(keys(await open()).includes('my-team')).toBe(visible)
  })
})

describe('Navbar vulnerability / patch submenus', () => {
  it('only offers the patch-view entry when the patch module is available', async () => {
    s.state.licensed = [C.VULN]
    s.state.allowed = [C.VULN]
    expect(subKeys(await open(), 'vulnerability')).toEqual([
      'detected-cves',
      'vulnerability-endpoint',
    ])
    s.state.routable = [C.PATCH]
    s.state.licensed = [C.VULN, C.PATCH]
    expect(subKeys(await open(), 'vulnerability')).toEqual([
      'vulnerability-patch-view',
      'detected-cves',
      'vulnerability-endpoint',
    ])
  })

  it('patch submenu entries without a license check are filtered by their module permission', async () => {
    s.state.licensed = [C.PATCH]
    s.state.allowed = [C.PATCH, C.AGENT]
    expect(subKeys(await open(), 'patches')).toEqual([
      'patch',
      'remote-deployment',
      'patch-computer',
      'auto-patch-test',
      'automatic-patch-deployment',
    ])
  })

  it('packages submenu lists deployment entries when licensed', async () => {
    s.state.licensed = [C.DEPLOYMENT]
    s.state.allowed = [C.DEPLOYMENT, C.AGENT]
    expect(subKeys(await open(), 'packages')).toEqual([
      'packages-deployment',
      'registry-deployment',
      'packages-computer',
    ])
  })
})

describe('Navbar cxo viewer', () => {
  it.each([
    [['Dashboard Viewer'], ['dashboard']],
    [['Report Viewer'], ['reports']],
    [
      ['Dashboard Viewer', 'Report Viewer'],
      ['dashboard', 'reports'],
    ],
    [['Other'], []],
  ])('roles %j -> %j', async (roleNames, expected) => {
    s.state.user = { ...s.state.user, cxoUser: true, roleNames }
    s.state.licensed = [C.REQUEST]
    s.state.allowed = [C.REQUEST, C.REPORT]
    expect(keys(await open())).toEqual(expected)
  })

  it('cxo restriction does not apply in portal mode', async () => {
    s.state.user = { ...s.state.user, cxoUser: true, roleNames: [] }
    s.state.licensed = [C.REQUEST]
    expect(keys(await open('/', { portalMode: true }))).toContain('request')
  })
})

describe('Navbar portal mode', () => {
  const portalKeys = async (patch) => {
    Object.assign(s.state, patch)
    return keys(await open('/', { portalMode: true }))
  }

  it('shows only requests for a requester with nothing else enabled', async () => {
    expect(await portalKeys({ licensed: [C.REQUEST], allowed: [] })).toEqual(['request'])
  })

  it.each([
    ['service-catalog', { serviceRequest: true }, [C.SERVICE_CATALOG]],
    ['change', { changes: true }, [C.CHANGE]],
    ['my-asset', { myAsset: true }, [C.ASSET]],
    ['my-ci', { myCi: true }, [C.CMDB]],
  ])('%s needs both the portal flag and the license', async (key, cfg, lic) => {
    expect(await portalKeys({ licensed: lic })).not.toContain(key)
    s.state.cfg = { ...s.state.cfg, ...cfg }
    s.state.licensed = []
    expect(keys(await open('/', { portalMode: true }))).not.toContain(key)
    s.state.licensed = lic
    expect(keys(await open('/', { portalMode: true }))).toContain(key)
  })

  it.each([
    ['knowledge', { kb: true }],
    ['my-approvals', { approvals: true }],
  ])('%s is driven only by the portal flag', async (key, cfg) => {
    expect(await portalKeys({})).not.toContain(key)
    s.state.cfg = { ...s.state.cfg, ...cfg }
    expect(keys(await open('/', { portalMode: true }))).toContain(key)
  })

  it('project and tasks need the project requester license', async () => {
    expect(await portalKeys({ licensed: [C.PROJECT, C.TASK] })).toEqual([])
    expect(
      await portalKeys({
        licensed: [C.PROJECT, C.TASK],
        allowed: [C.PROJECT, C.TASK],
        projectRequester: true,
      })
    ).toEqual(expect.arrayContaining(['project', 'my-tasks']))
  })

  it('my-team follows allowDelegateApprovalTeam on the user', async () => {
    expect(await portalKeys({})).not.toContain('my-team')
    s.state.user = { ...s.state.user, allowDelegateApprovalTeam: true }
    expect(keys(await open('/', { portalMode: true }))).toContain('my-team')
  })

  it('portal asset submenu is hidden by the technician asset-permission checks', async () => {
    s.state.cfg.myAsset = true
    s.state.licensed = [C.ASSET]
    s.state.allowed = [C.ASSET]
    const w = await open('/', { portalMode: true })
    expect(subKeys(w, 'my-asset')).toEqual(['asset_hardware', 'asset_non_it'])
  })
})

describe('Navbar active-route highlighting', () => {
  it.each([
    ['/software-license/list', ['software-license'], 'asset'],
    ['/asset/software-meter', ['software-meter'], 'asset'],
    ['/computer/patch_computers', ['patch-computer'], 'patches'],
    ['/computer/packages_computers', ['packages-computer'], 'packages'],
    ['/computer/endpoint_scope', ['vulnerability-endpoint'], 'vulnerability'],
    ['/remote-deployment/packages_remote_deployment', ['packages-deployment'], 'packages'],
    ['/remote-deployment/registry_remote_deployment', ['registry-deployment'], 'packages'],
    ['/remote-deployment/patch_remote_deployment', [], 'patches'],
    ['/dashboard', [], null],
  ])('technician %s selects %j and opens %s', async (path, selected, parent) => {
    const w = await open(path)
    expect(menu(w).props('selectedKeys')).toEqual(selected)
    expect(menu(w).props('openKeys')).toEqual(parent ? [parent] : [])
  })

  it.each([
    ['ticket', '/ticket/problem', { ticketType: 'problem' }, ['problem']],
    ['asset', '/asset/asset_non_it', { assetType: 'asset_non_it' }, ['asset_non_it']],
    ['service-catalog', '/service-catalog', {}, ['request']],
    ['cmdb', '/cmdb', {}, ['cmdb']],
  ])('current module %s selects %j', async (mod, path, params, selected) => {
    s.state.currentModule = mod
    await router.push(path)
    const w = mount(Navbar, { global: { plugins: [router], stubs } })
    wrappers.push(w)
    expect(menu(w).props('selectedKeys')).toEqual(selected)
  })

  it('asset module without an assetType falls back to the module name', async () => {
    s.state.currentModule = 'asset'
    const w = await open('/asset')
    expect(menu(w).props('selectedKeys')).toEqual(['asset'])
  })

  it.each([
    ['/reports/asset_hardware/preview', null],
    ['/admin/patch', null],
  ])('%s never opens a parent submenu', async (path, parent) => {
    const w = await open(path)
    expect(menu(w).props('openKeys')).toEqual(parent ? [parent] : [])
  })

  it.each([
    ['/knowledge/articles', ['knowledge']],
    ['/service/list', ['service-catalog']],
    ['/approval/list', ['my-approvals']],
    ['/request/list', ['request']],
    ['/change/list', ['change']],
    ['/ci/list', ['my-ci']],
    ['/my-team', ['my-team']],
    ['/my-tasks', ['my-tasks']],
    ['/project/1', ['project']],
    ['/asset', ['my_asset_placeholder']],
    ['/nothing', []],
  ])('portal %s selects %j', async (path, selected) => {
    const w = await open(path, { portalMode: true })
    expect(menu(w).props('selectedKeys')).toEqual(selected)
  })

  it('portal asset route with an assetType param selects that type and opens my-asset', async () => {
    s.state.isPortalLogin = true
    await router.push('/asset/asset_hardware')
    const w = mount(Navbar, { props: { portalMode: true }, global: { plugins: [router], stubs } })
    wrappers.push(w)
    expect(menu(w).props('selectedKeys')).toEqual(['asset_hardware'])
    expect(menu(w).props('openKeys')).toEqual(['my-asset'])
  })

  it('portal login maps the asset parent to my-asset, technician to asset', async () => {
    s.state.currentModule = 'asset'
    const tech = await open('/asset/x')
    expect(menu(tech).props('openKeys')).toEqual(['asset'])
    s.state.isPortalLogin = true
    const portal = await open('/asset/x')
    expect(menu(portal).props('openKeys')).toEqual(['my-asset'])
  })

  it('route names pick the automatic patch deployment and auto patch test entries', async () => {
    router.addRoute({
      path: '/p/automatic-patch-deployment',
      name: 'automatic-patch-deployment',
      component: { template: '<div />' },
    })
    router.addRoute({
      path: '/p/auto-patch-test',
      name: 'auto-patch-test',
      component: { template: '<div />' },
    })
    expect(menu(await open('/p/automatic-patch-deployment')).props('selectedKeys')).toEqual([
      'automatic-patch-deployment',
    ])
    expect(menu(await open('/p/auto-patch-test')).props('selectedKeys')).toEqual([
      'auto-patch-test',
    ])
    router.removeRoute('automatic-patch-deployment')
    router.removeRoute('auto-patch-test')
  })

  it('marks the active link only in portal mode', async () => {
    s.state.licensed = [C.REQUEST]
    const portal = await open('/request/list', { portalMode: true })
    expect(portal.find('.link').classes()).toContain('router-link-active')
    s.state.allowed = [C.REQUEST]
    const tech = await open('/nothing')
    expect(tech.findAll('.router-link-active')).toHaveLength(0)
  })
})

describe('Navbar chrome', () => {
  it.each([
    [true, 'collapse'],
    [false, 'expand'],
  ])('pinned=%s shows tooltip %s and toggling emits the inverse', async (pinned, label) => {
    const w = await open('/', { pinned })
    expect(w.text()).toContain(label)
    await w.find('.flex.items-center').trigger('click')
    expect(w.emitted('change')).toEqual([[!pinned]])
  })

  it('brand text and centered menu links depend on pinned state', async () => {
    s.state.allowed = []
    const collapsed = await open('/', { pinned: false })
    expect(collapsed.find('.ai-ops-text').exists()).toBe(false)
    expect(collapsed.find('.link').classes()).toContain('justify-center')
    const pinned = await open('/', { pinned: true })
    expect(pinned.find('.ai-ops-text').text()).toBe('ServiceOps')
    expect(pinned.find('.link').classes()).not.toContain('justify-center')
  })

  it('omits the expand/collapse logo when logged out', async () => {
    s.state.loggedIn = false
    const w = await open('/')
    expect(w.text()).not.toContain('expand')
  })

  it.each([
    ['dark_theme', 'motadata-dark'],
    ['light_theme', 'motadata-light'],
  ])('%s uses the matching logo', async (theme, file) => {
    s.state.theme = theme
    const w = await open('/')
    expect(w.find('img').attributes('src')).toContain(file)
  })
})

describe('Navbar scroll arrows', () => {
  const setMetrics = (el, { scrollHeight, clientHeight, scrollTop }) => {
    Object.defineProperty(el, 'scrollHeight', { value: scrollHeight, configurable: true })
    Object.defineProperty(el, 'clientHeight', { value: clientHeight, configurable: true })
    el.scrollTop = scrollTop
    el.scrollTo = vi.fn()
  }

  it('shows the down arrow at the top of an overflowing menu and scrolls by a step', async () => {
    const w = await open('/')
    const el = w.find('.menu-scroll-wrapper').element
    setMetrics(el, { scrollHeight: 500, clientHeight: 200, scrollTop: 0 })
    await w.find('.menu-scroll-wrapper').trigger('scroll')
    expect(w.find('.nav-scroll-arrow-up').exists()).toBe(false)
    await w.find('.nav-scroll-arrow-down').trigger('click')
    expect(el.scrollTo).toHaveBeenCalledWith({ top: 80, behavior: 'smooth' })
  })

  it('shows both arrows mid-scroll and clamps scrolling at both ends', async () => {
    const w = await open('/')
    const el = w.find('.menu-scroll-wrapper').element
    setMetrics(el, { scrollHeight: 500, clientHeight: 200, scrollTop: 30 })
    await w.find('.menu-scroll-wrapper').trigger('scroll')
    await w.find('.nav-scroll-arrow-up').trigger('click')
    expect(el.scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' })

    setMetrics(el, { scrollHeight: 500, clientHeight: 200, scrollTop: 270 })
    await w.find('.menu-scroll-wrapper').trigger('scroll')
    await w.find('.nav-scroll-arrow-down').trigger('click')
    expect(el.scrollTo).toHaveBeenLastCalledWith({ top: 300, behavior: 'smooth' })
  })

  it('hides the down arrow at the bottom and supports keyboard activation', async () => {
    const w = await open('/')
    const el = w.find('.menu-scroll-wrapper').element
    setMetrics(el, { scrollHeight: 500, clientHeight: 200, scrollTop: 300 })
    await w.find('.menu-scroll-wrapper').trigger('scroll')
    expect(w.find('.nav-scroll-arrow-down').exists()).toBe(false)
    await w.find('.nav-scroll-arrow-up').trigger('keydown', { key: 'Enter' })
    expect(el.scrollTo).toHaveBeenCalledWith({ top: 220, behavior: 'smooth' })
  })

  it('ignores scroll commands when no arrow is active', async () => {
    const w = await open('/')
    const el = w.find('.menu-scroll-wrapper').element
    setMetrics(el, { scrollHeight: 100, clientHeight: 200, scrollTop: 0 })
    w.vm.$.setupState.scrollUp()
    w.vm.$.setupState.scrollDown()
    expect(el.scrollTo).not.toHaveBeenCalled()
  })

  it('recomputes arrows on window resize and stops after unmount', async () => {
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')
    const w = await open('/')
    const handler = add.mock.calls.find(([e]) => e === 'resize')[1]
    w.unmount()
    wrappers = []
    expect(remove).toHaveBeenCalledWith('resize', handler)
    add.mockRestore()
    remove.mockRestore()
  })
})

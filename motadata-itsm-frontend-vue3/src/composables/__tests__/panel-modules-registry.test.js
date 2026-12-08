import { describe, it, expect, vi, beforeEach } from 'vitest'

// The registry imports every module's init composable at module scope, so all
// of them are mocked here.
const { remoteDeploymentPanelInit, ticketInit } = vi.hoisted(() => ({
  remoteDeploymentPanelInit: vi.fn(() => Promise.resolve()),
  ticketInit: vi.fn(() => Promise.resolve()),
}))

vi.mock('@/modules/remote-deployment/composables/useInitRemoteDeploymentModule', () => ({
  initRemoteDeploymentModuleForPanel: remoteDeploymentPanelInit,
}))
vi.mock('@/modules/ticket/composables/useInitTicketModule', () => ({
  useInitTicketModule: () => ticketInit,
}))
vi.mock('@/modules/asset/composables/useInitAssetModule', () => ({
  useInitAssetModule: () => vi.fn(),
}))
vi.mock('@/modules/contracts/composables/useInitContractModule', () => ({
  useInitContractModule: vi.fn(),
}))
vi.mock('@/modules/purchase/composables/useInitPurchaseModule', () => ({
  useInitPurchaseModule: () => vi.fn(),
}))
vi.mock('@/modules/patch/composables/useInitPatchModule', () => ({
  useInitPatchModule: () => vi.fn(),
}))
vi.mock('@/modules/software-license/composables/useInitSoftwareLicenseModule', () => ({
  useInitSoftwareLicenseModule: () => vi.fn(),
}))
vi.mock('@/modules/vulnerability/composables/useInitVulnerabilityModule', () => ({
  useInitVulnerabilityModule: () => vi.fn(),
}))
vi.mock('@/modules/project/composables/useInitProjectModule', () => ({
  useInitProjectModule: () => vi.fn(),
}))
vi.mock('@/modules/my-tasks/composables/useInitTaskModule', () => ({
  useInitTaskModule: () => vi.fn(),
}))
vi.mock('@/modules/computer/composables/useInitComputerModule', () => ({
  useInitComputerModule: () => vi.fn(),
}))
vi.mock('@/modules/cmdb/composables/useInitCmdbModule', () => ({
  useInitCmdbModule: () => vi.fn(),
}))
import constants from '@/constants'
import {
  PANEL_ROUTES,
  PANEL_COMPONENTS,
  PANEL_LIST_ROUTES,
  resolvePanelRoute,
  resolvePanelComponent,
  resolveListRoute,
  isPanelListRoute,
  ensurePanelModuleInit,
  panelDetailRoute,
} from '../panel-modules-registry'

const ROUTE_NAME = 'remote-deployment.view'

const DEPLOYMENT_MODULES = [
  constants.PATCH_REMOTE_DEPLOYMENT,
  constants.PACKAGES_REMOTE_DEPLOYMENT,
  constants.REGISTRY_REMOTE_DEPLOYMENT,
]

describe('panel-modules-registry — vulnerability patch view', () => {
  const ROUTE_NAME = 'vulnerability-patch-view.patch-detail'

  it('opens the same patch panel as the patch module list', () => {
    const resolved = resolvePanelRoute({ name: ROUTE_NAME, params: { id: '31' } })
    expect(resolved).toMatchObject({ moduleName: constants.PATCH, routeName: ROUTE_NAME })
    expect(resolved.component).toBeTypeOf('function')
  })

  // The name is `.patch-detail`, not `.view`, so the list pairing can only come
  // from the explicit listRoute.
  it('pairs the detail route with the vulnerability patch view list', () => {
    expect(PANEL_LIST_ROUTES.has('vulnerability-patch-view')).toBe(true)
    expect(isPanelListRoute('vulnerability-patch-view')).toBe(true)
    expect(isPanelListRoute(ROUTE_NAME)).toBe(false)
    expect(resolveListRoute({ name: ROUTE_NAME, params: { id: '31' } })).toEqual({
      name: 'vulnerability-patch-view',
      params: {},
    })
  })

  it('renders it through the patch detail component', () => {
    expect(resolvePanelComponent({ routeName: ROUTE_NAME })).toBeTypeOf('function')
  })

  it('bootstraps the patch module stores for the panel', async () => {
    await expect(ensurePanelModuleInit(constants.PATCH, ROUTE_NAME)).resolves.toBeUndefined()
  })
})

describe('panel-modules-registry — knowledge', () => {
  it('registers the article detail route under its real name', () => {
    expect(PANEL_ROUTES['knowledge.read']).toBeDefined()
    expect(PANEL_ROUTES['knowledge.read'].moduleName).toBe('knowledge')
  })

  it('resolves a navigation to a knowledge panel', () => {
    const resolved = resolvePanelRoute({ name: 'knowledge.read', params: { id: '10' } })
    expect(resolved).toMatchObject({ moduleName: 'knowledge', routeName: 'knowledge.read' })
    expect(resolved.component).toBeTypeOf('function')
  })

  // knowledge.read is the one entry that breaks the `<list>.view` convention, so
  // both the list-route set and the cold-load redirect have to read its explicit
  // pairing rather than stripping a `.view` suffix that isn't there.
  it('pairs the detail route with the knowledge list, not "knowledge.read"', () => {
    expect(PANEL_LIST_ROUTES.has('knowledge')).toBe(true)
    expect(PANEL_LIST_ROUTES.has('knowledge.read')).toBe(false)
    expect(isPanelListRoute('knowledge')).toBe(true)
    expect(isPanelListRoute('knowledge.read')).toBe(false)
  })

  it('redirects a cold load to the knowledge list, dropping the id', () => {
    expect(resolveListRoute({ name: 'knowledge.read', params: { id: '10' } })).toEqual({
      name: 'knowledge',
      params: {},
    })
  })

  it('still pairs the `.view` modules with their own lists', () => {
    expect(resolveListRoute({ name: 'patch.view', params: { id: '3' } })).toEqual({
      name: 'patch',
      params: {},
    })
    expect(PANEL_LIST_ROUTES.has('ticket')).toBe(true)
  })

  it('renders a restored knowledge panel from the per-moduleName map', () => {
    expect(PANEL_COMPONENTS.knowledge).toBeTypeOf('function')
    expect(resolvePanelComponent({ moduleName: 'knowledge' })).toBeTypeOf('function')
    expect(resolvePanelComponent({ routeName: 'knowledge.read' })).toBeTypeOf('function')
  })

  // Knowledge has no init composable — its detail fetches the article by id and
  // reads only global auth/preference state. A missing init must resolve, not throw.
  it('treats knowledge as a no-op module init', async () => {
    await expect(ensurePanelModuleInit('knowledge', 'knowledge.read')).resolves.toBeUndefined()
  })

  it('ignores routes it does not own', () => {
    expect(resolvePanelRoute({ name: 'knowledge.edit', params: { id: '1' } })).toBeUndefined()
    expect(resolveListRoute({ name: 'dashboard', params: {} })).toBeUndefined()
    expect(isPanelListRoute('dashboard')).toBe(false)
  })
})

describe('panel-modules-registry — my-approval', () => {
  const ROUTE_NAME = 'my-approval.view'

  it('resolves a navigation to a my-approval panel keyed by the approver id', () => {
    const resolved = resolvePanelRoute({ name: ROUTE_NAME, params: { id: '42' } })
    expect(resolved).toMatchObject({ moduleName: 'my-approval', routeName: ROUTE_NAME })
    expect(resolved.component).toBeTypeOf('function')
  })

  it('pairs the detail route with the my-approval list', () => {
    expect(isPanelListRoute('my-approval')).toBe(true)
    expect(isPanelListRoute(ROUTE_NAME)).toBe(false)
    expect(resolveListRoute({ name: ROUTE_NAME, params: { id: '42' } })).toEqual({
      name: 'my-approval',
      params: {},
    })
  })

  it('renders a restored my-approval panel from either lookup', () => {
    expect(PANEL_COMPONENTS['my-approval']).toBeTypeOf('function')
    expect(resolvePanelComponent({ moduleName: 'my-approval' })).toBeTypeOf('function')
    expect(resolvePanelComponent({ routeName: ROUTE_NAME })).toBeTypeOf('function')
  })

  // The approved record's module is only known once the approver loads, so the
  // view inits it itself — the panel path has nothing to bootstrap.
  it('treats my-approval as a no-op module init', async () => {
    await expect(ensurePanelModuleInit('my-approval', ROUTE_NAME)).resolves.toBeUndefined()
  })
})

describe('panel-modules-registry — support-portal my-approval', () => {
  const ROUTE_NAME = 'support-portal.view-approval'

  it('opens the requester approval detail as a my-approval panel', () => {
    const resolved = resolvePanelRoute({ name: ROUTE_NAME, params: { id: '17' } })
    expect(resolved).toMatchObject({ moduleName: 'my-approval', routeName: ROUTE_NAME })
    expect(resolvePanelComponent({ routeName: ROUTE_NAME })).toBeTypeOf('function')
  })

  it('pairs the detail route with the portal My Approvals list', () => {
    expect(isPanelListRoute('support-portal.my-approvals')).toBe(true)
    expect(resolveListRoute({ name: ROUTE_NAME, params: { id: '17' } })).toEqual({
      name: 'support-portal.my-approvals',
      params: {},
    })
  })
})

describe('panel-modules-registry — remote-deployment', () => {
  beforeEach(() => vi.clearAllMocks())

  it('registers the remote-deployment.view route with the configType type param', () => {
    expect(PANEL_ROUTES[ROUTE_NAME]).toBeDefined()
    expect(PANEL_ROUTES[ROUTE_NAME].typeParam).toBe('configType')
    expect(PANEL_ROUTES[ROUTE_NAME].moduleName).toBeUndefined()
  })

  // The navbar and list push the FULL constant as configType (not a shortened
  // key), so the param reads straight through as the moduleName.
  it.each(DEPLOYMENT_MODULES)('resolves %s straight from the configType param', (moduleName) => {
    const resolved = resolvePanelRoute({
      name: ROUTE_NAME,
      params: { configType: moduleName, id: 7 },
    })
    expect(resolved).toMatchObject({ moduleName, routeName: ROUTE_NAME })
    expect(typeof resolved.component).toBe('function')
  })

  it('does not resolve a panel route when configType is missing', () => {
    expect(resolvePanelRoute({ name: ROUTE_NAME, params: { id: 7 } })).toBeUndefined()
  })

  it.each(DEPLOYMENT_MODULES)('has a PANEL_COMPONENTS entry for %s', (moduleName) => {
    expect(typeof PANEL_COMPONENTS[moduleName]).toBe('function')
  })

  it('resolves a session-restored panel by moduleName alone', () => {
    const panel = { moduleName: constants.PACKAGES_REMOTE_DEPLOYMENT }
    expect(typeof resolvePanelComponent(panel)).toBe('function')
  })

  it('maps the panel route back to the remote-deployment list, keeping configType', () => {
    expect(
      resolveListRoute({
        name: ROUTE_NAME,
        params: { configType: constants.PATCH_REMOTE_DEPLOYMENT, id: 7 },
      })
    ).toEqual({
      name: 'remote-deployment',
      params: { configType: constants.PATCH_REMOTE_DEPLOYMENT },
    })
  })

  it('treats remote-deployment as a list route the panel may overlay', () => {
    expect(isPanelListRoute('remote-deployment')).toBe(true)
  })

  it('dispatches init to the panel-shaped export, not the route-reading one', async () => {
    await ensurePanelModuleInit(constants.PATCH_REMOTE_DEPLOYMENT, ROUTE_NAME)
    expect(remoteDeploymentPanelInit).toHaveBeenCalledWith(constants.PATCH_REMOTE_DEPLOYMENT)
  })

  it('inits at most once per moduleName across repeated panel activations', async () => {
    await ensurePanelModuleInit(constants.REGISTRY_REMOTE_DEPLOYMENT, ROUTE_NAME)
    await ensurePanelModuleInit(constants.REGISTRY_REMOTE_DEPLOYMENT, ROUTE_NAME)
    expect(remoteDeploymentPanelInit).toHaveBeenCalledTimes(1)
  })

  // Route-based so a future configType inits without being enumerated.
  it('dispatches by route name even for an unenumerated configType', async () => {
    await ensurePanelModuleInit('future_remote_deployment', ROUTE_NAME)
    expect(remoteDeploymentPanelInit).toHaveBeenCalledWith('future_remote_deployment')
  })
})

describe('reports panel route', () => {
  const ROUTE = 'reports.preview'

  it('reads the reported-on module straight through, like assetType', () => {
    expect(
      resolvePanelRoute({ name: ROUTE, params: { moduleName: constants.REQUEST, id: 12 } })
    ).toEqual({
      moduleName: constants.REQUEST,
      component: PANEL_ROUTES[ROUTE].component,
      routeName: ROUTE,
    })
  })

  // moduleName alone maps to the ticket detail; the route is what keeps a report
  // panel on the report page, including one restored from the session.
  it("renders the reports detail by route, not the reported module's own detail", () => {
    const component = resolvePanelComponent({ routeName: ROUTE, moduleName: constants.REQUEST })
    expect(component).toBe(PANEL_ROUTES[ROUTE].component)
    expect(component).not.toBe(PANEL_COMPONENTS[constants.REQUEST])
  })

  it('pairs the preview route with the reports list, which does not follow .view', () => {
    expect(
      resolveListRoute({ name: ROUTE, params: { moduleName: constants.PATCH, id: 3 } })
    ).toEqual({ name: 'reports', params: { moduleName: constants.PATCH } })
    expect(isPanelListRoute('reports')).toBe(true)
  })

  // Init is cached per moduleName, so a report panel must run the same init as
  // that module's own panels — otherwise whichever opens first starves the other.
  it("inits a report panel exactly like its module's own panels", async () => {
    ticketInit.mockClear()
    await ensurePanelModuleInit(constants.CHANGE, ROUTE)
    await ensurePanelModuleInit(constants.CHANGE, 'ticket.view')
    expect(ticketInit).toHaveBeenCalledTimes(1)
    expect(ticketInit).toHaveBeenCalledWith(constants.CHANGE, false)
  })
})

describe('panel-modules-registry — panelDetailRoute', () => {
  it('builds the full-page route of a fixed-module panel from its id alone', () => {
    expect(
      panelDetailRoute({ id: 3, moduleName: constants.PATCH, routeName: 'patch.view' })
    ).toEqual({ name: 'patch.view', params: { id: 3 } })
  })

  it('carries the moduleName back into the type param of a shared route', () => {
    expect(
      panelDetailRoute({
        id: 7,
        moduleName: constants.PATCH_COMPUTERS,
        routeName: 'computer.view',
      })
    ).toEqual({ name: 'computer.view', params: { id: 7, configType: constants.PATCH_COMPUTERS } })
    expect(panelDetailRoute({ id: 32, moduleName: 'request', routeName: 'ticket.view' })).toEqual({
      name: 'ticket.view',
      params: { id: 32, ticketType: 'request' },
    })
  })

  it('offers no route for a panel that predates routeName, or names an unknown one', () => {
    expect(panelDetailRoute({ id: 7, moduleName: constants.PATCH })).toBeUndefined()
    expect(panelDetailRoute({ id: 7, moduleName: 'x', routeName: 'nope.view' })).toBeUndefined()
    expect(panelDetailRoute(undefined)).toBeUndefined()
  })
})

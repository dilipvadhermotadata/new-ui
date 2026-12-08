import constants from '@/constants'
import { useInitTicketModule } from '@/modules/ticket/composables/useInitTicketModule'
import { useInitAssetModule } from '@/modules/asset/composables/useInitAssetModule'
import { useInitContractModule } from '@/modules/contracts/composables/useInitContractModule'
import { useInitPurchaseModule } from '@/modules/purchase/composables/useInitPurchaseModule'
import { useInitPatchModule } from '@/modules/patch/composables/useInitPatchModule'
import { useInitSoftwareLicenseModule } from '@/modules/software-license/composables/useInitSoftwareLicenseModule'
import { useInitVulnerabilityModule } from '@/modules/vulnerability/composables/useInitVulnerabilityModule'
import { useInitProjectModule } from '@/modules/project/composables/useInitProjectModule'
import { useInitTaskModule } from '@/modules/my-tasks/composables/useInitTaskModule'
import { useInitComputerModule } from '@/modules/computer/composables/useInitComputerModule'
import { useInitCmdbModule } from '@/modules/cmdb/composables/useInitCmdbModule'
import { initRemoteDeploymentModuleForPanel } from '@/modules/remote-deployment/composables/useInitRemoteDeploymentModule'
import myApprovalConfig from '@/modules/my-approval/config'

// Which routes the shared split-view panel's router guard intercepts, and
// how to resolve the actual moduleName for a given navigation to that route.
//
// Ticket types (request/problem/change/release) and Asset sub-types
// (hardware/software/consumable/non-it) each share ONE route name
// (`ticket.view` / `asset.view`) across multiple distinct moduleName
// values — the specific moduleName lives in a route param (`ticketType` /
// `assetType`), not in the route name itself. `typeParam` reads that param
// directly as the moduleName (no separate mapping needed: e.g.
// `to.params.assetType` already IS the exact moduleName
// `asset/components/detail.vue` expects). Single-type modules (contract,
// purchase) have no such param — their moduleName is just a fixed constant.
export const PANEL_ROUTES = {
  'ticket.view': {
    typeParam: 'ticketType',
    component: () => import('@/modules/ticket/components/detail.vue'),
  },
  'asset.view': {
    typeParam: 'assetType',
    component: () => import('@/modules/asset/components/detail.vue'),
  },
  'contract.view': {
    moduleName: constants.CONTRACT,
    component: () => import('@/modules/contracts/components/detail.vue'),
  },
  'purchase.view': {
    moduleName: constants.PURCHASE,
    component: () => import('@/modules/purchase/components/detail.vue'),
  },
  'patch.view': {
    moduleName: constants.PATCH,
    component: () => import('@/modules/patch/components/detail.vue'),
  },
  'software-license.view': {
    moduleName: constants.SOFTWARE_LICENSE,
    component: () => import('@/modules/software-license/components/detail.vue'),
  },
  'vulnerability.view': {
    moduleName: constants.CVE,
    component: () => import('@/modules/vulnerability/components/detail.vue'),
  },
  'project.view': {
    moduleName: constants.PROJECT,
    component: () => import('@/modules/project/components/detail.vue'),
  },
  'my-tasks.view': {
    moduleName: constants.TASK,
    component: () => import('@/modules/my-tasks/components/detail-v2.vue'),
  },
  // CMDB CIs share ONE route (`cmdb.view`) across ci types via the `ciType`
  // param, and render asset's detail (which already handles constants.CMDB).
  'cmdb.view': {
    typeParam: 'ciType',
    component: () => import('@/modules/asset/components/detail.vue'),
  },
  // Endpoints/computers: one `computer.view` route whose `configType` param is
  // the moduleName (patch computers, vuln endpoints, packages computers).
  'computer.view': {
    typeParam: 'configType',
    component: () => import('@/modules/computer/components/detail.vue'),
  },
  // Remote deployments: one `remote-deployment.view` route whose `configType`
  // param carries the FULL moduleName constant (navbar/list push
  // `constants.PATCH_REMOTE_DEPLOYMENT` etc., not a shortened key), so it reads
  // straight through as the moduleName like asset's `assetType` does.
  'remote-deployment.view': {
    typeParam: 'configType',
    component: () => import('@/modules/remote-deployment/components/detail.vue'),
  },
  // Vulnerability > Patch View opens the same detail as `patch.view` under its own
  // route name; moduleName stays PATCH so both lists share one panel tab.
  'vulnerability-patch-view.patch-detail': {
    moduleName: constants.PATCH,
    listRoute: 'vulnerability-patch-view',
    component: () => import('@/modules/patch/components/detail.vue'),
  },
  // `moduleName` is the reported-on module (request, asset_hardware, …): the
  // reports API is keyed by it, so it reads straight through like `assetType`.
  'reports.preview': {
    typeParam: 'moduleName',
    listRoute: 'reports',
    component: () => import('@/modules/reports/components/detail.vue'),
  },
  // Knowledge predates the `<list>.view` convention and is linked from
  // kb-list, support-portal and shared URLs, so `listRoute` states the pairing.
  'knowledge.read': {
    moduleName: constants.KNOWLEDGE,
    listRoute: 'knowledge',
    component: () => import('@/modules/knowledge/components/detail.vue'),
  },
  // Requester portal: its own read-only detail views, opened over My Requests /
  // My Changes by the split view the portal layout mounts.
  'support-portal.view-request': {
    moduleName: constants.REQUEST,
    listRoute: 'support-portal.my-requests',
    component: () => import('@/modules/support-portal/views/request-detail.vue'),
  },
  'support-portal.view-change': {
    moduleName: constants.CHANGE,
    listRoute: 'support-portal.my-changes',
    component: () => import('@/modules/support-portal/views/change-detail.vue'),
  },
  // The id is the APPROVER id, not the record's — the view resolves which record
  // (ticket/asset/purchase/…) it approves and renders that module's detail itself.
  'my-approval.view': {
    moduleName: myApprovalConfig.name,
    component: () => import('@/modules/my-approval/views/detail.vue'),
  },
  // Same view over the requester's My Approvals list; the view reads the portal
  // login itself, so the one component serves both workspaces.
  'support-portal.view-approval': {
    moduleName: myApprovalConfig.name,
    listRoute: 'support-portal.my-approvals',
    component: () => import('@/modules/my-approval/views/detail.vue'),
  },
}

// The list route paired with a panel detail route. Defaults to the `.view`
// convention every other entry follows.
function listRouteNameFor(detailRouteName) {
  const entry = PANEL_ROUTES[detailRouteName]
  if (entry?.listRoute) return entry.listRoute
  const name = String(detailRouteName).replace(/\.view$/, '')
  return name === detailRouteName ? undefined : name
}

// The list route names the split panel is allowed to overlay: exactly the module
// lists that own a panel detail route (ticket, asset, contract, purchase — every
// panel route is `<listName>.view`). A route merely being dotless is NOT enough —
// `dashboard`, `home`, `report`, … are dotless too and must never show a
// persisted panel over them. Derived from PANEL_ROUTES so it can't drift.
export const PANEL_LIST_ROUTES = new Set(
  Object.keys(PANEL_ROUTES).map(listRouteNameFor).filter(Boolean)
)

export function isPanelListRoute(name) {
  return typeof name === 'string' && PANEL_LIST_ROUTES.has(name)
}

// Resolves { moduleName, component, routeName } for a navigation target, or
// undefined if `to` doesn't match any registered panel route. routeName lets the
// panel resolve its component/init by route later — so a typeParam route
// (computer/cmdb) works for ANY sub-type without enumerating each one.
export function resolvePanelRoute(to) {
  const entry = PANEL_ROUTES[to.name]
  if (!entry) return undefined
  const moduleName = entry.typeParam ? to.params[entry.typeParam] : entry.moduleName
  if (!moduleName) return undefined
  return { moduleName, component: entry.component, routeName: to.name }
}

// Full-page route for an open panel, for "open in a new browser tab". Undefined
// for a panel that predates routeName: there is no route to build without it.
export function panelDetailRoute(panel) {
  const entry = panel?.routeName && PANEL_ROUTES[panel.routeName]
  if (!entry) return undefined
  const params = { id: panel.id }
  if (entry.typeParam) params[entry.typeParam] = panel.moduleName
  return { name: panel.routeName, params }
}

// Component loader for an open panel, resolved by its route first (so every
// sub-type of a typeParam route maps to that route's one detail component) and
// falling back to the per-moduleName map for older panels that predate routeName.
export function resolvePanelComponent(panel) {
  return (
    (panel.routeName && PANEL_ROUTES[panel.routeName]?.component) ||
    PANEL_COMPONENTS[panel.moduleName]
  )
}

// The module list route a panel route sits under. Every registered panel route
// is named `<listRouteName>.view` (ticket.view → ticket, asset.view → asset,
// contract.view → contract, purchase.view → purchase — all four modules build
// both names off the same `routeNamePrefix`), and the list takes the same
// params minus the record id.
//
// Used for cold loads: opening a detail URL directly, or refreshing on one,
// resolves the route before the split view has mounted, so its guard never sees
// that navigation and the detail renders full-width in the list column with no
// list behind it. Redirecting to this route puts the list back underneath.
export function resolveListRoute(to) {
  if (!PANEL_ROUTES[to.name]) return undefined
  const name = listRouteNameFor(to.name)
  if (!name) return undefined
  const { id, ...params } = to.params
  return { name, params }
}

// Render-time lookup: given an already-open panel's moduleName, which
// component renders it. Every moduleName a `typeParam` route can produce
// (e.g. every asset sub-type) needs its own entry here, even though several
// share the same component.
export const PANEL_COMPONENTS = {
  [constants.REQUEST]: () => import('@/modules/ticket/components/detail.vue'),
  [constants.PROBLEM]: () => import('@/modules/ticket/components/detail.vue'),
  [constants.CHANGE]: () => import('@/modules/ticket/components/detail.vue'),
  [constants.RELEASE]: () => import('@/modules/ticket/components/detail.vue'),
  [constants.ASSET]: () => import('@/modules/asset/components/detail.vue'),
  [constants.ASSET_HARDWARE]: () => import('@/modules/asset/components/detail.vue'),
  [constants.ASSET_SOFTWARE]: () => import('@/modules/asset/components/detail.vue'),
  [constants.ASSET_NON_IT]: () => import('@/modules/asset/components/detail.vue'),
  [constants.ASSET_CONSUMABLE]: () => import('@/modules/asset/components/detail.vue'),
  [constants.CONTRACT]: () => import('@/modules/contracts/components/detail.vue'),
  [constants.PURCHASE]: () => import('@/modules/purchase/components/detail.vue'),
  [constants.PATCH]: () => import('@/modules/patch/components/detail.vue'),
  [constants.SOFTWARE_LICENSE]: () => import('@/modules/software-license/components/detail.vue'),
  [constants.CVE]: () => import('@/modules/vulnerability/components/detail.vue'),
  [constants.PROJECT]: () => import('@/modules/project/components/detail.vue'),
  [constants.TASK]: () => import('@/modules/my-tasks/components/detail-v2.vue'),
  [constants.CMDB]: () => import('@/modules/asset/components/detail.vue'),
  [constants.PATCH_COMPUTERS]: () => import('@/modules/computer/components/detail.vue'),
  [constants.VULN_ENDPOINT_SCOPE]: () => import('@/modules/computer/components/detail.vue'),
  [constants.PACKAGES_COMPUTERS]: () => import('@/modules/computer/components/detail.vue'),
  [constants.PATCH_REMOTE_DEPLOYMENT]: () =>
    import('@/modules/remote-deployment/components/detail.vue'),
  [constants.PACKAGES_REMOTE_DEPLOYMENT]: () =>
    import('@/modules/remote-deployment/components/detail.vue'),
  [constants.REGISTRY_REMOTE_DEPLOYMENT]: () =>
    import('@/modules/remote-deployment/components/detail.vue'),
  [constants.KNOWLEDGE]: () => import('@/modules/knowledge/components/detail.vue'),
  [myApprovalConfig.name]: () => import('@/modules/my-approval/views/detail.vue'),
}

// ── Per-panel module store init ──────────────────────────────────────────────
// Module init (statuses, priorities, categories, field mapping, form rules, …)
// is normally wired only to a module list view's route-enter. But a panel can
// open a detail for a module whose list we're NOT on (e.g. an INC/request panel
// over the asset list, or every panel restored after a hard refresh), so the
// router guard cancels navigation and that list view never mounts. Without this,
// the panel renders against un-initialized module stores (missing status/
// category/field metadata). Each panel triggers its own module's init here.
//
// The init composables use only Pinia store helpers (no inject/router/lifecycle),
// so they're safe to call outside a component setup, and the underlying store
// fetches are cached per moduleName — but we still dedupe per session so a module
// inits at most once through the panel path regardless of how many times its
// panels open/activate.

const TICKET_MODULES = new Set([
  constants.REQUEST,
  constants.PROBLEM,
  constants.CHANGE,
  constants.RELEASE,
])

const ASSET_MODULES = new Set([
  constants.ASSET,
  constants.ASSET_HARDWARE,
  constants.ASSET_SOFTWARE,
  constants.ASSET_NON_IT,
  constants.ASSET_CONSUMABLE,
])

// Every computer/endpoint list is the one `computer` module under a different
// `configType` — all init through the same composable.
const COMPUTER_MODULES = new Set([
  constants.PATCH_COMPUTERS,
  constants.VULN_ENDPOINT_SCOPE,
  constants.PACKAGES_COMPUTERS,
])

// Patch / package / registry deployments are the one `remote-deployment`
// module under a different `configType` — all init through the same composable.
const REMOTE_DEPLOYMENT_MODULES = new Set([
  constants.PATCH_REMOTE_DEPLOYMENT,
  constants.PACKAGES_REMOTE_DEPLOYMENT,
  constants.REGISTRY_REMOTE_DEPLOYMENT,
])

// Kick off a module's store bootstrap. The init composables don't share one call
// shape — ticket/asset/purchase return an init fn `(name, setCurrentModule)`,
// while contract is a direct `async (name)` — so each family is normalized to a
// Promise here. `setCurrentModule` is always false: a panel must never steal the
// global current module from the list page behind it (detail components fetch by
// their explicit moduleName prop, so they don't depend on the current module).
// Returns undefined for a module we don't manage (→ treated as a no-op).
function invokeModuleInit(moduleName, routeName) {
  // The portal layout bootstraps every store a requester can see; the
  // technician ticket init would call technician-only endpoints.
  if (String(routeName || '').startsWith('support-portal.')) return undefined
  if (TICKET_MODULES.has(moduleName)) return useInitTicketModule()(moduleName, false)
  if (ASSET_MODULES.has(moduleName)) return useInitAssetModule()(moduleName, false)
  if (moduleName === constants.CONTRACT) return useInitContractModule(moduleName)
  if (moduleName === constants.PURCHASE) return useInitPurchaseModule()(moduleName, false)
  if (moduleName === constants.PATCH) return useInitPatchModule()(moduleName)
  if (moduleName === constants.SOFTWARE_LICENSE) return useInitSoftwareLicenseModule()(moduleName)
  if (moduleName === constants.CVE) return useInitVulnerabilityModule()(moduleName)
  if (moduleName === constants.PROJECT) return useInitProjectModule()()
  // my-tasks init accepts setCurrentModule — pass false so a task panel over
  // another list doesn't steal the global current module (same as ticket/asset).
  if (moduleName === constants.TASK) return useInitTaskModule()(moduleName, false)
  // Route-based so ANY computer configType / cmdb ciType inits (a future sub-type
  // Just Works), not only the enumerated ones. moduleName (the sub-type) is still
  // what the composable fetches by.
  if (routeName === 'computer.view' || COMPUTER_MODULES.has(moduleName))
    return useInitComputerModule()(moduleName)
  if (routeName === 'cmdb.view' || moduleName === constants.CMDB) return useInitCmdbModule()(false)
  // Route-based so ANY remote-deployment configType inits. Its own
  // `useInitRemoteDeploymentModule` reads useRoute() and calls
  // setCurrentModule, neither of which is valid for a panel — this is the
  // panel-shaped export beside it.
  if (routeName === 'remote-deployment.view' || REMOTE_DEPLOYMENT_MODULES.has(moduleName))
    return initRemoteDeploymentModuleForPanel(moduleName)
  // No module-init composable: knowledge's detail fetches the whole article by
  // id and reads only global state, so there is nothing to bootstrap. my-approval
  // inits the approved record's module itself once the approver has loaded.
  return undefined
}

const panelInitPromises = new Map()

// Initialize the stores a panel's module needs, once per session — covers every
// module the split panel can render (ticket family, asset family, contract,
// purchase). Wired to DetailPane's mount, so it fires the first time any tab —
// including a parked one — is activated (the container re-keys DetailPane per
// panel, so switching tabs remounts it). Deduped per session and crash-proof: a
// composable that throws synchronously, or a module we don't manage, can never
// break the panel mount.
export function ensurePanelModuleInit(moduleName, routeName) {
  if (!moduleName) return Promise.resolve()
  if (panelInitPromises.has(moduleName)) return panelInitPromises.get(moduleName)

  let promise
  try {
    promise = Promise.resolve(invokeModuleInit(moduleName, routeName))
  } catch {
    // Synchronous failure resolving/invoking the init composable — don't cache
    // (so a later activation can retry) and don't propagate into onMounted.
    return Promise.resolve()
  }

  // Swallow async errors: they surface via the global API interceptor, and a
  // rejected cached promise shouldn't permanently block a re-init attempt.
  promise = promise.catch(() => {
    panelInitPromises.delete(moduleName)
  })

  panelInitPromises.set(moduleName, promise)
  return promise
}

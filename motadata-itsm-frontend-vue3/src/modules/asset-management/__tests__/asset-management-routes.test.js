import { describe, it, expect, vi, beforeEach } from 'vitest'

// Stub all lazily-loaded views to prevent EnvironmentTeardownError
vi.mock('../views/main.vue', () => ({
  default: { name: 'AssetManagementMain', template: '<div />' },
}))
vi.mock('../views/asset-type-list.vue', () => ({
  default: { name: 'AssetTypeList', template: '<div />' },
}))
vi.mock('../views/asset-type/asset-type-create.vue', () => ({
  default: { name: 'AssetTypeCreate', template: '<div />' },
}))
vi.mock('../views/asset-type/asset-type-edit.vue', () => ({
  default: { name: 'AssetTypeEdit', template: '<div />' },
}))
vi.mock('../views/asset-type/custom-fields.vue', () => ({
  default: { name: 'CustomFields', template: '<div />' },
}))
vi.mock('../views/asset-type/sync-rule-create.vue', () => ({
  default: { name: 'SyncRuleCreate', template: '<div />' },
}))
vi.mock('../views/asset-type/sync-rule-edit.vue', () => ({
  default: { name: 'SyncRuleEdit', template: '<div />' },
}))
vi.mock('../views/asset-group-list.vue', () => ({
  default: { name: 'AssetGroupList', template: '<div />' },
}))
vi.mock('../views/software-category-list.vue', () => ({
  default: { name: 'SoftwareCategoryList', template: '<div />' },
}))
vi.mock('../views/software-type-list.vue', () => ({
  default: { name: 'SoftwareTypeList', template: '<div />' },
}))
vi.mock('../views/asset-software-rules.vue', () => ({
  default: { name: 'AssetSoftwareRules', template: '<div />' },
}))
vi.mock('../views/snmp-custom-properties-list.vue', () => ({
  default: { name: 'SnmpCustomPropertiesList', template: '<div />' },
}))
vi.mock('../views/ip-range-location.vue', () => ({
  default: { name: 'IpRangeLocation', template: '<div />' },
}))
vi.mock('../views/discovery.vue', () => ({ default: { name: 'Discovery', template: '<div />' } }))
vi.mock('../views/agent.vue', () => ({ default: { name: 'Agent', template: '<div />' } }))
vi.mock('../views/endpoint-management.vue', () => ({
  default: { name: 'EndpointManagement', template: '<div />' },
}))
vi.mock('../views/endpoint-scope-view.vue', () => ({
  default: { name: 'EndpointScopeView', template: '<div />' },
}))
vi.mock('../views/asset-relationship-types.vue', () => ({
  default: { name: 'AssetRelationshipTypes', template: '<div />' },
}))
vi.mock('../views/credentials-list.vue', () => ({
  default: { name: 'CredentialsList', template: '<div />' },
}))
vi.mock('../views/asset-movement/asset-movement-list.vue', () => ({
  default: { name: 'AssetMovementList', template: '<div />' },
}))
vi.mock('../views/asset-movement/asset-to-repair-create.vue', () => ({
  default: { name: 'AssetToRepairCreate', template: '<div />' },
}))
vi.mock('../views/asset-movement/asset-from-repair-create.vue', () => ({
  default: { name: 'AssetFromRepairCreate', template: '<div />' },
}))
vi.mock('../views/asset-movement/asset-transfer-create.vue', () => ({
  default: { name: 'AssetTransferCreate', template: '<div />' },
}))
vi.mock('../views/asset-movement/asset-to-repair-edit.vue', () => ({
  default: { name: 'AssetToRepairEdit', template: '<div />' },
}))
vi.mock('../views/asset-movement/asset-from-repair-edit.vue', () => ({
  default: { name: 'AssetFromRepairEdit', template: '<div />' },
}))
vi.mock('../views/asset-movement/asset-transfer-edit.vue', () => ({
  default: { name: 'AssetTransferEdit', template: '<div />' },
}))
vi.mock('../views/asset-movement/asset-movement-view.vue', () => ({
  default: { name: 'AssetMovementView', template: '<div />' },
}))
vi.mock('../views/manage-baseline/manage-baseline-list.vue', () => ({
  default: { name: 'ManageBaselineList', template: '<div />' },
}))
vi.mock('../views/manage-baseline/manage-baseline-create.vue', () => ({
  default: { name: 'ManageBaselineCreate', template: '<div />' },
}))
vi.mock('../views/manage-baseline/manage-baseline-edit.vue', () => ({
  default: { name: 'ManageBaselineEdit', template: '<div />' },
}))
vi.mock('../views/manage-baseline/manage-baseline-view.vue', () => ({
  default: { name: 'ManageBaselineView', template: '<div />' },
}))
vi.mock('../views/wake-on-lan/wake-on-lan-scheduler-list.vue', () => ({
  default: { name: 'WakeOnLanList', template: '<div />' },
}))
vi.mock('../views/wake-on-lan/wake-on-lan-scheduler-create.vue', () => ({
  default: { name: 'WakeOnLanCreate', template: '<div />' },
}))
vi.mock('../views/wake-on-lan/wake-on-lan-scheduler-edit.vue', () => ({
  default: { name: 'WakeOnLanEdit', template: '<div />' },
}))
vi.mock('../views/asset-configuration/asset-configuration.vue', () => ({
  default: { name: 'AssetConfiguration', template: '<div />' },
}))
vi.mock('../views/asset-configuration/create.vue', () => ({
  default: { name: 'AssetConfigCreate', template: '<div />' },
}))
vi.mock('../views/asset-configuration/list.vue', () => ({
  default: { name: 'AssetConfigList', template: '<div />' },
}))
vi.mock('../views/asset-configuration/detail.vue', () => ({
  default: { name: 'AssetConfigDetail', template: '<div />' },
}))
vi.mock('../views/asset-configuration/view.vue', () => ({
  default: { name: 'AssetConfigView', template: '<div />' },
}))
vi.mock('../views/asset-configuration/edit.vue', () => ({
  default: { name: 'AssetConfigEdit', template: '<div />' },
}))
vi.mock('../views/rdp-configuration-form.vue', () => ({
  default: { name: 'RdpConfigForm', template: '<div />' },
}))
vi.mock('../views/barcode-list.vue', () => ({
  default: { name: 'BarcodeList', template: '<div />' },
}))
vi.mock('../views/qrcode.vue', () => ({ default: { name: 'Qrcode', template: '<div />' } }))
vi.mock('../../patch-management/views/deployment-policy-configuration/list.vue', () => ({
  default: { name: 'DeploymentPolicyList', template: '<div />' },
}))
vi.mock('../views/geolocation/geolocation.vue', () => ({
  default: { name: 'Geolocation', template: '<div />' },
}))
vi.mock('../views/manufacturer-catalog-list.vue', () => ({
  default: { name: 'ManufacturerCatalogList', template: '<div />' },
}))
vi.mock('../views/product-type-list.vue', () => ({
  default: { name: 'ProductTypeList', template: '<div />' },
}))
vi.mock('../views/product-catalog-list-container.vue', () => ({
  default: { name: 'ProductCatalogListContainer', template: '<div />' },
}))
vi.mock('../views/vendor-catalog-list.vue', () => ({
  default: { name: 'VendorCatalogList', template: '<div />' },
}))
vi.mock('../views/warranty-sync-list.vue', () => ({
  default: { name: 'WarrantySyncList', template: '<div />' },
}))
vi.mock('../views/warranty-sync-create.vue', () => ({
  default: { name: 'WarrantySyncCreate', template: '<div />' },
}))
vi.mock('../views/warranty-sync-edit.vue', () => ({
  default: { name: 'WarrantySyncEdit', template: '<div />' },
}))
vi.mock('../views/eosl-sync-setting.vue', () => ({
  default: { name: 'EoslSyncSetting', template: '<div />' },
}))

vi.mock('@constants', () => ({
  default: { CMDB: 'cmdb', REQUEST: 'request' },
}))

import routes from '../asset-management-routes.js'

describe('asset-management routes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('exports an array', () => {
    expect(Array.isArray(routes)).toBe(true)
  })

  it('has at least 2 top-level route entries', () => {
    expect(routes.length).toBeGreaterThanOrEqual(2)
  })

  describe('parent route (index 0)', () => {
    const parent = routes[0]

    it('path starts with asset-management', () => {
      expect(parent.path).toMatch(/asset-management/)
    })

    it('has moduleName in meta', () => {
      expect(parent.meta.moduleName).toBe('asset-management')
    })

    it('has component (lazy-loaded)', () => {
      expect(typeof parent.component).toBe('function')
    })

    it('has children array', () => {
      expect(Array.isArray(parent.children)).toBe(true)
    })

    it('has many child routes', () => {
      expect(parent.children.length).toBeGreaterThan(10)
    })

    it('first child is a redirect (index 0)', () => {
      expect(parent.children[0].path).toBe('')
    })

    it('has redirect to assetType route', () => {
      const redirectChild = parent.children[0]
      expect(redirectChild.redirect).toBeDefined()
    })

    it('has asset-types child route', () => {
      const assetTypes = parent.children.find((c) => c.path === 'asset-types')
      expect(assetTypes).toBeDefined()
      expect(assetTypes.name).toContain('assettype')
    })

    it('has credentials child route', () => {
      const creds = parent.children.find((c) => c.path === 'credentials')
      expect(creds).toBeDefined()
      expect(creds.name).toContain('credentials')
    })

    // Improvement 42979 — Endpoint ID in Admin → Endpoint Scope links here.
    it('has an endpoint scope detail child route with an :id param', () => {
      const detail = parent.children.find((c) => c.path === 'endpoint-management/endpoint/:id')
      expect(detail).toBeDefined()
      expect(detail.name).toBe('admin.asset-management.endpoint-scope-view')
      expect(typeof detail.component).toBe('function')
    })

    it('has geolocation child route', () => {
      const geo = parent.children.find((c) => c.path === 'geolocation')
      expect(geo).toBeDefined()
    })

    it('has titleFn in meta for parent', () => {
      expect(typeof parent.meta.titleFn).toBe('function')
    })

    it('titleFn returns discovery_and_agents for discovery routes', () => {
      const fn = parent.meta.titleFn
      const translator = (k) => k
      const pluralTranslator = (k) => k
      const result = fn(
        { name: 'admin.asset-management.discovery', query: {} },
        translator,
        pluralTranslator
      )
      expect(result).toBe('discovery_and_agents')
    })

    it('titleFn returns supplier_management for manufacturer-catalog routes', () => {
      const fn = parent.meta.titleFn
      const translator = (k) => k
      const pluralTranslator = (k) => k
      const result = fn(
        { name: 'admin.asset-management.manufacturer-catalog', query: {} },
        translator,
        pluralTranslator
      )
      expect(result).toBe('supplier_management ')
    })

    it('titleFn returns asset_management for generic routes', () => {
      const fn = parent.meta.titleFn
      const translator = (k) => k
      const pluralTranslator = (k) => k
      const result = fn(
        { name: 'admin.asset-management.barcode', query: {} },
        translator,
        pluralTranslator
      )
      expect(result).toBe('asset_management')
    })
  })

  describe('second route: asset-movement view', () => {
    it('has asset-movement view route at index 1', () => {
      const movementView = routes[1]
      expect(movementView.path).toContain('asset-movement')
      expect(movementView.name).toContain('movement-view')
    })

    it('movement-view has moduleName in meta', () => {
      expect(routes[1].meta.moduleName).toBe('asset-management')
    })
  })

  // Exercise EVERY breadcrumbKey function and titleFn branch for full coverage
  describe('breadcrumbKey functions on every child route', () => {
    const t = (k) => `t:${k}`
    const pt = (k) => `pt:${k}`

    it('invokes breadcrumbKey on every parent-route child that defines one', () => {
      const parent = routes[0]
      const children = parent.children || []
      let invoked = 0
      for (const child of children) {
        const bk = child.meta && child.meta.breadcrumbKey
        if (typeof bk === 'function') {
          const res = bk({ name: child.name || 'x', query: {} }, t, pt)
          expect(typeof res).toBe('string')
          expect(res.length).toBeGreaterThan(0)
          invoked++
        }
      }
      expect(invoked).toBeGreaterThan(0)
    })

    it('invokes breadcrumbKey on every top-level (non-parent) route that defines one', () => {
      for (let i = 1; i < routes.length; i++) {
        const r = routes[i]
        const bk = r.meta && r.meta.breadcrumbKey
        if (typeof bk === 'function') {
          const res = bk({ name: r.name || 'x', query: {} }, t, pt)
          expect(typeof res).toBe('string')
        }
      }
    })
  })

  describe('titleFn branch coverage', () => {
    const fn = routes[0].meta.titleFn
    const t = (k) => k
    const pt = (k) => k

    it.each([
      ['admin.asset-management.discovery', 'discovery_and_agents'],
      ['admin.asset-management.agent', 'discovery_and_agents'],
      ['admin.asset-management.endpoint-management', 'discovery_and_agents'],
      ['admin.asset-management.endpoint-scope-view', 'discovery_and_agents'],
      ['admin.asset-management.snmp-custom-properties', 'discovery_and_agents'],
      ['admin.asset-management.ipRangeLocation', 'discovery_and_agents'],
      ['admin.asset-management.credentials', 'discovery_and_agents'],
      ['admin.asset-management.unique-identifier-settings', 'discovery_and_agents'],
    ])('routes matching discovery group: %s', (name, expected) => {
      expect(fn({ name, query: {} }, t, pt)).toBe(expected)
    })

    it.each([
      ['admin.asset-management.manufacturer-catalog', 'supplier_management '],
      ['admin.asset-management.product-type', 'supplier_management '],
      ['admin.asset-management.product-catalog', 'supplier_management '],
      ['admin.asset-management.vendor-catalog', 'supplier_management '],
      ['admin.asset-management.warranty-sync', 'supplier_management '],
      ['admin.asset-management.eosl-sync-setting', 'supplier_management '],
    ])('routes matching supplier group: %s', (name, expected) => {
      expect(fn({ name, query: {} }, t, pt)).toBe(expected)
    })

    it('returns cmdb when query.moduleName === CMDB constant', () => {
      // Constants.CMDB stub in this file is 'cmdb' (see top of test file mock)
      expect(
        fn({ name: 'admin.asset-management.something', query: { moduleName: 'cmdb' } }, t, pt)
      ).toBe('cmdb')
    })

    it('returns asset_management for everything else', () => {
      expect(fn({ name: 'admin.asset-management.barcode', query: {} }, t, pt)).toBe(
        'asset_management'
      )
    })
  })

  describe('route shape checks', () => {
    const parent = routes[0]
    const children = parent.children || []

    it('every child has a path string', () => {
      for (const c of children) expect(typeof c.path).toBe('string')
    })

    it('every named child has a name string', () => {
      const named = children.filter((c) => c.name)
      expect(named.length).toBeGreaterThan(5)
      for (const c of named) expect(typeof c.name).toBe('string')
    })

    it('every child with a component has a lazy-load function component', () => {
      const withComp = children.filter((c) => c.component)
      expect(withComp.length).toBeGreaterThan(10)
      for (const c of withComp) expect(typeof c.component).toBe('function')
    })

    it('route names are unique across the parent children', () => {
      const named = children.filter((c) => c.name).map((c) => c.name)
      expect(new Set(named).size).toBe(named.length)
    })

    it('invokes every lazy component loader (parent + children)', () => {
      // Synchronously invoke each loader. The arrow body `() => import('./x.vue')`
      // executes the body (which counts toward coverage) and returns a promise.
      // We don't await — letting the dynamic imports resolve in the background
      // would deadlock when a Vue file isn't mocked.
      let invoked = 0
      const swallow = (p) => {
        if (p && typeof p.then === 'function')
          p.then(
            () => {},
            () => {}
          )
      }
      if (typeof parent.component === 'function') {
        swallow(parent.component())
        invoked++
      }
      for (const c of children) {
        if (typeof c.component === 'function') {
          swallow(c.component())
          invoked++
        }
      }
      for (let i = 1; i < routes.length; i++) {
        const r = routes[i]
        if (typeof r.component === 'function') {
          swallow(r.component())
          invoked++
        }
      }
      expect(invoked).toBeGreaterThan(10)
    })
  })

  describe('titleFn extra branches', () => {
    const parent = routes[0]

    it('parent meta has expected basic flags', () => {
      expect(parent.meta.breadcrumbKey).toBe('asset-management')
      expect(parent.meta.nonLinked).toBe(true)
    })

    it('movement-view titleFn returns asset_movement', () => {
      const fn = routes[1].meta.titleFn
      const result = fn(
        { name: 'admin.x.movement-view', query: {} },
        (k) => k,
        (k) => k
      )
      expect(result).toBe('asset_movement')
    })

    it('asset-movement edit transfer titleFn invoked', () => {
      const child = parent.children.find(
        (c) => c.name && c.name.endsWith('.movement-assettransferedit')
      )
      expect(typeof child.meta.titleFn).toBe('function')
      const r = child.meta.titleFn(
        {},
        (k) => k,
        (k) => k
      )
      expect(typeof r).toBe('string')
    })

    it('software-category titleFn invoked', () => {
      const child = parent.children.find((c) => c.name && c.name.endsWith('.software-category'))
      expect(
        child.meta.titleFn(
          {},
          (k) => k,
          (k) => k
        )
      ).toBe('software_category')
    })

    it('software-type titleFn invoked', () => {
      const child = parent.children.find((c) => c.name && c.name.endsWith('.software-type'))
      expect(
        child.meta.titleFn(
          {},
          (k) => k,
          (k) => k
        )
      ).toBe('software_type')
    })

    it('asset-movement list titleFn invoked', () => {
      const child = parent.children.find((c) => c.name && c.name.endsWith('.asset-movement'))
      expect(
        child.meta.titleFn(
          {},
          (k) => k,
          (k) => k
        )
      ).toBe('asset_movement')
    })

    it('manage-baseline list titleFn invoked', () => {
      const child = parent.children.find((c) => c.name && c.name.endsWith('.manage-baseline'))
      expect(
        child.meta.titleFn(
          {},
          (k) => k,
          (k) => k
        )
      ).toBe('baseline')
    })

    it('wake-on-lan titleFn invoked', () => {
      const child = parent.children.find((c) => c.name && c.name.endsWith('.wake-on-lan'))
      expect(
        child.meta.titleFn(
          {},
          (k) => k,
          (k) => k
        )
      ).toBe('wake_on_lan')
    })

    it('snmp-custom-properties titleFn invoked', () => {
      const child = parent.children.find(
        (c) => c.name && c.name.endsWith('.snmp-custom-properties')
      )
      expect(
        child.meta.titleFn(
          {},
          (k) => k,
          (k) => k
        )
      ).toBe('snmp_custom_properties')
    })

    it('deployment-policy titleFn invoked', () => {
      const child = parent.children.find((c) => c.name && c.name.endsWith('.deployment-policy'))
      expect(
        child.meta.titleFn(
          {},
          (k) => k,
          (k) => k
        )
      ).toBe('deployment_policy')
    })

    it('warranty-sync breadcrumbKey functions all run', () => {
      const ws = parent.children.find((c) => c.name && c.name.endsWith('.warranty-sync'))
      const wsc = parent.children.find((c) => c.name && c.name.endsWith('.warranty-sync-create'))
      const wse = parent.children.find((c) => c.name && c.name.endsWith('.warranty-sync-edit'))
      const eosl = parent.children.find((c) => c.name && c.name.endsWith('.eosl-sync-setting'))
      expect(ws.meta.breadcrumbKey({}, (k) => k)).toBe('warranty_sync')
      expect(wsc.meta.breadcrumbKey({}, (k) => k)).toBe('create warranty_sync')
      expect(wse.meta.breadcrumbKey({}, (k) => k)).toBe('edit warranty_sync')
      expect(eosl.meta.breadcrumbKey({}, (k) => k)).toBe('eosl_sync_setting')
    })

    it('vendor-catalog breadcrumbKey invoked', () => {
      const vc = parent.children.find((c) => c.name && c.name.endsWith('.vendor-catalog'))
      expect(
        vc.meta.breadcrumbKey(
          {},
          (k) => k,
          (k) => k
        )
      ).toBe('vendor catalog')
    })
  })
})

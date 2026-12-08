import { describe, it, expect, vi } from 'vitest'

// Stub lazy-loaded views so dynamic imports resolve synchronously
// (otherwise they race with environment teardown -> EnvironmentTeardownError)
vi.mock('../../views/main.vue', () => ({ default: { name: 'AssetMgmtMain', template: '<div />' } }))
vi.mock('../../views/asset-type-list.vue', () => ({ default: { name: 'AssetTypeList', template: '<div />' } }))
vi.mock('../../views/asset-type/asset-type-create.vue', () => ({ default: { name: 'AssetTypeCreate', template: '<div />' } }))
vi.mock('../../views/asset-type/asset-type-edit.vue', () => ({ default: { name: 'AssetTypeEdit', template: '<div />' } }))
vi.mock('../../views/asset-type/custom-fields.vue', () => ({ default: { name: 'CustomFields', template: '<div />' } }))
vi.mock('../../views/asset-type/sync-rule-create.vue', () => ({ default: { name: 'SyncRuleCreate', template: '<div />' } }))
vi.mock('../../views/asset-type/sync-rule-edit.vue', () => ({ default: { name: 'SyncRuleEdit', template: '<div />' } }))
vi.mock('../../views/asset-group-list.vue', () => ({ default: { name: 'AssetGroupList', template: '<div />' } }))
vi.mock('../../views/software-category-list.vue', () => ({ default: { name: 'SoftwareCategoryList', template: '<div />' } }))
vi.mock('../../views/software-type-list.vue', () => ({ default: { name: 'SoftwareTypeList', template: '<div />' } }))
vi.mock('../../views/asset-software-rules.vue', () => ({ default: { name: 'AssetSoftwareRules', template: '<div />' } }))
vi.mock('../../views/snmp-custom-properties-list.vue', () => ({ default: { name: 'SnmpCustomPropertiesList', template: '<div />' } }))
vi.mock('../../views/ip-range-location.vue', () => ({ default: { name: 'IpRangeLocation', template: '<div />' } }))
vi.mock('../../views/discovery.vue', () => ({ default: { name: 'Discovery', template: '<div />' } }))
vi.mock('../../views/agent.vue', () => ({ default: { name: 'Agent', template: '<div />' } }))
vi.mock('../../views/endpoint-management.vue', () => ({ default: { name: 'EndpointManagement', template: '<div />' } }))
vi.mock('../../views/asset-relationship-types.vue', () => ({ default: { name: 'AssetRelationshipTypes', template: '<div />' } }))
vi.mock('../../views/credentials-list.vue', () => ({ default: { name: 'CredentialsList', template: '<div />' } }))
vi.mock('../../views/asset-movement/asset-movement-list.vue', () => ({ default: { name: 'AssetMovementList', template: '<div />' } }))
vi.mock('../../views/asset-movement/asset-to-repair-create.vue', () => ({ default: { name: 'AssetToRepairCreate', template: '<div />' } }))
vi.mock('../../views/asset-movement/asset-from-repair-create.vue', () => ({ default: { name: 'AssetFromRepairCreate', template: '<div />' } }))
vi.mock('../../views/asset-movement/asset-transfer-create.vue', () => ({ default: { name: 'AssetTransferCreate', template: '<div />' } }))
vi.mock('../../views/asset-movement/asset-to-repair-edit.vue', () => ({ default: { name: 'AssetToRepairEdit', template: '<div />' } }))
vi.mock('../../views/asset-movement/asset-from-repair-edit.vue', () => ({ default: { name: 'AssetFromRepairEdit', template: '<div />' } }))
vi.mock('../../views/asset-movement/asset-transfer-edit.vue', () => ({ default: { name: 'AssetTransferEdit', template: '<div />' } }))
vi.mock('../../views/manage-baseline/manage-baseline-list.vue', () => ({ default: { name: 'ManageBaselineList', template: '<div />' } }))
vi.mock('../../views/manage-baseline/manage-baseline-create.vue', () => ({ default: { name: 'ManageBaselineCreate', template: '<div />' } }))
vi.mock('../../views/manage-baseline/manage-baseline-edit.vue', () => ({ default: { name: 'ManageBaselineEdit', template: '<div />' } }))
vi.mock('../../views/manage-baseline/manage-baseline-view.vue', () => ({ default: { name: 'ManageBaselineView', template: '<div />' } }))
vi.mock('../../views/wake-on-lan/wake-on-lan-scheduler-list.vue', () => ({ default: { name: 'WakeOnLanSchedulerList', template: '<div />' } }))
vi.mock('../../views/wake-on-lan/wake-on-lan-scheduler-create.vue', () => ({ default: { name: 'WakeOnLanSchedulerCreate', template: '<div />' } }))
vi.mock('../../views/wake-on-lan/wake-on-lan-scheduler-edit.vue', () => ({ default: { name: 'WakeOnLanSchedulerEdit', template: '<div />' } }))
vi.mock('../../views/asset-configuration/asset-configuration.vue', () => ({ default: { name: 'AssetConfiguration', template: '<div />' } }))
vi.mock('../../views/asset-configuration/create.vue', () => ({ default: { name: 'AssetConfigCreate', template: '<div />' } }))
vi.mock('../../views/asset-configuration/list.vue', () => ({ default: { name: 'AssetConfigList', template: '<div />' } }))
vi.mock('../../views/asset-configuration/detail.vue', () => ({ default: { name: 'AssetConfigDetail', template: '<div />' } }))
vi.mock('../../views/asset-configuration/view.vue', () => ({ default: { name: 'AssetConfigView', template: '<div />' } }))
vi.mock('../../views/asset-configuration/edit.vue', () => ({ default: { name: 'AssetConfigEdit', template: '<div />' } }))
vi.mock('../../views/rdp-configuration-form.vue', () => ({ default: { name: 'RdpConfigurationForm', template: '<div />' } }))
vi.mock('../../views/barcode-list.vue', () => ({ default: { name: 'BarcodeList', template: '<div />' } }))
vi.mock('../../views/qrcode.vue', () => ({ default: { name: 'Qrcode', template: '<div />' } }))
vi.mock('../../../patch-management/views/deployment-policy-configuration/list.vue', () => ({ default: { name: 'DeploymentPolicyList', template: '<div />' } }))
vi.mock('../../views/geolocation/geolocation.vue', () => ({ default: { name: 'Geolocation', template: '<div />' } }))
vi.mock('../../views/manufacturer-catalog-list.vue', () => ({ default: { name: 'ManufacturerCatalogList', template: '<div />' } }))
vi.mock('../../views/product-type-list.vue', () => ({ default: { name: 'ProductTypeList', template: '<div />' } }))
vi.mock('../../views/product-catalog-list-container.vue', () => ({ default: { name: 'ProductCatalogListContainer', template: '<div />' } }))
vi.mock('../../views/vendor-catalog-list.vue', () => ({ default: { name: 'VendorCatalogList', template: '<div />' } }))
vi.mock('../../views/warranty-sync-list.vue', () => ({ default: { name: 'WarrantySyncList', template: '<div />' } }))
vi.mock('../../views/warranty-sync-create.vue', () => ({ default: { name: 'WarrantySyncCreate', template: '<div />' } }))
vi.mock('../../views/warranty-sync-edit.vue', () => ({ default: { name: 'WarrantySyncEdit', template: '<div />' } }))
vi.mock('../../views/eosl-sync-setting.vue', () => ({ default: { name: 'EoslSyncSetting', template: '<div />' } }))
vi.mock('../../views/asset-movement/asset-movement-view.vue', () => ({ default: { name: 'AssetMovementView', template: '<div />' } }))

vi.mock('@constants', () => ({
  default: { CMDB: 'cmdb' },
}))

import routes from '../../asset-management-routes'

describe('asset-management routes', () => {
  const parentRoute = routes[0]

  it('exports an array', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  it('parent route has correct path prefix', () => {
    expect(parentRoute.path).toBe('asset-management')
  })

  it('parent route has lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('parent route has moduleName in meta', () => {
    expect(parentRoute.meta.moduleName).toBe('asset-management')
  })

  it('parent route has breadcrumbKey in meta', () => {
    expect(parentRoute.meta.breadcrumbKey).toBe('asset-management')
  })

  it('parent route has children', () => {
    expect(Array.isArray(parentRoute.children)).toBe(true)
    expect(parentRoute.children.length).toBeGreaterThan(0)
  })

  describe('titleFn', () => {
    const t = (key) => key
    const tc = (key) => key
    const { titleFn } = parentRoute.meta

    it('returns discovery_and_agents for discovery routes', () => {
      expect(titleFn({ name: 'admin.asset-management.discovery', query: {} }, t, tc)).toBe(
        'discovery_and_agents'
      )
    })

    it('returns discovery_and_agents for agent routes', () => {
      expect(titleFn({ name: 'admin.asset-management.agent', query: {} }, t, tc)).toBe(
        'discovery_and_agents'
      )
    })

    it('returns discovery_and_agents for endpoint-management routes', () => {
      expect(titleFn({ name: 'admin.asset-management.endpoint-management', query: {} }, t, tc)).toBe(
        'discovery_and_agents'
      )
    })

    it('returns discovery_and_agents for credentials routes', () => {
      expect(titleFn({ name: 'admin.asset-management.credentials', query: {} }, t, tc)).toBe(
        'discovery_and_agents'
      )
    })

    it('returns supplier_management for manufacturer-catalog routes', () => {
      expect(
        titleFn({ name: 'admin.asset-management.manufacturer-catalog', query: {} }, t, tc)
      ).toContain('supplier_management')
    })

    it('returns supplier_management for warranty-sync routes', () => {
      expect(
        titleFn({ name: 'admin.asset-management.warranty-sync', query: {} }, t, tc)
      ).toContain('supplier_management')
    })

    it('returns cmdb when query.moduleName is CMDB', () => {
      expect(titleFn({ name: 'admin.asset-management.assetType', query: { moduleName: 'cmdb' } }, t, tc)).toBe('cmdb')
    })

    it('returns asset_management as default', () => {
      expect(titleFn({ name: 'admin.asset-management.assetType', query: {} }, t, tc)).toBe(
        'asset_management'
      )
    })
  })

  describe('child routes', () => {
    const findRoute = (name) =>
      parentRoute.children.find((r) => r.name && r.name.includes(name))

    it('has asset-types list route', () => {
      const route = findRoute('assettype')
      expect(route).toBeDefined()
      expect(route.path).toBe('asset-types')
    })

    it('has ci-types list route', () => {
      const route = findRoute('citype')
      expect(route).toBeDefined()
      expect(route.path).toBe('ci-types')
    })

    it('has asset-movement list route', () => {
      const route = findRoute('asset-movement')
      expect(route).toBeDefined()
    })

    it('all child routes with components use lazy loading', () => {
      parentRoute.children.forEach((child) => {
        if (child.component !== undefined) {
          expect(typeof child.component).toBe('function')
        }
      })
    })
  })
})

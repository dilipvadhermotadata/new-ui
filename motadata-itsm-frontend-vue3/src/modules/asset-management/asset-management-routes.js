import Constants from '@constants'
import configs from './config'

const routePrefix = configs.routePrefix
const moduleName = configs.name
const routeNamePrefix = configs.routeNamePrefix

export default [
  {
    path: `${routePrefix}`,
    component: () => import('./views/main.vue'),
    redirect: { name: `${routeNamePrefix}.assetType` },
    meta: {
      moduleName,
      breadcrumbKey: moduleName,
      nonLinked: true,
      titleFn(route, translator, pluralTranslator) {
        if (
          route.name.indexOf('.discovery') >= 0 ||
          route.name.indexOf('.agent') >= 0 ||
          route.name.indexOf('.endpoint-management') >= 0 ||
          route.name.indexOf('.endpoint-scope-view') >= 0 ||
          route.name.indexOf('.snmp-custom-properties') >= 0 ||
          route.name.indexOf('.ipRangeLocation') >= 0 ||
          route.name.indexOf('.asset-relationship-types') >= 0 ||
          route.name.indexOf('.unique-identifier-settings') >= 0 ||
          route.name.indexOf('.credentials') >= 0
        ) {
          return `${translator('discovery_and_agents')}`
        }
        if (
          route.name.indexOf('.manufacturer-catalog') >= 0 ||
          route.name.indexOf('.product-type') >= 0 ||
          route.name.indexOf('.product-catalog') >= 0 ||
          route.name.indexOf('.vendor-catalog') >= 0 ||
          route.name.indexOf('.asset-relationship-types') >= 0 ||
          route.name.indexOf('.warranty-sync') >= 0 ||
          route.name.indexOf('.eosl-sync-setting') >= 0
        ) {
          return `${translator('supplier_management')} `
        }
        if (route.query.moduleName === Constants.CMDB) {
          return `${translator('cmdb')}`
        }
        return `${translator('asset_management')}`
      },
    },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        redirect: { name: `${routeNamePrefix}.assetType` },
      },
      // === Asset Types / CI Types ===
      {
        path: 'asset-types',
        name: `${routeNamePrefix}.assettype`,
        component: () => import('./views/asset-type-list.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${pluralTranslator('asset_type')}`
          },
        },
      },
      {
        path: 'ci-types',
        name: `${routeNamePrefix}.citype`,
        component: () => import('./views/asset-type-list.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${pluralTranslator('ci_type')}`
          },
        },
      },
      {
        path: 'asset-types/create',
        name: `${routeNamePrefix}.create-asset-type`,
        component: () => import('./views/asset-type/asset-type-create.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${pluralTranslator('asset_type')}`
          },
        },
      },
      {
        path: 'asset-types/edit/:id',
        name: `${routeNamePrefix}.edit-asset-type`,
        component: () => import('./views/asset-type/asset-type-edit.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${pluralTranslator('asset_type')}`
          },
        },
      },
      {
        path: 'asset-types/custom-fileds',
        name: `${routeNamePrefix}.custom-fileds`,
        component: () => import('./views/asset-type/custom-fields.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${translator('asset_custom_fields')}`
          },
        },
      },
      {
        path: 'asset-types/create-sync-rule',
        name: `${routeNamePrefix}.create-sync-rule`,
        component: () => import('./views/asset-type/sync-rule-create.vue'),
        meta: {},
      },
      {
        path: 'asset-types/edit-sync-rule/:id',
        name: `${routeNamePrefix}.edit-sync-rule`,
        component: () => import('./views/asset-type/sync-rule-edit.vue'),
        meta: {},
      },
      // === Groups ===
      {
        path: 'asset-group',
        name: `${routeNamePrefix}.asset-group`,
        component: () => import('./views/asset-group-list.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${translator('asset_group')}`
          },
        },
      },
      {
        path: 'ci-group',
        name: `${routeNamePrefix}.ci-group`,
        component: () => import('./views/asset-group-list.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${pluralTranslator('ci_group')}`
          },
        },
      },
      // === Software ===
      {
        path: 'software-category',
        name: `${routeNamePrefix}.software-category`,
        component: () => import('./views/software-category-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('software_category')}`
          },
        },
      },
      {
        path: 'software-type',
        name: `${routeNamePrefix}.software-type`,
        component: () => import('./views/software-type-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('software_type')}`
          },
        },
      },
      {
        path: 'software-rules',
        name: `${routeNamePrefix}.software-rules`,
        component: () => import('./views/asset-software-rules.vue'),
        meta: {
          breadcrumbKey: 'software_rule',
        },
      },
      // === Discovery & Agents ===
      {
        path: 'snmp-custom-properties',
        name: `${routeNamePrefix}.snmp-custom-properties`,
        component: () => import('./views/snmp-custom-properties-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('snmp_custom_properties', 2)}`
          },
        },
      },
      {
        path: 'ip-range-location',
        name: `${routeNamePrefix}.ipRangeLocation`,
        component: () => import('./views/ip-range-location.vue'),
        meta: { breadcrumbKey: 'ip_range_location' },
      },
      {
        path: 'discovery',
        name: `${routeNamePrefix}.discovery`,
        component: () => import('./views/discovery.vue'),
        meta: {
          breadcrumbKey: 'discovery',
        },
      },
      {
        path: 'agent',
        name: `${routeNamePrefix}.agent`,
        component: () => import('./views/agent.vue'),
        meta: {
          breadcrumbKey: 'agent',
        },
      },
      {
        path: 'endpoint-management',
        name: `${routeNamePrefix}.endpoint-management`,
        component: () => import('./views/endpoint-management.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${pluralTranslator('endpoint_management')}`
          },
        },
      },
      {
        path: 'endpoint-management/endpoint/:id',
        name: `${routeNamePrefix}.endpoint-scope-view`,
        component: () => import('./views/endpoint-scope-view.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${pluralTranslator('endpoint_scopes')}`
          },
        },
      },
      {
        path: 'asset-relationship-types',
        name: `${routeNamePrefix}.asset-relationship-types`,
        component: () => import('./views/asset-relationship-types.vue'),
        meta: {
          breadcrumbKey: 'relationship_type',
        },
      },
      {
        path: 'unique-identifier-settings',
        name: `${routeNamePrefix}.unique-identifier-settings`,
        component: () => import('./views/unique-identifier-settings.vue'),
        meta: {
          breadcrumbKey: 'unique_identifier_settings',
        },
      },
      {
        path: 'credentials',
        name: `${routeNamePrefix}.credentials`,
        component: () => import('./views/credentials-list.vue'),
        meta: {
          breadcrumbKey: 'credentials',
        },
      },
      // === Asset Movement ===
      {
        path: 'asset-movement',
        name: `${routeNamePrefix}.asset-movement`,
        component: () => import('./views/asset-movement/asset-movement-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('asset_movement', 2)}`
          },
        },
      },
      {
        path: 'asset-movement/assettorepair',
        name: `${routeNamePrefix}.movement-assettorepair`,
        component: () => import('./views/asset-movement/asset-to-repair-create.vue'),
        meta: {},
      },
      {
        path: 'asset-movement/assetfromrepair',
        name: `${routeNamePrefix}.movement-assetfromrepair`,
        component: () => import('./views/asset-movement/asset-from-repair-create.vue'),
        meta: {},
      },
      {
        path: 'asset-movement/assettransfer',
        name: `${routeNamePrefix}.movement-assettransfer`,
        component: () => import('./views/asset-movement/asset-transfer-create.vue'),
        meta: {},
      },
      {
        path: 'asset-movement/assettorepair/edit/:id',
        name: `${routeNamePrefix}.movement-sendtorepairedit`,
        component: () => import('./views/asset-movement/asset-to-repair-edit.vue'),
        meta: {},
      },
      {
        path: 'asset-movement/returnfromrepair/edit/:id',
        name: `${routeNamePrefix}.movement-returnfromrepairedit`,
        component: () => import('./views/asset-movement/asset-from-repair-edit.vue'),
        meta: {},
      },
      {
        path: 'asset-movement/assettransfer/edit/:id',
        name: `${routeNamePrefix}.movement-assettransferedit`,
        component: () => import('./views/asset-movement/asset-transfer-edit.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('snmp_custom_properties', 2)}`
          },
        },
      },
      // === Manage Baseline ===
      {
        path: 'manage-baseline',
        name: `${routeNamePrefix}.manage-baseline`,
        component: () => import('./views/manage-baseline/manage-baseline-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('baseline', 2)}`
          },
        },
      },
      {
        path: 'manage-baseline/create',
        name: `${routeNamePrefix}.baseline-create`,
        component: () => import('./views/manage-baseline/manage-baseline-create.vue'),
        meta: {},
      },
      {
        path: 'manage-baseline/edit/:id',
        name: `${routeNamePrefix}.baseline-edit`,
        component: () => import('./views/manage-baseline/manage-baseline-edit.vue'),
        meta: {},
      },
      {
        path: 'manage-baseline/:id',
        name: `${routeNamePrefix}.baseline-view`,
        component: () => import('./views/manage-baseline/manage-baseline-view.vue'),
        meta: {},
      },
      // === Wake On LAN ===
      {
        path: 'wake-on-lan',
        name: `${routeNamePrefix}.wake-on-lan`,
        component: () => import('./views/wake-on-lan/wake-on-lan-scheduler-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('wake_on_lan')}`
          },
        },
      },
      {
        path: 'wake-on-lan-scheduler/create',
        name: `${routeNamePrefix}.wol-scheduler-create`,
        component: () => import('./views/wake-on-lan/wake-on-lan-scheduler-create.vue'),
        meta: {},
      },
      {
        path: 'wake-on-lan-scheduler/edit/:id',
        name: `${routeNamePrefix}.wol-scheduler-edit`,
        component: () => import('./views/wake-on-lan/wake-on-lan-scheduler-edit.vue'),
        meta: {},
      },
      // === Asset Configuration ===
      {
        path: 'asset-configuration',
        name: `${routeNamePrefix}.asset-configuration`,
        component: () => import('./views/asset-configuration/asset-configuration.vue'),
        meta: {
          breadcrumbKey: 'asset_configuration',
        },
      },
      {
        path: 'create-asset-configuration',
        name: `${routeNamePrefix}.create-asset-configuration`,
        component: () => import('./views/asset-configuration/create.vue'),
        meta: {},
      },
      {
        path: 'asset-configuration-list',
        name: `${routeNamePrefix}.asset-configuration-list`,
        component: () => import('./views/asset-configuration/list.vue'),
        meta: {},
      },
      {
        path: 'asset-configuration-detail',
        name: `${routeNamePrefix}.asset-configuration-detail`,
        component: () => import('./views/asset-configuration/detail.vue'),
        meta: {},
      },
      {
        path: 'asset-configuration/:id',
        name: `${routeNamePrefix}.asset-configuration-view`,
        component: () => import('./views/asset-configuration/view.vue'),
        meta: {},
      },
      {
        path: 'edit-asset-configuration/:id',
        name: `${routeNamePrefix}.edit-asset-configuration`,
        component: () => import('./views/asset-configuration/edit.vue'),
        meta: {},
      },
      // === Other ===
      {
        path: 'rdp-configuration',
        name: `${routeNamePrefix}.rdp-configuration`,
        component: () => import('./views/rdp-configuration-form.vue'),
        meta: {
          breadcrumbKey: 'rdp_configuration',
        },
      },
      {
        path: 'barcode',
        name: `${routeNamePrefix}.barcode`,
        component: () => import('./views/barcode-list.vue'),
        meta: {
          breadcrumbKey: 'barcode',
        },
      },
      {
        path: 'qrcode',
        name: `${routeNamePrefix}.qrcode`,
        component: () => import('./views/qrcode.vue'),
        meta: {
          breadcrumbKey: 'qrcode',
        },
      },
      {
        path: 'deployment-policy',
        name: `${routeNamePrefix}.deployment-policy`,
        component: () =>
          import('../patch-management/views/deployment-policy-configuration/list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('deployment_policy')}`
          },
        },
      },
      {
        path: 'geolocation',
        name: `${routeNamePrefix}.geolocation`,
        component: () => import('./views/geolocation/geolocation.vue'),
        meta: {
          breadcrumbKey: 'geolocation',
        },
      },
      // === Supplier Management ===
      {
        path: 'manufacturer-catalog',
        name: `${routeNamePrefix}.manufacturer-catalog`,
        component: () => import('./views/manufacturer-catalog-list.vue'),
        meta: {
          breadcrumbKey: 'manufacturer_catalog',
        },
      },
      {
        path: 'product-type',
        name: `${routeNamePrefix}.product-type`,
        component: () => import('./views/product-type-list.vue'),
        meta: {
          breadcrumbKey: 'product_type',
        },
      },
      {
        path: 'product-catalog',
        name: `${routeNamePrefix}.product-catalog`,
        component: () => import('./views/product-catalog-list-container.vue'),
        meta: {
          breadcrumbKey: 'product_catalog',
        },
      },
      {
        path: 'vendor-catalog',
        name: `${routeNamePrefix}.vendor-catalog`,
        component: () => import('./views/vendor-catalog-list.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${pluralTranslator('vendor')} ${pluralTranslator('catalog')}`
          },
        },
      },
      {
        path: 'warranty-sync',
        name: `${routeNamePrefix}.warranty-sync`,
        component: () => import('./views/warranty-sync-list.vue'),
        meta: {
          breadcrumbKey(route, translator) {
            return `${translator('warranty_sync')}`
          },
        },
      },
      {
        path: 'warranty-sync/create',
        name: `${routeNamePrefix}.warranty-sync-create`,
        component: () => import('./views/warranty-sync-create.vue'),
        meta: {
          breadcrumbKey(route, translator) {
            return `${translator('create')} ${translator('warranty_sync')}`
          },
        },
      },
      {
        path: 'warranty-sync/edit/:id',
        name: `${routeNamePrefix}.warranty-sync-edit`,
        component: () => import('./views/warranty-sync-edit.vue'),
        meta: {
          breadcrumbKey(route, translator) {
            return `${translator('edit')} ${translator('warranty_sync')}`
          },
        },
      },
      {
        path: 'eosl-sync-setting',
        name: `${routeNamePrefix}.eosl-sync-setting`,
        component: () => import('./views/eosl-sync-setting.vue'),
        meta: {
          breadcrumbKey(route, translator) {
            return `${translator('eosl_sync_setting')}`
          },
        },
      },
    ],
  },
  {
    path: `${routePrefix}/asset-movement/:id`,
    name: `${routeNamePrefix}.movement-view`,
    component: () => import('./views/asset-movement/asset-movement-view.vue'),
    meta: {
      moduleName,
      titleFn(_, translator, pluralTranslator) {
        return `${pluralTranslator('asset_movement', 2)}`
      },
    },
  },
]

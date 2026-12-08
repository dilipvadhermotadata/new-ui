import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'supplier_management',
  title: __rootT('supplier_management_title'),
  description: __rootT('supplier_management_description'),
  icon: 'handshake',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'manage_product_catalog',
    title: __rootT('manage_product_catalog_title'),
    shortDescription: __rootT('manage_product_catalog_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_manufacturer_catalog_description'),
        level: 'basic_level',
        duration: { minutes: 3 },
        route: `${routePrefix}/asset-management/manufacturer-catalog`,
        documentationLink: `${BASE_DOC_URL}/admin-section/supplier-management/manufacturer-catalog`,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('define_product_types_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/asset-management/product-type`,
        documentationLink: `${BASE_DOC_URL}/admin-section/supplier-management/product-types`,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('set_up_product_catalog_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/asset-management/product-catalog`,
        documentationLink: `${BASE_DOC_URL}/admin-section/supplier-management/product-catalog`,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('configure_product_custom_fields_description'),
        level: 'basic_level',
        duration: { minutes: 3 },
        route: `${routePrefix}/form/product`,
        documentationLink: `${BASE_DOC_URL}/admin-section/supplier-management/product-custom-fields`,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
    ],
  },
  {
    key: generateId(),
    id: 'manage_vendor_information',
    title: __rootT('manage_vendor_information_title'),
    shortDescription: __rootT('manage_vendor_information_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('set_up_vendor_catalog_description'),
        level: 'basic_level',
        duration: { minutes: 3 },
        route: `${routePrefix}/asset-management/vendor-catalog`,
        documentationLink: `${BASE_DOC_URL}/admin-section/supplier-management/vendor-catalog`,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('configure_vendor_custom_fields_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/form/vendor`,
        documentationLink: `${BASE_DOC_URL}/admin-section/supplier-management/vendor-custom-fields`,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
    ],
  },
  {
    key: generateId(),
    id: 'enable_warranty_sync',
    title: __rootT('enable_warranty_sync_title'),
    shortDescription: __rootT('enable_warranty_sync_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('set_up_warranty_sync_description'),
        level: 'intermediate_level',
        duration: { minutes: 8 },
        route: `${routePrefix}/asset-management/warranty-sync`,
        documentationLink: `${BASE_DOC_URL}/admin-section/supplier-management/warranty-sync`,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('eosl_sync_settings_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/asset-management/eosl-sync-setting`,
        documentationLink: `${BASE_DOC_URL}/admin-section/supplier-management/eosl-sync-setting`,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
    ],
  },
]

import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'asset_management',
  title: __rootT('asset_management_title'),
  description: __rootT('asset_management_description'),
  icon: 'laptop',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'define_asset_structure',
    title: __rootT('define_asset_structure_title'),
    shortDescription: __rootT('define_asset_structure_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('set_up_asset_types_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/asset-management/asset-types?moduleName=asset&type=assettype`,
        documentationLink: `${BASE_DOC_URL}/admin-section/asset-management/asset-types`,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('configure_asset_status_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/status/?type=asset`,
        documentationLink: `${BASE_DOC_URL}/admin-section/asset-management/asset-status`,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('define_asset_categories_description'),
        level: 'basic_level',
        duration: { minutes: 3 },
        route: `${routePrefix}/category/?type=asset`,
        documentationLink: `${BASE_DOC_URL}/admin-section/asset-management/asset-category`,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
    ],
  },
  {
    key: generateId(),
    id: 'organize_group_assets',
    title: __rootT('organize_group_assets_title'),
    shortDescription: __rootT('organize_group_assets_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('create_asset_groups_description'),
        level: 'intermediate_level',
        duration: { minutes: 8 },
        route: `${routePrefix}/asset-management/asset-group?moduleName=asset`,
        documentationLink: `${BASE_DOC_URL}/admin-section/asset-management/asset-groups`,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('enable_geolocation_tracking_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/asset-management/geolocation`,
        documentationLink: `${BASE_DOC_URL}/admin-section/asset-management/geolocation/geolocation-overview`,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
    ],
  },
  {
    key: generateId(),
    id: 'configure_asset_rules',
    title: __rootT('configure_asset_rules_title'),
    shortDescription: __rootT('configure_asset_rules_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('set_up_asset_custom_rules_description'),
        level: 'intermediate_level',
        duration: { minutes: 9 },
        route: `${routePrefix}/custom-rules/?type=asset`,
        documentationLink: `${BASE_DOC_URL}/admin-section/asset-management/asset-custom-rules`,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('configure_asset_form_rules_description'),
        level: 'advanced_level',
        duration: { minutes: 8 },
        route: `${routePrefix}/form-rules/asset`,
        documentationLink: `${BASE_DOC_URL}/admin-section/asset-management/asset-form-rule`,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
    ],
  },
  {
    key: generateId(),
    id: 'manage_software_inventory',
    title: __rootT('manage_software_inventory_title'),
    shortDescription: __rootT('manage_software_inventory_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('set_up_software_categories_description'),
        level: 'basic_level',
        duration: { minutes: 4 },
        route: `${routePrefix}/asset-management/software-category`,
        documentationLink: `${BASE_DOC_URL}/admin-section/asset-management/software-categories`,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('define_software_types_description'),
        level: 'basic_level',
        duration: { minutes: 4 },
        route: `${routePrefix}/asset-management/software-type`,
        documentationLink: `${BASE_DOC_URL}/admin-section/asset-management/software-types`,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('apply_software_rules_description'),
        level: 'advanced_level',
        duration: { minutes: 10 },
        route: `${routePrefix}/asset-management/software-rules`,
        documentationLink: `${BASE_DOC_URL}/admin-section/asset-management/software-rules`,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('configure_license_custom_fields_description'),
        level: 'intermediate_level',
        duration: { minutes: 6 },
        route: `${routePrefix}/form/software_license`,
        documentationLink: `${BASE_DOC_URL}/admin-section/asset-management/software-license-custom-fields`,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
    ],
  },
  {
    key: generateId(),
    id: 'track_asset_lifecycle',
    title: __rootT('track_asset_lifecycle_title'),
    shortDescription: __rootT('track_asset_lifecycle_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('set_up_asset_movement_description'),
        level: 'intermediate_level',
        duration: { minutes: 8 },
        route: `${routePrefix}/asset-management/asset-movement`,
        documentationLink: `${BASE_DOC_URL}/admin-section/asset-management/asset-movement/overview`,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
    ],
  },
]

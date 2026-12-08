import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'
const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'patch_management',
  title: __rootT('patch_management_title'),
  description: __rootT('patch_management_description'),
  icon: 'shield-alt',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'configure_patch_scope',
    title: __rootT('configure_patch_scope_title'),
    shortDescription: __rootT('configure_scope_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_remote_offices_description'),
        route: `${routePrefix}/patch-management/deployment-management?tab=remote_office`,
        documentationLink: `${BASE_DOC_URL}/admin-section/patch-management/deployment-management/remote-offices`,
        level: 'intermediate_level',
        duration: { minutes: 7 },
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.PATCH) >= 0,
      },
    ],
  },
  {
    key: generateId(),
    id: 'set_patch_policies',
    title: __rootT('set_patch_policies_title'),
    shortDescription: __rootT('set_patch_policies_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_patch_settings_description'),
        route: `${routePrefix}/patch-management/patch-settings`,
        documentationLink: `${BASE_DOC_URL}/admin-section/patch-management/patch-administration/`,
        level: 'intermediate_level',
        duration: { minutes: 8 },
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.PATCH) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('set_up_deployment_policies_description'),
        route: `${routePrefix}/patch-management/deployment-management?tab=deployment_policy`,
        documentationLink: `${BASE_DOC_URL}/admin-section/patch-management/deployment-management/deployment-policies`,
        level: 'intermediate_level',
        duration: { minutes: 7 },
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.PATCH) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('manage_computer_groups_description'),
        route: `${routePrefix}/patch-management/deployment-management?tab=computer_groups`,
        documentationLink: `${BASE_DOC_URL}/admin-section/patch-management/deployment-management/end-points-and-groups`,
        level: 'intermediate_level',
        duration: { minutes: 8 },
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.PATCH) >= 0,
      },
    ],
  },
  {
    key: generateId(),
    id: 'define_system_health_parameters',
    title: __rootT('define_system_health_parameters_title'),
    shortDescription: __rootT('define_system_health_parameters_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_system_health_settings_description'),
        route: `${routePrefix}/patch-management/system-health-settings`,
        documentationLink: `${BASE_DOC_URL}/admin-section/patch-management/system-health-settings`,
        level: 'intermediate_level',
        duration: { minutes: 8 },
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.PATCH) >= 0,
      },
    ],
  },
  {
    key: generateId(),
    id: 'manage_patch_packages',
    title: __rootT('manage_patch_packages_title'),
    shortDescription: __rootT('manage_patch_packages_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_packages_description'),
        route: `${routePrefix}/packages/`,
        documentationLink: `${BASE_DOC_URL}/admin-section/patch-management/packages`,
        level: 'basic_level',
        duration: { minutes: 4 },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.DEPLOYMENT) >= 0,
      },
    ],
  },
]

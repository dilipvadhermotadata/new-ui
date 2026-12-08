import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'cmdb',
  title: __rootT('cmdb_title'),
  description: __rootT('cmdb_description'),
  icon: 'ci',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'define_ci_structure',
    title: __rootT('define_ci_structure_title'),
    shortDescription: __rootT('define_ci_structure_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('set_up_ci_types_description'),
        route: `${routePrefix}/asset-management/ci-types?moduleName=cmdb&type=citype`,
        documentationLink: `${BASE_DOC_URL}/admin-section/cmdb/ci-type`,
        level: 'basic_level',
        duration: { minutes: 4 },
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('configure_ci_status_description'),
        route: `${routePrefix}/status/?type=cmdb`,
        documentationLink: `${BASE_DOC_URL}/admin-section/cmdb/ci-status`,
        level: 'basic_level',
        duration: { minutes: 4 },
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('create_ci_groups_description'),
        route: `${routePrefix}/asset-management/ci-group?moduleName=cmdb`,
        documentationLink: `${BASE_DOC_URL}/admin-section/cmdb/ci-group`,
        level: 'intermediate_level',
        duration: { minutes: 7 },
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
    ],
  },
  {
    key: generateId(),
    id: 'custom_ci_management',
    title: __rootT('custom_ci_management_title'),
    shortDescription: __rootT('custom_ci_management_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_ci_custom_rules_description'),
        route: `${routePrefix}/custom-rules/?type=asset`,
        documentationLink: `${BASE_DOC_URL}/admin-section/cmdb/ci-custom-rules`,
        level: 'intermediate_level',
        duration: { minutes: 9 },
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
    ],
  },
]

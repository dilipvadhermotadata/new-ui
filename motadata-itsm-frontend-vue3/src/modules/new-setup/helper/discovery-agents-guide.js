import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'discovery_agents',
  title: __rootT('discovery_agents_title'),
  description: __rootT('discovery_agents_description'),
  icon: 'agent',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'set_up_discovery_mechanism',
    title: __rootT('set_up_discovery_mechanism_title'),
    shortDescription: __rootT('set_up_discovery_mechanism_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_discovery_description'),
        route: `${routePrefix}/asset-management/discovery`,
        documentationLink: `${BASE_DOC_URL}/admin-section/discovery-and-agents/discovery`,
        level: 'basic_level',
        duration: { minutes: 5 },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('install_register_agent_description'),
        route: `${routePrefix}/asset-management/agent`,
        documentationLink: `${BASE_DOC_URL}/admin-section/discovery-and-agents/agent`,
        level: 'basic_level',
        duration: { minutes: 3 },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0 ||
          allAvailableModule.indexOf(Constants.PATCH) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('set_up_credentials_description'),
        route: `${routePrefix}/asset-management/credentials`,
        documentationLink: `${BASE_DOC_URL}/admin-section/discovery-and-agents/credentials`,
        level: 'intermediate_level',
        duration: { minutes: 8 },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0 ||
          allAvailableModule.indexOf(Constants.PATCH) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('define_ip_range_location_description'),
        route: `${routePrefix}/asset-management/ip-range-location`,
        documentationLink: `${BASE_DOC_URL}/admin-section/discovery-and-agents/ip-range-location`,
        level: 'intermediate_level',
        duration: { minutes: 7 },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
    ],
  },
  {
    key: generateId(),
    id: 'advanced_discovery_configurations',
    title: __rootT('advanced_discovery_configurations_title'),
    shortDescription: __rootT('advanced_discovery_configurations_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_discovery_pattern_description'),
        route: `${routePrefix}/workflow-definition/`,
        documentationLink: `${BASE_DOC_URL}/admin-section/discovery-and-agents/discovery-pattern`,
        level: 'advanced_level',
        duration: { minutes: 10 },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('set_up_relationship_types_description'),
        route: `${routePrefix}/asset-management/asset-relationship-types`,
        documentationLink: `${BASE_DOC_URL}/admin-section/discovery-and-agents/relationship-types`,
        level: 'intermediate_level',
        duration: { minutes: 8 },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
    ],
  },
]

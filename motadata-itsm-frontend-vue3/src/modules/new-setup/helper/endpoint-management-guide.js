import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'

const __rootT = getRootTranslator()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'endpoint_management',
  title: __rootT('endpoint_management_title'),
  description: __rootT('endpoint_management_description'),
  icon: 'desktop',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'set_up_endpoint_scopes',
    title: __rootT('set_up_endpoint_scopes_title'),
    shortDescription: __rootT('set_up_endpoint_scopes_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('set_up_endpoint_scopes_description'),
        route: `${routePrefix}/asset-management/endpoint-management?tab=endpoint_scopes`,
        documentationLink: `${BASE_DOC_URL}/admin-section/overview/`,
        level: 'intermediate_level',
        duration: { minutes: 5 },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.VULN) >= 0 ||
          allAvailableModule.indexOf(Constants.PATCH) >= 0,
      },
    ],
  },
  {
    key: generateId(),
    id: 'configure_scope_policies',
    title: __rootT('configure_scope_policies_title'),
    shortDescription: __rootT('configure_scope_policies_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_scope_policies_description'),
        route: `${routePrefix}/asset-management/endpoint-management?tab=scope_policies`,
        documentationLink: `${BASE_DOC_URL}/admin-section/overview/`,
        level: 'intermediate_level',
        duration: { minutes: 5 },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.VULN) >= 0 ||
          allAvailableModule.indexOf(Constants.PATCH) >= 0,
      },
    ],
  },
]

import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'request_management',
  title: __rootT('request_management_title'),
  description: __rootT('request_management_description'),
  icon: 'ticket-alt',
})
export const availableSections = () => [
  {
    key: generateId(),
    id: 'request_form',
    title: __rootT('request_form_title'),
    shortDescription: __rootT('request_form_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('request_form_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/form/request`,
        documentationLink: `${BASE_DOC_URL}/admin-section/request-management/request-form`,
      },
      {
        id: generateId(),
        description: __rootT('request_form_rules_description'),
        level: 'advanced_level',
        duration: { minutes: 8 },
        route: `${routePrefix}/form-rules/request`,
        documentationLink: `${BASE_DOC_URL}/admin-section/request-management/request-form-rule`,
      },
    ],
  },
  {
    key: generateId(),
    id: 'ticket_taxonomy',
    title: __rootT('define_ticket_taxonomy_title'),
    shortDescription: __rootT('define_ticket_taxonomy_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('set_up_request_categories_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/category/?type=request`,
        documentationLink: `${BASE_DOC_URL}/admin-section/request-management/request-category`,
      },
      {
        id: generateId(),
        description: __rootT('configure_request_statuses_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/status/?type=request`,
        documentationLink: `${BASE_DOC_URL}/admin-section/request-management/request-status`,
      },
    ],
  },
  {
    key: generateId(),
    id: 'request_templates',
    title: __rootT('use_templates_common_requests_title'),
    shortDescription: __rootT('use_templates_common_requests_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('create_request_templates_description'),
        level: 'intermediate_level',
        duration: { minutes: 8 },
        route: `${routePrefix}/templates/?type=request`,
        documentationLink: `${BASE_DOC_URL}/admin-section/request-management/request-templates`,
      },
    ],
  },
  {
    key: generateId(),
    id: 'automation_priority',
    title: __rootT('automate_prioritize_handling_title'),
    shortDescription: __rootT('automate_prioritize_handling_short_description'),

    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('define_incident_custom_rules_description'),
        level: 'intermediate_level',
        duration: { minutes: 7 },
        route: `${routePrefix}/custom-rules/?type=request`,
        documentationLink: `${BASE_DOC_URL}/admin-section/request-management/incident-custom-rules`,
      },
      {
        id: generateId(),
        description: __rootT('set_up_priority_matrix_description'),
        level: 'intermediate_level',
        duration: { minutes: 6 },
        route: `${routePrefix}/request-management/priority/matrix`,
        documentationLink: `${BASE_DOC_URL}/admin-section/request-management/priority-matrix`,
      },
    ],
  },
]

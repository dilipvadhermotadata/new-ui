import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import { useModulesStore } from '@state/modulesStore'
import Constants from '@constants'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'automation',
  title: __rootT('automation_title'),
  description: __rootT('automation_descriptions'),
  icon: 'automation',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'automate_workflows_approvals',
    title: __rootT('automate_workflows_approvals_title'),
    shortDescription: __rootT('automate_workflows_approvals_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('create_workflow_rules_description'),
        route: `${routePrefix}/workflow/`,
        documentationLink: `${BASE_DOC_URL}/admin-section/automation/workflow/`,
        level: 'advanced_level',
        duration: { minutes: 12 },
      },
      {
        id: generateId(),
        description: __rootT('set_up_approval_workflows_description'),
        route: `${routePrefix}/approval-workflow/`,
        documentationLink: `${BASE_DOC_URL}/admin-section/automation/approval-workflow/overview`,
        level: 'advanced_level',
        duration: { minutes: 9 },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0 ||
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
    ],
  },
  {
    key: generateId(),
    id: 'smart_ticket_routing',
    title: __rootT('smart_ticket_routing_title'),
    shortDescription: __rootT('smart_ticket_routing_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('enable_auto_assignment_description'),
        route: `${routePrefix}/auto-assignment/`,
        documentationLink: `${BASE_DOC_URL}/admin-section/automation/auto-assignment`,
        level: 'intermediate_level',
        duration: { minutes: 6 },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0,
      },
    ],
  },
  {
    key: generateId(),
    id: 'define_service_level_goals',
    title: __rootT('define_service_level_goals_title'),
    shortDescription: __rootT('define_service_level_goals_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_slas_description'),
        route: `${routePrefix}/sla/`,
        documentationLink: `${BASE_DOC_URL}/admin-section/automation/service-level-agreement/create-sla`,
        level: 'intermediate_level',
        duration: { minutes: 7 },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0,
      },
    ],
  },

  {
    key: generateId(),
    id: 'keep_teams_notified',
    title: __rootT('keep_teams_notified_title'),
    shortDescription: __rootT('keep_teams_notified_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('set_up_event_notifications_description'),
        route: `${routePrefix}/event-notifications/`,
        documentationLink: `${BASE_DOC_URL}/admin-section/automation/event-notifications/overview`,
        level: 'intermediate_level',
        duration: { minutes: 8 },
      },
    ],
  },
]

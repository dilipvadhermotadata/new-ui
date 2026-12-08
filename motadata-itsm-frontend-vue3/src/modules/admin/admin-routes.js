import FormRoutes from '@modules/form/form-routes'
import FormRulesRoutes from '@modules/form-rules/form-rules-routes'
import AiManagementRoutes from '@modules/ai-management/ai-management-routes'
import AssetManagementRoutes from '@modules/asset-management/asset-management-routes'
import AdvancedWorkflowRoutes from '@modules/advanced-workflow/advanced-workflow-routes'
import SlaRoutes from '@modules/sla/sla-routes'
import AutoAssignmentRoutes from '@modules/auto-assignment/auto-assignment-routes'
import ScenarioRoutes from '@modules/scenario/scenario-routes'
import EventNotificationsRoutes from '@modules/event-notifications/event-notifications-routes'
import AutoTicketCreateRoutes from '@modules/auto-ticket-create/auto-ticket-create-routes'
import AutoTaskCreateRoutes from '@modules/auto-task-create/auto-task-create-routes'
import IntegrationRoutes from '@modules/integration/integration-routes'
import CustomRulesRoutes from '@modules/custom-rules/custom-rules-routes'
import UsersRoutes from '@modules/users/users-routes'
import UserGroupsRoutes from '@modules/user-groups/user-groups-routes'
import RolesRoutes from '@modules/roles/roles-routes'
import AccessScopeRoutes from '@modules/access-scope/access-scope-routes'
import OrganizationRoutes from '@modules/organization/organization-routes'
import BusinessHoursRoutes from '@modules/business-hours/business-hours-routes'
import ITInfraStructureRoutes from '@modules/it-infrastructure/it-infrastructure-routes'
import SupportConsoleRoutes from '@modules/support-console/support-console-routes'
import EmailNotificationRoutes from '@modules/email-notification/email-notification-routes'
import TemplatesRoutes from '@modules/template/template-routes'
import ResponseTemplateRoutes from '@modules/response-template/response-template-routes'
import ApprovalRoutes from '@modules/approval/approval-routes'
import CategoryRoutes from '@modules/category/category-routes'
import StatusRoutes from '@modules/status/status-routes'
import RequestManagementRoutes from '@modules/request-management/request-management-routes'
import ChangeManagementRoutes from '@modules/change-management/change-management-routes'
import ChangeModelRoutes from '@modules/change-model/change-model-routes'
import ReleaseManagementRoutes from '@modules/release-management/release-management-routes'
import PurchaseManagementRoutes from '@modules/purchase-management/purchase-management-routes'
import ContractManagementRoutes from '@modules/contract-management/contract-management-routes'
import ProjectManagementRoutes from '@modules/project-management/project-management-routes'
import BusinessServiceRoutes from '@modules/business-service/business-service-routes'
import PatchManagementRoutes from '@modules/patch-management/patch-management-routes'
import PackagesRoutes from '@modules/packages/packages-routes'
import RegistryTemplateRoutes from '@modules/registry-template/registry-template-routes'
import SmartSuggestionsRoutes from '@modules/smart-suggestion/smart-suggestion-routes'
import PrintTemplateRoutes from '@modules/print-template/print-template-routes'
import WorkflowDefinitionRoutes from '@modules/workflow-definition/workflow-definition-routes'
import VulnerabilityManagementRoutes from '@modules/vulnerability-management/vulnerability-management-routes'
import UserSurveyRoutes from '@modules/user-survey/user-survey-routes'
// Admin-config catalog views nest under /admin so the sidebar persists; the requester
// storefront (default export) stays top-level.
// import { adminServiceCatalogRoutes } from '@modules/service-catalog/service-catalog-routes'
import AiStudioRoutes from '@/modules/ai-studio/ai-studio-routes'
import AiKnowledgeRoutes from '@/modules/ai-knowledge/ai-knowledge-routes'
import AiRoutes from '@/modules/ai-studio/ai-routes'
import OsDeploymentRoutes from '@/modules/os-deployment/os-deployment-routes'
import configs from './config'

const routePrefix = configs.routePrefix
const moduleName = configs.name
const routeNamePrefix = configs.routeNamePrefix

export default [
  {
    path: `/${routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: { moduleName, breadcrumbKey: 'admin' },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('./views/list.vue'),
        meta: {},
      },
      ...FormRoutes,
      ...FormRulesRoutes,
      ...AiManagementRoutes,
      ...AssetManagementRoutes,
      ...AdvancedWorkflowRoutes,
      ...SlaRoutes,
      ...AutoAssignmentRoutes,
      ...ScenarioRoutes,
      ...EventNotificationsRoutes,
      ...AutoTicketCreateRoutes,
      ...AutoTaskCreateRoutes,
      ...IntegrationRoutes,
      ...CustomRulesRoutes,
      ...UsersRoutes,
      ...UserGroupsRoutes,
      ...RolesRoutes,
      ...AccessScopeRoutes,
      ...OrganizationRoutes,
      ...BusinessHoursRoutes,
      ...ITInfraStructureRoutes,
      ...SupportConsoleRoutes,
      ...EmailNotificationRoutes,
      ...TemplatesRoutes,
      ...ResponseTemplateRoutes,
      ...ApprovalRoutes,
      ...CategoryRoutes,
      ...StatusRoutes,
      ...RequestManagementRoutes,
      ...ChangeManagementRoutes,
      ...ChangeModelRoutes,
      ...ReleaseManagementRoutes,
      ...PurchaseManagementRoutes,
      ...ContractManagementRoutes,
      ...ProjectManagementRoutes,
      ...BusinessServiceRoutes,
      ...PatchManagementRoutes,
      ...PackagesRoutes,
      ...RegistryTemplateRoutes,
      ...SmartSuggestionsRoutes,
      ...PrintTemplateRoutes,
      ...WorkflowDefinitionRoutes,
      ...VulnerabilityManagementRoutes,
      ...UserSurveyRoutes,
      // ...adminServiceCatalogRoutes,
      ...AiStudioRoutes,
      ...AiKnowledgeRoutes,
      ...AiRoutes,
      ...OsDeploymentRoutes,
    ],
  },
]

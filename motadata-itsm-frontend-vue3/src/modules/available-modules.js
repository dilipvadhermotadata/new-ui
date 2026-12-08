import AuthModule from './auth/auth'
import DashboardModule from './dashboard/dashboard'
import TenantRegistrationModule from './tenant-registration/tenant-registration.js'
import TicketModule from './ticket/ticket'
import FormRulesModule from './form-rules/form-rules.js'
import FormModule from './form/form'
import AdminModule from './admin/admin'
import AssetModule from './asset/asset'
import CmdbModule from './cmdb/cmdb'
// import FormModule from './form/form'
// import WorkflowModule from './workflow/workflow'
// import CategoryModule from './category/category'
// import SlaModule from './sla/sla'
// import AutoAssignmentModule from './auto-assignment/auto-assignment.js'
// import ScenarioModule from './scenario/scenario'
// import EmailNotificationModule from './email-notification/email-notification.js'
// import EventNotificationsModule from './event-notifications/event-notifications.js'
// import TemplatesModule from './templates/templates'
// import BusinessHoursModule from './business-hours/business-hours.js'
// import UserGroupsModule from './user-groups/user-groups.js'
// import UsersModule from './users/users'
// import RolesModule from './roles/roles'
// import OrganizatonModule from './organization/organization'
// import ITInfrastructureModule from './it-infrastructure/it-infrastructure.js'
// import ResponseTemplateModule from './response-template/response-template.js'
// import ApprovalModule from './approval/approval'
import ServiceCatalogModule from './service-catalog/service-catalog.js'
import MyApprovalModule from './my-approval/my-approval.js'
import MyTasksModule from './my-tasks/my-tasks.js'
import KnowledgeModule from './knowledge/knowledge'
import SupportPortalModule from './support-portal/support-portal.js'
import ReportsModule from './reports/reports'
import AssetManagementModule from './asset-management/asset-management.js'
import ContractsModule from './contracts/contracts'
import SoftwareLicense from './software-license/software-license.js'
import ChatManagerModule from './chat-manager/chat-manager.js'
import PurchaseModule from './purchase/purchase'
import ImportCsvBatchModule from './import-csv-batch/import-csv-batch.js'
import UserSurveyResponseModule from './user-survey-response/user-survey-response.js'
import Project from './project/project'
import PatchModule from './patch/patch'
import RemoteDeploymentModule from './remote-deployment/remote-deployment.js'
import VulnerabilityModule from './vulnerability/vulnerability'
import VulnerabilityPatchViewModule from './vulnerability-patch-view/vulnerability-patch-view'
import VulnEndpointScopeModule from './vulnerability-endpoint-scope/vulnerability-endpoint-scope'
import ComputerModule from './computer/computer'
import ProductSetupModule from './new-setup/new-setup.js'
import ServiceOpsSetupModule from './serviceops-setup/serviceops-setup.js'
import CalendarModule from './calendar/calendar'
import MyTeamModule from './my-team/my-team.js'
import UserSessionsModule from './user-sessions/user-sessions.js'

// Admin child modules — registered here for getModuleRoute() lookups.
// Their routes are NOT added as top-level routes (directRoutesAvailable: false);
// instead, routes are included as children of /admin in admin-routes.js.
import AiManagementModule from './ai-management/ai-management.js'
import AiStudioModule from './ai-studio/ai-studio.js'
import AiKnowledgeModule from './ai-knowledge/ai-knowledge.js'

import DigitalSignatureModule from './digital-signature/digital-signature.js'
import AdvancedWorkflowModule from './advanced-workflow/advanced-workflow.js'
import SlaModule from './sla/sla'
import AutoAssignmentModule from './auto-assignment/auto-assignment.js'
import ScenarioModule from './scenario/scenario'
import EventNotificationsModule from './event-notifications/event-notifications.js'
import AutoTicketCreateModule from './auto-ticket-create/auto-ticket-create.js'
import AutoTaskCreateModule from './auto-task-create/auto-task-create.js'
import IntegrationModule from './integration/integration'
import CustomRulesModule from './custom-rules/custom-rules.js'
import UsersModule from './users/users'
import UserGroupsModule from './user-groups/user-groups.js'
import RolesModule from './roles/roles'
import AccessScopeModule from './access-scope/access-scope.js'
import OrganizationModule from './organization/organization'
import BusinessHoursModule from './business-hours/business-hours.js'
import ITInfraStructureModule from './it-infrastructure/it-infrastructure.js'
import SupportConsoleModule from './support-console/support-console.js'
import EmailNotificationModule from './email-notification/email-notification.js'
import TemplatesModule from './template/template'
import ResponseTemplateModule from './response-template/response-template.js'
import ApprovalModule from './approval/approval'
import CategoryModule from './category/category'
import StatusModule from './status/status'
import RequestManagementModule from './request-management/request-management.js'
import ChangeManagementModule from './change-management/change-management.js'
import ChangeModelModule from './change-model/change-model.js'
import ReleaseManagementModule from './release-management/release-management.js'
import PurchaseManagementModule from './purchase-management/purchase-management.js'
import ContractManagementModule from './contract-management/contract-management.js'
import ProjectManagementModule from './project-management/project-management.js'
import BusinessServiceModule from './business-service/business-service.js'
import PatchManagementModule from './patch-management/patch-management.js'
import PackagesModule from './packages/packages'
import RegistryTemplateModule from './registry-template/registry-template.js'
import SmartSuggestionsModule from './smart-suggestion/smart-suggestion.js'
import PrintTemplateModule from './print-template/print-template.js'
import WorkflowDefinitionModule from './workflow-definition/workflow-definition.js'
import VulnerabilityManagementModule from './vulnerability-management/vulnerability-management.js'
import UserSurveyModule from './user-survey/user-survey.js'
import SettingModule from './setting/setting'
import OsDeploymentModule from './os-deployment/os-deployment'

export default [
  // Top-level modules (directRoutesAvailable: true or routes with absolute paths)
  new AuthModule(),
  new DashboardModule(),
  new TenantRegistrationModule(),
  new TicketModule(),
  new FormRulesModule(),
  new FormModule(),
  new AdminModule(),
  // new CustomRulesModule(),
  // new FormModule(),
  // new WorkflowModule(),
  // new CategoryModule(),
  // new SlaModule(),
  // new AutoAssignmentModule(),
  // new ScenarioModule(),
  // new EmailNotificationModule(),
  // new TemplatesModule(),
  // new BusinessHoursModule(),
  // new UserGroupsModule(),
  // new EventNotificationsModule(),
  // new UsersModule(),
  // new RolesModule(),
  // new AccessScopeModule(),
  // new OrganizatonModule(),
  // new ITInfrastructureModule(),
  // new ResponseTemplateModule(),
  // new ApprovalModule(),
  new ServiceCatalogModule(),
  new MyApprovalModule(),
  new MyTasksModule(),
  new KnowledgeModule(),
  new AssetModule(),
  new CmdbModule(),
  new SupportPortalModule(),
  new ReportsModule(),
  new ContractsModule(),
  new SoftwareLicense(),
  new ChatManagerModule(),
  new PurchaseModule(),
  new ImportCsvBatchModule(),
  new UserSurveyResponseModule(),
  new Project(),
  new PatchModule(),
  new VulnerabilityPatchViewModule(),
  new VulnerabilityModule(),
  new VulnEndpointScopeModule(),
  new ComputerModule(),
  new RemoteDeploymentModule(),
  new ProductSetupModule(),
  new ServiceOpsSetupModule(),
  new CalendarModule(),
  new MyTeamModule(),
  new UserSessionsModule(),
  new SettingModule(),

  // Admin child modules (directRoutesAvailable: false — routes come from admin-routes.js)
  new AiManagementModule(),
  new AiStudioModule(),
  new AiKnowledgeModule(),
  new AssetManagementModule(),
  new AdvancedWorkflowModule(),
  new SlaModule(),
  new AutoAssignmentModule(),
  new ScenarioModule(),
  new EventNotificationsModule(),
  new AutoTicketCreateModule(),
  new AutoTaskCreateModule(),
  new IntegrationModule(),
  new CustomRulesModule(),
  new UsersModule(),
  new UserGroupsModule(),
  new RolesModule(),
  new AccessScopeModule(),
  new OrganizationModule(),
  new BusinessHoursModule(),
  new ITInfraStructureModule(),
  new SupportConsoleModule(),
  new EmailNotificationModule(),
  new TemplatesModule(),
  new ResponseTemplateModule(),
  new ApprovalModule(),
  new CategoryModule(),
  new StatusModule(),
  new RequestManagementModule(),
  new ChangeManagementModule(),
  new ChangeModelModule(),
  new ReleaseManagementModule(),
  new PurchaseManagementModule(),
  new ContractManagementModule(),
  new ProjectManagementModule(),
  new BusinessServiceModule(),
  new PatchManagementModule(),
  new PackagesModule(),
  new RegistryTemplateModule(),
  new SmartSuggestionsModule(),
  new PrintTemplateModule(),
  new WorkflowDefinitionModule(),
  new VulnerabilityManagementModule(),
  new UserSurveyModule(),
  new DigitalSignatureModule(),
  new OsDeploymentModule(),
]

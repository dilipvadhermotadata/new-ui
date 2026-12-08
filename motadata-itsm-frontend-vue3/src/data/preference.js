import { transformValueType, transformValueTypeForServer } from '@data/value-type'
import { isPortalLogin } from '@utils/auth'
import { getEncryptedPassword, getDecryptedPassword } from '@utils/password'

const PermissionMap = {
  can_manage_service_catalog: 'admin.service_catalog',
  can_manage_request_management: 'admin.request_management',
  can_manage_problem_management: 'admin.problem_management',
  can_manage_change_management: 'admin.change_management',
  can_manage_release_management: 'admin.release_management',
  can_manage_organization: 'admin.organization',
  can_manage_ai: 'admin.ai',
  can_manage_ai_studio: 'admin.ai.studio',
  can_manage_text_intelligence: 'admin.ai.text_intelligence',
  can_manage_governance: 'admin.ai.governance',
  can_view_ai_knowledge_collections: 'admin.ai.knowledge',
  /* Organization chield parmissions - start */
  can_manage_account: 'admin.organization.account',
  can_manage_branding: 'admin.organization.branding',
  can_manage_departments: 'admin.organization.departments',
  can_manage_locations: 'admin.organization.locations',
  can_manage_business_hours: 'admin.organization.business_hours',
  can_manage_announcements: 'admin.organization.announcements',
  can_manage_business_service: 'admin.organization.business_service',
  can_manage_leave_management: 'admin.organization.leave_management',
  can_manage_system_preference: 'admin.organization.system_preference',
  can_manage_security: 'admin.organization.security',
  can_manage_priority: 'admin.organization.priority',
  can_manage_impact: 'admin.organization.impact',
  can_manage_urgency: 'admin.organization.urgency',
  can_manage_application_maintenance: 'admin.organization.application_maintenance',
  can_manage_proxy_server_configuration: 'admin.organization.proxy_server_configuration',
  can_manage_managed_services_providers: 'admin.organization.managed_services_providers',
  can_manage_tenant_management: 'admin.organization.can_manage_tenant_management',
  can_manage_privacy_setting: 'admin.organization.manage_privacy_setting',
  /* Organization chield parmissions - end */
  can_manage_support_channels: 'admin.support_channels',
  can_manage_automation: 'admin.automation',
  can_manage_knowledge: 'admin.knowledge_management',
  can_manage_review: 'knowledge.can_manage_review',
  /** **************** User Permission start ******************/
  can_manage_users: 'admin.users',
  can_view_users: 'admin.user.view',
  can_create_user: 'admin.user.create',
  can_update_user: 'admin.user.update',
  can_verify_user: 'admin.user.verify_user',
  can_block_unblock_user: 'admin.user.block_unblock_user',
  can_unlock_user: 'admin.user.unlock_user',
  can_convert_user: 'admin.user.convert_user',
  can_set_password: 'admin.user.set_password',
  can_archive_user: 'admin.user.archive_user',
  can_clear_user: 'admin.user.clear_user',
  can_restore_user: 'admin.user.restore_user',
  can_anonymize_user: 'admin.user.anonymize_user',
  can_manage_users_custom_field: 'admin.user.custom_field',
  can_manage_users_groups: 'admin.user.users_groups',
  can_manage_users_roles: 'admin.user.users_roles',
  can_manage_ldap_users: 'admin.user.users_ldap',
  can_manage_sso_users: 'admin.user.users_sso',
  can_manage_access_scope: 'admin.user.access_scope',
  can_manage_scim_provisioning: 'admin.user.manage_scim_provisioning',
  /** **************** User Permission end ******************/
  can_manage_asset_management: 'admin.asset_management',
  can_manage_contract: 'admin.contract_management',
  can_manage_asset_discovery: 'admin.asset_discovery',
  can_manage_agents: 'admin.agent_management',
  can_manage_supplier_management: 'admin.supplier_management',
  can_manage_catalogs: 'admin.asset_catalogs',
  can_manage_warranty_sync: 'admin.warranty_sync',
  can_manage_eosl_setting: 'admin.eosl_sync_setting',
  can_manage_purchase: 'admin.purchase_management',
  can_manage_user_survey: 'admin.user_survey_management',
  can_manage_project_management: 'admin.project_management',
  project_can_manage_members: 'project.manage_members',
  can_manage_patch_management: 'admin.patch_management',
  can_manage_deployment_management: 'admin.deployment',
  can_manage_digital_signature: 'admin.organization.digital_signature',
  can_manage_signature_providers: 'digital-signature.provider.manage',
  can_manage_signature_templates: 'digital-signature.template.manage',
  hardware_software_asset: 'asset.hardware_software_asset',
  non_it_asset: 'asset.non_it_asset',
  consumable_asset: 'asset.consumable_asset',
  software_license_can_view: 'asset.software_license_can_view',
  can_view_geo_location: 'asset.can_view_geo_location',
  can_view_dashboard: 'dashboard.dashboard_can_view',
  can_create_dashboard: 'dashboard.create',
  can_update_dashboard: 'dashboard.update',
  can_delete_dashboard: 'dashboard.delete',
  can_manage_task_management: 'admin.task_management',
  request_can_create_requester: 'request.can_create_requester',
  /** *** start cmdb permissions ****/
  can_manage_geo_location_cmdb: 'cmdb.manage_geo_location_cmdb',
  can_view_geo_location_cmdb: 'cmdb.view_geo_location_cmdb',
  can_manage_attachments_cmdb: 'cmdb.manage_attachments_cmdb',
  can_manage_linked_events_cmdb: 'cmdb.manage_linked_events_cmdb',
  can_archive_cmdb: 'cmdb.archive_cmdb',
  can_create_cmdb: 'cmdb.create_cmdb',
  can_update_cmdb: 'cmdb.update_cmdb',
  can_manage_cmdb: 'admin.cmdb_management',
  can_manage_relationships_cmdb: 'cmdb.manage_relationships_cmdb',
  can_manage_relationship_hardware_software_asset:
    'asset.manage_relationship_hardware_software_asset',
  can_manage_tags_cmdb: 'cmdb.manage_tags_cmdb',
  can_view_cmdb: 'cmdb.view_cmdb',
  /** *** end cmdb permissions ****/
  request_can_manage_solution: 'request.request_can_manage_solution',
  request_can_update_due_by: 'request.can_update_due_by',
  problem_can_update_due_by: 'problem.can_update_due_by',
  change_can_update_due_by: 'change.can_update_due_by',
  release_can_update_due_by: 'release.can_update_due_by',

  // Request digital signature permissions
  request_can_manage_digital_signature: 'request.digital_signature.manage',
  request_can_view_signatures: 'request.digital_signature.view',
  request_can_delete_signatures: 'request.digital_signature.delete',
  request_can_request_signatures: 'request.digital_signature.request',

  // Change digital signature permissions
  change_can_manage_digital_signature: 'change.digital_signature.manage',
  change_can_view_signatures: 'change.digital_signature.view',
  change_can_delete_signatures: 'change.digital_signature.delete',
  change_can_request_signatures: 'change.digital_signature.request',

  // Contract digital signature permissions
  contract_can_manage_digital_signature: 'contract.digital_signature.manage',
  contract_can_view_signatures: 'contract.digital_signature.view',
  contract_can_delete_signatures: 'contract.digital_signature.delete',
  contract_can_request_signatures: 'contract.digital_signature.request',

  // Purchase digital signature permissions
  purchase_can_manage_digital_signature: 'purchase.digital_signature.manage',
  purchase_can_view_signatures: 'purchase.digital_signature.view',
  purchase_can_delete_signatures: 'purchase.digital_signature.delete',
  purchase_can_request_signatures: 'purchase.digital_signature.request',

  // OS Deplyoment permissions
  can_view_os_deployment: 'os_deployment.view',
  manage_deployment: 'os_deployment.manage.deployment',
  manage_image: 'os_deployment.manage.image',

  /** *** start approval permissions ****/
  // Request approval permissions
  request_can_create_approval: 'request.create.approval',
  request_can_ignore_approval: 'request.ignore.approval',
  request_can_delete_approval: 'request.delete.approval',

  // Problem approval permissions
  problem_can_create_approval: 'problem.create.approval',
  problem_can_ignore_approval: 'problem.ignore.approval',
  problem_can_delete_approval: 'problem.delete.approval',

  // Change approval permissions
  change_can_create_approval: 'change.create.approval',
  change_can_ignore_approval: 'change.ignore.approval',
  change_can_delete_approval: 'change.delete.approval',

  // Release approval permissions
  release_can_create_approval: 'release.create.approval',
  release_can_ignore_approval: 'release.ignore.approval',
  release_can_delete_approval: 'release.delete.approval',

  // CMDB approval permissions
  can_create_approval_cmdb: 'cmdb.create.approval',
  can_ignore_approval_cmdb: 'cmdb.ignore.approval',
  can_delete_approval_cmdb: 'cmdb.delete.approval',

  // Hardware asset approval permissions
  can_create_approval_hardware_software_asset: 'asset_hardware.create.approval',
  can_ignore_approval_hardware_software_asset: 'asset_hardware.ignore.approval',
  can_delete_approval_hardware_software_asset: 'asset_hardware.delete.approval',

  // Non-IT asset approval permissions
  can_create_approval_nonit_asset: 'asset_non_it.create.approval',
  can_ignore_approval_nonit_asset: 'asset_non_it.ignore.approval',
  can_delete_approval_nonit_asset: 'asset_non_it.delete.approval',

  // Purchase approval permissions
  can_create_approval_purchase: 'purchase.create.approval',
  can_ignore_approval_purchase: 'purchase.ignore.approval',
  can_delete_approval_purchase: 'purchase.delete.approval',

  // Knowledge approval permissions
  can_create_approval_knowledge: 'knowledge.create.approval',
  can_ignore_approval_knowledge: 'knowledge.ignore.approval',
  can_delete_approval_knowledge: 'knowledge.delete.approval',
  /** *** end approval permissions ****/

  /** *** start conversation permissions ****/
  // manage_* are grouping parents in the role tree; the server enforces only the leaf actions.
  request_can_manage_conversations: 'request.conversations.manage',
  request_can_manage_notes: 'request.notes.manage',
  problem_can_manage_conversations: 'problem.conversations.manage',
  problem_can_manage_notes: 'problem.notes.manage',
  change_can_manage_conversations: 'change.conversations.manage',
  change_can_manage_notes: 'change.notes.manage',
  release_can_manage_conversations: 'release.conversations.manage',
  release_can_manage_notes: 'release.notes.manage',
  project_can_manage_conversations: 'project.conversations.manage',
  project_can_manage_notes: 'project.notes.manage',

  request_can_create_conversations: 'request.conversations.create',
  request_can_delete_conversations: 'request.conversations.delete',
  request_can_create_notes: 'request.notes.create',
  request_can_update_notes: 'request.notes.update',
  request_can_delete_notes: 'request.notes.delete',

  problem_can_create_conversations: 'problem.conversations.create',
  problem_can_delete_conversations: 'problem.conversations.delete',
  problem_can_create_notes: 'problem.notes.create',
  problem_can_update_notes: 'problem.notes.update',
  problem_can_delete_notes: 'problem.notes.delete',

  change_can_create_conversations: 'change.conversations.create',
  change_can_delete_conversations: 'change.conversations.delete',
  change_can_create_notes: 'change.notes.create',
  change_can_update_notes: 'change.notes.update',
  change_can_delete_notes: 'change.notes.delete',

  release_can_create_conversations: 'release.conversations.create',
  release_can_delete_conversations: 'release.conversations.delete',
  release_can_create_notes: 'release.notes.create',
  release_can_update_notes: 'release.notes.update',
  release_can_delete_notes: 'release.notes.delete',

  project_can_create_conversations: 'project.conversations.create',
  project_can_delete_conversations: 'project.conversations.delete',
  project_can_create_notes: 'project.notes.create',
  project_can_update_notes: 'project.notes.update',
  project_can_delete_notes: 'project.notes.delete',
  /** *** end conversation permissions ****/

  /** **************** Task Permissions start ******************/
  task_can_view: 'task.view',
  task_can_create: 'task.create',
  task_can_update: 'task.update',
  task_can_assign: 'task.assign',
  task_can_update_priority: 'task.update_priority',
  task_can_update_status: 'task.update_status',
  task_can_resolve: 'task.resolve',
  task_can_close: 'task.close',
  task_can_reopen: 'task.reopen',
  task_can_archive: 'task.archive',

  // Request Task Permissions
  request_task_can_view: 'request.task.view',
  request_task_can_create: 'request.task.create',
  request_task_can_update: 'request.task.update',
  request_task_can_update_priority: 'request.task.update_priority',
  request_task_can_update_status: 'request.task.update_status',
  request_task_can_resolve: 'request.task.resolve',
  request_task_can_close: 'request.task.close',
  request_task_can_reopen: 'request.task.reopen',
  request_task_can_archive: 'request.task.archive',
  request_task_can_assign: 'request.task.assign',

  // Hardware/Software Asset Task Permissions (backend enum: HW_SW_ASSET_TASK_CAN_*)
  hw_sw_asset_task_can_view: 'asset_hardware.task.view',
  hw_sw_asset_task_can_create: 'asset_hardware.task.create',
  hw_sw_asset_task_can_update: 'asset_hardware.task.update',
  hw_sw_asset_task_can_update_priority: 'asset_hardware.task.update_priority',
  hw_sw_asset_task_can_update_status: 'asset_hardware.task.update_status',
  hw_sw_asset_task_can_resolve: 'asset_hardware.task.resolve',
  hw_sw_asset_task_can_close: 'asset_hardware.task.close',
  hw_sw_asset_task_can_reopen: 'asset_hardware.task.reopen',
  hw_sw_asset_task_can_archive: 'asset_hardware.task.archive',
  hw_sw_asset_task_can_assign: 'asset_hardware.task.assign',
  // Non-IT Asset Task Permissions (backend enum: NON_IT_ASSET_TASK_CAN_*)
  non_it_asset_task_can_view: 'asset_non_it.task.view',
  non_it_asset_task_can_create: 'asset_non_it.task.create',
  non_it_asset_task_can_update: 'asset_non_it.task.update',
  non_it_asset_task_can_update_priority: 'asset_non_it.task.update_priority',
  non_it_asset_task_can_update_status: 'asset_non_it.task.update_status',
  non_it_asset_task_can_resolve: 'asset_non_it.task.resolve',
  non_it_asset_task_can_close: 'asset_non_it.task.close',
  non_it_asset_task_can_reopen: 'asset_non_it.task.reopen',
  non_it_asset_task_can_archive: 'asset_non_it.task.archive',
  non_it_asset_task_can_assign: 'asset_non_it.task.assign',
  // Consumable Asset Task Permissions (backend enum: CONSUMABLE_ASSET_TASK_CAN_*)
  consumable_asset_task_can_view: 'asset_consumable.task.view',
  consumable_asset_task_can_create: 'asset_consumable.task.create',
  consumable_asset_task_can_update: 'asset_consumable.task.update',
  consumable_asset_task_can_update_priority: 'asset_consumable.task.update_priority',
  consumable_asset_task_can_update_status: 'asset_consumable.task.update_status',
  consumable_asset_task_can_resolve: 'asset_consumable.task.resolve',
  consumable_asset_task_can_close: 'asset_consumable.task.close',
  consumable_asset_task_can_reopen: 'asset_consumable.task.reopen',
  consumable_asset_task_can_archive: 'asset_consumable.task.archive',
  consumable_asset_task_can_assign: 'asset_consumable.task.assign',
  // CMDB Task Permissions (backend enum: CMDB_TASK_CAN_*)
  cmdb_task_can_view: 'cmdb.task.view',
  cmdb_task_can_create: 'cmdb.task.create',
  cmdb_task_can_update: 'cmdb.task.update',
  cmdb_task_can_update_priority: 'cmdb.task.update_priority',
  cmdb_task_can_update_status: 'cmdb.task.update_status',
  cmdb_task_can_resolve: 'cmdb.task.resolve',
  cmdb_task_can_close: 'cmdb.task.close',
  cmdb_task_can_reopen: 'cmdb.task.reopen',
  cmdb_task_can_archive: 'cmdb.task.archive',
  cmdb_task_can_assign: 'cmdb.task.assign',

  // Problem Task Permissions
  problem_task_can_view: 'problem.task.view',
  problem_task_can_create: 'problem.task.create',
  problem_task_can_update: 'problem.task.update',
  problem_task_can_update_priority: 'problem.task.update_priority',
  problem_task_can_update_status: 'problem.task.update_status',
  problem_task_can_resolve: 'problem.task.resolve',
  problem_task_can_close: 'problem.task.close',
  problem_task_can_reopen: 'problem.task.reopen',
  problem_task_can_archive: 'problem.task.archive',
  problem_task_can_assign: 'problem.task.assign',
  // Change Task Permissions
  change_task_can_view: 'change.task.view',
  change_task_can_create: 'change.task.create',
  change_task_can_update: 'change.task.update',
  change_task_can_update_priority: 'change.task.update_priority',
  change_task_can_update_status: 'change.task.update_status',
  change_task_can_resolve: 'change.task.resolve',
  change_task_can_close: 'change.task.close',
  change_task_can_reopen: 'change.task.reopen',
  change_task_can_archive: 'change.task.archive',
  change_task_can_assign: 'change.task.assign',
  // Release Task Permissions
  release_task_can_view: 'release.task.view',
  release_task_can_create: 'release.task.create',
  release_task_can_update: 'release.task.update',
  release_task_can_update_priority: 'release.task.update_priority',
  release_task_can_update_status: 'release.task.update_status',
  release_task_can_resolve: 'release.task.resolve',
  release_task_can_close: 'release.task.close',
  release_task_can_reopen: 'release.task.reopen',
  release_task_can_archive: 'release.task.archive',
  release_task_can_assign: 'release.task.assign',
  // Project Task Permissions
  project_can_view_planning: 'project.task.view',
  project_task_can_create: 'project.task.create',
  project_task_can_update: 'project.task.update',
  project_task_can_update_priority: 'project.task.update_priority',
  project_task_can_update_status: 'project.task.update_status',
  project_task_can_resolve: 'project.task.resolve',
  project_task_can_close: 'project.task.close',
  project_task_can_reopen: 'project.task.reopen',
  project_task_can_archive: 'project.task.archive',
  project_task_can_assign: 'project.task.assign',
  // Standalone Task Permissions
  standalone_task_can_view: 'task.view',
  standalone_task_can_create: 'task.create',
  standalone_task_can_update: 'task.update',
  standalone_task_can_update_priority: 'task.update_priority',
  standalone_task_can_update_status: 'task.update_status',
  standalone_task_can_resolve: 'task.resolve',
  standalone_task_can_close: 'task.close',
  standalone_task_can_reopen: 'task.reopen',
  standalone_task_can_archive: 'task.archive',
  standalone_task_can_assign: 'task.assign',
  /** **************** Task Permissions end ******************/

  // vuln permissions
  can_manage_endpoints: 'admin.endpoint_management',
  can_manage_vuln_mgmt: 'admin.vuln_management',
  can_manage_vuln: 'admin.vuln.vuln_setting',
  can_manage_vuln_endpoints: 'admin.vuln.endpoints',
  can_view_vuln: 'vuln.view',
  can_view_vuln_report: 'vuln.view.report',
  can_manage_vuln_report: 'vuln.manage.report',
  endpoint_view_can_view: 'endpoint.view',
  endpoint_view_can_manage: 'admin.endpoint_management',

  // Report History per-module manage permissions
  can_manage_request_report: 'request.manage.report',
  can_manage_problem_report: 'problem.manage.report',
  can_manage_change_report: 'change.manage.report',
  can_manage_hardware_software_asset_report: 'hardware_software_asset.manage.report',
  can_manage_contract_report: 'contract.manage.report',
  can_manage_task_report: 'task.manage.report',
  can_manage_software_license_report: 'software_license.manage.report',
  can_manage_purchase_report: 'purchase.manage.report',
  can_manage_release_report: 'release.manage.report',
  can_manage_project_report: 'project.manage.report',
  can_manage_patch_report: 'patch.manage.report',
  can_manage_deployment_report: 'deployment.manage.report',
  can_manage_non_it_asset_report: 'non_it_asset.manage.report',
  can_manage_consumable_asset_report: 'consumable_asset.manage.report',
  can_manage_os_deployment_report: 'os_deployment.manage.report',
  can_manage_cmdb_report: 'cmdb.manage.report',
  can_manage_agent_report: 'agent.manage.report',
}

function transformAllowedModulePermissions(modules = {}) {
  const allowedModules = Object.keys(modules)

  Object.keys(modules).forEach((key) => {
    modules[key].forEach((permissionObj) => {
      if (PermissionMap[permissionObj.permission]) {
        allowedModules.push(PermissionMap[permissionObj.permission])
      }
    })
  })
  return allowedModules
}

export function transformPreference(preference) {
  const modulePreferences = {}
  let p = preference.moduleUserPreferences || []
  p.forEach((p) => {
    modulePreferences[p.model] = transformModulePreference(p)
  })
  return {
    modulePreferences,
    dashboardPreferenceForUser: preference.dashboardPreferenceForUser,
    pageSize: preference.globalDefaultPageSize,
    theme: preference.theme,
    isSetupCompleted: preference.isSetupCompleted,
    shortcutEnabled: !preference.shortcutDisabled,
    showUiNotification: preference.showUiNotification,
    webNotificationPrefs: preference.webNotificationPrefs,
    supportChat: preference.supportChat,
    isAdminTourGuideCompleted: preference.isAdminTourGuideCompleted ?? false,
    isDetailTourGuideCompleted: preference.isDetailTourGuideCompleted ?? false,
    myAllowedModules: transformAllowedModulePermissions(
      isPortalLogin()
        ? preference.supportedRolesModuleForRequester
        : preference.supportedRolesModule
    ),
    attachmentPassword: preference.attachmentPassword
      ? getDecryptedPassword(preference.attachmentPassword)
      : '',
  }
}

export function transformModulePreference(modulePreference) {
  return {
    columns: modulePreference.columns,
    columnsForSupportPortal: modulePreference.columnsForSupportPortal,
    columnsForPickerSelection: modulePreference.columnsForPickerSelection,
    kanbanStatusColumns: modulePreference.kanbanStatusColumns,
    defaultLayout: modulePreference.defaultPageLayout === 0 ? 'list' : 'split',
    pageSize: modulePreference.defaultPageSize,
    defaultSearchId: modulePreference.defaultQualification,
    moduleName: modulePreference.model,
    favouriteItems: modulePreference.favouriteItems,
    autoRefreshIntervalTime: modulePreference.autoRefreshIntervalTime,
    layoutSettings: modulePreference.layoutSettings,
    // Detail-view layout: sections [{view, order}] and pinnedFields (strings: system
    // field keys and custom field ids). Round-tripped untouched.
    sections: modulePreference.sections,
    pinnedFields: modulePreference.pinnedFields,
    // Relationship graph's Advanced Configuration; server fills defaults for asset/CI models.
    graphViewSetting: modulePreference.graphViewSetting,
  }
}

export function transformPreferenceForServer(preference) {
  return {
    moduleUserPreferences: Object.keys(preference.modulePreferences).map((k) =>
      transformModulePreferenceForServer(preference.modulePreferences[k])
    ),
    globalDefaultPageSize: preference.pageSize,
    shortcutDisabled: !preference.shortcutEnabled,
    showUiNotification: preference.showUiNotification,
    webNotificationPrefs: preference.webNotificationPrefs,
    theme: preference.theme,
    isSetupCompleted: preference.isSetupCompleted,
    isAdminTourGuideCompleted: preference.isAdminTourGuideCompleted,
    isDetailTourGuideCompleted: preference.isDetailTourGuideCompleted,
    dashboardPreferenceForUser: preference.dashboardPreferenceForUser,
    attachmentPassword: preference.attachmentPassword
      ? getEncryptedPassword(preference.attachmentPassword)
      : '',
  }
}

export function transformModulePreferenceForServer(preference) {
  return {
    columns: preference.columns,
    columnsForSupportPortal: preference.columnsForSupportPortal,
    columnsForPickerSelection: preference.columnsForPickerSelection,
    kanbanStatusColumns: preference.kanbanStatusColumns,
    defaultPageSize: preference.pageSize,
    defaultQualification: preference.defaultSearchId,
    defaultPageLayout: preference.defaultLayout === 'list' ? 0 : 1,
    model: preference.moduleName,
    theme: preference.theme,
    favouriteItems: preference.favouriteItems,
    autoRefreshIntervalTime: preference.autoRefreshIntervalTime,
    layoutSettings: preference.layoutSettings,
    sections: preference.sections,
    pinnedFields: preference.pinnedFields,
    graphViewSetting: preference.graphViewSetting,
  }
}

export const transformTenantPreference = (preferences) => {
  const filteredPreference = preferences.preferences || []
  const map = {}
  filteredPreference.forEach((preference) => {
    map[preference.propertyKey] = {
      propertyKey: preference.propertyKey,
      ...transformValueType(preference.valueRest),
    }
  })
  // Sent as a top-level field rather than inside `preferences[]` — copy it only
  // when the array did not already provide it, so this can never clobber a
  // value that came through the normal path.
  if (
    map.onlyImmediateAssetRelation === undefined &&
    preferences.onlyImmediateAssetRelation !== undefined
  ) {
    map.onlyImmediateAssetRelation = preferences.onlyImmediateAssetRelation
  }
  map.showPassword = preferences.userActivationMethod === 'password'
  map.qrCodeSupport = preferences.qrCodeSupport
  map.enableAutoUnistalltionSoftware = preferences.enableAutoUnistalltionSoftware
  map.qrCodeMandatoryPropKeys = preferences.qrCodeMandatoryPropKeys
  map.qrCodeCustomfieldKeys = preferences.qrCodeCustomfieldKeys
  return map
}

export const transformTenantPreferenceForServer = (preference) => ({
  preferences: [
    {
      propertyKey: preference.propertyKey,
      valueRest: transformValueTypeForServer(preference.valueType, preference.value).value,
    },
  ],
})

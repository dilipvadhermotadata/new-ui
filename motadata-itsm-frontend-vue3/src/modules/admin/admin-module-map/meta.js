import Constants from '@constants'
import { __rootTc } from './translators'

/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  ADMIN HUB PRESENTATION METADATA  (single source of truth for the redesigned
 *  admin landing page — `admin-hub.vue`)
 * ─────────────────────────────────────────────────────────────────────────────
 *  The card grid needs three things the raw module map above does not carry:
 *    • a one-line `description` per item   (shown under the card title)
 *    • an `icon` per item                  (falls back to the category icon)
 *    • an optional `badge` ('new' | 'update') and `frequentlyUsed` flag
 *  and a `description` subtitle per category section.
 *
 *  These are kept here, beside the map, so the whole admin hub stays driven from
 *  ONE file. To add a new admin module in future:
 *    1. add the item to its category's `items` array above
 *    2. add a line to `ITEM_META` below keyed by the item's `key`, with its
 *       `description` pointing at an `admin_hub_module_*` i18n key
 *    3. add that key + copy to the `admin-module` backend lang bundle
 *  That's it — the hub renders it automatically (permissions/license logic from
 *  the item itself is still respected).
 *
 *  The `description` values are i18n keys resolved via the `admin-module`
 *  translator (`__mt`) in `resolveOneliner`; English copy lives in that backend
 *  bundle under `admin_hub_category_* / admin_hub_module_* / admin_hub_submodule_*`.
 */
export const CATEGORY_META = {
  automation: 'admin_hub_category_automation',
  users: 'admin_hub_category_users',
  organization: 'admin_hub_category_organization',
  'ai-management': 'admin_hub_category_ai_management',
  it_infrastructure: 'admin_hub_category_it_infrastructure',
  request_management: 'admin_hub_category_request_management',
  service_catalog: 'admin_hub_category_service_catalog',
  problem_management: 'admin_hub_category_problem_management',
  change_management: 'admin_hub_category_change_management',
  release_management: 'admin_hub_category_release_management',
  asset_management: 'admin_hub_category_asset_management',
  supplier_management: 'admin_hub_category_supplier_management',
  ci_management: 'admin_hub_category_ci_management',
  discovery_and_agents: 'admin_hub_category_discovery_and_agents',
  contract_management: 'admin_hub_category_contract_management',
  purchase_management: 'admin_hub_category_purchase_management',
  vulnerability_management: 'admin_hub_category_vulnerability_management',
  patch_management: 'admin_hub_category_patch_management',
  'os-deployment': 'admin_hub_category_os_deployment',
  project_management: 'admin_hub_category_project_management',
  knowledge_management: 'admin_hub_category_knowledge_management',
  user_survey: 'admin_hub_category_user_survey',
  task_management: 'admin_hub_category_task_management',
}

export const ITEM_META = {
  'print-template': {
    icon: 'print-template',
    description: 'admin_hub_module_print_template',
  },
  // ── Automation ──────────────────────────────────────────────────────────────
  'advanced-workflow': {
    icon: 'workflow',
    description: 'admin_hub_module_advanced_workflow',
    frequentlyUsed: true,
  },
  sla: {
    icon: 'sla',
    description: 'admin_hub_module_sla',
    frequentlyUsed: true,
  },
  'approval-workflow': {
    icon: 'approval-workflow',
    description: 'admin_hub_module_approval_workflow',
  },
  'event-notification': {
    icon: 'bell',
    description: 'admin_hub_module_event_notification',
    children: [
      {
        key: 'app-notification',
        titleKey: 'app_notification',
        query: { type: 'emailNotification' },
      },
      {
        key: 'sms-notification',
        titleKey: 'sms_notification',
        query: { type: 'smsNotification' },
        isVisible: (ctx) => ctx.hasModule(Constants.REQUEST),
      },
      {
        key: 'sms-gateway-configuration',
        titleKey: 'sms_gateway_configuration',
        query: { type: 'smsGatewayConfiguration' },
      },
    ],
  },
  'auto-assignment': {
    icon: 'auto-assignment',
    description: 'admin_hub_module_auto_assignment',
    badge: 'update',
  },
  scenario: {
    icon: 'scenario',
    description: 'admin_hub_module_scenario',
  },
  'incident-scheduler': {
    icon: 'calendar-alt',
    description: 'admin_hub_module_incident_scheduler',
    badge: 'new',
    frequentlyUsed: true,
  },
  'task-scheduler': {
    icon: 'task-schedule',
    description: 'admin_hub_module_task_scheduler',
    frequentlyUsed: true,
  },
  integration: {
    icon: 'integration',
    description: 'admin_hub_module_integration',
    children: [
      {
        key: 'rest-integration',
        titleKey: 'rest_integration',
        query: { tab: 'rest_integration' },
      },
      { key: 'app-integration', titleKey: 'app_integration', query: { tab: 'app_integration' } },
      { key: 'plugin', titleKey: 'plugin', query: { tab: 'plugin' } },
      { key: 'report-plugin', titleKey: 'report_plugin', query: { tab: 'reprot_plugin' } },
      {
        key: 'chat-plugin',
        titleKey: 'chat_plugin',
        query: { tab: 'chat_plugin' },
        isVisible: (ctx) => ctx.hasModule(Constants.REQUEST),
      },
      { key: 'api-credential', titleKey: 'api_credential', query: { tab: 'api_credential' } },
      { key: 'api-integration', titleKey: 'api_integration', query: { tab: 'api_integration' } },
      {
        key: 'integration-connector',
        titleKey: 'integration_connector',
        query: { tab: 'integration_connector' },
      },
      {
        key: 'webhook-endpoints',
        titleKey: 'webhook_endpoints',
        query: { tab: 'webhook_endpoints' },
      },
    ],
  },
  'custom-script': {
    icon: 'custom-script',
    description: 'admin_hub_module_custom_script',
  },

  // ── Users ────────────────────────────────────────────────────────────────────
  technicians: {
    icon: 'technicians',
    description: 'admin_hub_module_technicians',
  },
  requesters: { icon: 'requesters', description: 'admin_hub_module_requesters' },
  'user-custom-fields': {
    icon: 'user-cog',
    description: 'admin_hub_module_user_custom_fields',
  },
  'technician-group': {
    icon: 'technician-group',
    description: 'admin_hub_module_technician_group',
  },
  'requester-group': { icon: 'requester-group', description: 'admin_hub_module_requester_group' },
  roles: { icon: 'roles', description: 'admin_hub_module_roles' },
  'ldap-configurations': {
    icon: 'ldap-configurations',
    description: 'admin_hub_module_ldap_configurations',
  },
  'sso-configuration': {
    icon: 'sso-configuration',
    description: 'admin_hub_module_sso_configuration',
    // The SSO Configuration page's internal tabs (nav hidden via admin-hide-tabnav)
    // surface as nested sidebar menu items; each leaf deep-links via ?tab.
    children: [
      {
        key: 'sso-identity-provider',
        titleKey: 'identity_provider',
        titleCount: 2,
        query: { tab: 'identity_provider' },
      },
      {
        key: 'sso-user-import',
        titleKey: 'user_import',
        titleCount: 2,
        query: { tab: 'user_import' },
      },
      {
        key: 'sso-preference',
        titleKey: 'sso_preference',
        query: { tab: 'sso_preference' },
      },
    ],
  },
  'scim-provisioning': {
    icon: 'scim-provisioning',
    description: 'admin_hub_module_scim_provisioning',
  },
  'custom-sso-configuration': {
    icon: 'custom-sso-configuration',
    description: 'admin_hub_module_custom_sso_configuration',
    // Internal tabs (nav hidden via admin-hide-tabnav) surface as nested sidebar
    // menu items; each leaf deep-links via ?tab.
    children: [
      {
        key: 'custom-sso-login-provider',
        titleKey: 'login_provider',
        titleCount: 2,
        query: { tab: 'login_provider' },
      },
      {
        key: 'custom-sso-user-import',
        titleKey: 'user_import',
        titleCount: 2,
        query: { tab: 'user_import' },
      },
    ],
  },
  'access-scope': {
    // The icon asset still carries its original name.
    icon: 'custom-scope-configuration',
    description: 'admin_hub_module_access_scope',
  },

  // ── Organization ─────────────────────────────────────────────────────────────
  account: { icon: 'account', description: 'admin_hub_module_account' },
  branding: { icon: 'branding', description: 'admin_hub_module_branding' },
  departments: {
    icon: 'departments',
    description: 'admin_hub_module_departments',
  },
  locations: {
    icon: 'locations',
    description: 'admin_hub_module_locations',
  },
  'business-hours': {
    icon: 'business-hours',
    description: 'admin_hub_module_business_hours',
  },
  announcements: { icon: 'announcements', description: 'admin_hub_module_announcements' },
  'business-service': {
    icon: 'business-service',
    description: 'admin_hub_module_business_service',
  },
  'leave-mangement': {
    icon: 'leave-management',
    description: 'admin_hub_module_leave_mangement',
    children: [
      { key: 'leave-type', titleKey: 'leave_type', query: { tab: 'leave_type' } },
      {
        key: 'leave-configuration',
        titleKey: 'leave_configuration',
        query: { tab: 'leave_configuration' },
      },
    ],
  },
  'system-preference': {
    icon: 'system-preference',
    description: 'admin_hub_module_system_preference',
    children: [
      { key: 'user-preference', titleKey: 'user_preference', query: { tab: 'user_preference' } },
      {
        key: 'request-preference',
        titleKey: 'request_preference',
        query: { tab: 'request_preference' },
        isVisible: (ctx) => ctx.hasModule(Constants.REQUEST),
      },
      {
        key: 'asset-preference',
        // Mirrors the page's own tab title — "Asset / CMDB Preference" when both are licensed.
        title: (ctx) => {
          const hasAsset = ctx.hasModule(Constants.ASSET)
          const hasCmdb = ctx.hasModule(Constants.CMDB)
          const parts = []
          if (hasAsset) parts.push(__rootTc('asset'))
          if (hasAsset && hasCmdb) parts.push('/')
          if (hasCmdb) parts.push(__rootTc('cmdb'))
          parts.push(__rootTc('preference'))
          return parts.join(' ')
        },
        query: { tab: 'asset_preference' },
        isVisible: (ctx) => ctx.hasModule(Constants.ASSET, Constants.CMDB),
      },
      {
        key: 'purchase-order-preference',
        titleKey: 'purchase_order_preference',
        query: { tab: 'purchase_order_preference' },
        isVisible: (ctx) => ctx.hasModule(Constants.PURCHASE),
      },
      {
        key: 'agent-preference',
        titleKey: 'agent_preference',
        query: { tab: 'agent_preference' },
        isVisible: (ctx) => ctx.hasModule(Constants.ASSET, Constants.PATCH),
      },
      {
        key: 'survey-preference',
        titleKey: 'survey_preference',
        query: { tab: 'survey_preference' },
      },
      {
        key: 'project-preference',
        titleKey: 'project_preference',
        query: { tab: 'project_preference' },
        isVisible: (ctx) => ctx.hasModule(Constants.PROJECT),
      },
      {
        key: 'application-settings',
        titleKey: 'application_settings',
        query: { tab: 'application_settings' },
      },
      {
        key: 'search-preference',
        titleKey: 'search_preference',
        query: { tab: 'search_preference' },
      },
      {
        key: 'task-preference',
        titleKey: 'task_preference',
        query: { tab: 'task_preference' },
        isVisible: (ctx) => ctx.hasModule(Constants.TASK),
      },
      {
        key: 'contract-preference',
        titleKey: 'contract_preference',
        query: { tab: 'contract_preference' },
        isVisible: (ctx) => ctx.hasModule(Constants.CONTRACT),
      },
    ],
  },
  security: {
    icon: 'security',
    description: 'admin_hub_module_security',
    children: [
      {
        key: 'configuration-activity',
        titleKey: 'configuration_activity',
        query: { tab: 'configuration_activity' },
      },
      {
        key: 'tenant-audit',
        titleKey: 'tenant_audit',
        query: { tab: 'tenant_audit' },
        isVisible: (ctx) => ctx.multiTenant,
      },
      {
        key: 'operation-activity',
        titleKey: 'operation_activity',
        query: { tab: 'operation_activity' },
      },
      {
        key: 'pii-audit',
        titleKey: 'pii_audit',
        query: { tab: 'pii_audit' },
        isVisible: (ctx) => ctx.gdpr,
      },
      { key: 'email-audit', titleKey: 'email_audit', query: { tab: 'email_audit' } },
      { key: 'download-audit', titleKey: 'download_audit', query: { tab: 'download_audit' } },
      { key: 'password-policy', titleKey: 'password_policy', query: { tab: 'password_policy' } },
      { key: 'user-security', titleKey: 'user_security', query: { tab: 'user_security' } },
      { key: 'user-sessions', titleKey: 'user_sessions', query: { tab: 'user_sessions' } },
      {
        key: 'ip-address-restriction',
        titleKey: 'ip_address_restriction',
        query: { tab: 'ip_address_restriction' },
      },
      {
        key: 'ssl-certificate',
        titleKey: 'ssl_certificate',
        query: { tab: 'ssl_certificate' },
        // The cert is applied to the on-prem Application Service (web server / RDP), which SaaS
        // tenants do not own — mirrors the tab's own guard in organization/views/security.vue.
        isVisible: (ctx) => !ctx.isSaas,
      },
      {
        key: 'scheduled-operation-audit',
        titleKey: 'scheduled_operation_audit',
        query: { tab: 'scheduled_operation_audit' },
        isVisible: (ctx) =>
          ctx.hasModule(
            Constants.REQUEST,
            Constants.PROBLEM,
            Constants.CHANGE,
            Constants.RELEASE,
            Constants.PROJECT
          ),
      },
    ],
  },
  priority: { icon: 'priority', description: 'admin_hub_module_priority' },
  impact: { icon: 'impact', description: 'admin_hub_module_impact' },
  urgency: { icon: 'urgency', description: 'admin_hub_module_urgency' },
  'application-maintenance': {
    icon: 'application-maintenance',
    description: 'admin_hub_module_application_maintenance',
    children: [
      { key: 'data-indexing', titleKey: 'data_indexing', query: { tab: 'dataindexing' } },
      {
        key: 'language-preference',
        titleKey: 'language_preference',
        query: { tab: 'languagepreference' },
      },
      {
        key: 'database-backup',
        titleKey: 'database_backup',
        query: { tab: 'databasebackup' },
        isVisible: (ctx) => !ctx.isSaas,
      },
      {
        key: 'data-archiving',
        titleKey: 'data_archiving',
        query: { tab: 'dataarchiving' },
        isVisible: (ctx) =>
          ctx.hasModule(
            Constants.REQUEST,
            Constants.ASSET,
            Constants.PROBLEM,
            Constants.CHANGE,
            Constants.RELEASE,
            Constants.PROJECT
          ),
      },
      {
        key: 'product-license',
        titleKey: 'product_license',
        query: { tab: 'productlicense' },
        isVisible: (ctx) => ctx.defaultTenant && !ctx.isSaas,
      },
      {
        key: 'log-configuration',
        titleKey: 'log_config',
        query: { tab: 'logdownload_config' },
        isVisible: (ctx) => !ctx.isSaas,
      },
      {
        key: 'log-download',
        titleKey: 'log_download',
        query: { tab: 'logdownload' },
        isVisible: (ctx) => !ctx.isSaas,
      },
      {
        key: 'network-diagnosis',
        titleKey: 'network_diagnosis',
        query: { tab: 'network-troubleshooting' },
      },
      {
        key: 'application-stability-monitoring',
        titleKey: 'application_stability_monitoring',
        query: { tab: 'application-stability-monitoring' },
        isVisible: (ctx) => !ctx.isSaas,
      },
    ],
  },
  'proxy-server-config': {
    icon: 'proxy-server-configuration',
    description: 'admin_hub_module_proxy_server_config',
  },
  msp: { icon: 'building', description: 'admin_hub_module_msp' },
  'tenant-management': {
    icon: 'tenant-management',
    description: 'admin_hub_module_tenant_management',
  },
  'privacy-setting': {
    icon: 'privacy-settings',
    description: 'admin_hub_module_privacy_setting',
    children: [
      {
        key: 'privacy-regulations',
        titleKey: 'privacy_regulations',
        query: { tab: 'privacy_regulations' },
      },
      { key: 'user-consent', titleKey: 'user_consent', query: { tab: 'user_consent' } },
      {
        key: 'pii-fields',
        titleKey: 'pii_fields',
        query: { tab: 'pii_fields' },
        isVisible: (ctx) => ctx.gdpr,
      },
    ],
  },
  'digital-signature': {
    icon: 'digital-signature',
    description: 'admin_hub_module_digital_signature',
    children: [
      {
        key: 'signature-provider',
        titleKey: 'signature_provider',
        query: { tab: 'provider' },
        isVisible: (ctx) => ctx.hasPermission('digital-signature.provider.manage'),
      },
      {
        key: 'signature-templates',
        titleKey: 'signature_templates',
        query: { tab: 'template' },
        isVisible: (ctx) => ctx.hasPermission('digital-signature.template.manage'),
      },
    ],
  },

  // ── AI Management ────────────────────────────────────────────────────────────
  governance: {
    icon: 'governance',
    description: 'admin_hub_module_governance',
    children: [
      {
        key: 'governance-analytics',
        titleKey: 'analytics',
        query: { tab: 'analytics' },
        isVisible: (ctx) => ctx.hasModule(Constants.AI_STUDIO),
      },
      {
        key: 'governance-general',
        titleKey: 'general',
        query: { tab: 'general' },
        isVisible: (ctx) => ctx.hasModule(Constants.AI_STUDIO),
      },
      { key: 'governance-vector-store', titleKey: 'vector_store', query: { tab: 'vector_store' } },
    ],
  },
  'ai-studio': {
    icon: 'ai-studio',
    description: 'admin_hub_module_ai_studio',
  },
  'ait-text-intelligence': {
    icon: 'text-intelligence',
    description: 'admin_hub_module_ait_text_intelligence',
  },
  knowledge: {
    icon: 'knowledge-collections',
    description: 'admin_hub_module_knowledge',
  },
  'smart-suggestions': {
    icon: 'smart-suggestions',
    description: 'admin_hub_module_smart_suggestions',
  },

  // ── Support Channels ─────────────────────────────────────────────────────────
  emails: {
    icon: 'envelope',
    description: 'admin_hub_module_emails',
    // The Email Server Config page's internal tabs (nav hidden via admin-hide-tabnav)
    // surface as nested sidebar menu items; each leaf deep-links via ?tab.
    // Incoming/Preference tabs only render when the Request module is licensed
    // (page gates them with `hasRequestModule`), so mirror that with isVisible.
    children: [
      {
        key: 'email-outgoing',
        titleKey: 'outgoing_email_server',
        query: { tab: 'outgoing' },
      },
      {
        key: 'email-incoming',
        titleKey: 'incoming_email_server',
        titleCount: 2,
        query: { tab: 'incoming' },
        isVisible: (ctx) => ctx.hasModule(Constants.REQUEST),
      },
      {
        key: 'email-preference',
        titleKey: 'email_preference',
        query: { tab: 'emailpreference' },
        isVisible: (ctx) => ctx.hasModule(Constants.REQUEST),
      },
    ],
  },
  'support-portal': {
    icon: 'admin-support-portal',
    description: 'admin_hub_module_support_portal',
    children: [
      {
        key: 'support-portals',
        titleKey: 'support_portals',
        titleModule: 'it-infrastructure-module',
        query: { tab: 'support_portals' },
        isVisible: (ctx) => ctx.enableMsp,
      },
      {
        key: 'support-portal-settings',
        titleKey: 'support_portal_settings',
        titleModule: 'it-infrastructure-module',
        query: { tab: 'support_portal_settings' },
        isVisible: (ctx) => ctx.enableMsp,
      },
    ],
  },
  chat: { icon: 'chat', description: 'admin_hub_module_chat' },
  'ai-bot': {
    icon: 'virtual-agent',
    description: 'admin_hub_module_ai_bot',
    children: [
      { key: 'chat-flow', titleKey: 'chat_flow', query: { tab: 'chat_flow' } },
      {
        key: 'slack-app-config',
        titleKey: 'slack_app_config',
        query: { tab: 'slack_app_config' },
      },
      {
        key: 'teams-app-config',
        titleKey: 'teams_app_config',
        query: { tab: 'teams_app_config' },
      },
      {
        key: 'google-chat-app-config',
        titleKey: 'google_chat_app_config',
        query: { tab: 'google_chat_app_config' },
      },
      {
        key: 'telegram-app-config',
        titleKey: 'telegram_app_config',
        query: { tab: 'telegram_app_config' },
      },
      {
        key: 'messenger-app-config',
        titleKey: 'facebook_messenger_app_config',
        query: { tab: 'messenger_app_config' },
      },
      { key: 'whatsapp-config', titleKey: 'whatsapp_config', query: { tab: 'whatsapp_config' } },
      { key: 'viber-config', titleKey: 'viber_config', query: { tab: 'viber_config' } },
      { key: 'line-app-config', titleKey: 'line_app_config', query: { tab: 'line_app_config' } },
    ],
  },

  // ── Request Management ───────────────────────────────────────────────────────
  'request-form': { icon: 'request-form', description: 'admin_hub_module_request_form' },
  'request-status': { icon: 'request-status', description: 'admin_hub_module_request_status' },
  'priority-matrix': {
    icon: 'priority-matrix',
    description: 'admin_hub_module_priority_matrix',
  },
  'request-feedback': {
    icon: 'request-feedback-setting',
    description: 'admin_hub_module_request_feedback',
  },
  'response-template': {
    icon: 'response-templates',
    description: 'admin_hub_module_response_template',
  },
  'email-command-settings': {
    icon: 'email-command',
    description: 'admin_hub_module_email_command_settings',
  },
  'request-category': {
    icon: 'request-categories',
    description: 'admin_hub_module_request_category',
  },
  'request-template': {
    icon: 'request-template',
    description: 'admin_hub_module_request_template',
  },
  'feedback-form': {
    icon: 'feedback-form',
    description: 'admin_hub_module_feedback_form',
  },
  'incidnet-custom-rules': {
    icon: 'incident-custom-rules',
    description: 'admin_hub_module_incidnet_custom_rules',
  },
  'service-request-custom-rules': {
    icon: 'incident-custom-rules',
    description: 'admin_hub_module_service_request_custom_rules',
  },
  'request-form-rules': {
    icon: 'request-form-rule',
    description: 'admin_hub_module_request_form_rules',
  },
  source: { icon: 'source', description: 'admin_hub_module_source' },
  'request-model': {
    icon: 'request-model',
    description: 'admin_hub_module_request_model',
  },

  // ── Service Catalog ──────────────────────────────────────────────────────────
  'service-catalog': {
    icon: 'service-catalog',
    description: 'admin_hub_module_service_catalog',
  },

  // ── Problem Management ───────────────────────────────────────────────────────
  'problem-form': {
    icon: 'problem-form',
    description: 'admin_hub_module_problem_form',
  },
  'problem-category': {
    icon: 'request-categories',
    description: 'admin_hub_module_problem_category',
  },
  'problem-status': { icon: 'problem-status', description: 'admin_hub_module_problem_status' },
  'problem-form-rules': {
    icon: 'request-form-rule',
    description: 'admin_hub_module_problem_form_rules',
  },
  'problem-template': {
    icon: 'request-template',
    description: 'admin_hub_module_problem_template',
  },
  'problem-custom-rules': {
    icon: 'incident-custom-rules',
    description: 'admin_hub_module_problem_custom_rules',
  },
  'problem-model': {
    icon: 'problem-model',
    description: 'admin_hub_module_problem_model',
  },

  // ── Change Management ────────────────────────────────────────────────────────
  'change-form': {
    icon: 'request-form',
    description: 'admin_hub_module_change_form',
  },
  'change-status': { icon: 'tasks', description: 'admin_hub_module_change_status' },
  'change-custom-rules': {
    icon: 'incident-custom-rules',
    description: 'admin_hub_module_change_custom_rules',
  },
  'change-form-rules': {
    icon: 'request-form-rule',
    description: 'admin_hub_module_change_form_rules',
  },
  'change-type': { icon: 'list', description: 'admin_hub_module_change_type' },
  'target-environment': {
    icon: 'target-environment',
    description: 'admin_hub_module_target_environment',
  },
  'change-category': {
    icon: 'request-categories',
    description: 'admin_hub_module_change_category',
  },
  'change-template': {
    icon: 'request-template',
    description: 'admin_hub_module_change_template',
  },
  'change-risk': {
    icon: 'change-risk',
    description: 'admin_hub_module_change_risk',
  },
  'change-reason': { icon: 'change-reason', description: 'admin_hub_module_change_reason' },
  'change-model': {
    icon: 'change-model',
    description: 'admin_hub_module_change_model',
  },

  // ── Release Management ───────────────────────────────────────────────────────
  'release-form': {
    icon: 'request-form',
    description: 'admin_hub_module_release_form',
  },
  'release-status': { icon: 'tasks', description: 'admin_hub_module_release_status' },
  'release-category': {
    icon: 'request-categories',
    description: 'admin_hub_module_release_category',
  },
  'release-type': { icon: 'list', description: 'admin_hub_module_release_type' },
  'release-risk': {
    icon: 'change-risk',
    description: 'admin_hub_module_release_risk',
  },
  'release-reason': {
    icon: 'change-reason',
    description: 'admin_hub_module_release_reason',
  },
  'release-template': {
    icon: 'request-template',
    description: 'admin_hub_module_release_template',
  },
  'release-custom-rules': {
    icon: 'incident-custom-rules',
    description: 'admin_hub_module_release_custom_rules',
  },
  'release-model': {
    icon: 'project-diagram',
    description: 'admin_hub_module_release_model',
  },

  // ── Asset Management ─────────────────────────────────────────────────────────
  'asset-types': { icon: 'list', description: 'admin_hub_module_asset_types' },
  'asset-status': { icon: 'tasks', description: 'admin_hub_module_asset_status' },
  'asset-custom-rules': {
    icon: 'incident-custom-rules',
    description: 'admin_hub_module_asset_custom_rules',
  },
  'asset-form-rules': {
    icon: 'request-form-rule',
    description: 'admin_hub_module_asset_form_rules',
  },
  'asset-group': {
    icon: 'asset-groups',
    description: 'admin_hub_module_asset_group',
  },
  'software-category': {
    icon: 'request-categories',
    description: 'admin_hub_module_software_category',
  },
  'software-type': { icon: 'list', description: 'admin_hub_module_software_type' },
  'software-rules': {
    icon: 'file-signature',
    description: 'admin_hub_module_software_rules',
    children: [
      {
        key: 'software-type-settings',
        titleKey: 'software_type_settings',
        query: { tab: 'software_type_settings' },
      },
      {
        key: 'prohibited-software-rule',
        titleKey: 'prohibited_software_rule',
        query: { tab: 'prohibited_software_rule' },
      },
      {
        key: 'mandatory-software',
        titleKey: 'mandatory_software',
        query: { tab: 'mandatory_software' },
      },
      {
        key: 'software-normalization-rule',
        titleKey: 'software_normalization_rule',
        query: { tab: 'software_normalization_rule' },
      },
      {
        key: 'auto-uninstallation-policy',
        titleKey: 'auto_uninstallation_policy',
        query: { tab: 'auto_uninstallation_policy' },
      },
    ],
  },
  'software-license-custom-fields': {
    icon: 'software-license-custom-fields',
    description: 'admin_hub_module_software_license_custom_fields',
  },
  'rdp-configurations': {
    icon: 'rdp-configurations',
    description: 'admin_hub_module_rdp_configurations',
  },
  barcode: { icon: 'barcode', description: 'admin_hub_module_barcode' },
  qrcode: {
    icon: 'qrcode',
    description: 'admin_hub_module_qrcode',
    children: [
      {
        key: 'qr-code-preference',
        titleKey: 'qr_code_preference',
        query: { tab: 'qr_code_preference' },
      },
      {
        key: 'label-template',
        titleKey: 'label_template',
        query: { tab: 'label_template' },
        isVisible: (ctx) => ctx.qrCodeSupport,
      },
    ],
  },
  'asset-movement': {
    icon: 'asset-movement',
    description: 'admin_hub_module_asset_movement',
  },
  'asset-movement-form': {
    icon: 'asset-movement-custom-fields',
    description: 'admin_hub_module_asset_movement_form',
  },
  'manage-baseline': {
    icon: 'manage-baseline',
    description: 'admin_hub_module_manage_baseline',
  },
  'wake-on-lan': { icon: 'admin-wake-on-lan', description: 'admin_hub_module_wake_on_lan' },
  'asset-configuration': {
    icon: 'asset-configuration',
    description: 'admin_hub_module_asset_configuration',
  },
  'deployment-policy': {
    icon: 'rocket',
    description: 'admin_hub_module_deployment_policy',
  },
  geolocation: {
    icon: 'geolocation',
    description: 'admin_hub_module_geolocation',
    // The Geolocation page's internal tabs (nav hidden via admin-hide-tabnav)
    // surface as nested sidebar menu items; each leaf deep-links via ?tab.
    children: [
      {
        key: 'geolocation-preference',
        titleKey: 'geolocation_preference',
        query: { tab: 'geolocation_preference' },
      },
      {
        key: 'geolocation-history-preference',
        titleKey: 'geolocation_history_preference',
        query: { tab: 'geolocation_history_preference' },
      },
    ],
  },
  'asset-category': { icon: 'request-categories', description: 'admin_hub_module_asset_category' },

  // ── Supplier Management ──────────────────────────────────────────────────────
  'manufacturer-catalog': {
    icon: 'vendor-catalog',
    description: 'admin_hub_module_manufacturer_catalog',
  },
  'product-type': { icon: 'list', description: 'admin_hub_module_product_type' },
  'product-catalog': {
    icon: 'product-catalog',
    description: 'admin_hub_module_product_catalog',
  },
  'product-custom-fields': {
    icon: 'file-edit',
    description: 'admin_hub_module_product_custom_fields',
  },
  'vendor-catalog': {
    icon: 'vendor-catalog',
    description: 'admin_hub_module_vendor_catalog',
  },
  'vendor-custom-fields': {
    icon: 'file-edit',
    description: 'admin_hub_module_vendor_custom_fields',
  },
  'warranty-sync': {
    icon: 'warrantySync',
    description: 'admin_hub_module_warranty_sync',
  },
  'eosl-sync-setting': {
    icon: 'eosl-sync-setting',
    description: 'admin_hub_module_eosl_sync_setting',
    // The EOSL Sync page's internal tabs (nav hidden via admin-hide-tabnav)
    // surface as nested sidebar menu items; each leaf deep-links via ?tab.
    children: [
      {
        key: 'eosl-update-db',
        titleKey: 'update_eosl_database',
        query: { tab: 'update_eosl_db' },
      },
      {
        key: 'eosl-audit',
        titleKey: 'eosl_audit',
        query: { tab: 'eosl_audit' },
      },
    ],
  },

  // ── CMDB ─────────────────────────────────────────────────────────────────────
  'ci-types': { icon: 'list', description: 'admin_hub_module_ci_types' },
  'ci-status': { icon: 'tasks', description: 'admin_hub_module_ci_status' },
  'ci-group': { icon: 'asset-groups', description: 'admin_hub_module_ci_group' },
  'ci-custom-rules': {
    icon: 'incident-custom-rules',
    description: 'admin_hub_module_ci_custom_rules',
  },

  // ── Discovery & Agents ───────────────────────────────────────────────────────
  discovery: {
    icon: 'discovery',
    description: 'admin_hub_module_discovery',
    children: [
      {
        key: 'discovery-service',
        titleKey: 'discovery_service',
        query: { tab: 'discovery_service' },
      },
      { key: 'network-scan', titleKey: 'network_scan', query: { tab: 'networkscan' } },
      { key: 'cloud-network', titleKey: 'cloud_network', query: { tab: 'cloudnetwork' } },
      {
        key: 'private-cloud-network',
        titleKey: 'private_cloud_network',
        query: { tab: 'private_cloud_network' },
      },
      { key: 'domain-scan', titleKey: 'domain_scan', query: { tab: 'domainscan' } },
      { key: 'sccm-scan', titleKey: 'sccm_scan', query: { tab: 'sccmscan' } },
      { key: 'chromeos-scan', titleKey: 'chromeos_scan', query: { tab: 'chromeos' } },
      {
        key: 'dns-configuration',
        titleKey: 'dns_configuration',
        query: { tab: 'dns_configuration' },
        isVisible: (ctx) => ctx.hasModule(Constants.ASSET),
      },
      {
        key: 'discovery-preference-rule',
        titleKey: 'discovery_preference_rule',
        query: { tab: 'discovery_preference_rule' },
        isVisible: (ctx) => ctx.hasModule(Constants.ASSET) && ctx.hasModule(Constants.CMDB),
      },
    ],
  },
  agent: {
    icon: 'agent',
    description: 'admin_hub_module_agent',
    children: [
      {
        key: 'agent-installation',
        titleKey: 'agent_installation',
        query: { tab: 'agent_installation' },
        isVisible: (ctx) =>
          ctx.hasModule(Constants.ASSET, Constants.PATCH, Constants.CMDB, Constants.VULN),
      },
      {
        key: 'agent-build',
        titleKey: 'agent_build',
        query: { tab: 'agent_build' },
        isVisible: (ctx) =>
          ctx.hasModule(Constants.ASSET, Constants.PATCH, Constants.CMDB, Constants.VULN),
      },
      {
        key: 'agent-installation-history',
        titleKey: 'agent_installation_history',
        query: { tab: 'agent_installation_history' },
        isVisible: (ctx) =>
          ctx.hasModule(Constants.ASSET, Constants.PATCH, Constants.CMDB, Constants.VULN),
      },
      {
        key: 'agents',
        titleKey: 'agent',
        titleCount: 2,
        query: { tab: 'agents' },
        isVisible: (ctx) =>
          ctx.hasModule(Constants.ASSET, Constants.PATCH, Constants.CMDB, Constants.VULN),
      },
      {
        key: 'mobile-agents',
        titleKey: 'mobile_agent',
        titleCount: 2,
        query: { tab: 'mobile_agents' },
        isVisible: (ctx) => ctx.hasModule(Constants.ASSET, Constants.CMDB),
      },
      { key: 'discovery-poller', titleKey: 'discovery_poller', query: { tab: 'discovery_poller' } },
      {
        key: 'agent-credential-profile',
        titleKey: 'agent_credential_profile',
        query: { tab: 'agent_credential_profile' },
      },
      { key: 'agent-audit', titleKey: 'agent_audit', query: { tab: 'agent_audit' } },
    ],
  },
  'endpoint-management': {
    icon: 'admin-endpoint-management',
    description: 'admin_hub_module_endpoint_management',
    // The Endpoint Management page's internal tabs (nav hidden via admin-hide-tabnav)
    // surface as nested sidebar menu items; each leaf deep-links via ?tab.
    children: [
      {
        key: 'endpoint-scopes',
        titleKey: 'endpoint_scopes',
        query: { tab: 'endpoint_scopes' },
      },
      {
        key: 'endpoint-scope-policies',
        titleKey: 'scope_policies',
        query: { tab: 'scope_policies' },
      },
      {
        key: 'endpoint-audit',
        titleKey: 'endpoint_audit',
        query: { tab: 'endpoint_audit' },
      },
    ],
  },
  credentials: { icon: 'credentials', description: 'admin_hub_module_credentials' },
  discovery_pattern: {
    icon: 'discovery-pattern',
    description: 'admin_hub_module_discovery_pattern',
  },
  'snmp-custom-properties': {
    icon: 'snmp-custom-properties',
    description: 'admin_hub_module_snmp_custom_properties',
  },
  'ip-range-location': {
    icon: 'ip-range-location',
    description: 'admin_hub_module_ip_range_location',
  },
  'relationship-type': { icon: 'list', description: 'admin_hub_module_relationship_type' },
  'unique-identifier-settings': {
    icon: 'unique-identifier',
    description: 'admin_hub_module_unique_identifier_settings',
  },

  // ── Contract Management ──────────────────────────────────────────────────────
  'contract-type': { icon: 'list', description: 'admin_hub_module_contract_type' },
  'contract-custom-fields': {
    icon: 'file-edit',
    description: 'admin_hub_module_contract_custom_fields',
  },

  // ── Purchase Management ──────────────────────────────────────────────────────
  'purchase-custom-fields': {
    icon: 'file-edit',
    description: 'admin_hub_module_purchase_custom_fields',
  },
  'purchase-price-fields': {
    icon: 'purchase-price-fields',
    description: 'admin_hub_module_purchase_price_fields',
  },
  'gl-code': { icon: 'gl-code', description: 'admin_hub_module_gl_code' },
  'cost-center': {
    icon: 'cost-center',
    description: 'admin_hub_module_cost_center',
  },
  'purchase-custom-rules': {
    icon: 'incident-custom-rules',
    description: 'admin_hub_module_purchase_custom_rules',
  },
  address: { icon: 'map-marker-alt', description: 'admin_hub_module_address' },

  // ── Vulnerability Management ─────────────────────────────────────────────────
  'vulnerability-settings': {
    icon: 'vulnerability-settings',
    description: 'admin_hub_module_vulnerability_settings',
    children: [
      {
        key: 'vulnerability-database',
        titleKey: 'vulnerability_database',
        query: { tab: 'vulnerability_database' },
        isVisible: (ctx) => !ctx.isSaas,
      },
      {
        key: 'vulnerability-audit',
        titleKey: 'vulnerability_audit',
        query: { tab: 'vulnerability_audit' },
        isVisible: (ctx) => !ctx.isSaas,
      },
    ],
  },

  // ── Patch Management ─────────────────────────────────────────────────────────
  'patch-settings': {
    icon: 'patch-administration',
    description: 'admin_hub_module_patch_settings',
    children: [
      { key: 'patch-repository', titleKey: 'patch_repository', query: { tab: 'patch_repository' } },
      {
        key: 'application-updates',
        titleKey: 'application_updates',
        query: { tab: 'application_updates' },
      },
      { key: 'file-server', titleKey: 'file_server', query: { tab: 'file_server' } },
      {
        key: 'network-distribution',
        titleKey: 'network_distribution',
        query: { tab: 'network-distribution' },
      },
      { key: 'patch-control', titleKey: 'patch_control', query: { tab: 'patch_control' } },
      {
        key: 'os-vendor-patches',
        titleKey: 'os_vendor_patches',
        query: { tab: 'os_vendor_patches' },
      },
      {
        key: 'deployment-notification',
        titleKey: 'deployment_notification',
        query: { tab: 'deployment_notification' },
      },
      { key: 'patch-audit', titleKey: 'patch_audit', query: { tab: 'patch_audit' } },
    ],
  },
  'deployment-management': {
    icon: 'deployment-management',
    description: 'admin_hub_module_deployment_management',
    children: [
      {
        key: 'deployment-policy',
        titleKey: 'deployment_policy',
        titleCount: 2,
        query: { tab: 'deployment_policy' },
      },
      {
        key: 'remote-office',
        titleKey: 'remote_office',
        titleCount: 2,
        query: { tab: 'remote_office' },
      },
      {
        key: 'endpoint-groups',
        titleKey: 'endpoint_group',
        titleCount: 2,
        query: { tab: 'computer_groups' },
      },
    ],
  },
  'system-health-settings': {
    icon: 'system-health-settings',
    description: 'admin_hub_module_system_health_settings',
  },
  packages: { icon: 'packages', description: 'admin_hub_module_packages' },
  'registry-template': {
    icon: 'registry-template',
    description: 'admin_hub_module_registry_template',
  },

  // ── OS Deployment ────────────────────────────────────────────────────────────
  'os-deployment-images': {
    icon: 'os-image',
    description: 'admin_hub_module_os_deployment_images',
  },
  'os-deployment-deployment': {
    icon: 'rocket',
    description: 'admin_hub_module_os_deployment_deployment',
  },

  // ── Project Management ───────────────────────────────────────────────────────
  'project-roles': {
    icon: 'project-roles',
    description: 'admin_hub_module_project_roles',
  },
  'project-form': {
    icon: 'request-form',
    description: 'admin_hub_module_project_form',
  },
  'project-risk': {
    icon: 'change-risk',
    description: 'admin_hub_module_project_risk',
  },
  'project-type': {
    icon: 'list',
    description: 'admin_hub_module_project_type',
  },
  'project-custom-rules': {
    icon: 'incident-custom-rules',
    description: 'admin_hub_module_project_custom_rules',
  },

  // ── Knowledge Management ─────────────────────────────────────────────────────
  'knowledge-custom-rules': {
    icon: 'incident-custom-rules',
    description: 'admin_hub_module_knowledge_custom_rules',
  },

  // ── User Survey ──────────────────────────────────────────────────────────────
  'user-survey': {
    icon: 'user-surveys',
    description: 'admin_hub_module_user_survey',
  },
  'schedule-survey': {
    icon: 'schedule-survey',
    description: 'admin_hub_module_schedule_survey',
  },

  // ── Task Management ──────────────────────────────────────────────────────────
  'task-type': { icon: 'list', description: 'admin_hub_module_task_type' },
  'task-form': { icon: 'request-form', description: 'admin_hub_module_task_form' },
  'task-form-rules': {
    icon: 'request-form-rule',
    description: 'admin_hub_module_task_form_rules',
  },
  'task-status': { icon: 'tasks', description: 'admin_hub_module_task_status' },
}

// One-liner copy for 3rd/4th-level submodules, keyed by the child `key` built in
// buildChild(). Resolved in enrichModuleList so each sub-nav entry carries a
// `description` (shown in admin search / nested nav). English copy lives in the
// `admin-module` backend bundle under these `admin_hub_submodule_*` keys.
export const SUBMODULE_META = {
  'app-notification': 'admin_hub_submodule_app_notification',
  'sms-notification': 'admin_hub_submodule_sms_notification',
  'sms-gateway-configuration': 'admin_hub_submodule_sms_gateway_configuration',
  'rest-integration': 'admin_hub_submodule_rest_integration',
  'app-integration': 'admin_hub_submodule_app_integration',
  plugin: 'admin_hub_submodule_plugin',
  'report-plugin': 'admin_hub_submodule_report_plugin',
  'chat-plugin': 'admin_hub_submodule_chat_plugin',
  'api-credential': 'admin_hub_submodule_api_credential',
  'api-integration': 'admin_hub_submodule_api_integration',
  'integration-connector': 'admin_hub_submodule_integration_connector',
  'webhook-endpoints': 'admin_hub_submodule_webhook_endpoints',
  'sso-identity-provider': 'admin_hub_submodule_sso_identity_provider',
  'sso-user-import': 'admin_hub_submodule_sso_user_import',
  'sso-preference': 'admin_hub_submodule_sso_preference',
  'custom-sso-login-provider': 'admin_hub_submodule_custom_sso_login_provider',
  'custom-sso-user-import': 'admin_hub_submodule_custom_sso_user_import',
  'branding-details': 'admin_hub_submodule_branding_details',
  'branding-theme': 'admin_hub_submodule_branding_theme',
  'branding-support-portal': 'admin_hub_submodule_branding_support_portal',
  'branding-technician-portal': 'admin_hub_submodule_branding_technician_portal',
  'branding-static-pages': 'admin_hub_submodule_branding_static_pages',
  'leave-type': 'admin_hub_submodule_leave_type',
  'leave-configuration': 'admin_hub_submodule_leave_configuration',
  'user-preference': 'admin_hub_submodule_user_preference',
  'request-preference': 'admin_hub_submodule_request_preference',
  'asset-preference': 'admin_hub_submodule_asset_preference',
  'purchase-order-preference': 'admin_hub_submodule_purchase_order_preference',
  'agent-preference': 'admin_hub_submodule_agent_preference',
  'survey-preference': 'admin_hub_submodule_survey_preference',
  'project-preference': 'admin_hub_submodule_project_preference',
  'application-settings': 'admin_hub_submodule_application_settings',
  'search-preference': 'admin_hub_submodule_search_preference',
  'task-preference': 'admin_hub_submodule_task_preference',
  'contract-preference': 'admin_hub_submodule_contract_preference',
  'configuration-activity': 'admin_hub_submodule_configuration_activity',
  'tenant-audit': 'admin_hub_submodule_tenant_audit',
  'operation-activity': 'admin_hub_submodule_operation_activity',
  'pii-audit': 'admin_hub_submodule_pii_audit',
  'email-audit': 'admin_hub_submodule_email_audit',
  'download-audit': 'admin_hub_submodule_download_audit',
  'password-policy': 'admin_hub_submodule_password_policy',
  'user-security': 'admin_hub_submodule_user_security',
  'user-sessions': 'admin_hub_submodule_user_sessions',
  'ip-address-restriction': 'admin_hub_submodule_ip_address_restriction',
  'ssl-certificate': 'admin_hub_submodule_ssl_certificate',
  'scheduled-operation-audit': 'admin_hub_submodule_scheduled_operation_audit',
  'data-indexing': 'admin_hub_submodule_data_indexing',
  'language-preference': 'admin_hub_submodule_language_preference',
  'database-backup': 'admin_hub_submodule_database_backup',
  'data-archiving': 'admin_hub_submodule_data_archiving',
  'product-license': 'admin_hub_submodule_product_license',
  'log-configuration': 'admin_hub_submodule_log_configuration',
  'log-download': 'admin_hub_submodule_log_download',
  'network-diagnosis': 'admin_hub_submodule_network_diagnosis',
  'application-stability-monitoring': 'admin_hub_submodule_application_stability_monitoring',
  'privacy-regulations': 'admin_hub_submodule_privacy_regulations',
  'user-consent': 'admin_hub_submodule_user_consent',
  'pii-fields': 'admin_hub_submodule_pii_fields',
  'signature-provider': 'admin_hub_submodule_signature_provider',
  'signature-templates': 'admin_hub_submodule_signature_templates',
  'governance-analytics': 'admin_hub_submodule_governance_analytics',
  'governance-general': 'admin_hub_submodule_governance_general',
  'governance-vector-store': 'admin_hub_submodule_governance_vector_store',
  'email-outgoing': 'admin_hub_submodule_email_outgoing',
  'email-incoming': 'admin_hub_submodule_email_incoming',
  'email-preference': 'admin_hub_submodule_email_preference',
  'support-portals': 'admin_hub_submodule_support_portals',
  'support-portal-settings': 'admin_hub_submodule_support_portal_settings',
  'chat-flow': 'admin_hub_submodule_chat_flow',
  'slack-app-config': 'admin_hub_submodule_slack_app_config',
  'teams-app-config': 'admin_hub_submodule_teams_app_config',
  'google-chat-app-config': 'admin_hub_submodule_google_chat_app_config',
  'telegram-app-config': 'admin_hub_submodule_telegram_app_config',
  'messenger-app-config': 'admin_hub_submodule_messenger_app_config',
  'whatsapp-config': 'admin_hub_submodule_whatsapp_config',
  'viber-config': 'admin_hub_submodule_viber_config',
  'line-app-config': 'admin_hub_submodule_line_app_config',
  'incident-resolved-rules': 'admin_hub_submodule_incident_resolved_rules',
  'incident-closed-rules': 'admin_hub_submodule_incident_closed_rules',
  'incident-required-note-rules': 'admin_hub_submodule_incident_required_note_rules',
  'incident-show-dialog-rules': 'admin_hub_submodule_incident_show_dialog_rules',
  'incident-add-working-rules': 'admin_hub_submodule_incident_add_working_rules',
  'service-request-resolved-rules': 'admin_hub_submodule_service_request_resolved_rules',
  'service-request-closed-rules': 'admin_hub_submodule_service_request_closed_rules',
  'service-request-required-note-rules': 'admin_hub_submodule_service_request_required_note_rules',
  'service-request-show-dialog-rules': 'admin_hub_submodule_service_request_show_dialog_rules',
  'service-request-add-working-rules': 'admin_hub_submodule_service_request_add_working_rules',
  'print-template-request': 'admin_hub_submodule_print_template_request',
  'problem-resolved-rules': 'admin_hub_submodule_problem_resolved_rules',
  'problem-closed-rules': 'admin_hub_submodule_problem_closed_rules',
  'problem-required-note-rules': 'admin_hub_submodule_problem_required_note_rules',
  'problem-show-dialog-rules': 'admin_hub_submodule_problem_show_dialog_rules',
  'problem-add-working-rules': 'admin_hub_submodule_problem_add_working_rules',
  'change-submitted-rules': 'admin_hub_submodule_change_submitted_rules',
  'change-planning-rules': 'admin_hub_submodule_change_planning_rules',
  'change-implementation-rules': 'admin_hub_submodule_change_implementation_rules',
  'change-review-rules': 'admin_hub_submodule_change_review_rules',
  'change-required-note-rules': 'admin_hub_submodule_change_required_note_rules',
  'change-show-dialog-rules': 'admin_hub_submodule_change_show_dialog_rules',
  'change-add-working-rules': 'admin_hub_submodule_change_add_working_rules',
  'print-template-change': 'admin_hub_submodule_print_template_change',
  'release-submitted-rules': 'admin_hub_submodule_release_submitted_rules',
  'release-planning-rules': 'admin_hub_submodule_release_planning_rules',
  'release-build-rules': 'admin_hub_submodule_release_build_rules',
  'release-testing-rules': 'admin_hub_submodule_release_testing_rules',
  'release-deployment-rules': 'admin_hub_submodule_release_deployment_rules',
  'release-review-rules': 'admin_hub_submodule_release_review_rules',
  'release-required-note-rules': 'admin_hub_submodule_release_required_note_rules',
  'release-show-dialog-rules': 'admin_hub_submodule_release_show_dialog_rules',
  'release-add-working-rules': 'admin_hub_submodule_release_add_working_rules',
  'software-type-settings': 'admin_hub_submodule_software_type_settings',
  'prohibited-software-rule': 'admin_hub_submodule_prohibited_software_rule',
  'mandatory-software': 'admin_hub_submodule_mandatory_software',
  'software-normalization-rule': 'admin_hub_submodule_software_normalization_rule',
  'auto-uninstallation-policy': 'admin_hub_submodule_auto_uninstallation_policy',
  'qr-code-preference': 'admin_hub_submodule_qr_code_preference',
  'label-template': 'admin_hub_submodule_label_template',
  'geolocation-preference': 'admin_hub_submodule_geolocation_preference',
  'geolocation-history-preference': 'admin_hub_submodule_geolocation_history_preference',
  'print-template-asset': 'admin_hub_submodule_print_template_asset',
  'print-template-asset_movement': 'admin_hub_submodule_print_template_asset_movement',
  'eosl-update-db': 'admin_hub_submodule_eosl_update_db',
  'eosl-audit': 'admin_hub_submodule_eosl_audit',
  'discovery-service': 'admin_hub_submodule_discovery_service',
  'network-scan': 'admin_hub_submodule_network_scan',
  'cloud-network': 'admin_hub_submodule_cloud_network',
  'private-cloud-network': 'admin_hub_submodule_private_cloud_network',
  'domain-scan': 'admin_hub_submodule_domain_scan',
  'sccm-scan': 'admin_hub_submodule_sccm_scan',
  'chromeos-scan': 'admin_hub_submodule_chromeos_scan',
  'dns-configuration': 'admin_hub_submodule_dns_configuration',
  'discovery-preference-rule': 'admin_hub_submodule_discovery_preference_rule',
  'agent-installation': 'admin_hub_submodule_agent_installation',
  'agent-build': 'admin_hub_submodule_agent_build',
  'agent-installation-history': 'admin_hub_submodule_agent_installation_history',
  agents: 'admin_hub_submodule_agents',
  'mobile-agents': 'admin_hub_submodule_mobile_agents',
  'discovery-poller': 'admin_hub_submodule_discovery_poller',
  'agent-credential-profile': 'admin_hub_submodule_agent_credential_profile',
  'agent-audit': 'admin_hub_submodule_agent_audit',
  'endpoint-scopes': 'admin_hub_submodule_endpoint_scopes',
  'endpoint-scope-policies': 'admin_hub_submodule_endpoint_scope_policies',
  'endpoint-audit': 'admin_hub_submodule_endpoint_audit',
  'purchase-sent-for-approval-rules': 'admin_hub_submodule_purchase_sent_for_approval_rules',
  'purchase-close-rules': 'admin_hub_submodule_purchase_close_rules',
  'purchase-required-note-rules': 'admin_hub_submodule_purchase_required_note_rules',
  'purchase-show-dialog-rules': 'admin_hub_submodule_purchase_show_dialog_rules',
  'print-template-purchase': 'admin_hub_submodule_print_template_purchase',
  'vulnerability-database': 'admin_hub_submodule_vulnerability_database',
  'vulnerability-audit': 'admin_hub_submodule_vulnerability_audit',
  'patch-repository': 'admin_hub_submodule_patch_repository',
  'application-updates': 'admin_hub_submodule_application_updates',
  'file-server': 'admin_hub_submodule_file_server',
  'network-distribution': 'admin_hub_submodule_network_distribution',
  'patch-control': 'admin_hub_submodule_patch_control',
  'os-vendor-patches': 'admin_hub_submodule_os_vendor_patches',
  'deployment-notification': 'admin_hub_submodule_deployment_notification',
  'patch-audit': 'admin_hub_submodule_patch_audit',
  'deployment-policy': 'admin_hub_submodule_deployment_policy',
  'remote-office': 'admin_hub_submodule_remote_office',
  'endpoint-groups': 'admin_hub_submodule_endpoint_groups',
  'project-planning-rules': 'admin_hub_submodule_project_planning_rules',
  'project-implementation-rules': 'admin_hub_submodule_project_implementation_rules',
  'project-required-note-rules': 'admin_hub_submodule_project_required_note_rules',
  'project-show-dialog-rules': 'admin_hub_submodule_project_show_dialog_rules',
  'project-add-working-rules': 'admin_hub_submodule_project_add_working_rules',
  'knowledge-publish-rules': 'admin_hub_submodule_knowledge_publish_rules',
  'knowledge-delete-rules': 'admin_hub_submodule_knowledge_delete_rules',
  'knowledge-restore-rules': 'admin_hub_submodule_knowledge_restore_rules',
}

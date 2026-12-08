import Constants from '@constants'
import moduleManager from '@modules'
import IntersectionWith from 'lodash/intersectionWith'
import IsEqual from 'lodash/isEqual'

import { __rootT, __rootTc, __mt } from './admin-module-map/translators'
import { __printTemplateChildren, buildChild } from './admin-module-map/helpers'
import { CATEGORY_META, ITEM_META, SUBMODULE_META } from './admin-module-map/meta'
import { ITEM_DOC_LINKS, SUBMODULE_DOC_LINKS } from './admin-module-map/doc-links'
import { getLicensedScopeModules } from '@/modules/access-scope/helper/access-scope-available-modules'

const __rawModuleList = () => [
  {
    key: 'automation',
    heading: __rootT('automation'),
    iconProps: {
      name: 'automation',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.automation') >= 0
    },
    items: [
      {
        key: 'advanced-workflow',
        title: __rootT('workflow'),
        action: moduleManager.getModuleRoute('advanced-workflow'),
        disable: false,
      },
      {
        key: 'sla',
        title: __rootT('sla'),
        disable: false,
        action: moduleManager.getModuleRoute('sla'),
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0,
      },
      {
        key: 'approval-workflow',
        title: `${__rootTc('approval_workflow')}`,
        action: moduleManager.getModuleRoute('approval'),
        disable: false,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0 ||
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        key: 'event-notification',
        title: __rootTc('event_notifications'),
        disable: false,
        action: moduleManager.getModuleRoute('event-notifications'),
      },
      {
        key: 'auto-assignment',
        title: __rootT('auto_assignment'),
        disable: false,
        action: moduleManager.getModuleRoute('auto-assignment'),
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0,
      },
      {
        key: 'scenario',
        title: __rootT('scenario'),
        disable: false,
        action: moduleManager.getModuleRoute('scenario'),
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0,
      },
      {
        key: 'incident-scheduler',
        title: __rootTc('incident_scheduler', 2),
        disable: false,
        action: moduleManager.getModuleRoute('auto-ticket-create'),
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0,
      },
      {
        key: 'task-scheduler',
        title: __rootTc('task_schedule', 2),
        disable: false,
        action: moduleManager.getModuleRoute('auto-task-create'),
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.TASK) >= 0,
      },
      {
        key: 'integration',
        title: __rootTc('integration', 2),
        action: moduleManager.getModuleRoute('integration'),
      },
      {
        key: 'custom-script',
        title: `${__rootTc('custom_script')}`,
        // No moduleName param — the custom-script route is paramless. Passing one made
        // matchesRoute() fail, which marked the page full-page and collapsed the sidebar.
        action: moduleManager.getModuleRoute('form-rules', 'custom-script'),
        isModuleAvailable: (allAvailableModule) => {
          return (
            allAvailableModule.indexOf(Constants.REQUEST) >= 0 ||
            allAvailableModule.indexOf(Constants.CHANGE) >= 0
          )
        },
      },
    ],
  },
  {
    key: 'users',
    heading: __rootTc('user', 2),
    iconProps: {
      name: 'users-admin',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.users') >= 0
    },
    items: [
      {
        key: 'technicians',
        title: __rootTc('technician', 2),
        disable: false,
        action: moduleManager.getModuleRoute('users', undefined, {
          params: { userType: 'technician' },
        }),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.user.view') >= 0
        },
      },
      {
        key: 'requesters',
        title: __rootTc('requester', 2),
        disable: false,
        action: moduleManager.getModuleRoute('users', undefined, {
          params: { userType: 'requester' },
        }),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.user.view') >= 0
        },
      },
      {
        key: 'user-custom-fields',
        title: __rootTc('user_form'),
        disable: false,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: 'user' },
        }),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.user.custom_field') >= 0
        },
      },
      {
        key: 'technician-group',
        title: `${__rootTc('technician_groups')}`,
        disable: false,
        action: moduleManager.getModuleRoute('user-groups', undefined, {
          params: { groupType: 'technician' },
        }),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.user.users_groups') >= 0
        },
      },
      {
        key: 'requester-group',
        title: `${__rootTc('requester_groups')}`,
        disable: false,
        action: moduleManager.getModuleRoute('user-groups', undefined, {
          params: { groupType: 'requester' },
        }),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.user.users_groups') >= 0
        },
      },
      {
        key: 'roles',
        title: __rootTc('role', 2),
        disable: false,
        action: moduleManager.getModuleRoute('roles'),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.user.users_roles') >= 0
        },
      },
      {
        key: 'access-scope',
        title: `${__rootT('access_scope')}`,
        disable: false,
        action: moduleManager.getModuleRoute('access-scope'),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.user.access_scope') >= 0
        },
        isModuleAvailable: (allAvailableModule) =>
          getLicensedScopeModules(allAvailableModule).length > 0,
      },
      {
        key: 'ldap-configurations',
        title: `${__rootT('ldap_configurations')}`,
        disable: false,
        action: moduleManager.getModuleRoute('it-infrastructure', 'ldap-configurations'),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.user.users_ldap') >= 0
        },
      },
      {
        key: 'sso-configuration',
        title: `${__rootT('sso_configuration')}`,
        disable: false,
        action: moduleManager.getModuleRoute('it-infrastructure', 'sso-configuration'),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.user.users_sso') >= 0
        },
      },
      {
        key: 'scim-provisioning',
        title: `${__rootT('scim_provisioning')}`,
        disable: false,
        action: moduleManager.getModuleRoute('it-infrastructure', 'scim-provisioning'),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.user.manage_scim_provisioning') >= 0
        },
      },
      {
        key: 'custom-sso-configuration',
        title: `${__rootT('custom_sso_configuration')}`,
        disable: false,
        action: moduleManager.getModuleRoute('it-infrastructure', 'custom-sso-configuration'),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.user.users_sso') >= 0
        },
      },
    ],
  },
  {
    key: 'organization',
    heading: __rootT('organization'),
    iconProps: {
      name: 'organization-admin',
    },
    colSize: 6,
    splitItems: 2,
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.organization') >= 0
    },
    items: [
      {
        key: 'account',
        title: __rootTc('account'),
        action: moduleManager.getModuleRoute('organization', 'account'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.account') >= 0,
        disable: false,
      },
      {
        key: 'branding',
        title: __rootTc('branding'),
        action: moduleManager.getModuleRoute('organization', 'branding'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.branding') >= 0,
        disable: false,
        // The Branding page's two top tabs (Details / Theme) surface as nested
        // sidebar menu items. Theme expands one level deeper into its portal
        // sub-sections. Each leaf deep-links via ?tab/?section; usage rolls up to
        // the parent `branding` key.
        children: [
          {
            key: 'branding-details',
            title: __rootT('branding_details'),
            action: moduleManager.getModuleRoute('organization', 'branding', {
              query: { tab: 'details' },
            }),
          },
          {
            key: 'branding-theme',
            title: __rootTc('theme'),
            action: moduleManager.getModuleRoute('organization', 'branding', {
              query: { tab: 'theme', section: 'support_portal' },
            }),
            children: [
              {
                key: 'branding-support-portal',
                title: __rootT('support_portal_theme'),
                action: moduleManager.getModuleRoute('organization', 'branding', {
                  query: { tab: 'theme', section: 'support_portal' },
                }),
              },
              {
                key: 'branding-technician-portal',
                title: __rootT('technician_portal_theme'),
                action: moduleManager.getModuleRoute('organization', 'branding', {
                  query: { tab: 'theme', section: 'technician_portal' },
                }),
              },
              {
                key: 'branding-static-pages',
                title: __rootTc('static_pages'),
                action: moduleManager.getModuleRoute('organization', 'branding', {
                  query: { tab: 'theme', section: 'static_pages' },
                }),
              },
            ],
          },
        ],
      },
      {
        key: 'departments',
        title: __rootTc('department', 2),
        disable: false,
        action: moduleManager.getModuleRoute('organization', 'department'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.departments') >= 0,
      },
      {
        key: 'locations',
        title: __rootTc('location', 2),
        disable: false,
        action: moduleManager.getModuleRoute('organization', 'location'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.locations') >= 0,
      },
      {
        key: 'business-hours',
        title: `${__rootTc('business_hours')}`,
        disable: false,
        action: moduleManager.getModuleRoute('business-hours'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.business_hours') >= 0,
      },
      {
        key: 'announcements',
        title: __rootTc('announcement', 2),
        action: moduleManager.getModuleRoute('organization', 'announcement'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.announcements') >= 0,
        disable: false,
      },
      {
        key: 'business-service',
        title: __rootTc('business_service'),
        action: moduleManager.getModuleRoute('business-service'),
        disable: false,
        isModuleAvailable: (allAvailableModule) => {
          const isAvailable = IntersectionWith(
            [
              Constants.PROBLEM,
              Constants.CHANGE,
              Constants.RELEASE,
              Constants.ASSET,
              Constants.CMDB,
            ],
            allAvailableModule,
            IsEqual
          )
          return !!isAvailable.length
        },
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.business_service') >= 0,
      },
      {
        key: 'leave-mangement',
        title: `${__rootT('leave_management')}`,
        disable: false,
        action: moduleManager.getModuleRoute('organization', 'leave-management'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.leave_management') >= 0,
      },
      {
        key: 'system-preference',
        title: __rootTc('system_preference'),
        action: moduleManager.getModuleRoute('organization', 'system-preference'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.system_preference') >= 0,
        disable: false,
      },
      {
        key: 'security',
        title: __rootTc('security'),
        action: moduleManager.getModuleRoute('organization', 'security'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.security') >= 0,
        disable: false,
      },
      {
        key: 'priority',
        title: __rootTc('priority'),
        action: moduleManager.getModuleRoute('organization', 'priority'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.priority') >= 0,
        disable: false,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0 ||
          allAvailableModule.indexOf(Constants.PROBLEM) >= 0 ||
          allAvailableModule.indexOf(Constants.CHANGE) >= 0 ||
          allAvailableModule.indexOf(Constants.RELEASE) >= 0 ||
          allAvailableModule.indexOf(Constants.PROJECT) >= 0,
      },
      {
        key: 'impact',
        title: __rootTc('impact'),
        action: moduleManager.getModuleRoute('organization', 'impact'),
        disable: false,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0 ||
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.impact') >= 0,
      },
      {
        key: 'urgency',
        title: __rootTc('urgency'),
        action: moduleManager.getModuleRoute('organization', 'urgency'),
        disable: false,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.urgency') >= 0,
      },
      {
        key: 'application-maintenance',
        title: `${__rootTc('application_maintenance')}`,
        disable: false,
        action: moduleManager.getModuleRoute('support-console'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.application_maintenance') >= 0,
      },
      {
        key: 'proxy-server-config',
        title: __rootTc('proxy_server_configuration'),
        action: moduleManager.getModuleRoute('organization', 'proxy-server-config'),
        disable: false,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.proxy_server_configuration') >= 0,
      },
      {
        key: 'msp',
        title: __rootTc('msp'),
        action: moduleManager.getModuleRoute('organization', 'msp'),
        disable: false,
        mspEnabled: (mspEnabled) => mspEnabled,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.managed_services_providers') >= 0,
      },
      {
        key: 'tenant-management',
        title: `${__rootTc('tenant_management')}`,
        action: moduleManager.getModuleRoute('organization', 'tenant-management'),
        disable: false,
        multiTenantEnabled: (multiTenantEnabled) => multiTenantEnabled,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.can_manage_tenant_management') >= 0,
      },
      {
        key: 'privacy-setting',
        title: `${__rootTc('privacy_setting')}`,
        action: moduleManager.getModuleRoute('organization', 'privacy-setting'),
        disable: false,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.organization.manage_privacy_setting') >= 0,
      },
      {
        key: 'digital-signature',
        title: __rootT('digital_signature'),
        disable: false,
        action: { name: 'digital-signature-provider' },
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.organization.digital_signature') >= 0
        },
      },
    ],
  },
  {
    key: 'ai-management',
    heading: __rootT('ai'),
    iconProps: {
      name: 'ai',
    },
    hasAiLicense: (hasAiLicense) => hasAiLicense,
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.ai') >= 0
    },
    items: [
      {
        key: 'governance',
        title: `${__rootT('governance')}`,
        disable: false,
        action: moduleManager.getModuleRoute('admin', 'governance'),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.ai.governance') >= 0
        },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.AI_STUDIO) >= 0 ||
          allAvailableModule.indexOf(Constants.AI_TEXT_INTELLIGENCE) >= 0,
      },
      {
        key: 'ai-studio',
        title: `${__rootT('ai_studio')}`,
        disable: false,
        action: moduleManager.getModuleRoute('ai-studio'),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.ai.studio') >= 0
        },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.AI_STUDIO) >= 0,
      },
      {
        key: 'ait-text-intelligence',
        title: `${__rootT('ai_text_intelligence')}`,
        disable: false,
        action: moduleManager.getModuleRoute('admin', 'ai-text-intelligence'),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.ai.text_intelligence') >= 0
        },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.AI_TEXT_INTELLIGENCE) >= 0,
      },
      {
        key: 'knowledge',
        title: `${__rootT('knowledge_collection')}`,
        disable: false,
        action: moduleManager.getModuleRoute('ai-knowledge'),
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.ai.knowledge') >= 0
        },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.AI_STUDIO) >= 0,
      },
      {
        key: 'smart-suggestions',
        title: `${__rootT('smart_suggestions')}`,
        disable: false,
        action: moduleManager.getModuleRoute('smart-suggestions', undefined, {
          query: { type: Constants.REQUEST },
        }),
        aiEnabled: (aiEnabled) => aiEnabled,
      },
    ],
  },
  {
    key: 'it_infrastructure',
    heading: __rootTc('support_channel', 2),
    iconProps: {
      name: 'support-channels-admin',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.support_channels') >= 0
    },
    items: [
      {
        key: 'emails',
        title: `${__rootTc('email', 2)}`,
        disable: false,
        action: moduleManager.getModuleRoute('it-infrastructure', 'email-server-config'),
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0 ||
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.PROJECT) >= 0 ||
          allAvailableModule.indexOf(Constants.PATCH) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0 ||
          allAvailableModule.indexOf(Constants.VULN) >= 0,
      },
      {
        key: 'support-portal',
        title: `${__rootT('support_portal')}`,
        disable: false,
        action: moduleManager.getModuleRoute('it-infrastructure', 'support-portal'),
      },
      {
        key: 'chat',
        title: `${__rootT('chat')}`,
        disable: false,
        action: moduleManager.getModuleRoute('it-infrastructure', 'chat'),
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0 &&
          allAvailableModule.indexOf(Constants.CHAT) >= 0,
      },
      {
        key: 'ai-bot',
        title: `${__rootTc('ai_bot')}`,
        disable: false,
        action: moduleManager.getModuleRoute('it-infrastructure', 'ai-bot'),
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0 &&
          allAvailableModule.indexOf(Constants.CHAT) >= 0 &&
          allAvailableModule.indexOf(Constants.CHATBOT) >= 0,
      },
    ],
  },
  {
    key: 'request_management',
    heading: `${__rootTc('request_management')}`,
    iconProps: {
      name: 'ticket-alt',
    },
    colSize: 6,
    splitItems: 2,
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.request_management') >= 0
    },
    isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.REQUEST) >= 0,
    items: [
      {
        key: 'request-form',
        title: `${__rootT('module_form', { module: __rootTc('request') })}`,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: Constants.REQUEST },
        }),
        disable: false,
      },
      {
        key: 'request-status',
        title: `${__rootT('module_status', { module: __rootTc('request') })}`,
        action: moduleManager.getModuleRoute('status', undefined, {
          query: { type: Constants.REQUEST },
        }),
      },
      {
        key: 'priority-matrix',
        title: __rootT('priority_matrix'),
        action: moduleManager.getModuleRoute('request-management', 'matrix'),
        disable: false,
      },
      {
        key: 'request-feedback',
        title: `${__rootTc('request_feedback_setting')} `,
        action: moduleManager.getModuleRoute('request-management', 'feedback_setting'),
        disable: false,
      },
      {
        key: 'response-template',
        title: __rootTc('response_template', 2),
        action: moduleManager.getModuleRoute('response-template'),
        disable: false,
      },
      {
        key: 'email-command-settings',
        title: __rootTc('email_command_settings'),
        action: moduleManager.getModuleRoute('request-management', 'email_command_settings'),
        disable: false,
      },
      {
        key: 'request-category',
        title: `${__rootTc('request_category', 2)}`,
        action: moduleManager.getModuleRoute('category', undefined, {
          query: { type: Constants.REQUEST },
        }),
        disable: false,
      },
      {
        key: 'request-template',
        title: `${__rootTc('request_template', 2)} `,
        action: moduleManager.getModuleRoute('templates', undefined, {
          query: { type: Constants.REQUEST },
        }),
        disable: false,
      },
      {
        key: 'feedback-form',
        title: `${__rootTc('feedback_form')}`,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: 'feedback' },
        }),
        disable: false,
      },
      {
        key: 'incidnet-custom-rules',
        title: `${__rootTc('incident_custom_rules')}`,
        action: moduleManager.getModuleRoute('custom-rules', undefined, {
          query: { type: Constants.REQUEST },
        }),
        disable: false,
        children: [
          {
            key: 'incident-resolved-rules',
            title: __rootT('resolution_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.REQUEST, subType: 'resolved' },
            }),
          },
          {
            key: 'incident-closed-rules',
            title: __rootT('closure_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.REQUEST, subType: 'closed' },
            }),
          },
          {
            key: 'incident-required-note-rules',
            title: __rootT('required_note_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.REQUEST, subType: 'required_note' },
            }),
          },
          {
            key: 'incident-show-dialog-rules',
            title: __rootT('show_dialog_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.REQUEST, subType: 'show_dialog' },
            }),
          },
          {
            key: 'incident-add-working-rules',
            title: __rootT('add_working_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.REQUEST, subType: 'add_working' },
            }),
          },
        ],
      },
      {
        key: 'service-request-custom-rules',
        title: `${__rootT('module_custom_rules', {
          module: __rootTc('service_request'),
        })}`,
        action: moduleManager.getModuleRoute('custom-rules', undefined, {
          query: { type: Constants.SERVICE_CATALOG },
        }),
        disable: false,
        isModuleEnabledForUser(userAllowedModules) {
          return userAllowedModules.indexOf('admin.service_catalog') >= 0
        },
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.SERVICE_CATALOG) >= 0,
        children: [
          {
            key: 'service-request-resolved-rules',
            title: __rootT('resolution_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.SERVICE_CATALOG, subType: 'resolved' },
            }),
          },
          {
            key: 'service-request-closed-rules',
            title: __rootT('closure_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.SERVICE_CATALOG, subType: 'closed' },
            }),
          },
          {
            key: 'service-request-required-note-rules',
            title: __rootT('required_note_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.SERVICE_CATALOG, subType: 'required_note' },
            }),
          },
          {
            key: 'service-request-show-dialog-rules',
            title: __rootT('show_dialog_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.SERVICE_CATALOG, subType: 'show_dialog' },
            }),
          },
          {
            key: 'service-request-add-working-rules',
            title: __rootT('add_working_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.SERVICE_CATALOG, subType: 'add_working' },
            }),
          },
        ],
      },
      {
        key: 'request-form-rules',
        title: `${__rootT('module_form_rule', {
          module: __rootTc('request'),
        })}`,
        action: moduleManager.getModuleRoute('form-rules', undefined, {
          params: { moduleName: Constants.REQUEST },
        }),
        disable: false,
      },
      {
        key: 'source',
        title: __rootTc('source'),
        action: moduleManager.getModuleRoute('request-management', 'source'),
        disable: false,
      },
      {
        key: 'request-model',
        title: `${__rootT('module_model', { module: __rootTc('request') })}`,
        action: moduleManager.getModuleRoute('change-model', undefined, {
          params: { moduleName: 'request' },
        }),
        disable: false,
      },
      {
        key: 'print-template',
        title: `${__rootTc('print_template')}`,
        description: __mt('admin_hub_submodule_print_template_request'),
        action: moduleManager.getModuleRoute('print-template', '', {
          query: { type: Constants.REQUEST },
        }),
      },
    ],
  },
  {
    key: 'service_catalog',
    heading: __rootT('service_catalog'),
    iconProps: {
      name: 'request-service',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.service_catalog') >= 0
    },
    isModuleAvailable: (allAvailableModule) =>
      allAvailableModule.indexOf(Constants.SERVICE_CATALOG) >= 0,
    items: [
      {
        key: 'service-catalog',
        title: __rootT('service_catalog'),
        action: moduleManager.getModuleRoute('service-catalog'),
        disable: false,
      },
    ],
  },
  {
    key: 'problem_management',
    heading: `${__rootTc('problem')} ${__rootT('management')}`,
    iconProps: {
      name: 'problem',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.problem_management') >= 0
    },
    isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.PROBLEM) >= 0,
    items: [
      {
        key: 'problem-form',
        title: `${__rootT('module_form', { module: __rootTc('problem') })}`,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: 'problem' },
        }),
        disable: false,
      },
      {
        key: 'problem-category',
        title: `${__rootT('module_category', {
          module: __rootTc('problem'),
        })}`,
        action: moduleManager.getModuleRoute('category', undefined, {
          query: { type: 'problem' },
        }),
        disable: false,
      },
      {
        key: 'problem-status',
        title: `${__rootT('module_status', { module: __rootTc('problem') })}`,
        action: moduleManager.getModuleRoute('status', undefined, {
          query: { type: 'problem' },
        }),
      },
      {
        key: 'problem-form-rules',
        title: `${__rootT('module_form_rule', {
          module: __rootTc('problem'),
        })}`,
        action: moduleManager.getModuleRoute('form-rules', undefined, {
          params: { moduleName: Constants.PROBLEM },
        }),
        disable: false,
      },
      {
        key: 'problem-template',
        title: `${__rootT('module_template', {
          module: __rootTc('problem'),
        })}`,
        action: moduleManager.getModuleRoute('templates', undefined, {
          query: { type: 'problem' },
        }),
        disable: false,
      },
      {
        key: 'problem-custom-rules',
        title: `${__rootT('module_custom_rules', {
          module: __rootTc('problem'),
        })}`,
        action: moduleManager.getModuleRoute('custom-rules', undefined, {
          query: { type: 'problem' },
        }),
        disable: false,
        children: [
          {
            key: 'problem-resolved-rules',
            title: __rootT('resolution_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'problem', subType: 'resolved' },
            }),
          },
          {
            key: 'problem-closed-rules',
            title: __rootT('closure_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'problem', subType: 'closed' },
            }),
          },
          {
            key: 'problem-required-note-rules',
            title: __rootT('required_note_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'problem', subType: 'required_note' },
            }),
          },
          {
            key: 'problem-show-dialog-rules',
            title: __rootT('show_dialog_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'problem', subType: 'show_dialog' },
            }),
          },
          {
            key: 'problem-add-working-rules',
            title: __rootT('add_working_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'problem', subType: 'add_working' },
            }),
          },
        ],
      },
      {
        key: 'problem-model',
        title: `${__rootT('module_model', { module: __rootTc('problem') })}`,
        action: moduleManager.getModuleRoute('change-model', undefined, {
          params: { moduleName: 'problem' },
        }),
        disable: false,
      },
      {
        key: 'print-template',
        title: `${__rootTc('print_template')}`,
        description: __mt('admin_hub_submodule_print_template_problem'),
        action: moduleManager.getModuleRoute('print-template', '', {
          query: { type: Constants.PROBLEM },
        }),
      },
    ],
  },
  {
    key: 'change_management',
    heading: `${__rootTc('change_management')}`,
    colSize: 6,
    splitItems: 2,
    iconProps: {
      name: 'change',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.change_management') >= 0
    },
    isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.CHANGE) >= 0,
    items: [
      {
        key: 'change-form',
        title: `${__rootT('module_form', { module: __rootTc('change') })}`,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: 'change' },
        }),
        disable: false,
      },
      {
        key: 'change-status',
        title: `${__rootT('module_status', { module: __rootTc('change') })}`,
        action: moduleManager.getModuleRoute('status', undefined, {
          query: { type: 'change' },
        }),
      },
      {
        key: 'change-custom-rules',
        title: `${__rootT('module_custom_rules', {
          module: __rootTc('change'),
        })}`,
        action: moduleManager.getModuleRoute('custom-rules', undefined, {
          query: { type: 'change' },
        }),
        disable: false,
        children: [
          {
            key: 'change-submitted-rules',
            title: __rootT('submitted_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'change', subType: 'submitted' },
            }),
          },
          {
            key: 'change-planning-rules',
            title: __rootT('planning_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'change', subType: 'planning' },
            }),
          },
          {
            key: 'change-implementation-rules',
            title: __rootT('implementation_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'change', subType: 'implementation' },
            }),
          },
          {
            key: 'change-review-rules',
            title: __rootT('review_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'change', subType: 'review' },
            }),
          },
          {
            key: 'change-required-note-rules',
            title: __rootT('required_note_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'change', subType: 'required_note' },
            }),
          },
          {
            key: 'change-show-dialog-rules',
            title: __rootT('show_dialog_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'change', subType: 'show_dialog' },
            }),
          },
          {
            key: 'change-add-working-rules',
            title: __rootT('add_working_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'change', subType: 'add_working' },
            }),
          },
        ],
      },
      {
        key: 'change-form-rules',
        title: `${__rootT('module_form_rule', {
          module: __rootTc('change'),
        })}`,
        action: moduleManager.getModuleRoute('form-rules', undefined, {
          params: { moduleName: Constants.CHANGE },
        }),
        disable: false,
      },
      {
        key: 'change-type',
        title: `${__rootTc('change_type', 2)}`,
        disable: false,
        action: moduleManager.getModuleRoute('change-management', 'change-type'),
      },
      {
        key: 'target-environment',
        title: `${__rootTc('target_environment')}`,
        disable: false,
        action: moduleManager.getModuleRoute('change-management', 'target-environment'),
      },
      {
        key: 'change-category',
        title: `${__rootT('module_category', { module: __rootTc('change') })}`,
        action: moduleManager.getModuleRoute('category', undefined, {
          query: { type: 'change' },
        }),
        disable: false,
      },
      {
        key: 'change-template',
        title: `${__rootT('module_template', { module: __rootTc('change') })}`,
        action: moduleManager.getModuleRoute('templates', undefined, {
          query: { type: 'change' },
        }),
        disable: false,
      },
      {
        key: 'change-risk',
        title: `${__rootTc('change_risk')}`,
        disable: false,
        action: moduleManager.getModuleRoute('change-management', 'risk-type'),
      },
      {
        key: 'change-reason',
        title: `${__rootTc('change_reason')}`,
        disable: false,
        action: moduleManager.getModuleRoute('change-management', 'reason-type'),
      },
      {
        key: 'change-model',
        title: `${__rootT('module_model', { module: __rootTc('change') })}`,
        action: moduleManager.getModuleRoute('change-model', undefined, {
          params: { moduleName: 'change' },
        }),
        disable: false,
      },
      {
        key: 'print-template',
        title: `${__rootTc('print_template')}`,
        description: __mt('admin_hub_submodule_print_template_change'),
        action: moduleManager.getModuleRoute('print-template', '', {
          query: { type: Constants.CHANGE },
        }),
      },
    ],
  },
  {
    key: 'release_management',
    heading: `${__rootTc('release_management')}`,
    iconProps: {
      name: 'box-full',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.release_management') >= 0
    },
    isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.RELEASE) >= 0,
    items: [
      {
        key: 'release-form',
        title: `${__rootT('module_form', { module: __rootTc('release') })}`,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: Constants.RELEASE },
        }),
      },
      {
        key: 'release-status',
        title: `${__rootT('module_status', { module: __rootTc('release') })}`,
        action: moduleManager.getModuleRoute('status', undefined, {
          query: { type: Constants.RELEASE },
        }),
      },
      {
        key: 'release-category',
        title: `${__rootT('module_category', {
          module: __rootTc('release'),
        })}`,
        action: moduleManager.getModuleRoute('category', undefined, {
          query: { type: 'release' },
        }),
        disable: false,
      },
      {
        key: 'release-type',
        title: `${__rootTc('release_type', 2)}`,
        disable: false,
        action: moduleManager.getModuleRoute('release-management', 'release-type'),
      },
      {
        key: 'release-risk',
        title: `${__rootTc('release_risk')}`,
        disable: false,
        action: moduleManager.getModuleRoute('release-management', 'risk-type'),
      },
      {
        key: 'release-reason',
        title: `${__rootTc('release_reason')}`,
        disable: false,
        action: moduleManager.getModuleRoute('release-management', 'reason-type'),
      },
      {
        key: 'release-template',
        title: `${__rootT('module_template', {
          module: __rootTc('release'),
        })}`,
        action: moduleManager.getModuleRoute('templates', undefined, {
          query: { type: 'release' },
        }),
        disable: false,
      },
      {
        key: 'release-custom-rules',
        title: `${__rootT('module_custom_rules', {
          module: __rootTc('release'),
        })}`,
        action: moduleManager.getModuleRoute('custom-rules', undefined, {
          query: { type: 'release' },
        }),
        disable: false,
        children: [
          {
            key: 'release-submitted-rules',
            title: __rootT('submitted_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'release', subType: 'submitted' },
            }),
          },
          {
            key: 'release-planning-rules',
            title: __rootT('planning_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'release', subType: 'planning' },
            }),
          },
          {
            key: 'release-build-rules',
            title: __rootT('build_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'release', subType: 'build' },
            }),
          },
          {
            key: 'release-testing-rules',
            title: __rootT('testing_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'release', subType: 'testing' },
            }),
          },
          {
            key: 'release-deployment-rules',
            title: __rootT('deployment_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'release', subType: 'deployment' },
            }),
          },
          {
            key: 'release-review-rules',
            title: __rootT('review_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'release', subType: 'review' },
            }),
          },
          {
            key: 'release-required-note-rules',
            title: __rootT('required_note_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'release', subType: 'required_note' },
            }),
          },
          {
            key: 'release-show-dialog-rules',
            title: __rootT('show_dialog_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'release', subType: 'show_dialog' },
            }),
          },
          {
            key: 'release-add-working-rules',
            title: __rootT('add_working_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'release', subType: 'add_working' },
            }),
          },
        ],
      },
      {
        key: 'release-model',
        title: `${__rootT('module_model', { module: __rootTc('release') })}`,
        action: moduleManager.getModuleRoute('change-model', undefined, {
          params: { moduleName: 'release' },
        }),
        disable: false,
      },
      {
        key: 'print-template',
        title: `${__rootTc('print_template')}`,
        description: __mt('admin_hub_submodule_print_template_release'),
        action: moduleManager.getModuleRoute('print-template', '', {
          query: { type: Constants.RELEASE },
        }),
      },
    ],
  },
  {
    key: 'asset_management',
    heading: `${__rootTc('asset_management')}`,
    colSize: 6,
    splitItems: 2,
    iconProps: {
      name: 'laptop',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.asset_management') >= 0
    },
    isModuleAvailable: (allAvailableModule) => {
      return allAvailableModule.indexOf(Constants.ASSET) >= 0
    },
    items: [
      {
        key: 'asset-types',
        title: `${__rootTc('asset_type', 2)}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'assettype', {
          query: { moduleName: Constants.ASSET, type: 'assettype' },
        }),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'asset-status',
        title: `${__rootT('module_status', { module: __rootTc('asset') })}`,
        action: moduleManager.getModuleRoute('status', undefined, {
          query: { type: Constants.ASSET },
        }),
        disable: false,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'asset-custom-rules',
        title: `${__rootT('module_custom_rules', {
          module: __rootTc('asset'),
        })}`,
        action: moduleManager.getModuleRoute('custom-rules', undefined, {
          query: { type: Constants.ASSET },
        }),
        disable: false,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'asset-form-rules',
        title: `${__rootT('module_form_rule', { module: __rootTc('asset') })}`,
        action: moduleManager.getModuleRoute('form-rules', undefined, {
          params: { moduleName: Constants.ASSET },
        }),
        disable: false,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'asset-group',
        title: `${__rootT('module_group', { module: __rootTc('asset') })}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'asset-group', {
          query: { moduleName: Constants.ASSET },
        }),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'software-category',
        title: `${__rootT('module_category', {
          module: __rootTc('software'),
        })}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'software-category'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'software-type',
        title: `${__rootTc('software_type', 2)}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'software-type'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'software-rules',
        title: `${__rootTc('software_rule', 2)}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'software-rules'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'software-license-custom-fields',
        title: `${__rootT('module_custom_fields', {
          module: __rootTc('software_license'),
        })}`,
        disable: false,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: Constants.SOFTWARE_LICENSE },
        }),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'rdp-configurations',
        title: __rootTc('rdp_configuration', 2),
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'rdp-configuration'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'barcode',
        title: `${__rootTc('barcode')}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'barcode'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'qrcode',
        title: `${__rootTc('qrcode')}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'qrcode'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'asset-movement',
        title: `${__rootTc('asset_movement', 2)}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'asset-movement'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'asset-movement-form',
        title: `${__rootT('module_custom_fields', {
          module: __rootTc('asset_movement'),
        })}`,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: Constants.ASSET_MOVEMENT },
        }),
        disable: false,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'manage-baseline',
        title: `${__rootTc('manage_baseline', 2)}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'manage-baseline'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'wake-on-lan',
        title: __rootTc('wake_on_lan'),
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'wake-on-lan'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'asset-configuration',
        title: __rootTc('asset_configuration'),
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'asset-configuration'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'deployment-policy',
        title: `${__rootTc('deployment_policy', 2)}`,
        action: moduleManager.getModuleRoute('asset-management', 'deployment-policy'),
        disable: false,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 &&
          allAvailableModule.indexOf(Constants.PATCH) === -1,
      },
      {
        key: 'geolocation',
        title: __rootTc('geolocation'),
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'geolocation'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'print-template',
        title: `${__rootTc('print_template')}`,
        description: __mt('admin_hub_submodule_print_template_asset'),
        children: __printTemplateChildren(Constants.ASSET, Constants.ASSET_MOVEMENT),
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
      {
        key: 'asset-category',
        title: `${__rootT('module_category', { module: __rootTc('asset') })}`,
        action: moduleManager.getModuleRoute('category', undefined, {
          query: { type: Constants.ASSET },
        }),
        disable: false,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
      },
    ],
  },
  {
    key: 'supplier_management',
    heading: `${__rootTc('supplier_management')}`,
    iconProps: {
      name: 'supplier-management',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.supplier_management') >= 0
    },
    isModuleAvailable: (allAvailableModule) => {
      return (
        allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
        allAvailableModule.indexOf(Constants.CMDB) >= 0
      )
    },
    items: [
      {
        key: 'manufacturer-catalog',
        title: __rootTc('manufacturer_catalog'),
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'manufacturer-catalog'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_catalogs') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        key: 'product-type',
        title: __rootTc('product_type', 2),
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'product-type'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_catalogs') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        key: 'product-catalog',
        title: __rootTc('product_catalog'),
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'product-catalog'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_catalogs') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        key: 'product-custom-fields',
        title: `${__rootT('module_custom_fields', {
          module: __rootTc('product'),
        })}`,
        disable: false,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: Constants.PRODUCT },
        }),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_catalogs') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        key: 'vendor-catalog',
        title: __rootTc('vendor_catalog'),
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'vendor-catalog'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_catalogs') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        key: 'vendor-custom-fields',
        title: `${__rootT('module_custom_fields', {
          module: __rootTc('vendor'),
        })}`,
        disable: false,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: Constants.VENDOR },
        }),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_catalogs') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        key: 'warranty-sync',
        title: `${__rootTc('warranty_sync')}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'warranty-sync'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.warranty_sync') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        key: 'eosl-sync-setting',
        title: `${__rootTc('eosl_sync_setting')}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'eosl-sync-setting'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.eosl_sync_setting') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
    ],
  },
  {
    key: 'ci_management',
    heading: `${__rootTc('cmdb')}`,
    iconProps: {
      name: 'ci',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.cmdb_management') >= 0
    },
    isModuleAvailable: (allAvailableModule) => {
      return allAvailableModule.indexOf(Constants.CMDB) >= 0
    },
    items: [
      {
        key: 'ci-types',
        title: `${__rootTc('ci_type', 2)}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'citype', {
          query: { moduleName: Constants.CMDB, type: 'citype' },
        }),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.cmdb_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        key: 'ci-status',
        title: `${__rootT('module_status', { module: __rootTc('ci') })}`,
        action: moduleManager.getModuleRoute('status', undefined, {
          query: { type: Constants.CMDB },
        }),
        disable: false,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.cmdb_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        key: 'ci-group',
        title: `${__rootTc('ci_group', 2)}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'ci-group', {
          query: { moduleName: Constants.CMDB },
        }),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.cmdb_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        key: 'ci-custom-rules',
        title: `${__rootT('module_custom_rules', {
          module: __rootTc('ci'),
        })}`,
        // Same page as asset-custom-rules; the extra query key keeps the two nav
        // links distinguishable so only the clicked one highlights (see useNavActive).
        action: moduleManager.getModuleRoute('custom-rules', undefined, {
          query: { type: Constants.ASSET, from: Constants.CMDB },
        }),
        disable: false,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.cmdb_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        key: 'print-template',
        title: `${__rootTc('print_template')}`,
        description: __mt('admin_hub_submodule_print_template_cmdb'),
        action: moduleManager.getModuleRoute('print-template', '', {
          query: { type: Constants.CMDB },
        }),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.cmdb_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
    ],
  },
  {
    key: 'discovery_and_agents',
    heading: `${__rootTc('discovery_and_agents')}`,
    iconProps: {
      name: 'discovery-agent',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return (
        userAllowedModules.indexOf('admin.patch_management') >= 0 ||
        userAllowedModules.indexOf('admin.asset_discovery') >= 0 ||
        userAllowedModules.indexOf('admin.asset_management') >= 0 ||
        userAllowedModules.indexOf('admin.cmdb_management') >= 0 ||
        userAllowedModules.indexOf('admin.agent_management') >= 0 ||
        userAllowedModules.indexOf('admin.vuln_management') >= 0 ||
        userAllowedModules.indexOf('os_deployment.view') >= 0
      )
    },
    isModuleAvailable: (allAvailableModule) => {
      return (
        allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
        allAvailableModule.indexOf(Constants.CMDB) >= 0 ||
        allAvailableModule.indexOf(Constants.PATCH) >= 0 ||
        allAvailableModule.indexOf(Constants.OS_DEPLOYMENT) >= 0 ||
        allAvailableModule.indexOf(Constants.VULN) >= 0
      )
    },
    items: [
      {
        key: 'discovery',
        title: `${__rootTc('discovery')}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'discovery'),
        isModuleEnabledForUser: (userAllowedModules) => {
          return userAllowedModules.indexOf('admin.asset_discovery') >= 0
        },
        isModuleAvailable: (allAvailableModule) => {
          return (
            allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
            allAvailableModule.indexOf(Constants.CMDB) >= 0
          )
        },
      },
      {
        key: 'agent',
        title: `${__rootTc('agent')}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'agent'),
        isModuleEnabledForUser: (userAllowedModules) => {
          return (
            userAllowedModules.indexOf('admin.asset_discovery') >= 0 ||
            userAllowedModules.indexOf('admin.patch_management') >= 0 ||
            userAllowedModules.indexOf('admin.agent_management') >= 0 ||
            userAllowedModules.indexOf('os_deployment.view') >= 0
          )
        },
        isModuleAvailable: (allAvailableModule) => {
          return (
            allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
            allAvailableModule.indexOf(Constants.CMDB) >= 0 ||
            allAvailableModule.indexOf(Constants.PATCH) >= 0 ||
            allAvailableModule.indexOf(Constants.OS_DEPLOYMENT) >= 0 ||
            allAvailableModule.indexOf(Constants.VULN) >= 0
          )
        },
      },
      {
        key: 'endpoint-management',
        title: `${__rootTc('endpoint_management')}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'endpoint-management'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.patch_management') >= 0 ||
          userAllowedModules.indexOf('admin.endpoint_management') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.VULN) >= 0 ||
          allAvailableModule.indexOf(Constants.PATCH) >= 0,
      },
      {
        key: 'credentials',
        title: `${__rootTc('credentials')}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'credentials'),
        isModuleEnabledForUser: (userAllowedModules) => {
          return (
            userAllowedModules.indexOf('admin.asset_discovery') >= 0 ||
            userAllowedModules.indexOf('admin.agent_management') >= 0 ||
            userAllowedModules.indexOf('os_deployment.view') >= 0
          )
        },
        isModuleAvailable: (allAvailableModule) => {
          return (
            allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
            allAvailableModule.indexOf(Constants.CMDB) >= 0 ||
            allAvailableModule.indexOf(Constants.PATCH) >= 0 ||
            allAvailableModule.indexOf(Constants.OS_DEPLOYMENT) >= 0
          )
        },
      },
      {
        key: 'discovery_pattern',
        title: `${__rootTc('discovery_pattern')}`,
        disable: false,
        action: moduleManager.getModuleRoute('workflow-definition', ''),
        isModuleEnabledForUser: (userAllowedModules) => {
          return userAllowedModules.indexOf('admin.asset_discovery') >= 0
        },
        isModuleAvailable: (allAvailableModule) => {
          return (
            allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
            allAvailableModule.indexOf(Constants.CMDB) >= 0
          )
        },
      },
      {
        key: 'snmp-custom-properties',
        title: `${__rootTc('snmp_custom_properties')}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'snmp-custom-properties'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0 ||
          userAllowedModules.indexOf('admin.cmdb_management') >= 0 ||
          userAllowedModules.indexOf('admin.asset_discovery') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        key: 'ip-range-location',
        title: `${__rootTc('ip_range_location')}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'ipRangeLocation'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_discovery') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        key: 'relationship-type',
        title: __rootTc('relationship_type', 2),
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'asset-relationship-types'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_management') >= 0 ||
          userAllowedModules.indexOf('admin.cmdb_management') >= 0 ||
          userAllowedModules.indexOf('admin.asset_discovery') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      // Identity resolution spans agent-based and agentless discovery, so it sits
      // flat here rather than under the Agent or Discovery submenus. Deliberately
      // NOT Asset-gated — Patch/Vuln-only tenants must reach the SSH/WMI identifiers.
      // Keep these gates a subset of the parent category's, or the row renders
      // nowhere (admin-module-map.test.js pins this).
      {
        key: 'unique-identifier-settings',
        title: `${__rootT('unique_identifier_settings')}`,
        disable: false,
        action: moduleManager.getModuleRoute('asset-management', 'unique-identifier-settings'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.asset_discovery') >= 0 ||
          userAllowedModules.indexOf('admin.patch_management') >= 0 ||
          userAllowedModules.indexOf('admin.agent_management') >= 0 ||
          userAllowedModules.indexOf('admin.asset_management') >= 0 ||
          userAllowedModules.indexOf('admin.cmdb_management') >= 0 ||
          userAllowedModules.indexOf('admin.vuln_management') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0 ||
          allAvailableModule.indexOf(Constants.PATCH) >= 0 ||
          allAvailableModule.indexOf(Constants.VULN) >= 0,
      },
    ],
  },
  {
    key: 'contract_management',
    heading: `${__rootTc('contract_management')}`,
    iconProps: {
      name: 'handshake',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.contract_management') >= 0
    },
    isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.CONTRACT) >= 0,
    items: [
      {
        key: 'contract-type',
        title: `${__rootTc('contract_type', 2)}`,
        disable: false,
        action: moduleManager.getModuleRoute('contract-management', 'contract-types'),
      },
      {
        key: 'contract-custom-fields',
        title: `${__rootT('module_custom_fields', {
          module: __rootTc('contract'),
        })}`,
        disable: false,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: 'contract' },
        }),
      },
      {
        key: 'print-template',
        title: `${__rootTc('print_template')}`,
        description: __mt('admin_hub_submodule_print_template_contract'),
        action: moduleManager.getModuleRoute('print-template', '', {
          query: { type: Constants.CONTRACT },
        }),
      },
    ],
  },
  {
    key: 'purchase_management',
    heading: `${__rootTc('purchase_management')}`,
    iconProps: {
      name: 'shopping-cart',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.purchase_management') >= 0
    },
    isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.PURCHASE) >= 0,
    items: [
      {
        key: 'purchase-custom-fields',
        title: `${__rootT('module_custom_fields', {
          module: __rootTc('purchase'),
        })}`,
        disable: false,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: Constants.PURCHASE },
        }),
      },
      {
        key: 'purchase-price-fields',
        title: `${__rootT('module_price_fields', {
          module: __rootTc('purchase'),
        })}`,
        disable: false,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: Constants.PURCHASE },
          query: { fieldType: 'price' },
        }),
      },
      {
        key: 'gl-code',
        title: `${__rootTc('gl_code')}`,
        disable: false,
        action: moduleManager.getModuleRoute('purchase-management', 'gl-code'),
      },
      {
        key: 'cost-center',
        title: `${__rootTc('cost_center')}`,
        disable: false,
        action: moduleManager.getModuleRoute('purchase-management', 'cost-center'),
      },
      {
        key: 'purchase-custom-rules',
        title: `${__rootT('module_custom_rules', {
          module: __rootTc('purchase'),
        })}`,
        action: moduleManager.getModuleRoute('custom-rules', undefined, {
          query: { type: Constants.PURCHASE },
        }),
        disable: false,
        children: [
          {
            key: 'purchase-sent-for-approval-rules',
            title: __rootT('sent_for_approval_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.PURCHASE, subType: 'sent_for_approval' },
            }),
          },
          {
            key: 'purchase-close-rules',
            title: __rootT('close_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.PURCHASE, subType: 'close' },
            }),
          },
          {
            key: 'purchase-required-note-rules',
            title: __rootT('required_note_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.PURCHASE, subType: 'required_note' },
            }),
          },
          {
            key: 'purchase-show-dialog-rules',
            title: __rootT('show_dialog_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.PURCHASE, subType: 'show_dialog' },
            }),
          },
        ],
      },
      {
        key: 'print-template',
        title: `${__rootTc('print_template')}`,
        description: __mt('admin_hub_submodule_print_template_purchase'),
        action: moduleManager.getModuleRoute('print-template', '', {
          query: { type: Constants.PURCHASE },
        }),
      },
      {
        key: 'address',
        title: `${__rootTc('address')} `,
        action: moduleManager.getModuleRoute('purchase-management', 'address'),
        disable: false,
      },
    ],
  },
  {
    key: 'vulnerability_management',
    heading: __rootT('vulnerability_management'),
    iconProps: {
      name: 'vulnerability',
    },
    // Vulnerability scanning is provider-managed on aws-saas, so neither the
    // database nor the audit sub-tab applies there — drop the whole category.
    hideForSaas: true,
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.vuln_management') >= 0
    },
    isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.VULN) >= 0,
    items: [
      {
        key: 'vulnerability-settings',
        title: `${__rootT('vulnerability_settings')}`,
        action: moduleManager.getModuleRoute('vulnerability-management', 'vulnerability-settings'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.vuln.vuln_setting') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.VULN) >= 0,
        disable: false,
      },
    ],
  },
  {
    key: 'patch_management',
    heading: __rootT('patch_management'),
    iconProps: {
      name: 'shield-alt',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return (
        userAllowedModules.indexOf('admin.patch_management') >= 0 ||
        userAllowedModules.indexOf('admin.deployment') >= 0
      )
    },
    isModuleAvailable: (allAvailableModule) =>
      allAvailableModule.indexOf(Constants.PATCH) >= 0 ||
      allAvailableModule.indexOf(Constants.DEPLOYMENT) >= 0,
    items: [
      {
        key: 'patch-settings',
        title: `${__rootTc('patch_administration')}`,
        action: moduleManager.getModuleRoute('patch-management', 'patch-settings'),
        disable: false,
        // Tab sections render their own in-page headers, so suppress the shell header.
        hideHeader: true,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.patch_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.PATCH) >= 0,
      },
      {
        key: 'deployment-management',
        title: `${__rootTc('deployment_management')}`,
        action: moduleManager.getModuleRoute('patch-management', 'deployment-management'),
        disable: false,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.patch_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.PATCH) >= 0,
      },
      {
        key: 'system-health-settings',
        title: `${__rootTc('system_health_settings')}`,
        action: moduleManager.getModuleRoute('patch-management', 'system-health-settings'),
        disable: false,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.patch_management') >= 0,
        isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.PATCH) >= 0,
      },
      {
        key: 'packages',
        title: `${__rootTc('packages', 2)}`,
        action: moduleManager.getModuleRoute('packages'),
        disable: false,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.deployment') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.DEPLOYMENT) >= 0,
      },
      {
        key: 'registry-template',
        title: `${__rootTc('registry_template', 2)}`,
        action: moduleManager.getModuleRoute('registry-template'),
        disable: false,
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('admin.deployment') >= 0,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.DEPLOYMENT) >= 0,
      },
    ],
  },
  {
    key: 'os-deployment',
    heading: __rootT('os_deployment'),
    iconProps: {
      name: 'os-deployment',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('os_deployment.view') >= 0
    },
    isModuleAvailable: (allAvailableModule) =>
      allAvailableModule.indexOf(Constants.OS_DEPLOYMENT) >= 0,
    items: [
      {
        key: 'os-deployment-images',
        title: __rootT('image', 2),
        action: moduleManager.getModuleRoute('os-deployment', 'image-list'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('os_deployment.view') >= 0 ||
          userAllowedModules.indexOf('os_deployment.manage.image') >= 0,
      },
      {
        key: 'os-deployment-deployment',
        title: __rootT('deployment'),
        action: moduleManager.getModuleRoute('os-deployment', 'deployment-list'),
        isModuleEnabledForUser: (userAllowedModules) =>
          userAllowedModules.indexOf('os_deployment.view') >= 0 ||
          userAllowedModules.indexOf('os_deployment.manage.deployment') >= 0,
      },
    ],
  },
  {
    key: 'project_management',
    heading: __rootT('project_management'),
    iconProps: {
      name: 'project-diagram',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.project_management') >= 0
    },
    isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.PROJECT) >= 0,
    items: [
      {
        key: 'project-roles',
        title: `${__rootT('module_roles', { module: __rootTc('project') })}`,
        action: moduleManager.getModuleRoute('roles', undefined, {
          query: { moduleName: 'project' },
        }),
        hasProjectRequesterLicense: (hasProjectRequesterLicense) => hasProjectRequesterLicense,
        disable: false,
      },
      {
        key: 'project-form',
        title: `${__rootT('module_form', { module: __rootTc('project') })}`,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: 'project' },
        }),
        disable: false,
      },
      {
        key: 'project-risk',
        title: `${__rootTc('project_risk')}`,
        disable: false,
        action: moduleManager.getModuleRoute('project-management', 'risk-type'),
      },
      {
        key: 'project-type',
        title: `${__rootTc('project_type', 2)}`,
        disable: false,
        action: moduleManager.getModuleRoute('project-management', 'project-type'),
      },
      {
        key: 'project-custom-rules',
        title: `${__rootT('module_custom_rules', {
          module: __rootTc('project'),
        })}`,
        action: moduleManager.getModuleRoute('custom-rules', undefined, {
          query: { type: 'project' },
        }),
        disable: false,
        children: [
          {
            key: 'project-planning-rules',
            title: __rootT('planning_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'project', subType: 'planning' },
            }),
          },
          {
            key: 'project-implementation-rules',
            title: __rootT('implementation_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'project', subType: 'implementation' },
            }),
          },
          {
            key: 'project-required-note-rules',
            title: __rootT('required_note_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'project', subType: 'required_note' },
            }),
          },
          {
            key: 'project-show-dialog-rules',
            title: __rootT('show_dialog_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'project', subType: 'show_dialog' },
            }),
          },
          {
            key: 'project-add-working-rules',
            title: __rootT('add_working_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: 'project', subType: 'add_working' },
            }),
          },
        ],
      },
    ],
  },
  {
    key: 'knowledge_management',
    heading: __rootT('knowledge_management'),
    iconProps: {
      name: 'lightbulb-on',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.knowledge_management') >= 0
    },
    items: [
      {
        key: 'knowledge-custom-rules',
        title: `${__rootTc('knowledge_custom_rule', 2)}`,
        action: moduleManager.getModuleRoute('custom-rules', undefined, {
          query: { type: Constants.KNOWLEDGE },
        }),
        disable: false,
        children: [
          {
            key: 'knowledge-publish-rules',
            title: __rootT('publish_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.KNOWLEDGE, subType: 'publish' },
            }),
          },
          {
            key: 'knowledge-delete-rules',
            title: __rootT('delete_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.KNOWLEDGE, subType: 'delete' },
            }),
          },
          {
            key: 'knowledge-restore-rules',
            title: __rootT('restore_rules'),
            action: moduleManager.getModuleRoute('custom-rules', undefined, {
              query: { type: Constants.KNOWLEDGE, subType: 'restore' },
            }),
          },
        ],
      },
    ],
  },
  {
    key: 'user_survey',
    heading: __rootTc('user_survey'),
    iconProps: {
      name: 'user-survey',
    },
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.user_survey_management') >= 0
    },
    items: [
      {
        key: 'user-survey',
        title: `${__rootTc('user_survey', 2)}`,
        action: moduleManager.getModuleRoute('user-survey'),
        disable: false,
      },
      {
        key: 'schedule-survey',
        title: `${__rootTc('schedule_survey')}`,
        action: moduleManager.getModuleRoute('user-survey', 'schedule-survey'),
        disable: false,
      },
    ],
  },
  {
    key: 'task_management',
    heading: `${__rootTc('task_management')}`,
    iconProps: {
      name: 'tasks',
    },
    isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.TASK) >= 0,
    isModuleEnabledForUser(userAllowedModules) {
      return userAllowedModules.indexOf('admin.task_management') >= 0
    },
    items: [
      {
        key: 'task-type',
        title: `${__rootTc('task_type', 2)}`,
        action: moduleManager.getModuleRoute('organization', 'task-type'),
        disable: false,
      },
      {
        key: 'task-form',
        title: `${__rootT('module_form', { module: __rootTc('task') })}`,
        action: moduleManager.getModuleRoute('form', undefined, {
          params: { moduleName: Constants.TASK },
        }),
        disable: false,
      },
      {
        key: 'task-form-rules',
        title: `${__rootT('module_form_rule', { module: __rootTc('task') })}`,
        action: moduleManager.getModuleRoute('form-rules', undefined, {
          params: { moduleName: Constants.TASK },
        }),
        disable: false,
      },
      {
        key: 'task-status',
        title: `${__rootTc('task')} ${__rootTc('status')}`,
        action: moduleManager.getModuleRoute('status', undefined, {
          query: { type: Constants.TASK },
        }),
      },
    ],
  },
]

/**
 * Merge the presentation metadata above onto the raw module map so every item
 * carries `icon` / `description` / `badge` / `frequentlyUsed`, and every category
 * carries its `description` subtitle. Returns a fresh, fully-enriched array.
 */
// Resolved at call-time (not import) so translations are loaded by the time the
// hub/sidebar reads them. Falls back to any literal already on the raw item.
const resolveOneliner = (keyOrText) => (keyOrText ? __mt(keyOrText) : '')

// Attach `description` and `docLink` to a built sub-nav entry (and its descendants)
// from SUBMODULE_META / SUBMODULE_DOC_LINKS, keyed by the child's `key`. Missing
// keys leave the respective field empty.
const attachSubMeta = (node) => {
  node.description = resolveOneliner(SUBMODULE_META[node.key]) || node.description || ''
  node.docLink = node.docLink || SUBMODULE_DOC_LINKS[node.key] || ''
  if (node.children) node.children.forEach(attachSubMeta)
  return node
}

const enrichModuleList = (categories) =>
  categories.map((category) => {
    const meta = ITEM_META
    return {
      ...category,
      description: resolveOneliner(CATEGORY_META[category.key]) || category.description || '',
      items: (category.items || []).map((item) => {
        const itemMeta = (item.key && meta[item.key]) || {}
        const childDefs = item.children || itemMeta.children || []
        return {
          ...item,
          icon: item.icon || itemMeta.icon || category.iconProps?.name,
          description: item.description || resolveOneliner(itemMeta.description) || '',
          docLink: item.docLink || ITEM_DOC_LINKS[item.key] || '',
          badge: item.badge || itemMeta.badge || null,
          frequentlyUsed: item.frequentlyUsed || itemMeta.frequentlyUsed || false,
          children: childDefs.map((child) => attachSubMeta(buildChild(item.action, child))),
        }
      }),
    }
  })

export const moduleList = () => enrichModuleList(__rawModuleList())

/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  ADMIN SIDEBAR GROUPING  (drives `admin-sidebar.vue`)
 * ─────────────────────────────────────────────────────────────────────────────
 *  The sidebar organises the 23 categories above into a handful of ordered
 *  "super-groups". Each entry lists the category `key`s that belong to it, in
 *  display order. Categories the user can't see (license/permission) are dropped
 *  automatically by `useAdminModules().groupedNav`.
 *
 *  To move a category between groups, or add a new category to the sidebar, edit
 *  the `categories` arrays below — nothing else changes.
 */
export const moduleGroups = () => [
  {
    key: 'intelligent-automation',
    label: __rootT('intelligent_automation'),
    categories: ['automation', 'ai-management'],
  },
  {
    key: 'platform-configuration',
    label: __rootT('platform_configuration'),
    categories: ['users', 'organization', 'it_infrastructure', 'user_survey'],
  },
  {
    key: 'service-desk',
    label: __rootT('service_desk'),
    categories: [
      'request_management',
      'service_catalog',
      'problem_management',
      'change_management',
      'release_management',
      'knowledge_management',
      'task_management',
    ],
  },
  {
    key: 'it-operations',
    label: __rootT('it_operations'),
    categories: [
      'ci_management',
      'discovery_and_agents',
      'patch_management',
      'asset_management',
      'vulnerability_management',
      'os-deployment',
    ],
  },
  {
    key: 'vendor-procurement',
    label: __rootT('vendor_and_procurement'),
    categories: ['supplier_management', 'contract_management', 'purchase_management'],
  },
  {
    key: 'project-delivery',
    label: __rootT('project_delivery'),
    categories: ['project_management'],
  },
]

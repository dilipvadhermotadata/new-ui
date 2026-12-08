import { NODE_TYPES } from '@constants/workflowTypes'

export const DOC_LINKS = {
  // Triggers
  trigger_event:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-triggers/event-based-workflows',
  trigger_periodic:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-triggers/periodic-workflows',

  // Reference & Expression
  reference:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/reference-input-model',
  expression:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/expression-builder/understanding-expression-fundamentals',

  // Flow control / logic
  conditional:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-flow-control-directing-logic/conditional-logic',
  wait: 'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-flow-control-directing-logic/time-based-logic',
  merge:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-flow-control-directing-logic/merge-logic',
  loop: 'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-flow-control-directing-logic/iterative-logic',

  // Integrations / specific actions
  execute_app_integration:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/integration-actions#execute-app-integration-actions',
  execute_plugin:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/integration-actions#execute-plugin',
  http_request:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/integration-actions#http-request-actions',

  // Communication / Notifications
  email:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/communication-actions#send-an-email',
  sms: 'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/communication-actions#send-sms',
  whatsapp:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/communication-actions#send-whatsapp-notification',
  teams:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/communication-actions#send-teams-notification',
  google_chat:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/communication-actions#send-google-chat-notification',

  // Module specific actions
  announcement:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#announcement-actions',
  deployment:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#deployment-actions',
  approval:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#approval-actions',

  // Module actions map
  request:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#request-actions',
  problem:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#problem-actions',
  change:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#change-actions',
  release:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#release-actions',
  asset_hardware:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#hardware-asset-actions',
  asset_software:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#software-asset-actions',
  asset_non_it:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#non-it-asset-actions',
  cmdb: 'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#cmdb-actions',
  asset_movement:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#asset-movement-actions',
  user: 'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#user-actions',
  task: 'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#task-actions',
  plugin:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#plugin-actions',
  remote_deployment:
    'https://docs.motadata.com/serviceops-docs/admin-section/automation/workflow/workflow-actions-defining-tasks-and-integrations/module-specific-actions#deployment-actions',
}

export function getNodeDocLink(node, workflowType = 'event') {
  if (!node) return ''

  if (node.type === NODE_TYPES.trigger) {
    if (workflowType === 'periodic') {
      return DOC_LINKS.trigger_periodic
    }
    return DOC_LINKS.trigger_event
  }

  if (node.type === NODE_TYPES.if_else || node.type === NODE_TYPES.branch) {
    return DOC_LINKS.conditional
  }

  if (
    node.type === NODE_TYPES.wait_node ||
    node.type === 'wait_for' ||
    node.type === 'wait_until'
  ) {
    return DOC_LINKS.wait
  }

  if (node.type === NODE_TYPES.merge) {
    return DOC_LINKS.merge
  }

  if (node.type === NODE_TYPES.loop) {
    return DOC_LINKS.loop
  }

  if (node.type === NODE_TYPES.action) {
    const actionKey = node.attributes?.nodeActionPropKey || ''
    const category = node.attributes?.nodeActionCategory?.key || node.moduleName || ''

    if (actionKey === 'execute_app_integration') return DOC_LINKS.execute_app_integration
    if (actionKey === 'execute_plugin') return DOC_LINKS.execute_plugin
    if (actionKey === 'run_webhook') return DOC_LINKS.http_request
    if (actionKey === 'send_an_email' || actionKey === 'send_an_reminder_email_to_approver')
      return DOC_LINKS.email
    if (actionKey === 'send_a_sms') return DOC_LINKS.sms
    if (actionKey === 'whatsapp') return DOC_LINKS.whatsapp
    if (actionKey === 'teams') return DOC_LINKS.teams
    if (actionKey === 'google_chat') return DOC_LINKS.google_chat
    if (actionKey === 'create_announcement') return DOC_LINKS.announcement
    if (actionKey === 'deployment_action') return DOC_LINKS.deployment
    if (
      actionKey === 'run_approval_workflow' ||
      actionKey === 'ask_for_approval' ||
      category === 'approval'
    )
      return DOC_LINKS.approval

    if (DOC_LINKS[category]) {
      return DOC_LINKS[category]
    }
  }

  return ''
}

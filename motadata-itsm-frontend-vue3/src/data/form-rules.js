import { generateId } from '@utils/id'
import SortBy from 'lodash/sortBy'
import Constants from '@constants'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  transformAvailableQualification,
  transformQualificationForServer,
  transformQualification,
} from './qualification'
import {
  externalFormRulesQualificationsForAsset,
  assetExteranSystemField,
} from '@modules/service-catalog/utils/requester-field-data'
const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export const formRulesSupportedModules = [
  Constants.REQUEST,
  Constants.PROBLEM,
  Constants.SERVICE_CATALOG,
  Constants.CHANGE,
  Constants.TASK,
  Constants.ASSET,
]

const externalFormRulesQualifications = [
  {
    displayName: 'Status',
    key: 'request.statusId',
    relOperatorsSupport: ['in', 'not_in'],
    hierarchical: false,
    primitiveType: 'long',
    inputTypes: 'status',
    operandType: 'PropertyOperandRest',
    minHour: 0,
    maxHour: 0,
    group: 'request_fields',
  },
]

export const formRulesTabMap = (moduleName) => {
  return {
    planning_tab: 'change_activity',
    ...(moduleName === Constants.CHANGE
      ? {
          collaboration_tab: 'work',
          impact: 'impact',
          rolloutPlan: 'rolloutPlan',
          backoutPlan: 'backoutPlan',
        }
      : {
          // `work` is the Conversation tab's id, which rules saved before this key existed store
          conversation_tab: 'work',
          resolution_tab: 'resolution',
          // Problem only — the server sends it for no other module
          analysis_tab: 'analysis',
          // Support portal request detail shows this tab as "Comments"; rules still use this key.
          work_tab: 'work',
        }),
    task_tab: 'task',
    approval_tab: 'approval',
    signature_tab: 'signature',
    request_information_tab: 'request_information',
    // Support portal request detail has no Relation tab; hiding it there hides the
    // Linked Asset and Linked CI tabs instead.
    relation_tab: 'relation',
    work_log_tab: 'work_log',
    notification_tab: 'email_notification',
    integration_tab: 'integration',
    similar_ticket_tab: 'similarity',
    sla_tab: 'sla_history',
    audit_trail_tab: 'activity',
    // Support portal only (request detail).
    feedback_tab: 'feedback',
  }
}

// Read-only tabs: Disable has nothing to lock on them, so they are offered for Hide only.
export const hideOnlyFormRuleTabs = ['similarity', 'sla_history', 'activity', 'feedback']

export const mandatorySystemFieldParamNames = [
  'statusId',
  'urgencyId',
  'priorityId',
  'impactId',
  // for change module
  'riskTypeId',
]

export const ignoreSetValueFiledParamNames = (moduleName) => {
  if (moduleName === Constants.CHANGE) {
    return ['statusId']
  }
  return []
}

export function transformAction(action) {
  return {
    guid: generateId(),
    value: action.dbKeys,
    action: action.actionType,
    fieldId: action.actionType === 'clear_value' ? action.fieldKeys : action.fieldKey,
    fieldValue:
      action.actionType === 'filter_data'
        ? {
            userField: action.fieldValue[0],
            requestField: action.fieldValue[1],
          }
        : action.fieldValue,
    setFieldActionType: action.setFieldActionType,
    // Imp 36607: append tags to existing (vs replace). Wire key appendTags —
    // distinct from bulk-update's `append` even though the tag-merge semantics match.
    appendTags: action.appendTags ?? false,
  }
}

export function transformActionForServer(action, index) {
  return {
    dbKeys: action.value,
    actionType: action.action,
    ...(action.action === 'clear_value'
      ? { fieldKeys: action.fieldId }
      : { fieldKey: action.fieldId }),
    fieldValue:
      action.action === 'filter_data'
        ? [action.fieldValue.userField, action.fieldValue.requestField]
        : action.fieldValue,
    setFieldActionType: action.setFieldActionType,
    // Imp 36607: append tags to existing (vs replace). Wire key appendTags —
    // distinct from bulk-update's `append` even though the tag-merge semantics match.
    appendTags: action.appendTags ?? false,
    objOrder: index + 1,
  }
}

export const executionTypeMap = {
  create_and_edit: 'on_create_and_update',
  create: 'on_create',
  edit: 'on_update',
}

export const userTypeMap = {
  all: 'all_users',
  technician: 'all_technicians',
  requester: 'all_requesters',
  logged_in_user: 'all_logged_in_users',
}

export const eventTypeMap = {
  load: 'on_form_load',
  change: 'on_field_change',
  submit: 'on_form_submit',
}

export const ruleExecutionOptions = () => {
  return [
    {
      text: __rootT('on_create_and_update'),
      value: 'on_create_and_update',
      key: 'on_create_and_update',
    },
    { text: __rootT('on_create'), value: 'on_create', key: 'on_create' },
    {
      text: __rootT('on_update'),
      value: 'on_update',
      key: 'on_update',
    },
  ]
}

export const ruleApplicableOptions = () => {
  return [
    { text: __rootT('all_users'), value: 'all_users', key: 'all_users' },
    {
      text: __rootT('all_technicians'),
      value: 'all_technicians',
      key: 'all_technicians',
    },
    {
      text: __rootT('all_requesters'),
      value: 'all_requesters',
      key: 'all_requesters',
    },
    {
      text: __rootT('all_logged_in_users'),
      value: 'all_logged_in_users',
      key: 'all_logged_in_users',
    },
  ]
}
export const ruleEventOptions = () => {
  return [
    {
      text: __rootT('on_form_load'),
      value: 'on_form_load',
      key: 'on_form_load',
    },
    {
      text: __rootT('on_field_change'),
      value: 'on_field_change',
      key: 'on_field_change',
    },
    {
      text: __rootT('on_form_submit'),
      value: 'on_form_submit',
      key: 'on_form_submit',
    },
  ]
}
export const actionOptions = () => {
  return [
    { text: __rootT('show'), key: 'show', reverse: 'hide', type: 'attribute' },
    { text: __rootT('hide'), key: 'hide', reverse: 'show', type: 'attribute' },
    {
      text: __rootT('mandate'),
      key: 'mandate',
      reverse: 'non_mendate',
      type: 'attribute',
    },
    {
      text: __rootT('non_mendate'),
      key: 'non_mendate',
      reverse: 'mandate',
      type: 'attribute',
    },
    {
      text: __rootT('enable'),
      key: 'enable',
      reverse: 'disable',
      type: 'attribute',
    },
    {
      text: __rootT('disable'),
      key: 'disable',
      reverse: 'enable',
      type: 'attribute',
    },
    {
      text: __rootT('set_value'),
      key: 'set_value',
      reverse: 'clear_value',
      type: 'value',
    },
    {
      text: __rootT('clear_value'),
      key: 'clear_value',
      reverse: 'set_value',
      type: 'value',
    },
    {
      text: __rootT('show_options'),
      key: 'show_options',
      reverse: 'hide_options',
      type: 'option',
    },
    {
      text: __rootT('hide_options'),
      key: 'hide_options',
      reverse: 'show_options',
      type: 'option',
    },
    {
      text: __rootT('run_custom_script'),
      key: 'run_custom_script',
      reverse: 'run_custom_script',
      type: 'script',
    },
    {
      text: __rootT('filter_data'),
      key: 'filter_data',
      reverse: 'filter_data',
      type: 'filter_data',
    },
  ]
}

export function transformSupportData(moduleName, data) {
  const qualPropList = data.qualPropList || []
  // Server qualification keys are module-prefixed ('asset.vendorId') while the
  // FE-hardcoded asset list uses bare keys — compare on the last segment, same
  // normalization as action-field-utils, or the dedup silently never matches.
  const serverQualKeys = new Set(qualPropList.map((q) => String(q.key).split('.').pop()))
  return {
    qualifications: qualPropList
      .concat(moduleName === 'service_catalog' ? externalFormRulesQualifications : [])
      .concat(
        moduleName === Constants.ASSET
          ? // skip FE-hardcoded asset system fields the server already returns
            externalFormRulesQualificationsForAsset().filter((f) => !serverQualKeys.has(f.key))
          : []
      )
      // remove requester, label, section field from qualification. Attachment fields stay: the server
      // serves them with is-empty / is-not-empty, which is the only question a form rule can ask of one.
      .filter((i) => {
        if (i.inputTypes === 'customfield') {
          return ['section', 'label'].indexOf(i.field.subType) === -1
        }
        return ['description'].indexOf(i.inputTypes) === -1
      })
      .map(transformAvailableQualification),
    actions: (data.actionKeys || [])
      .map((o) => ({
        text: o.value,
        key: o.key,
        groupName: o.groupName ?? null,
      }))
      .concat(
        moduleName === Constants.SERVICE_CATALOG
          ? [
              {
                key: 'requester',
                text: __rootTc('requester'),
                disabled: false,
              },
              {
                key: 'statusId',
                text: __rootTc('status'),
                disabled: false,
              },
            ]
          : []
      )
      .concat(
        moduleName === Constants.ASSET
          ? assetExteranSystemField().map((field) => {
              return {
                key: field.paramName,
                text: field.title,
                disabled: false,
              }
            })
          : []
      )
      .concat(
        [Constants.REQUEST, Constants.SERVICE_CATALOG, Constants.CHANGE].indexOf(moduleName) >= 0
          ? [
              {
                key: 'linkAssetIds',
                text: `${__rootTc('link_asset', 2)}`,
                disabled: false,
              },
              {
                key: 'linkCiIds',
                text: `${__rootTc('link_ci', 2)}`,
                disabled: false,
              },
            ]
          : []
      ),
    tabs: (data.formRuleTabs || [])
      .map((t) => ({
        text: t.value,
        key: formRulesTabMap(moduleName)[t.key],
      }))
      .concat(
        moduleName === Constants.CHANGE
          ? [
              {
                text: `${__rootTc('planning')} - ${__rootTc('impact')}`,
                key: 'impact',
              },
              {
                text: `${__rootTc('planning')} - ${__rootTc('rolloutplan')}`,
                key: 'rolloutPlan',
              },
              {
                text: `${__rootTc('planning')} - ${__rootTc('backoutPlan')}`,
                key: 'backoutPlan',
              },
            ]
          : []
      ),
  }
}

export function transformFormRuleForServer(rule) {
  return {
    name: rule.name,
    description: rule.description,
    formRuleExecutionOn: rule.formRuleExecutionOn,
    formRuleUserType: rule.formRuleUserType,
    formRuleEvent: rule.formRuleEvent,
    tags: rule.tags,
    fieldsChangedTrigger: rule.formRuleEvent === 'on_field_change' ? rule.fieldsChangedTrigger : [],
    qualification: transformQualificationForServer(rule.qualifications),
    actions: (rule.actions || []).map(transformActionForServer),
    ...(((rule.qualifications || {}).groups || []).length
      ? { reversibleAction: rule.reversibleAction }
      : { reversibleAction: false }),
    ...('enabled' in rule ? { disabled: !rule.enabled } : {}),
  }
}

export function transformFormRuleForList(rule) {
  return {
    id: rule.id,
    name: rule.name,
    ...(rule.refId ? { parentId: rule.refId } : {}),
    formRuleExecutionOn: rule.formRuleExecutionOn,
    formRuleUserType: rule.formRuleUserType,
    formRuleEvent: rule.formRuleEvent,
    tags: rule.tags,
    fieldsChangedTrigger: rule.fieldsChangedTrigger,
    moduleName: rule.refModel,
    qualifications: transformQualification(rule.qualification || { groups: [], operators: [] }),
    actions: SortBy(rule.actions || [], 'objOrder').map(transformAction),
    reversibleAction: rule.reversibleAction,
    description: rule.description,
    canDelete: rule.deleteableOob,
    enabled: !rule.disabled,
    canEdit: rule.updatebleOob,
    createdAt: rule.createdTime,
  }
}

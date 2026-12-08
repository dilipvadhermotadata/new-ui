import Invert from 'lodash/invert'
import Uniq from 'lodash/uniq'
import { generateId } from '@utils/id'
import { ENUM_FIELD_MAPPINGS } from './advanced-workflow'
import { transformField, buildInputTypeForField, getAdditionalFieldProps } from './form'
import { transformApiField, transformApiFieldForServer } from '@data/form'
import { transformAnnouncement, transformAnnouncementForServer } from '@data/announcement'
import {
  transformRemoteDeploymentForDetail,
  transformRemoteDeploymentForServer,
} from '@data/remote-deployment'
import { dropdownTypeMap } from './qualification'
import {
  transformConfigurableKeywords,
  transformConfigurableKeywordsForServer,
} from '@data/print-template'
import {
  transformValueTypeForServer,
  transformValueType,
  transformQualificationWithExpressions,
  transformWorkflowQualificationFromServer,
} from './workflow-qualification'

const actionMap = {
  // update entry parts start
  reply_to_requester: 'ReplyToRequesterActionRest',
  conversation: 'ConversationActionRest',
  ticket_work: 'TicketWorkActionRest',
  setValue: 'SetFieldActionRest',
  //  update entry parts end
  email: 'EmailActionRest',
  sms: 'SmsActionRest',
  watcher: 'WatchersActionRest',
  plugin: 'PluginActionRest',
  approval: 'ApprovalWorkflowActionRest',
  approval_reminder: 'ApprovalReminderActionRest',
  priority_matrix: 'UpdatePriorityByPriorityMatrixActionRest',
  api: 'APIActionRest',
  relation: 'RelationActionRest',
  task: 'CreateTaskActionRest',
  addtask: 'TaskActionRest',
  custom_field: 'CustomFieldActionRest',
  smart_field: 'SmartFieldActionRest',
  announcement: 'AnnouncementActionRest',
  announcement_state: 'AnnouncementStateActionRest',
  deploye_package: 'DeploymentActionRest',
  app: 'AppActionRest',
  teams: 'TeamsActionRest',
  whatsapp: 'WhatsAppActionRest',
  create_ticket: 'CreateTicketActionRest',
  cross_module: 'CrossModuleActionRest',
  note: 'NoteActionRest',
  sync_rule: 'ExecuteSyncRuleActionRest',
  generate_barcode: 'GenerateBarcodeActionRest',
  update_eosl_data: 'UpdateEoslDataActionRest',
  approval_ask: 'ApprovalActionRest',
  module_relation: 'ModuleRelationActionRest',
  integration_plugin: 'IntegrationPluginActionRest',
  user: 'UserActionRest',
  warranty: 'WarrantySyncActionRest',
  get_record: 'GetRecordAction',
  get_records: 'GetRecordsAction',
  google_chat: 'GoogleChatActionRest',
  manual_approval: 'ManualApprovalActionRest',
  request_signature: 'RequestSignatureActionRest',
}

function isTaskActionRest(action) {
  return action.type === 'TaskActionRest' || action.type === 'addtask'
}

function isTicketRelationRest(action) {
  return action.type === 'ModuleRelationActionRest' || action.type === 'module_relation'
}

function isEmailAction(action) {
  return action.type === 'EmailActionRest' || action.type === 'email'
}
function isCreateTaskAction(action) {
  return action.type === 'CreateTaskActionRest' || action.type === 'task'
}
function isSmsAction(action) {
  return action.type === 'SmsActionRest' || action.type === 'sms'
}

// eslint-disable-next-line
function isWatcherAction(action) {
  return action.type === 'WatchersActionRest' || action.type === 'watcher'
}

function isPluginAction(action) {
  return action.type === 'PluginActionRest' || action.type === 'plugin'
}

function isApiAction(action) {
  return action.type === 'APIActionRest' || action.type === 'api'
}

function isSmartFieldAction(action) {
  return action.type === 'SmartFieldActionRest' || action.type === 'smart_field'
}

function isValueAction(action) {
  return action.type === 'SetFieldActionRest' || action.type === 'setValue'
}

function isReplyAction(action) {
  return (
    action.type === 'ReplyToRequesterActionRest' ||
    action.type === 'reply_to_requester' ||
    action.type === 'send_reply_to_requester'
  )
}
function isAnnouncementAction(action) {
  return action.type === 'AnnouncementActionRest' || action.type === 'announcement'
}

// enable_announcement / disable_announcement — carries only the target announcement id,
// not the full announcement body that create_announcement builds.
function isAnnouncementStateAction(action) {
  return action.type === 'AnnouncementStateActionRest' || action.type === 'announcement_state'
}

function isPackageActionRest(action) {
  return action.type === 'DeploymentActionRest' || action.type === 'deploye_package'
}

function isAppAction(action) {
  return action.type === 'AppActionRest' || action.type === 'app'
}

function isTeamsAppAction(type) {
  return type === 'TeamsAction' || type === 'teams'
}

function isWhatsAppAppAction(type) {
  return type === 'WhatsAppActionRest' || type === 'whatsapp'
}

function isGoogleAppAction(type) {
  return type === 'GoogleChatActionRest' || type === 'google_chat'
}

function isCreateTicketAction(action) {
  return action.type === 'CreateTicketActionRest' || action.type === 'create_ticket'
}

function isConversationAction(action) {
  return action.type === 'ConversationActionRest' || action.type === 'conversation'
}

function isTicketWorkAction(action) {
  return action.type === 'TicketWorkActionRest' || action.type === 'ticket_work'
}

function isCrossMoudleAction(action) {
  return action.type === 'CrossModuleActionRest' || action.type === 'cross_module'
}

function isNoteActionRest(action) {
  return action.type === 'NoteActionRest' || action.type === 'note'
}
function isGetRecordActionRest(action) {
  return action.type === 'GetRecordAction' || action.type === 'get_record'
}
function isGetRecordsActionRest(action) {
  return action.type === 'GetRecordsAction' || action.type === 'get_records'
}
function isIntegrationPluginAction(action) {
  return action.type === 'IntegrationPluginActionRest' || action.type === 'integration_plugin'
}

function isWarrantySyncAction(action) {
  return action.type === 'WarrantySyncActionRest' || action.type === 'warranty'
}

function isManualApprovalAction(action) {
  return action.type === 'ManualApprovalActionRest' || action.type === 'manual_approval'
}

function isRequestSignatureAction(action) {
  return action.type === 'RequestSignatureActionRest' || action.type === 'request_signature'
}

function transformFieldActionTypeMap(data) {
  const obj = {}
  Object.keys(data || {}).map((key) => {
    obj[key] = (data[key] || []).map((i) => ({
      ...i,
      text: i.displayName,
      key: i.setFieldActionType,
    }))
  })
  return obj
}

function transformFieldDetailsMap(data) {
  const obj = {}
  Object.keys(data || {}).map((key) => {
    obj[key] = (data[key] || []).map((i) => ({
      ...i,
      text: i.displayName,
      key: i.referencedField,
    }))
  })
  return obj
}

export function transformAvailableAction(action) {
  const currentMap = Invert(actionMap)
  if (!currentMap[action.type]) {
    throw new Error(`${action.type} is not supported`)
  }
  let field
  if (action.field) {
    field = transformField(action.field)
  }
  return {
    value: action.fieldName,
    childModel: action.childModel ?? null,
    label: action.displayName,
    isCustomField: action.customField,
    type: currentMap[action.type],
    propKey: action.groupType,
    collectionField: action.collectionField,
    mandatory: action.mandatory || false,
    // inputType: action.inputTypes,
    inputType: dropdownTypeMap[action.inputTypes] ? 'dropdown' : action.inputTypes,
    ...(dropdownTypeMap[action.inputTypes] ? dropdownTypeMap[action.inputTypes]() : {}),
    valueType: action.primitiveType,
    ...(field
      ? {
          inputType: buildInputTypeForField(field),
          multiple: field.type === 'checkbox',
          // Currency is a number with a currency picker attached, so `allowDecimal`
          // decides its type exactly as it does for a plain number field.
          valueType: ['currency', 'number'].includes(field.type)
            ? field.attributes.allowDecimal
              ? 'double'
              : 'integer'
            : action.primitiveType,
          customFieldType: field.type,
          ...getAdditionalFieldProps(field),
        }
      : {}),
    fieldActionTypeOptions: (action.fieldActionTypeDetails || []).map((i) => ({
      ...i,
      text: i.displayName,
      key: i.setFieldActionType,
    })),
    fieldDetailsOptions: (action.fieldDetails || []).map((i) => ({
      ...i,
      text: i.displayName,
      key: i.referencedField,
    })),
    fieldActionTypeMap: transformFieldActionTypeMap(action.fieldActionTypeMap),
    fieldDetailsMap: transformFieldDetailsMap(action.fieldDetailsMap),
    appActionDetails: (action.appActionDetails || []).map((i) => ({
      appActionType: i.appActionType,
      actionDetails: (i.actionDetails || []).map((i) => ({
        isCustomField: i.customField,
        text: i.displayName,
        key: i.fieldName,
        type: currentMap[i.type],
      })),
    })),
    ...(currentMap[action.type] === 'cross_module'
      ? {
          crossModuleActionTypesOptions: (action.crossModuleActionTypes || []).map((i) => ({
            ...i,
            text: i.displayName,
            key: i.crossModuleActionType,
          })),
        }
      : {}),
    associatedFromDetailsOptions: (action.associatedFromDetails || []).map((i) => ({
      ...i,
      text: i.displayName,
      key: i.associatedFromType,
    })),
    supportedModules: action.supportedModules || [],
    crossModuleAction: action.crossModuleAction || false,
    supportedGroupTypes:
      action.supportedGroupTypes && action.supportedGroupTypes.length > 0
        ? action.supportedGroupTypes
        : action.groupType
          ? [action.groupType]
          : [],
  }
}

export function transformIntegrationPluginMapping(mapping) {
  const result = []
  if (!Object.keys(mapping).length) {
    return result
  }
  Object.keys(mapping).forEach((key) => {
    result.push({ key, value: mapping[key], guid: generateId() })
  })
  return result
}

export function transformIntegrationPluginMappingForServer(mapping) {
  const result = {}
  if (!(mapping || []).length) {
    return result
  }
  mapping.forEach((i) => {
    result[`${i.key}`] = i.value
  })
  return result
}

export function transformAction(action, expressions = null) {
  const currentMap = Invert(actionMap)
  if (!currentMap[action.type]) {
    throw new Error(`${action.type} is not supported`)
  }

  // Transform expressions from server format if needed
  const transformedAction = expressions
    ? transformExpressionFromServer({ ...action }, expressions)
    : { ...action }

  // Handle value transformation based on valueOriginType
  const valueTransformation = isValueAction(transformedAction)
    ? transformedAction.valueOriginType === 'expression'
      ? {
          value: transformedAction.value,
          valueType: transformedAction.valueType || 'string',
          isArrayReference: transformedAction.isArrayReference || false,
        }
      : transformValueType(transformedAction.fieldValue)
    : {}

  return {
    guid: generateId(),
    id: transformedAction.id,
    isCustomField: transformedAction.customField,
    appendCcEmailSet: !!transformedAction.appendCcEmailSet,
    ...valueTransformation,
    valueOriginType: transformedAction.valueOriginType,
    setFieldActionType: transformedAction.setFieldActionType,
    ...(isValueAction(transformedAction)
      ? { action: transformedAction.fieldName }
      : { action: transformedAction.actionName }),
    childModel: transformedAction.childModel ?? null,
    actionType: currentMap[transformedAction.type],
    description: transformedAction.description,
    ...(currentMap[transformedAction.type] === 'user' &&
    Array.isArray(transformedAction.clearDetailsOnArchive)
      ? { clearDetailsOnArchive: transformedAction.clearDetailsOnArchive }
      : {}),
    ...(currentMap[transformedAction.type] === 'custom_field' &&
    Array.isArray(transformedAction.excludedTechnicianIds)
      ? { excludedTechnicianIds: transformedAction.excludedTechnicianIds }
      : {}),
    ...(isNoteActionRest(action)
      ? {
          noteName: action.noteName,
          noteDescription: restoreContentExpression(action.noteDescription, expressions),
          childModel: 'conversation',
        }
      : {}),
    ...(isTicketRelationRest(action)
      ? {
          moduleName: action.destinationModel,
          qualifications: transformWorkflowQualificationFromServer(
            action.qualification,
            expressions || {}
          ),
        }
      : {}),
    ...(isEmailAction(action)
      ? {
          technicianGroups:
            action.groupSetActionType === 'from'
              ? transformValueType(action.groupFieldValue).value
              : action.groupIds,
          emails: convertToValueRows(
            action.emailSetActionType === 'from' ||
              (action.emailValueOriginType === 'reference' && action.emailFieldValue)
              ? transformValueType(action.emailFieldValue).value
              : action.recepientEmails
          ),
          ccEmails: convertToValueRows(
            action.ccEmailSetActionType === 'from' ||
              (action.ccEmailValueOriginType === 'reference' && action.ccEmailFieldValue)
              ? transformValueType(action.ccEmailFieldValue).value
              : action.ccEmails
          ),
          subject: action.subject,
          content: action.emailTemplateContent,
          groupSetActionType: action.groupSetActionType,
          // legacy 'from' is absorbed into a reference row by convertToValueRows
          emailSetActionType:
            action.emailSetActionType === 'from' ? 'to' : action.emailSetActionType,
          ccEmailSetActionType:
            action.ccEmailSetActionType === 'from' ? 'to' : action.ccEmailSetActionType,
          configurableKeywordForEmail: Object.keys(action.configurableKeywordForEmail || {}).map(
            (key) => {
              return transformConfigurableKeywords(
                key,
                (action.configurableKeywordForEmail || {})[key]
              )
            }
          ),
        }
      : isCreateTaskAction(action)
        ? {
            subject: action.subject,
            technicianId: action.technicianId,
            taskTypeId: action.taskTypeId,
            statusId: action.statusId,
            priorityId: action.priorityId,
            groupId: action.groupId,
            dueBy: action.dueBy,
            notifyBeforeHours: action.notifyBeforeHours,
            notifyBeforeHoursTimeUnit: action.notifyBeforeHoursTimeUnit,
            taskDescription: action.taskDescription,
            estimatedTime: action.estimatedTime,
            estimatedTimeUnit: action.estimatedTimeUnit,
            associateParentEntity: action.associateParentEntity,
            fieldValueDetails: action.fieldValueDetails,
          }
        : isTaskActionRest(action)
          ? {
              subject: action.subject,
              taskTypeId: action.taskTypeId,
              startTime: action.startTime,
              endTime: action.endTime,
              statusId: action.statusId,
              priorityId: action.priorityId,
              estimatedTime: action.estimatedTime,
              notifyBeforeHours: action.notifyBeforeHours,
              notifyBeforeHoursTimeUnit: action.notifyBeforeHoursTimeUnit,
              estimatedTimeUnit: action.estimatedTimeUnit,
              taskDependencyStage: action.taskDependencyStage,
              taskDescription: action.taskDescription,
              fileAttachements: action.fileAttachements,
              technicianSetActionType: action.technicianSetActionType,
              groupSetActionType: action.groupSetActionType,
              technicianId:
                action.technicianSetActionType === 'from'
                  ? (transformValueType(action.technicianFieldValue) || {}).value
                  : action.technicianId,
              groupId:
                action.groupSetActionType === 'from'
                  ? transformValueType(action.groupFieldValue).value
                  : action.groupId,
              fieldValueDetails: action.fieldValueDetails,
            }
          : isSmsAction(action)
            ? {
                technicianGroups: action.groupIds,
                content: action.content,
                contactNumber: convertToValueRows(action.contactNumber),
              }
            : isWatcherAction(action)
              ? {
                  technicians:
                    action.technicianSetActionType === 'from'
                      ? (transformValueType(action.technicianFieldValue) || {}).value
                      : action.technicianIds,
                  technicianGroups:
                    action.groupSetActionType === 'from'
                      ? transformValueType(action.groupFieldValue).value
                      : action.technicianGroupIds,
                  technicianSetActionType: action.technicianSetActionType,
                  groupSetActionType: action.groupSetActionType,
                }
              : isPluginAction(action)
                ? {
                    pluginIdentifier: action.pluginIdentifier,
                    ...(action.inputMapping
                      ? { inputMapping: stableMappingRows(action.inputMapping) }
                      : {}),
                    ...(action.outputMapping
                      ? { outputMapping: stableMappingRows(action.outputMapping) }
                      : {}),
                  }
                : isApiAction(action)
                  ? withStoredMappings(
                      {
                        ...transformApiField(action),
                        url: restoreContentExpression(action.url, expressions),
                        requestJson: restoreContentExpression(action.requestJson, expressions),
                      },
                      action,
                      ['inputMapping', 'outputMapping', 'headers']
                    )
                  : isSmartFieldAction(action)
                    ? {
                        fields: action.fields,
                      }
                    : isReplyAction(action)
                      ? {
                          content: restoreContentExpression(
                            action.responseTemplateContent,
                            expressions
                          ),
                          fileAttachments: action.attachment,
                        }
                      : isAnnouncementStateAction(action)
                        ? {
                            objectId: action.objectId,
                          }
                        : isAnnouncementAction(action)
                          ? {
                              ...transformAnnouncement(action),
                            }
                          : isPackageActionRest(action)
                            ? {
                                packageDeploymentFormData: stableDeploymentFormData(action),
                              }
                            : isAppAction(action)
                              ? {
                                  guid: generateId(),
                                  appActionType: action.appActionType,
                                  appAction: action.appAction,
                                  ...(isTeamsAppAction(action.appActionType)
                                    ? {
                                        teams: transformTeamsAppAction({
                                          teams: action,
                                        }),
                                      }
                                    : {}),
                                  ...(isWhatsAppAppAction(action.appActionType)
                                    ? {
                                        whatsApp: transformWhatsAppAction({
                                          whatsApp: action,
                                        }),
                                      }
                                    : {}),
                                  ...(isGoogleAppAction(action.appActionType)
                                    ? {
                                        googleChat: transformGoogleChatAppAction({
                                          googleChat: action,
                                        }),
                                      }
                                    : {}),
                                }
                              : isCreateTicketAction(action)
                                ? {
                                    serviceCatalogId: action.serviceCatalogId,
                                  }
                                : isConversationAction(action)
                                  ? {
                                      conversationType: action.conversationType,
                                      conversationFileAttachments: action.flotoAttachmentRestSet,
                                      conversationConsiderAsFirstResponse:
                                        action.noteAsFirstResponse,
                                      conversationCopyFromParent: action.copyFromParent,
                                      conversationDetails: restoreContentExpression(
                                        action.conversationContent,
                                        expressions
                                      ),
                                      childModel: 'conversation',
                                    }
                                  : isTicketWorkAction(action)
                                    ? {
                                        conversationType: action.ticketWorkType,
                                        conversationFileAttachments: action.fileAttachments,
                                        conversationCopyFromParent: action.copyFromParent,
                                        conversationDetails: restoreContentExpression(
                                          action.workDetails,
                                          expressions
                                        ),
                                        childModel: 'requestwork',
                                      }
                                    : isReplyAction(action)
                                      ? {
                                          childModel: 'conversation',
                                        }
                                      : isCrossMoudleAction(action)
                                        ? {
                                            actions: (action.actionRest || []).map((a) =>
                                              transformAction(a)
                                            ),
                                            crossModuleActionType: action.crossModuleActionType,
                                          }
                                        : isIntegrationPluginAction(action)
                                          ? {
                                              appId: action.appId,
                                              appInstanceId: action.appInstanceId,
                                              inputMapping: transformIntegrationPluginMapping(
                                                action.inputMapping
                                              ),
                                              outputMapping: transformIntegrationPluginMapping(
                                                action.outputMapping
                                              ),
                                              // inputMapping: (action.inputMapping || []).map((m) => ({
                                              //   ...m,
                                              //   guid: generateId(),
                                              // })),
                                              // outputMapping: (action.outputMapping || []).map((m) => ({
                                              //   ...m,
                                              //   guid: generateId(),
                                              // })),
                                            }
                                          : isWarrantySyncAction(action)
                                            ? {
                                                value: action.warrantySyncId,
                                              }
                                            : isGetRecordActionRest(action)
                                              ? {
                                                  moduleName: action.destinationModel,
                                                  model: action.model,
                                                  sortBy: action.sortBy,
                                                  sortByOrder: action.sortByOrder,
                                                  condition:
                                                    transformWorkflowQualificationFromServer(
                                                      action.qualification,
                                                      expressions || {}
                                                    ),
                                                }
                                              : isGetRecordsActionRest(action)
                                                ? {
                                                    moduleName: action.destinationModel,
                                                    model: action.model,
                                                    fetchLimit: action.fetchLimit,
                                                    sortBy: action.sortBy,
                                                    sortByOrder: action.sortByOrder,
                                                    condition:
                                                      transformWorkflowQualificationFromServer(
                                                        action.qualification,
                                                        expressions || {}
                                                      ),
                                                  }
                                                : isRequestSignatureAction(action)
                                                  ? {
                                                      templateConfigId: action.templateConfigId,
                                                    }
                                                  : isManualApprovalAction(action)
                                                    ? {
                                                        subject: action.subject,
                                                        stages: (action.approvalStages || []).map(
                                                          (stage) => {
                                                            const requesterGroupValues =
                                                              stage.requesterGroupIds?.value
                                                            const technicianGroupValues =
                                                              stage.technicianGroupIds?.value
                                                            const approverValues =
                                                              stage.approverIds?.value || []

                                                            return {
                                                              guid: stage.guid || generateId(),
                                                              subject: stage.subject,
                                                              description: stage.description,
                                                              approvalType: stage.approvalType,
                                                              users: convertToGroupArray(
                                                                approverValues,
                                                                stage.approverIds?.type
                                                              ),
                                                              technicianGroups: convertToGroupArray(
                                                                technicianGroupValues,
                                                                stage.technicianGroupIds?.type
                                                              ),
                                                              requesterGroups: convertToGroupArray(
                                                                requesterGroupValues,
                                                                stage.requesterGroupIds?.type
                                                              ),
                                                            }
                                                          }
                                                        ),
                                                      }
                                                    : {}),
  }
}

/**
 * Transform group array from client format to server format
 * Converts array of { guid, value, valueOriginType } to ListLongValueRest
 */
function transformGroupArrayForServer(groupsArray) {
  if (!Array.isArray(groupsArray) || groupsArray.length === 0) {
    return { type: 'ListLongValueRest', value: [] }
  }

  // Collect all values from the array
  const allValues = []
  groupsArray.forEach((item) => {
    if (item.valueOriginType === 'reference') {
      // For reference, transform and add to array
      // For some cases like in ask for approver node, we are getting reference in array field,  need to pass that as a normal field for conversion
      const transformed = transformValueTypeForServer(
        'field',
        !Array.isArray(item.value) ? item.value : item.value[0]
      )
      allValues.push(transformed.value.value)
    } else {
      // For direct, add the array values
      if (Array.isArray(item.value)) {
        allValues.push(...item.value)
      }
    }
  })

  return {
    type: 'ListLongValueRest',
    value: allValues,
  }
}

/**
 * Transform string-value rows ({ guid, value, valueOriginType }) to a flat server list
 * mixing plain values (direct rows) and $.Reference strings (reference rows).
 * Used for emails, cc emails and sms contact numbers.
 * Tolerates legacy flat string arrays (each string treated as a direct value).
 */
function transformValueRowsForServer(rows) {
  const allValues = []
  ;(rows || []).forEach((item) => {
    if (typeof item === 'string') {
      allValues.push(item)
    } else if (item.valueOriginType === 'reference') {
      const value = Array.isArray(item.value) ? item.value[0] : item.value
      if (value) {
        allValues.push(value)
      }
    } else if (Array.isArray(item.value)) {
      allValues.push(...item.value)
    }
  })
  return Uniq(allValues)
}

/**
 * Convert a server string list (mixed plain values and $.Reference strings, or a
 * legacy single reference string) to rows of { guid, value, valueOriginType }.
 */
function convertToValueRows(values) {
  const list = Array.isArray(values) ? values : values ? [values] : []
  const isReference = (v) => typeof v === 'string' && v.startsWith('$.')
  const directValues = list.filter((v) => !isReference(v))
  const result = directValues.length
    ? [{ guid: generateId(), value: directValues, valueOriginType: 'direct' }]
    : []
  list.filter(isReference).forEach((value) => {
    result.push({ guid: generateId(), value, valueOriginType: 'reference' })
  })
  return result.length ? result : [{ guid: generateId(), value: [], valueOriginType: 'direct' }]
}

/**
 * Convert server array format to client array format
 * Converts ListLongValueRest to array of { guid, value, valueOriginType }
 */
function convertToGroupArray(values, type) {
  if (!values || (Array.isArray(values) && values.length === 0)) {
    return [
      {
        guid: generateId(),
        value: [],
        valueOriginType: 'direct',
      },
    ]
  }

  // If it's an array of values
  if (Array.isArray(values)) {
    // Separate reference and direct values
    const referenceValues = []
    const directValues = []

    values.forEach((val) => {
      if (typeof val === 'string' && val.startsWith('$.')) {
        referenceValues.push(val)
      } else {
        directValues.push(val)
      }
    })

    const result = []

    // Add direct values as one item FIRST
    if (directValues.length > 0) {
      result.push({
        guid: generateId(),
        value: directValues,
        valueOriginType: 'direct',
      })
    }

    // Add reference items AFTER direct values
    referenceValues.forEach((refVal) => {
      result.push({
        guid: generateId(),
        value: transformValueType({ type, value: refVal }).value,
        valueOriginType: 'reference',
      })
    })

    return result.length > 0
      ? result
      : [
          {
            guid: generateId(),
            value: [],
            valueOriginType: 'direct',
          },
        ]
  }

  // Single value (shouldn't happen, but handle it)
  return [
    {
      guid: generateId(),
      value: Array.isArray(values) ? values : [],
      valueOriginType: 'direct',
    },
  ]
}

function extractContentKeywords(emailTemplateContent, subject) {
  const regex = /\{#(.*?)#\}/g

  const combinedContent = `${emailTemplateContent} ${subject}`
  const matches = combinedContent.matchAll(regex)

  const keywordsSet = new Set()

  for (const match of matches) {
    if (match[0]) {
      keywordsSet.add(match[0])
    }
  }

  return Array.from(keywordsSet)
}

// Content-type actions (reply / note / conversation / ticket_work / api) carry their expression
// object INLINE in content fields and have no `valueOriginType`, so they can't reuse the
// value-action path (keyed on fieldValue/valueOriginType). Values = client-model fields that
// may hold an expression; one action can carry several (api: url + payload).
const CONTENT_EXPRESSION_FIELDS = {
  reply_to_requester: ['content'],
  note: ['noteDescription'],
  conversation: ['conversationDetails'],
  ticket_work: ['conversationDetails'],
  api: ['url', 'requestJson'],
}

export function isExpressionObject(val) {
  return Boolean(val && typeof val === 'object' && val.expression)
}

function expressionDataOf(val) {
  const data = { expression: val.expression, outputType: val.outputType || 'string' }
  if (val.variableMetadata) data.variableMetadata = val.variableMetadata
  return data
}

// When a content field's expression was hoisted (transformExpressionForServer set
// `_contentExpressionUuids[field]`), emit the `$.ExpressionValueRest.<uuid>` reference in place
// of the raw content; otherwise pass the content through unchanged.
function serverContentValue(action, field) {
  const uuid = action._contentExpressionUuids?.[field]
  return uuid ? `$.ExpressionValueRest.${uuid}` : action[field]
}

// `$.ExpressionValueRest.<uuid>` content → restore the real expression object from the node's
// expressions map. Leaves inline objects (legacy) and plain references untouched.
export function restoreContentExpression(content, expressions) {
  if (typeof content === 'string' && content.startsWith('$.ExpressionValueRest.')) {
    const uuid = content.replace('$.ExpressionValueRest.', '')
    const data = expressions && expressions[uuid]
    return data ? expressionDataOf(data) : ''
  }
  return content
}

export function transformExpressionForServer(action) {
  // The live action keeps this across a failed save; a stale id would turn a since-switched
  // direct value into a dangling `$.ExpressionValueRest.` reference.
  delete action._expressionUuid
  delete action._contentExpressionUuids
  // Content-type actions: hoist each inline content expression into the shared map, exactly
  // like value actions do for `value`.
  const contentFields = (CONTENT_EXPRESSION_FIELDS[action.actionType] || []).filter((field) =>
    isExpressionObject(action[field])
  )
  if (contentFields.length) {
    action._contentExpressionUuids = {}
    return Object.fromEntries(
      contentFields.map((field) => {
        const expressionUuid = generateId()
        action._contentExpressionUuids[field] = expressionUuid
        return [expressionUuid, expressionDataOf(action[field])]
      })
    )
  }

  if (action.valueOriginType !== 'expression') {
    return {}
  }

  // Generate unique UUID for this expression and store it on the action
  // This will be used by transformActionForServer to reference the expression
  const expressionUuid = generateId()
  action._expressionUuid = expressionUuid

  // Handle expression builder output format
  let expressionData
  if (typeof action.value === 'object' && action.value !== null) {
    // Expression builder returns {expression: "...", outputType: "...", variableMetadata: {...}}
    expressionData = {
      expression: action.value.expression,
      outputType: action.value.outputType || 'string',
    }

    // Include variable metadata if available
    if (action.value.variableMetadata) {
      expressionData.variableMetadata = action.value.variableMetadata
    }
  } else {
    // Backward compatibility: treat as string expression
    expressionData = {
      expression: action.value,
      outputType: action.valueType || 'string',
    }
  }

  return {
    [expressionUuid]: expressionData,
  }
}

export function transformExpressionFromServer(action, expressions) {
  // Check if this action references an expression
  if (
    action.valueOriginType === 'reference' &&
    action.fieldValue &&
    typeof action.fieldValue.value === 'string' &&
    action.fieldValue.value.startsWith('$.ExpressionValueRest.')
  ) {
    // Extract the UUID from the reference
    const expressionUuid = action.fieldValue.value.replace('$.ExpressionValueRest.', '')

    // Find the expression in the expressions object
    if (expressions && expressions[expressionUuid]) {
      const expressionData = expressions[expressionUuid]

      // Transform back to expression format
      action.valueOriginType = 'expression'

      // Restore complete expression object with metadata
      action.value = {
        expression: expressionData.expression,
        outputType: expressionData.outputType || 'string',
      }

      // Include variable metadata if available
      if (expressionData.variableMetadata) {
        action.value.variableMetadata = expressionData.variableMetadata
      }

      const transformedValue = transformValueType({
        type: action.fieldValue.type || 'string',
        value: action.fieldValue.value,
      })

      action.valueType = transformedValue.valueType || 'string'
      action.isArrayReference = transformedValue.isArrayReference || false

      // Ensure id is preserved/generated if missing
      if (!action.id) {
        action.id = generateId()
      }

      // Remove the fieldValue reference since we're back to expression mode
      delete action.fieldValue
    } else {
      // Fallback: convert to expression mode with empty value to prevent blank fields
      action.valueOriginType = 'expression'
      action.value = ''
      action.valueType = 'string'
      action.id = action.id || generateId()
      delete action.fieldValue
    }
  }

  // Handle malformed expression actions (expression type but no value)
  if (action.valueOriginType === 'expression' && !action.value) {
    // Convert back to direct value type as fallback
    action.valueOriginType = 'direct'
    action.value = ''
    action.valueType = 'string'
    action.id = action.id || generateId()
  }

  // Ensure all actions have an id
  if (!action.id) {
    action.id = generateId()
  }

  return action
}

function transformEnumValueForServer(action) {
  return {
    ...transformValueTypeForServer(
      action.setFieldActionType === 'from' || action.setFieldActionType === 'same_as'
        ? 'field'
        : action.valueType,
      action.value
    ).value,
    enumName: ENUM_FIELD_MAPPINGS[action.action] || action.action,
  }
}

// Round-trip stability for mapping rows (plugin/api): a key absent from the
// saved document must stay absent on reload, and a row keeps its stored guid so
// re-saving an untouched workflow cannot mint a new version.
// The deployment Detail transform builds two Vuex display props from nothing
// (computerScopeRests: [], lastUpdatedByData user shell); the deploy ForServer
// copies every unknown key into the payload, so an invented prop would make the
// second save differ from the first. Keep them only when the stored action
// really carried them.
function stableDeploymentFormData(action) {
  const formData = transformRemoteDeploymentForDetail(action)
  if (!action.computerScopeRests) delete formData.computerScopeRests
  if (action.updatedById === undefined) delete formData.lastUpdatedByData
  return formData
}

function stableMappingRows(rows) {
  return rows.map((m) => ({ ...m, guid: m.guid || generateId() }))
}

function withStoredMappings(transformed, source, keys) {
  const out = { ...transformed }
  keys.forEach((key) => {
    if (source[key]) out[key] = stableMappingRows(source[key])
    else delete out[key]
  })
  return out
}

function transformGetRecordQualificationForServer(condition) {
  // An empty condition serializes as {} — the same shape the first save wrote —
  // so reload -> save cannot invent a BatchQualificationRest skeleton (AW-RT-4).
  if (!condition || !(condition.groups || []).length) return { qualification: {} }
  const expressions = {}
  const qualification = transformQualificationWithExpressions(condition, expressions)
  return {
    qualification,
    ...(Object.keys(expressions).length > 0 ? { expressions } : {}),
  }
}

export function transformActionForServer(action) {
  return {
    ...(isValueAction({ type: action.actionType })
      ? { fieldName: action.action }
      : { actionName: action.action }),
    // Sent for every type on purpose. Four spreads here once TRIED to omit it for
    // email/task/sms/addtask, but a {} spread cannot remove a key an earlier
    // spread added, so the omission never happened. The backend stores the graph
    // as opaque JSON (WorkflowGraphRest.nodes is a JsonNode) and only
    // SetFieldActionRest declares the property, so the key is inert elsewhere —
    // kept unconditional to leave every stored document byte-stable.
    customField: action.isCustomField,
    ...(isValueAction({ type: action.actionType })
      ? {
          fieldValue:
            action.valueOriginType === 'expression'
              ? transformValueTypeForServer(
                  action.setFieldActionType === 'from' || action.setFieldActionType === 'same_as'
                    ? 'field'
                    : action.valueType,
                  `$.ExpressionValueRest.${action._expressionUuid}`,
                  action.isArrayReference
                ).value
              : ['enum', 'listEnum'].indexOf(action.valueType) >= 0
                ? transformEnumValueForServer(action)
                : transformValueTypeForServer(
                    action.setFieldActionType === 'from' || action.setFieldActionType === 'same_as'
                      ? 'field'
                      : action.valueType,
                    action.value,
                    action.isArrayReference
                  ).value,
          valueOriginType:
            action.valueOriginType === 'expression' ? 'reference' : action.valueOriginType,
          setFieldActionType: action.setFieldActionType,
          appendCcEmailSet: !!action.appendCcEmailSet,
          ...(action.childModel
            ? { childModel: action.childModel }
            : action.action.split('.').length > 1
              ? { childModel: action.action.split('.')[0] }
              : {}),
        }
      : {}),
    ...(isNoteActionRest({ type: action.actionType })
      ? {
          noteName: action.noteName,
          noteDescription: serverContentValue(action, 'noteDescription'),
          childModel: 'note',
        }
      : {}),
    ...(isTicketRelationRest({ type: action.actionType })
      ? {
          destinationModel: action.moduleName,
          ...transformGetRecordQualificationForServer(action.qualifications),
        }
      : {}),
    ...(action.id ? { id: action.id } : {}),
    ...(action.actionType === 'custom_field' && Array.isArray(action.excludedTechnicianIds)
      ? { excludedTechnicianIds: action.excludedTechnicianIds }
      : {}),
    ...(action.actionType === 'user' && action.clearDetailsOnArchive?.length
      ? { clearDetailsOnArchive: action.clearDetailsOnArchive }
      : {}),
    type: actionMap[action.actionType],
    description: action.description,
    ...(action.actionType === 'email'
      ? {
          enable: true,
          subject: action.subject,
          emailTemplateContent: action.content,
          ...(extractContentKeywords(action.content, action.subject).length
            ? {
                contentKeywords: extractContentKeywords(action.content, action.subject),
              }
            : {}),
          groupSetActionType: action.groupSetActionType,
          ...(action.groupSetActionType === 'from'
            ? {
                groupFieldValue: transformValueTypeForServer('field', action.technicianGroups)
                  .value,
              }
            : {
                groupIds: action.technicianGroups,
              }),
          emailSetActionType: action.emailSetActionType,
          recepientEmails:
            action.emailValueOriginType === 'reference'
              ? [].concat(action.emailReference || action.emails || [])
              : transformValueRowsForServer(action.emails),
          ccEmailSetActionType: action.ccEmailSetActionType,
          ccEmails:
            action.ccEmailValueOriginType === 'reference'
              ? [].concat(action.ccEmailReference || action.ccEmails || [])
              : transformValueRowsForServer(action.ccEmails),
          configurableKeywordForEmail: transformConfigurableKeywordsForServer(
            action.configurableKeywordForEmail || {}
          ),
        }
      : action.actionType === 'task'
        ? {
            subject: action.subject,
            technicianId: action.technicianId,
            taskTypeId: action.taskTypeId,
            statusId: action.statusId,
            priorityId: action.priorityId,
            groupId: action.groupId,
            dueBy: action.dueBy,
            notifyBeforeHours: action.notifyBeforeHours,
            notifyBeforeHoursTimeUnit: action.notifyBeforeHoursTimeUnit,
            taskDescription: action.taskDescription,
            estimatedTime: action.estimatedTime,
            estimatedTimeUnit: action.estimatedTimeUnit,
            associateParentEntity: action.associateParentEntity,
            fieldValueDetails: action.fieldValueDetails,
          }
        : action.actionType === 'sms'
          ? {
              groupIds: action.technicianGroups,
              content: action.content,
              ...(extractContentKeywords(action.content, '').length
                ? {
                    contentKeywords: extractContentKeywords(action.content, ''),
                  }
                : {}),
              contactNumber: transformValueRowsForServer(action.contactNumber),
            }
          : action.actionType === 'addtask'
            ? {
                subject: action.subject,
                taskTypeId: action.taskTypeId,
                startTime: action.startTime,
                endTime: action.endTime,
                statusId: action.statusId,
                priorityId: action.priorityId,
                estimatedTime: action.estimatedTime,
                notifyBeforeHours: action.notifyBeforeHours,
                notifyBeforeHoursTimeUnit: action.notifyBeforeHoursTimeUnit,
                estimatedTimeUnit: action.estimatedTimeUnit,
                taskDependencyStage: action.taskDependencyStage,
                taskDescription: action.taskDescription,
                fileAttachements: action.fileAttachements,
                technicianSetActionType: action.technicianSetActionType,
                groupSetActionType: action.groupSetActionType,
                ...(action.groupSetActionType === 'from'
                  ? {
                      groupFieldValue: transformValueTypeForServer('field', action.groupId).value,
                    }
                  : {
                      groupId: action.groupId,
                    }),
                ...(action.technicianSetActionType === 'from'
                  ? {
                      technicianFieldValue: transformValueTypeForServer(
                        'field',
                        action.technicianId
                      ).value,
                    }
                  : {
                      technicianId: action.technicianId,
                    }),
                fieldValueDetails: action.fieldValueDetails,
              }
            : action.actionType === 'watcher'
              ? {
                  childModel: 'watchers',
                  technicianSetActionType: action.technicianSetActionType,
                  groupSetActionType: action.groupSetActionType,
                  ...(action.groupSetActionType === 'from'
                    ? {
                        groupFieldValue: transformValueTypeForServer(
                          'field',
                          action.technicianGroups
                        ).value,
                      }
                    : {
                        technicianGroupIds: action.technicianGroups,
                      }),
                  ...(action.technicianSetActionType === 'from'
                    ? {
                        technicianFieldValue: transformValueTypeForServer(
                          'field',
                          action.technicians
                        ).value,
                      }
                    : {
                        technicianIds: action.technicians,
                      }),
                }
              : action.actionType === 'plugin'
                ? {
                    pluginIdentifier: action.pluginIdentifier,
                    inputMapping: action.inputMapping,
                    // Unused by the AW drawer, but migrated graphs carry it and the
                    // backend's ActionOutputFactory reads it.
                    outputMapping: action.outputMapping,
                  }
                : action.actionType === 'api'
                  ? {
                      ...transformApiFieldForServer(action),
                      url: serverContentValue(action, 'url'),
                      requestJson: serverContentValue(action, 'requestJson'),
                    }
                  : action.actionType === 'smart_field'
                    ? {
                        fields: action.fields,
                      }
                    : action.actionType === 'reply_to_requester'
                      ? {
                          responseTemplateContent: serverContentValue(action, 'content'),
                          ...(!action._contentExpressionUuids?.content &&
                          extractContentKeywords(action.content, '').length
                            ? {
                                contentKeywords: extractContentKeywords(action.content, ''),
                              }
                            : {}),
                          attachment: action.fileAttachments,
                          childModel: 'conversation',
                        }
                      : action.actionType === 'announcement_state'
                        ? {
                            objectId: action.objectId,
                          }
                        : action.actionType === 'announcement'
                          ? {
                              ...transformAnnouncementForServer(action),
                            }
                          : action.actionType === 'deploye_package'
                            ? {
                                ...(action.packageDeploymentFormData
                                  ? transformRemoteDeploymentForServer(
                                      action.packageDeploymentFormData
                                    )
                                  : {}),
                              }
                            : action.actionType === 'app'
                              ? {
                                  appActionType: action.appActionType,
                                  appAction: action.appAction,
                                  ...(isTeamsAppAction(action.appActionType)
                                    ? transformTeamsAppActionForServer(action)
                                    : {}),
                                  ...(isWhatsAppAppAction(action.appActionType)
                                    ? transformWhatsAppAction(action)
                                    : {}),
                                  ...(isGoogleAppAction(action.appActionType)
                                    ? transformGoogleChatAppActionForServer(action)
                                    : {}),
                                }
                              : action.actionType === 'create_ticket'
                                ? {
                                    serviceCatalogId: action.serviceCatalogId,
                                  }
                                : action.actionType === 'conversation'
                                  ? {
                                      conversationType: action.conversationType,
                                      flotoAttachmentRestSet: action.conversationFileAttachments,
                                      noteAsFirstResponse:
                                        action.conversationConsiderAsFirstResponse,
                                      copyFromParent: action.conversationCopyFromParent,
                                      conversationContent: serverContentValue(
                                        action,
                                        'conversationDetails'
                                      ),
                                      childModel: 'conversation',
                                    }
                                  : action.actionType === 'ticket_work'
                                    ? {
                                        ticketWorkType: action.conversationType,
                                        fileAttachments: action.conversationFileAttachments,
                                        copyFromParent: action.conversationCopyFromParent,
                                        workDetails: serverContentValue(
                                          action,
                                          'conversationDetails'
                                        ),
                                        childModel: 'requestwork',
                                      }
                                    : action.actionType === 'cross_module'
                                      ? {
                                          actionRest: (action.actions || []).map(
                                            transformActionForServer
                                          ),
                                          crossModuleActionType: action.crossModuleActionType,
                                        }
                                      : action.actionType === 'integration_plugin'
                                        ? {
                                            appId: action.appId,
                                            appInstanceId: action.appInstanceId,
                                            inputMapping:
                                              transformIntegrationPluginMappingForServer(
                                                action.inputMapping
                                              ),
                                            outputMapping:
                                              transformIntegrationPluginMappingForServer(
                                                action.outputMapping
                                              ),
                                            // inputMapping: action.inputMapping,
                                            // outputMapping: action.outputMapping,
                                          }
                                        : action.actionType === 'warranty'
                                          ? {
                                              warrantySyncId: action.value,
                                            }
                                          : action.actionType === 'get_record'
                                            ? {
                                                moduleName: action.destinationModel,
                                                model: action.model,
                                                sortBy: action.sortBy,
                                                sortByOrder: action.sortByOrder,
                                                ...transformGetRecordQualificationForServer(
                                                  action.condition
                                                ),
                                              }
                                            : action.actionType === 'get_records'
                                              ? {
                                                  moduleName: action.destinationModel,
                                                  model: action.model,
                                                  fetchLimit: action.fetchLimit,
                                                  sortBy: action.sortBy,
                                                  sortByOrder: action.sortByOrder,
                                                  ...transformGetRecordQualificationForServer(
                                                    action.condition
                                                  ),
                                                }
                                              : action.actionType === 'request_signature'
                                                ? {
                                                    templateConfigId: action.templateConfigId,
                                                  }
                                                : action.actionType === 'manual_approval'
                                                  ? {
                                                      subject: action.subject,
                                                      approvalStages: (action.stages || []).map(
                                                        (stage, index) => {
                                                          return {
                                                            stage: index + 1,
                                                            subject:
                                                              stage.subject || action.subject,
                                                            description: stage.description,
                                                            approvalType: stage.approvalType,
                                                            approverIds:
                                                              transformGroupArrayForServer(
                                                                stage.users
                                                              ),
                                                            requesterGroupIds:
                                                              transformGroupArrayForServer(
                                                                stage.requesterGroups
                                                              ),
                                                            technicianGroupIds:
                                                              transformGroupArrayForServer(
                                                                stage.technicianGroups
                                                              ),
                                                          }
                                                        }
                                                      ),
                                                    }
                                                  : {}),
  }
}

export function transformTeamsAppAction(action) {
  return {
    notifyEmails: (action.teams || {}).notifyEmails || [],
    groupIds: (action.teams || {}).groupIds || [],
    teamsContent: (action.teams || {}).teamsContent || '',
    configurableKeywordForTeams: Object.keys(
      (action.teams || {}).configurableKeywordForTeams || {}
    ).map((key) => {
      return transformConfigurableKeywords(
        key,
        ((action.teams || {}).configurableKeywordForTeams || {})[key]
      )
    }),
  }
}

export function transformTeamsAppActionForServer(action) {
  return {
    notifyEmails: (action.teams || {}).notifyEmails || [],
    groupIds: (action.teams || {}).groupIds || [],
    contentKeywords: extractContentKeywords((action.teams || {}).teamsContent, ''),
    teamsContent: (action.teams || {}).teamsContent || '',
    configurableKeywordForTeams: transformConfigurableKeywordsForServer(
      (action.teams || {}).configurableKeywordForTeams || {}
    ),
  }
}

export function transformGoogleChatAppActionForServer(action) {
  return {
    notifyEmails: (action.googleChat || {}).notifyEmails || [],
    contentKeywords: extractContentKeywords((action.googleChat || {}).googleChatContent, ''),
    groupIds: (action.googleChat || {}).groupIds || [],
    googleChatContent: (action.googleChat || {}).googleChatContent || '',
  }
}

export function transformWhatsAppAction(action) {
  return {
    notifyNumbers: (action.whatsApp || {}).notifyNumbers || [],
    groupIds: (action.whatsApp || {}).groupIds || [],
    technicianIds: (action.whatsApp || {}).technicianIds || [],
    whatsAppContent: (action.whatsApp || {}).whatsAppContent || '',
    whatsAppTemplateName: (action.whatsApp || {}).whatsAppTemplateName || '',
    contentKeywords: extractContentKeywords((action.whatsApp || {}).whatsAppContent, ''),
  }
}

export function transformGoogleChatAppAction(action) {
  return {
    notifyEmails: (action.googleChat || {}).notifyEmails || [],
    groupIds: (action.googleChat || {}).groupIds || [],
    googleChatContent: (action.googleChat || {}).googleChatContent || '',
  }
}

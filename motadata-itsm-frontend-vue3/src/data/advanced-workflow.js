import { generateId } from '@utils/id'
import {
  transformQualificationWithExpressions,
  transformWorkflowQualificationFromServer,
  transformWorkflowQualificationForServer,
  transformWaitUntilQualificationFromServer,
} from './workflow-qualification'
import { NODE_TYPES } from '@constants/workflowTypes'
import { transformTransitionValue } from './workflow'
import {
  transformAction,
  transformActionForServer,
  transformExpressionForServer,
} from './advanced-action'
import {
  getRootTranslator,
  getRootPluaralTranslator,
  getModuleTranslator,
} from '@utils/get-module-translator'
import moduleConfig from '@modules/advanced-workflow/config'
import Constants from '@constants'

// Enum field mappings for workflow enum types
export const ENUM_FIELD_MAPPINGS = {
  assetCondition: 'AssetCondition',
  digitalSignatureStatus: 'DigitalSignatureStatus',
  geoLocationPreferenceType: 'GeoLocationPreferenceType',
  iTSMUserType: 'ITSMUserType',
  licenseType: 'LicenseType',
  natureOfProblem: 'NatureOfProblem',
  requestType: 'RequestType',
  supportLevel: 'SupportLevel',
}

export function getDescription(workflow) {
  return workflow.nodes.find((node) => node.type === NODE_TYPES.trigger)?.description
}

export function transformWorkflowForServer(workflow) {
  const triggerType = workflow.type === 'periodic' ? 'time' : 'event'
  const nodes = workflow.nodes.map((node) => transformNodeForServer(node, workflow.type))
  const triggerNode = nodes.find((n) => n.type === NODE_TYPES.trigger)
  if (triggerNode) triggerNode.newUiLayout = true
  return {
    name: workflow.name,
    triggerType,
    description: getDescription(workflow),
    graph: {
      nodes,
      connections: workflow.connections.map(transformConnectionForServer),
    },
    workflowVersionStatus: workflow.workflowVersionStatus,
    version: workflow.version,
    uuid: workflow.uuid,
  }
}

export function transformWorkFlowExecutionLog(log) {
  return {
    id: log.id,
    name: log.name,
    startTime: log.startTime,
    endTime: log.endTime,
    duration: log.duration,
    status: log.status,
    workflowVersion: log.workflowVersion,
    executedBy: log.executedBy,
    targetName: log.targetName,
  }
}

export function transformWorkFlowExecutionLogDetail(logDetail) {
  return {
    id: logDetail.id,
    startTime: logDetail.startTime,
    endTime: logDetail.endTime,
    duration: logDetail.executionDuration,
    executionDuration: logDetail.executionDuration,
    status: logDetail.status,
    nodeName: logDetail.nodeName,
    nodeType: logDetail.nodeType,
    nodeId: logDetail.nodeId,
    outputData: logDetail.outputData,
    inputData: logDetail.inputData,
    errorMessage: logDetail.errorMessage,
    currentIteration: logDetail.currentIteration,
    totalIterations: logDetail.totalIterations,
    parentNodeId: logDetail.parentNodeId,
    executionHistoryType: logDetail.executionHistoryType,
    workflowInstanceId: logDetail.workflowInstanceId,
  }
}

export function tranformAppAction(appAction) {
  return {
    text: appAction.displayName,
    type: appAction.type,
    key: appAction.fieldName,
  }
}

export function tranformNotificationSupportedData(notificationData) {
  return {
    fieldName: notificationData.fieldName,
    type: notificationData.type,
    appActions: notificationData.appActionDetails[0].actionDetails.map(tranformAppAction),
  }
}

export function transformWorkflow(workflow) {
  const type = workflow.triggerType === 'time' ? 'periodic' : 'event'
  // Pass rawNodes to transformNode for wait-until left-side reference rebuilding
  const rawNodes = workflow.graph.nodes || []
  const triggerNode = rawNodes.find((n) => n.type === NODE_TYPES.trigger)
  return {
    id: workflow.id,
    name: workflow.name,
    type,
    description: workflow.description,
    moduleName: workflow.refModel,
    ...(workflow.refId ? { parentId: workflow.refId } : {}),
    nodes: rawNodes.map((node) => transformNode(node, rawNodes)),
    connections: workflow.graph.connections.map(transformConnection),
    workflowVersionStatus: workflow.workflowVersionStatus,
    version: workflow.version,
    uuid: workflow.uuid,
    newUiLayout: triggerNode?.newUiLayout === true,
  }
}

export function transformWorkflowForList(workflow) {
  return {
    name: workflow.name,
    description: workflow.description,
    moduleName: workflow.refModel,
    id: workflow.id,
    ...(workflow.refId ? { parentId: workflow.refId } : {}),
    type: workflow.triggerType === 'time' ? 'periodic' : 'event',
    enabled: !workflow.disabled,
    trigger: (workflow.trigger || []).map((t) => t.description),
    canUpdate: workflow.deleteableOob,
    canDelete: workflow.updatebleOob,
    createdAt: workflow.createdTime,
    version: workflow.version,
    workflowVersionStatus: workflow.workflowVersionStatus,
  }
}

export function transformConnection(connection) {
  return {
    type: connection.type,
    // Handle both API format (sourceNode/targetNode) and internal format (from/to)
    from: connection.sourceNode || connection.from,
    to: connection.targetNode || connection.to,
    label: connection.label,
    reference: connection.reference,
    guid: connection.guid || generateId(),
    id: connection.id,
    sourcePos: connection.sourcePos,
    targetPos: connection.targetPos,
    ...(connection.branchId ? { branchId: connection.branchId } : {}),
  }
}

export function transformConnectionForServer(connection) {
  return {
    type: connection.type,
    sourceNode: connection.from,
    targetNode: connection.to,
    label: connection.label,
    reference: connection.reference,
    guid: connection.guid,
    id: connection.id,
    sourcePos: connection.sourcePos,
    targetPos: connection.targetPos,
    ...(connection.branchId ? { branchId: connection.branchId } : {}),
  }
}

export function transformNodeForServer(node, workflowType) {
  return {
    guid: node.guid,
    id: node.id,
    name: node.name,
    type: node.type,
    title: node.title,
    description: node.description,
    position: node.position,
    moduleName: node.moduleName,
    childModuleName: node.childModuleName,
    nodeIdentifier: node.nodeIdentifier,
    executionNodeIdentifier: node.executionNodeIdentifier,
    attributes: node.attributes,
    output: node.output,
    isNestedNode: node.isNestedNode || false,
    parentNodeId: node.parentNodeId || null,
    isDescriptionDirty: node.isDescriptionDirty,
    config: {
      ...(node.type === NODE_TYPES.trigger
        ? transformTriggerNodeForServer(node.configuration, workflowType)
        : {}),
      ...(node.type === NODE_TYPES.if_else ? transformIfElseNodeForServer(node.configuration) : {}),
      ...(node.type === NODE_TYPES.branch ? transformBranchNodeForServer(node.configuration) : {}),
      ...(node.type === NODE_TYPES.merge ? transformMergeNodeForServer(node.configuration) : {}),
      ...(node.type === NODE_TYPES.action ? transformActionNodeForServer(node.configuration) : {}),
      ...(node.type === NODE_TYPES.wait_node ? transformWaitNodeForServer(node.configuration) : {}),
      ...(node.type === NODE_TYPES.loop
        ? transformLoopNodeForServer(node.configuration, node.id)
        : {}),
      // Loop-specific fields moved to config
      ...(node.type === NODE_TYPES.loop && {
        loopItemsReferenceType:
          node.configuration?.loopItemsReferenceType || node.loopItemsReferenceType,
        loopReferenceIdentifier:
          node.configuration?.loopReferenceIdentifier || node.loopReferenceIdentifier,
        loopAttributeReference:
          node.configuration?.loopAttributeReference || node.loopAttributeReference,
      }),
    },
  }
}

export function transformNode(node, rawNodes = []) {
  return {
    id: node.id || node.nodeIdentifier, // TODO: need to remove after backend provide this data in loop
    name: node.name,
    type: node.type,
    title: node.title,
    description: node.description,
    isDescriptionDirty: node.isDescriptionDirty,
    position: node.position,
    moduleName: node.moduleName,
    nodeIdentifier: node.nodeIdentifier,
    executionNodeIdentifier: node.executionNodeIdentifier,
    attributes: node.attributes,
    output: node.output,
    isNestedNode: node.isNestedNode || false,
    childModuleName: node.childModuleName,
    parentNodeId: node.parentNodeId || null,
    // Preserve isConfigured from source. A node loaded from the server is
    // considered configured (the server wouldn't have stored it otherwise),
    // so default to true when the field is absent. Inner loop nodes flow
    // through this function too — without this default they would always
    // come back as unconfigured and show red borders on submit.
    isConfigured: node.isConfigured !== undefined ? node.isConfigured : true,
    configuration: {
      ...(node.type === NODE_TYPES.trigger ? transformTriggerNode(node.config) : {}),
      ...(node.type === NODE_TYPES.if_else ? transformIfElseNode(node.config) : {}),
      ...(node.type === NODE_TYPES.branch ? transformBranchNode(node.config) : {}),
      ...(node.type === NODE_TYPES.merge ? transformMergeNode(node.config) : {}),
      ...(node.type === NODE_TYPES.action ? transformActionNode(node.config) : {}),
      ...(node.type === NODE_TYPES.wait_node ? transformWaitNode(node.config, rawNodes) : {}),
      ...(node.type === NODE_TYPES.loop ? transformLoopNode(node.config, rawNodes) : {}),
      // Loop-specific fields moved to configuration
      ...(node.type === NODE_TYPES.loop && {
        loopItemsReferenceType: node.config?.loopItemsReferenceType || node.loopItemsReferenceType,
        loopReferenceIdentifier:
          node.config?.loopReferenceIdentifier || node.loopReferenceIdentifier,
        loopAttributeReference: node.config?.loopAttributeReference || node.loopAttributeReference,
      }),
    },
  }
}

export function transformTriggerForServer(trigger) {
  return {
    ...(trigger.triggerType === 'time' ? trigger : {}),
    description: trigger.description,
    id: trigger.id || generateId(),
    type: trigger.triggerType === 'event' ? 'event' : 'time',
    ...(trigger.event ? { eventType: trigger.event } : {}),
    ...(trigger.trigger ? { eventAttribute: trigger.trigger } : {}),
    ...(trigger.transitionFrom !== undefined ? { from: `${trigger.transitionFrom}` } : {}),
    ...(trigger.transitionTo !== undefined ? { to: `${trigger.transitionTo}` } : {}),
  }
}

export function transformTrigger(trigger) {
  return {
    ...trigger,
    id: trigger.id,
    guid: generateId(),
    ...(trigger.eventType ? { event: trigger.eventType } : {}),
    ...(trigger.eventAttribute ? { trigger: trigger.eventAttribute } : {}),
    ...('from' in trigger ? { transitionFrom: transformTransitionValue(trigger.from) } : {}),
    ...('to' in trigger ? { transitionTo: transformTransitionValue(trigger.to) } : {}),
    ...(trigger.flotoSchedule ? { flotoSchedule: trigger.flotoSchedule } : {}),
  }
}

// The workflow-level type is the source of truth for the trigger's nature; fall
// back to the node's own config.type only when it isn't supplied. This keeps a
// periodic workflow serialized as a `time` trigger even if the trigger node's
// config.type is stale — otherwise it publishes as `event` with no eventAttribute
// (backend: "Event attribute can not be blank") and the schedule gets stripped.
export function transformTriggerNodeForServer(config, workflowType) {
  const triggerType = (workflowType || config.type) === 'periodic' ? 'time' : 'event'
  return {
    triggers: config.triggers.map((t) => transformTriggerForServer({ ...t, triggerType })),
    triggerType,
    ...(config.assetModel ? { assetModel: config.assetModel } : {}),
    ...(config.assetTypeId ? { assetTypeId: config.assetTypeId } : {}),
    ...(config.ciTypeId ? { ciTypeId: config.ciTypeId } : {}),
  }
}

export function transformTriggerNode(config) {
  const type = config.triggerType === 'time' ? 'periodic' : 'event'
  return {
    triggers: config.triggers.map(transformTrigger),
    type,
    unit: config.unit,
    ...(config.assetModel ? { assetModel: config.assetModel } : {}),
    ...(config.assetTypeId ? { assetTypeId: config.assetTypeId } : {}),
    ...(config.ciTypeId ? { ciTypeId: config.ciTypeId } : {}),
  }
}

export function transformIfElseNodeForServer(config) {
  const result = {
    conditionType: config.conditionType,
  }

  if (config.conditionType === 'qualification') {
    // Handle expressions within qualification operands
    const expressions = {}
    const transformedCondition = transformQualificationWithExpressions(
      config.condition,
      expressions
    )
    result.condition = transformedCondition

    // Add expressions object if any expressions were found in operands
    if (Object.keys(expressions).length > 0) {
      result.expressions = expressions
    }
  } else if (config.conditionType === 'expression') {
    // Handle expression conditions
    const expressions = {}

    if (config.expression) {
      // Generate unique UUID for this expression
      const expressionUuid = generateId()

      // Handle expression builder output format
      let expressionData
      if (typeof config.expression === 'object' && config.expression !== null) {
        expressionData = {
          expression: config.expression.expression,
        }
        if (config.expression.outputType) {
          expressionData.outputType = config.expression.outputType
        }
        // Include variable metadata if available
        if (config.expression.variableMetadata) {
          expressionData.variableMetadata = config.expression.variableMetadata
        }
      } else {
        expressionData = {
          expression: config.expression,
        }
      }

      expressions[expressionUuid] = expressionData

      // Store reference to expression
      result.expression = {
        type: 'BooleanValueRest',
        value: `$.ExpressionValueRest.${expressionUuid}`,
      }

      // Include valueOriginType to indicate this is an expression reference
      result.valueOriginType = 'reference'
    }

    result.expressions = expressions
  }

  return result
}

export function transformIfElseNode(config) {
  const result = {
    conditionType: config.conditionType,
  }

  if (config.conditionType === 'qualification') {
    // Use enhanced transformation that handles expressions and valueOriginType
    result.condition = transformWorkflowQualificationFromServer(
      config.condition,
      config.expressions || {}
    )
  } else if (config.conditionType === 'expression') {
    // Handle expressions from server following the same pattern as create record
    if (config.expression && config.expressions) {
      // Extract expression UUID from the reference
      let expressionRef
      if (typeof config.expression === 'object' && config.expression.value) {
        // New format: {type: "BooleanValueRest" or "StringValueRest", value: "$.ExpressionValueRest.uuid"}
        expressionRef = config.expression.value
      } else if (typeof config.expression === 'string') {
        // Legacy format: direct string reference
        expressionRef = config.expression
      }

      if (expressionRef) {
        const uuidMatch = expressionRef.match(/\$\.ExpressionValueRest\.(.+)/)

        if (uuidMatch && config.expressions[uuidMatch[1]]) {
          const expressionData = config.expressions[uuidMatch[1]]
          result.expression = {
            expression: expressionData.expression,
          }
          // Only include outputType if it exists
          if (expressionData.outputType) {
            result.expression.outputType = expressionData.outputType
          }
          // Include variable metadata if available
          if (expressionData.variableMetadata) {
            result.expression.variableMetadata = expressionData.variableMetadata
          }
        }
      }
    } else if (config.expression) {
      // Backward compatibility: direct expression (for existing data)
      result.expression = config.expression
    }
  }

  return result
}

export function transformBranchNodeForServer(config) {
  // Collect all expressions from all branches at the node level
  const expressions = {}
  const transformedBranches = (config.branches || []).map((branch) => {
    const branchResult = transformBranchForServer(branch)
    // If the branch has expressions, collect them at node level
    if (branchResult.expressions) {
      Object.assign(expressions, branchResult.expressions)
    }
    return branchResult
  })

  const result = {
    branches: transformedBranches,
    defaultBranch: config.defaultBranch,
  }

  // Add node-level expressions if any were found
  if (Object.keys(expressions).length > 0) {
    result.expressions = expressions
  }

  return result
}

export function transformBranchNode(config) {
  return {
    // branches: transformBranch(config.branches),
    branches: (config.branches || []).map(transformBranch),
    defaultBranch: config.defaultBranch,
    expressions: config.expressions,
  }
}

export function transformBranchForServer(branch) {
  const result = {
    branchId: branch.branchId,
    description: branch.description,
    conditionType: branch.conditionType,
  }

  if (branch.conditionType === 'qualification' && branch.condition) {
    // Handle expressions within qualification operands
    const expressions = {}
    const transformedCondition = transformQualificationWithExpressions(
      branch.condition,
      expressions
    )
    result.condition = transformedCondition

    // Add expressions object if any expressions were found in operands
    if (Object.keys(expressions).length > 0) {
      result.expressions = expressions
    }
  } else if (branch.conditionType === 'expression') {
    // Follow the same pattern as if-else node for expressions
    const expressions = {}

    if (branch.expression) {
      // Generate unique UUID for this expression
      const expressionUuid = generateId()

      // Handle expression builder output format
      let expressionData
      if (typeof branch.expression === 'object' && branch.expression !== null) {
        // Expression builder returns {expression: "...", outputType: "..."} or just {expression: "..."}
        expressionData = {
          expression: branch.expression.expression,
        }
        // Only include outputType if it exists (for backward compatibility)
        if (branch.expression.outputType) {
          expressionData.outputType = branch.expression.outputType
        }
      } else {
        // Backward compatibility: treat as string expression
        expressionData = {
          expression: branch.expression,
        }
      }

      expressions[expressionUuid] = expressionData

      // Store reference to expression using the same format as if-else node
      // Use BooleanValueRest since branch conditions should evaluate to boolean
      result.expression = {
        type: 'BooleanValueRest',
        value: `$.ExpressionValueRest.${expressionUuid}`,
      }
    }

    result.expressions = expressions
  }

  return result
}

export function transformBranch(branch) {
  const result = {
    branchId: branch.branchId,
    description: branch.description,
    conditionType: branch.conditionType,
  }

  if (branch.conditionType === 'qualification' && branch.condition) {
    // Use enhanced transformation that handles expressions and valueOriginType
    result.condition = transformWorkflowQualificationFromServer(
      branch.condition,
      branch.expressions || {}
    )
  } else if (branch.conditionType === 'expression') {
    // Handle expressions from server following the same pattern as if-else node
    if (branch.expression && branch.expressions) {
      // Extract expression UUID from the reference
      let expressionRef
      if (typeof branch.expression === 'object' && branch.expression.value) {
        // New format: {type: "BooleanValueRest", value: "$.ExpressionValueRest.uuid"}
        expressionRef = branch.expression.value
      } else if (typeof branch.expression === 'string') {
        // Legacy format: direct string reference
        expressionRef = branch.expression
      }

      if (expressionRef) {
        const uuidMatch = expressionRef.match(/\$\.ExpressionValueRest\.(.+)/)

        if (uuidMatch && branch.expressions[uuidMatch[1]]) {
          const expressionData = branch.expressions[uuidMatch[1]]
          result.expression = {
            expression: expressionData.expression,
          }
          // Only include outputType if it exists
          if (expressionData.outputType) {
            result.expression.outputType = expressionData.outputType
          }
          // Include variable metadata if available
          if (expressionData.variableMetadata) {
            result.expression.variableMetadata = expressionData.variableMetadata
          }
        }
      }
    } else if (branch.expression) {
      // Backward compatibility: direct expression (for existing data)
      result.expression = branch.expression
    }
  }

  return result
}

export function transformMergeNodeForServer(config) {
  const result = {
    mergeType: config.mergeType,
    maxWaitTime: config.maxWaitTime,
    maxWaitTimeUnit: config.maxWaitTimeUnit,
    maxWaitBasedOn: config.maxWaitBasedOn,
    ...(config.maxWaitBasedOn === 'business_hours' ? { businessHours: config.businessHours } : {}),
    durationValueOriginType: config.durationValueOriginType,
    businessHourValueOriginType: config.businessHourValueOriginType,
    selectedBranch: config.selectedBranch,
  }

  // Handle expression for maxWaitTime duration
  const expressions = {}
  if (
    config.durationValueOriginType === 'expression' &&
    config.maxWaitTime &&
    typeof config.maxWaitTime === 'object' &&
    config.maxWaitTime.expression
  ) {
    // Generate unique UUID for this expression
    const expressionUuid = generateId()

    // Handle expression builder output format
    const expressionData = {
      expression: config.maxWaitTime.expression,
      outputType: config.maxWaitTime.outputType || 'string',
    }

    // Include variable metadata if available
    if (config.maxWaitTime.variableMetadata) {
      expressionData.variableMetadata = config.maxWaitTime.variableMetadata
    }

    expressions[expressionUuid] = expressionData

    // Store reference to expression
    result.maxWaitTime = `$.ExpressionValueRest.${expressionUuid}`
    result.expressions = expressions
  }

  return result
}

export function transformMergeNode(config) {
  const result = {
    mergeType: config.mergeType,
    maxWaitTime: config.maxWaitTime,
    maxWaitTimeUnit: config.maxWaitTimeUnit,
    maxWaitBasedOn: config.maxWaitBasedOn,
    ...(config.maxWaitBasedOn === 'business_hours' ? { businessHours: config.businessHours } : {}),
    businessHourValueOriginType: config.businessHourValueOriginType || 'direct',
    durationValueOriginType: config.durationValueOriginType || 'direct',
    selectedBranch: config.selectedBranch,
  }

  // Handle expressions from server for maxWaitTime duration
  if (
    config.durationValueOriginType === 'expression' &&
    config.maxWaitTime &&
    typeof config.maxWaitTime === 'string' &&
    config.maxWaitTime.startsWith('$.ExpressionValueRest.') &&
    config.expressions
  ) {
    // Extract expression UUID from the reference
    const uuidMatch = config.maxWaitTime.match(/\$\.ExpressionValueRest\.(.+)/)

    if (uuidMatch && config.expressions[uuidMatch[1]]) {
      const expressionData = config.expressions[uuidMatch[1]]
      result.maxWaitTime = {
        expression: expressionData.expression,
        outputType: expressionData.outputType || 'string',
      }

      // Include variable metadata if available
      if (expressionData.variableMetadata) {
        result.maxWaitTime.variableMetadata = expressionData.variableMetadata
      }
    }
  }

  return result
}

export function transformActionNodeForServer(config) {
  // Collect all expressions from actions
  const expressions = {}
  config.actions.forEach((action) => {
    const actionExpressions = transformExpressionForServer(action)
    Object.assign(expressions, actionExpressions)
  })

  const actions = config.actions.map((action) => {
    const transformed = transformActionForServer(action)
    // Lift qualification expressions (get_record/get_records) up to config level
    if (transformed.expressions) {
      Object.assign(expressions, transformed.expressions)
      delete transformed.expressions
    }
    return transformed
  })

  return {
    actions,
    expressions,
    actionType: config.actionType,
    ...(config.serviceCatalogId ? { serviceCatalogId: config.serviceCatalogId } : {}),
    ...(config.assetTypeId ? { assetTypeId: config.assetTypeId } : {}),
    ...(config.ciTypeId ? { ciTypeId: config.ciTypeId } : {}),
    ...(config.userType ? { userType: config.userType } : {}),
  }
}

export function transformActionNode(config) {
  // Merge expressions from config level and from individual actions
  // (server may return them inside each action object)
  const allExpressions = { ...(config.expressions || {}) }
  config.actions?.forEach((action) => {
    if (action.expressions) {
      Object.assign(allExpressions, action.expressions)
    }
  })

  return {
    actions: config.actions?.map((action) => transformAction(action, allExpressions)) || [],
    actionType: config.actionType,
    ...(config.serviceCatalogId ? { serviceCatalogId: config.serviceCatalogId } : {}),
    ...(config.assetTypeId ? { assetTypeId: config.assetTypeId } : {}),
    ...(config.ciTypeId ? { ciTypeId: config.ciTypeId } : {}),
    ...(config.userType ? { userType: config.userType } : {}),
  }
}

/**
 * Rebuild left-side reference format from nodeId (nodeIdentifier) and fieldKey
 * Server stores: { qualification: 'request.statusId' or '322', nodeId: 'node-trigger-xxx' }
 * Client needs: { qualification: '$.ReferenceValueRest.{{node-trigger-xxx.request.statusId}}' }
 */
function rebuildLeftSideReferencesInCondition(condition, rawNodes) {
  if (!condition?.groups?.length || !rawNodes?.length) return condition

  return {
    ...condition,
    groups: condition.groups.map((group) => ({
      ...group,
      operands: (group.operands || []).map((operand) => {
        const nodeId = operand.leftOperandAdditionalParams?.nodeId
        if (!nodeId) return operand
        const node = rawNodes.find((n) => n.nodeIdentifier === nodeId)
        if (!node) return operand

        // Get model name from node output
        const modelName = node.output?.model || node.moduleName

        // Build the full field path
        // Standard fields already have prefix (e.g., 'request.statusId')
        // Custom fields need prefix added (e.g., '322' -> 'request.322')
        let fieldPath = String(operand.qualification)
        if (!fieldPath.includes('.') && modelName) {
          fieldPath = `${modelName}.${fieldPath}`
        }

        return {
          ...operand,
          qualification: `$.ReferenceValueRest.{{${nodeId}.${fieldPath}}}`,
          qualificationOriginType: 'reference',
        }
      }),
    })),
  }
}

export function transformWaitNode(config, rawNodes = []) {
  const executeOn = config.maxWaitBasedOn || config.executeOn
  const result = {
    duration: config.duration,
    timeField: config.timeField,
    unit: config.unit,
    executeOn,
    ...(executeOn === 'business_hours' ? { businessHours: config.businessHours } : {}),
    durationValueOriginType: config.durationValueOriginType || 'direct',
    type: config.type,
    // New: wait type (time or condition)
    waitType: config.waitType || 'time',
    // Max wait time fields for wait_until_condition_met
    maxWaitTime: config.maxWaitTime,
    maxWaitTimeUnit: config.maxWaitTimeUnit,
    maxWaitTimeValueOriginType: config.maxWaitTimeValueOriginType || 'direct',
    businessHoursType: config.businessHoursType,
  }

  // Transform qualifications from server format to IfElseList UI format
  // Use specialized function that preserves nodeId for left-side references
  if (config.condition && config.waitType === 'wait_until_condition_met') {
    let condition = transformWaitUntilQualificationFromServer(config.condition)
    // Rebuild left-side references from nodeId
    condition = rebuildLeftSideReferencesInCondition(condition, rawNodes)
    result.condition = condition
  }

  // Handle expressions from server for maxWaitTime duration
  if (
    config.maxWaitTimeValueOriginType === 'expression' &&
    config.maxWaitTime &&
    typeof config.maxWaitTime === 'string' &&
    config.maxWaitTime.startsWith('$.ExpressionValueRest.') &&
    config.expressions
  ) {
    const uuidMatch = config.maxWaitTime.match(/\$\.ExpressionValueRest\.(.+)/)
    if (uuidMatch && config.expressions[uuidMatch[1]]) {
      const expressionData = config.expressions[uuidMatch[1]]
      result.maxWaitTime = {
        expression: expressionData.expression,
        outputType: expressionData.outputType || 'string',
      }
      if (expressionData.variableMetadata) {
        result.maxWaitTime.variableMetadata = expressionData.variableMetadata
      }
    }
  }

  return result
}

export function transformWaitNodeForServer(config) {
  const waitType = config.waitType || 'time'
  const isConditionType = waitType === 'wait_until_condition_met'

  // Base result with common fields
  const result = {
    waitType,
    type: config.type,
  }

  // Time-based wait type fields (wait_for_time, wait_until specific_time)
  if (!isConditionType) {
    Object.assign(result, {
      duration: config.duration,
      unit: config.unit,
      timeField: config.timeField,
      durationValueOriginType: config.durationValueOriginType,
      ...(config.type === 'wait_for'
        ? {
            executeOn: config.executeOn,
            ...(config.executeOn === 'business_hours'
              ? {
                  businessHours: config.businessHours,
                }
              : {}),
          }
        : {}),
    })
  }

  // Condition-based wait type fields (wait_until_condition_met)
  if (isConditionType) {
    Object.assign(result, {
      maxWaitTime: config.maxWaitTime,
      maxWaitTimeUnit: config.maxWaitTimeUnit,
      maxWaitTimeValueOriginType: config.maxWaitTimeValueOriginType,
      // Execute on (business hours) - only for condition type
      maxWaitBasedOn: config.executeOn,
      ...(config.executeOn === 'business_hours'
        ? {
            businessHours: config.businessHours,
            // Only include businessHoursType if explicitly set (for request/service_catalogue modules)
            ...(config.businessHoursType ? { businessHoursType: config.businessHoursType } : {}),
          }
        : {}),
    })

    // Transform condition to qualification format for server
    if (config.condition) {
      // Inject nodeId into operands by extracting from qualification reference string
      const conditionWithNodeIds = injectNodeIdsIntoCondition(config.condition)

      result.condition = transformWorkflowQualificationForServer({
        ...conditionWithNodeIds,
        qualType: 'batchQual',
      })
    }

    // Handle expression for maxWaitTime duration
    if (
      config.maxWaitTimeValueOriginType === 'expression' &&
      config.maxWaitTime &&
      typeof config.maxWaitTime === 'object' &&
      config.maxWaitTime.expression
    ) {
      const expressionUuid = generateId()
      const expressionData = {
        expression: config.maxWaitTime.expression,
        outputType: config.maxWaitTime.outputType || 'string',
      }
      if (config.maxWaitTime.variableMetadata) {
        expressionData.variableMetadata = config.maxWaitTime.variableMetadata
      }
      result.expressions = { [expressionUuid]: expressionData }
      result.maxWaitTime = `$.ExpressionValueRest.${expressionUuid}`
    }
  }

  return result
}

/**
 * Extract nodeIdentifier from reference string and inject as nodeId for server
 * Client format: $.ReferenceValueRest.{{nodeIdentifier.model.fieldKey}}
 * Server format: { qualification: model.fieldKey, nodeId: nodeIdentifier, metadata.value: nodeId.fieldKey }
 */
function injectNodeIdsIntoCondition(condition) {
  if (!condition?.groups) return condition
  const refPattern = /^\$\.ReferenceValueRest\.\{\{([^.]+)\.(.+)\}\}$/

  return {
    ...condition,
    groups: condition.groups.map((g) => ({
      ...g,
      operands: (g.operands || []).map((op) => {
        const match = (op.qualification || '').match(refPattern)
        if (!match) return op
        const [, nodeId, fieldKey] = match
        // Determine actualFieldKey for metadata.value:
        // - For approval stage paths (e.g., 'approvalStage.[0].stageStatus'), keep full path but remove brackets
        // - For regular fields with model prefix (e.g., 'request.statusId'), strip the model prefix
        let actualFieldKey = fieldKey
        const isApprovalStagePath = fieldKey.includes('[')
        if (isApprovalStagePath) {
          // Approval stage path - remove brackets: 'approvalStage.[0].stageStatus' -> 'approvalStage.0.stageStatus'
          actualFieldKey = fieldKey.replace(/\[|\]/g, '')
        } else if (fieldKey.includes('.')) {
          // Regular field with model prefix - strip model prefix
          actualFieldKey = fieldKey.split('.').pop()
        }
        // Determine if actualFieldKey is a pure numeric custom field ID
        const isCustomField = /^\d+$/.test(actualFieldKey)

        return {
          ...op,
          // For custom fields (numeric IDs), use actualFieldKey so server gets key as number (322)
          // For standard fields, keep full fieldKey with model prefix (request.statusId)
          qualification: isCustomField ? actualFieldKey : fieldKey,
          operandType: op.operandType || 'variable',
          leftOperandAdditionalParams: {
            ...(op.leftOperandAdditionalParams || {}),
            nodeId,
            // Flag for nested qualification (approval stage fields)
            ...(isApprovalStagePath ? { isNestedQual: true } : {}),
            metadata: {
              value: `${nodeId}.${actualFieldKey}`, // Use appropriate field key
              // key: stripped for custom fields, full path for standard fields
              key: isApprovalStagePath
                ? actualFieldKey.split('.').pop()
                : isCustomField
                  ? actualFieldKey
                  : fieldKey,
              // referencePath for approval stage: removes last segment (field key)
              // e.g., value: nodeId.approvalStage.0.stageStatus -> referencePath: nodeId.approvalStage.0
              ...(isApprovalStagePath
                ? {
                    referencePath: `${nodeId}.${actualFieldKey}`.split('.').slice(0, -1).join('.'),
                  }
                : {}),
            },
          },
        }
      }),
    })),
  }
}

export function transformLoopNode(config, rawNodes = []) {
  // Remove all loopback connections before transforming
  const filteredConnections = (config.connections || []).filter(
    (conn) => !conn.id.includes('loopback')
  )

  // Combine outer rawNodes with inner loop nodes for reference resolution
  const allRawNodes = [...rawNodes, ...(config.nodes || [])]

  // Transform nodes normally (expressions stay at node level, same as outer loop)
  // Pass allRawNodes so inner wait_until nodes can resolve references to outer nodes
  const transformedNodes = config.nodes.map((node) => transformNode(node, allRawNodes))

  const result = {
    nodes: transformedNodes,
    type: config.type,
    connections: filteredConnections.map(transformConnection),
    conditionType: config.conditionType,
    maxIterations: config.maxIterations,
    untilCondition: config.untilCondition,
    // Preserve UI state properties (default to closed if not specified)
    isLoopExpanded: config.isLoopExpanded !== undefined ? config.isLoopExpanded : false,
    ...(config.canvasSize && { canvasSize: config.canvasSize }),
  }

  // Handle condition transformation from server (reverse of transformLoopNodeForServer)
  if (config.conditionType === 'qualification' && config.condition) {
    // Use enhanced transformation that handles expressions and valueOriginType
    result.condition = transformWorkflowQualificationFromServer(
      config.condition,
      config.expressions || {}
    )
  } else if (config.conditionType === 'expression') {
    // Handle expressions from server following the same pattern as if-else node
    if (config.expression && config.expressions) {
      // Extract expression UUID from the reference
      let expressionRef
      if (typeof config.expression === 'object' && config.expression.value) {
        // New format: {type: "BooleanValueRest", value: "$.ExpressionValueRest.uuid"}
        expressionRef = config.expression.value
      } else if (typeof config.expression === 'string') {
        // Legacy format: direct string reference
        expressionRef = config.expression
      }

      if (expressionRef) {
        const uuidMatch = expressionRef.match(/\$\.ExpressionValueRest\.(.+)/)

        if (uuidMatch && config.expressions[uuidMatch[1]]) {
          const expressionData = config.expressions[uuidMatch[1]]
          result.expression = {
            expression: expressionData.expression,
          }
          // Only include outputType if it exists
          if (expressionData.outputType) {
            result.expression.outputType = expressionData.outputType
          }
        }
      }
    } else if (config.expression) {
      // Backward compatibility: direct expression (for existing data)
      result.expression = config.expression
    }
  }

  return result
}

export function transformLoopNodeForServer(config, parentLoopNodeId = null) {
  // Deep clone to avoid mutating input
  // Use structuredClone to handle circular references (e.g., dependent field tree)
  let localConfig
  try {
    localConfig =
      typeof structuredClone === 'function'
        ? structuredClone(config)
        : JSON.parse(JSON.stringify(config))
  } catch (e) {
    // Fallback: shallow clone with deep node array clone
    localConfig = {
      ...config,
      nodes: config.nodes?.map((n) => ({ ...n })) || [],
    }
  }
  // Recursively handle nested loop nodes
  localConfig.nodes = localConfig.nodes.map((node) => {
    const config = localConfig.config || localConfig.configuration
    if (node.type === NODE_TYPES.loop && config) {
      return {
        ...node,
        config: transformLoopNodeForServer(config, node.id),
      }
    }
    return node
  })

  // Transform nodes (keep expressions at node level, same as outer loop)
  const nodes = localConfig.nodes.map(transformNodeForServer)

  if (nodes.length > 0) {
    const firstNodeId = nodes[0].nodeIdentifier
    const lastNodeId = nodes[nodes.length - 1].nodeIdentifier

    // Remove all connections whose id includes 'loopback' (by splitting on '-')
    localConfig.connections = (localConfig.connections || []).filter(
      (conn) => !conn.id.includes('loopback')
    )

    // Add connection from parent loop node to first internal node
    if (parentLoopNodeId) {
      const parentToFirstConn = {
        id: `conn-${Date.now()}-parent-to-first-loopback`,
        from: parentLoopNodeId,
        to: firstNodeId,
        type: 'default',
        label: '',
        reference: '',
        sourcePos: {},
        targetPos: {},
      }
      localConfig.connections = [...localConfig.connections, parentToFirstConn]
    }

    // Add connection from last internal node back to parent loop node
    if (parentLoopNodeId) {
      const lastToParentConn = {
        id: `conn-${Date.now()}-last-to-parent-loopback`,
        from: lastNodeId,
        to: parentLoopNodeId,
        type: 'default',
        label: '',
        reference: '',
        sourcePos: {},
        targetPos: {},
      }
      localConfig.connections = [...localConfig.connections, lastToParentConn]
    }
  }

  const result = {
    nodes: localConfig.nodes.map(transformNodeForServer),
    type: localConfig.type,
    connections: localConfig.connections.map(transformConnectionForServer),
    conditionType: localConfig.conditionType,
    maxIterations: localConfig.maxIterations,
    untilCondition: localConfig.untilCondition,
    // Preserve UI state properties (default to closed if not specified)
    isLoopExpanded: localConfig.isLoopExpanded !== undefined ? localConfig.isLoopExpanded : false,
    ...(localConfig.canvasSize && { canvasSize: localConfig.canvasSize }),
  }

  // Handle condition with expressions (similar to if-else and branch nodes)
  const loopConditionExpressions = {}
  if (localConfig.conditionType === 'qualification' && localConfig.condition) {
    // Handle expressions within qualification operands
    const transformedCondition = transformQualificationWithExpressions(
      localConfig.condition,
      loopConditionExpressions
    )
    result.condition = transformedCondition
  } else if (localConfig.conditionType === 'expression') {
    // Follow the same pattern as if-else node for expressions
    if (localConfig.expression) {
      const expressionUuid = generateId()
      loopConditionExpressions[expressionUuid] = {
        expression: localConfig.expression,
        outputType: 'boolean', // Loop conditions should return boolean
      }
      result.expression = `$.ExpressionValueRest.${expressionUuid}`
    }
  }

  // Add loop condition expressions only (nested nodes keep their own expressions)
  if (Object.keys(loopConditionExpressions).length > 0) {
    result.expressions = loopConditionExpressions
  }

  return result
}

export function transformWorkflowHistory(history) {
  return {
    id: history.id,
    version: history.version,
    updatedBy: history.updatedById,
    updatedTime: history.updatedTime,
    workflowVersionStatus: history.workflowVersionStatus,
  }
}

export function transformExpressionFunction(func) {
  return {
    name: func.name,
    displayName: func.displayName,
    syntax: func.syntax,
    description: func.description,
    category: func.category,
    example: func.example,
    // The API sends `examples` (plural) as an array of { method, return }; keep it so the
    // detail panel can show each example WITH its result. `example` (singular) above was
    // undefined for the current payload, which forced the generated method-only fallback.
    examples: func.examples,
    parameters: func.parameters || [],
    returnType: func.returnType || 'any',
    // Human-readable output type ("Text (Date)"); without it the panel fell back to the
    // machine returnType ("string"/"integer").
    returns: func.returns,
  }
}

export function transformExpressionFunctions(data) {
  // Transform functions with sub-converter
  const transformedFunctions = {}
  if (data.functions) {
    Object.keys(data.functions).forEach((category) => {
      transformedFunctions[category] = data.functions[category].map(transformExpressionFunction)
    })
  }

  // Transform operators with sub-converter (for future when operators have full data)
  const transformedOperators = {}
  if (data.operators) {
    Object.keys(data.operators).forEach((category) => {
      // Check if operators are just symbols (current) or full objects (future)
      if (typeof data.operators[category][0] === 'string') {
        // Current: just symbols, keep as is
        transformedOperators[category] = data.operators[category]
      } else {
        // Future: full objects, transform them
        transformedOperators[category] = data.operators[category].map(transformExpressionOperator)
      }
    })
  }

  return {
    functions: transformedFunctions,
    operators: transformedOperators,
    outputTypes: data.outputTypes || [],
  }
}

export function transformExpressionOperator(operator) {
  return {
    symbol: operator.symbol,
    name: operator.name,
    description: operator.description,
    category: operator.category,
    precedence: operator.precedence || 0,
    associativity: operator.associativity || 'left',
  }
}

export function transformExpressionOperators(data) {
  return {
    operators: (data.operators || []).map(transformExpressionOperator),
    categories: data.categories || ['Logical', 'Compare'],
  }
}

export function getActionDisplayName(action, moduleName) {
  const __rootT = getRootTranslator()
  const __rootTc = getRootPluaralTranslator()
  const __mt = getModuleTranslator(moduleConfig.translationKey)
  const { ASSET_MOVEMENT, CMDB } = Constants

  const getModuleName = (count) => {
    if (moduleName === ASSET_MOVEMENT) {
      return __rootTc('get_asset_movement', count)
    }

    if (moduleName === CMDB) {
      return __rootTc('get_ci', count)
    }

    return __rootTc('get_module', count, {
      module: __rootTc(moduleName, count),
    })
  }

  const getCreateModuleName = (action, moduleName) => {
    if (moduleName === CMDB) {
      return __rootTc(`${action}_ci`, 1)
    }

    if (moduleName === ASSET_MOVEMENT) {
      return __rootTc(`${action}_asset_movement`, 1)
    }

    return __rootT(`${action}_module`, {
      module: __rootTc(moduleName),
    })
  }

  if (
    action === 'get_record' ||
    action === 'get_records' ||
    action === 'create_entry' ||
    action === 'update_entry' ||
    action === 'archive_entry'
  ) {
    if (action === 'get_record') return getModuleName(1)
    if (action === 'get_records') return getModuleName(2)
    // Extract action verb (create, update, archive) from action string
    const actionVerb = action.split('_')[0]
    return getCreateModuleName(actionVerb, moduleName)
  }

  return __mt(action)
}

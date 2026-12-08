import { transformQualificationForServer, transformQualification } from './qualification'
import { generateId } from '@utils/id'
import Capitalize from 'lodash/capitalize'
import Invert from 'lodash/invert'
import CloneDeep from 'lodash/cloneDeep'
import { availableValueType } from './value-type'

export function transformValueTypeForServer(inputType, value, isArrayReference = false) {
  if (
    (Array.isArray(value) && /^list/.test(inputType) === false) ||
    (isArrayReference && /^list/.test(inputType) === false)
  ) {
    inputType = `list${Capitalize(inputType)}`
  }
  if (!Array.isArray(value) && /^list/.test(inputType) && !isArrayReference) {
    inputType = inputType.replace('list', '').toLowerCase()
  }
  // For extra security check
  inputType = inputType.replace('listList', 'List')
  if (inputType === 'big_string') {
    inputType = 'bigString'
  }
  const type = availableValueType[inputType]
  if (!type) {
    throw new Error(`${type} is not allowed`)
  }
  if (inputType === 'time') {
    return {
      value: {
        type,
        timeUnit: value.timeUnit,
        value: value.value,
      },
    }
  }
  if (inputType === 'field') {
    return {
      value: {
        type,
        value,
        customField: /^\d+$/.test(value),
      },
    }
  }
  if (inputType === 'enum') {
    return {
      value: {
        type,
        value: value,
      },
    }
  }
  if (inputType === 'boolean' && ['true', 'false'].indexOf(value) >= 0) {
    return {
      value: {
        type,
        value: value === 'true',
      },
    }
  }
  if (inputType === 'dropdown' && ['true', 'false'].indexOf(value) >= 0) {
    return {
      value: {
        type,
        value: value === 'true',
      },
    }
  }
  return {
    value: {
      type,
      value,
    },
  }
}

export function transformValueType(value) {
  if (!value) {
    return
  }
  const reverseMap = Invert(availableValueType)
  const valueType = reverseMap[value.type]
  if (!valueType) {
    throw new Error(`${value.type} type is not defined`)
  }
  if (valueType === 'time') {
    return {
      value: {
        timeUnit: value.timeUnit,
        value: value.value,
      },
      valueType,
    }
  }
  return {
    value: value.value,
    valueType,
    isArrayReference: valueType.includes('list') && !Array.isArray(value.value),
  }
}

/**
 * Enhanced qualification transformation that preserves valueOriginType for workflow conditions
 */
export function transformWorkflowQualificationForServer(qualification) {
  if (!qualification) {
    return {}
  }

  // Use standard transformation first
  const transformed = transformQualificationForServer(qualification)

  // Empty/no qualification — transformQualificationForServer can return null
  if (!transformed) {
    return {}
  }

  // Add valueOriginType to operands if they exist in the original qualification
  if (qualification.groups && transformed.quals) {
    addValueOriginTypeToQuals(qualification.groups, transformed.quals)
    addArrayReferenceToQuals(qualification.groups, transformed.quals)
  }

  return transformed
}

/**
 * Recursively add valueOriginType to qualification operands
 */
function addValueOriginTypeToQuals(originalGroups, transformedQuals) {
  if (!originalGroups || !transformedQuals) return

  // Handle single group case
  if (originalGroups.length === 1 && originalGroups[0].operands) {
    originalGroups[0].operands.forEach((operand, index) => {
      // Fix value type for references and expressions - should be StringValueRest
      // if (
      //   operand.valueOriginType &&
      //   transformedQuals[index] &&
      //   transformedQuals[index].rightOperand &&
      //   operand.valueOriginType === 'expression'
      // ) {
      //   if (transformedQuals[index].rightOperand.value) {
      //     transformedQuals[index].rightOperand.value.type = 'StringValueRest'
      //   }
      // }
      // Handle toValueOriginType for range conditions - Fix value type for references and expressions
      // if (
      //   operand.toValueOriginType &&
      //   transformedQuals[index] &&
      //   transformedQuals[index].toValueOperand &&
      //   operand.toValueOriginType === 'expression'
      // ) {
      //   if (transformedQuals[index].toValueOperand.value) {
      //     transformedQuals[index].toValueOperand.value.type = 'StringValueRest'
      //   }
      // }
    })
  }
  // Handle multiple groups case
  else {
    originalGroups.forEach((group, groupIndex) => {
      if (group.operands && transformedQuals[groupIndex] && transformedQuals[groupIndex].quals) {
        group.operands.forEach((operand, operandIndex) => {
          // Fix value type for references and expressions - should be StringValueRest
          if (
            operand.valueOriginType &&
            transformedQuals[groupIndex].quals[operandIndex] &&
            transformedQuals[groupIndex].quals[operandIndex].rightOperand &&
            operand.valueOriginType === 'expression'
          ) {
            // if (
            //   transformedQuals[groupIndex].quals[operandIndex].rightOperand
            //     .value
            // ) {
            //   transformedQuals[groupIndex].quals[
            //     operandIndex
            //   ].rightOperand.value.type = 'StringValueRest'
            // }
          }

          // Handle toValueOriginType for range conditions - Fix value type for references and expressions
          if (
            operand.toValueOriginType &&
            transformedQuals[groupIndex].quals[operandIndex] &&
            transformedQuals[groupIndex].quals[operandIndex].toValueOperand &&
            operand.toValueOriginType === 'expression'
          ) {
            //   if (
            //     transformedQuals[groupIndex].quals[operandIndex].toValueOperand
            //       .value
            //   ) {
            //     transformedQuals[groupIndex].quals[
            //       operandIndex
            //     ].toValueOperand.value.type = 'StringValueRest'
            //   }
          }
        })
      }
    })
  }
}

/**
 * Apply isArrayReference from original operands to transformed quals
 * Ensures rightOperand value type uses list variants for array references
 */
function addArrayReferenceToQuals(originalGroups, transformedQuals) {
  if (!originalGroups || !transformedQuals) return

  // Convert "<X>ValueRest" to "List<X>ValueRest" (preserve correct casing)
  const toListType = (type) => {
    if (!type) return type
    if (/^List[A-Za-z]*ValueRest$/.test(type)) return type
    return type.replace(/^([A-Za-z]+)ValueRest$/, 'List$1ValueRest')
  }

  // Single group
  if (originalGroups.length === 1 && originalGroups[0].operands) {
    originalGroups[0].operands.forEach((operand, index) => {
      if (
        operand &&
        operand.isArrayReference &&
        transformedQuals[index] &&
        transformedQuals[index].rightOperand &&
        transformedQuals[index].rightOperand.value
      ) {
        const val = transformedQuals[index].rightOperand.value
        if (val.type) {
          val.type = toListType(val.type)
        }
      }
    })
    return
  }

  // Multiple groups
  originalGroups.forEach((group, groupIndex) => {
    if (group.operands && transformedQuals[groupIndex] && transformedQuals[groupIndex].quals) {
      group.operands.forEach((operand, operandIndex) => {
        if (
          operand &&
          operand.isArrayReference &&
          transformedQuals[groupIndex].quals[operandIndex] &&
          transformedQuals[groupIndex].quals[operandIndex].rightOperand &&
          transformedQuals[groupIndex].quals[operandIndex].rightOperand.value
        ) {
          const val = transformedQuals[groupIndex].quals[operandIndex].rightOperand.value
          if (val.type) {
            val.type = toListType(val.type)
          }
        }
      })
    }
  })
}

/**
 * Extract expressions from qualification operands and store them
 */
export function extractExpressionsFromQualification(qualification, expressions) {
  if (!qualification) return

  // Handle both client format (groups) and server format (quals)
  const items = qualification.groups || qualification.quals || []

  items.forEach((item) => {
    // Handle client format (groups with operands)
    if (item.operands) {
      item.operands.forEach((operand) => {
        // Skip already-processed expressions (string references)
        if (
          operand.valueOriginType === 'expression' &&
          operand.value &&
          typeof operand.value === 'string' &&
          operand.value.includes('$.ExpressionValueRest.')
        ) {
          return
        }

        // Handle expressions in the main value
        if (
          operand.valueOriginType === 'expression' &&
          operand.value &&
          typeof operand.value === 'object' &&
          operand.value.expression
        ) {
          // Generate UUID for the expression
          const expressionUuid = generateId()

          // Store expression in expressions object (same format as create record)
          expressions[expressionUuid] = {
            expression: operand.value.expression,
            outputType: operand.value.outputType || 'string',
          }

          // Include variable metadata if available
          if (operand.value.variableMetadata) {
            expressions[expressionUuid].variableMetadata = operand.value.variableMetadata
          }

          // Replace value with expression reference (same format as create record)
          operand.value = `$.ExpressionValueRest.${expressionUuid}`
        }

        // Handle expressions in the toValue (for range conditions)
        if (
          operand.toValueOriginType === 'expression' &&
          operand.toValue &&
          typeof operand.toValue === 'object' &&
          operand.toValue.expression
        ) {
          // Generate UUID for the toValue expression
          const expressionUuid = generateId()

          // Store expression in expressions object
          expressions[expressionUuid] = {
            expression: operand.toValue.expression,
            outputType: operand.toValue.outputType || 'string',
          }

          // Include variable metadata if available
          if (operand.toValue.variableMetadata) {
            expressions[expressionUuid].variableMetadata = operand.toValue.variableMetadata
          }

          // Replace toValue with expression reference
          operand.toValue = `$.ExpressionValueRest.${expressionUuid}`
        }
      })
    }

    // Handle server format (quals with rightOperand/leftOperand)
    // Note: Server format expressions are already processed, no extraction needed
    else if (item.rightOperand || item.leftOperand) {
      // Server format expressions are already in reference format
      // No extraction needed here
    }
  })
}

/**
 * Transform qualification with expressions for workflow conditions
 */
export function transformQualificationWithExpressions(condition, expressions) {
  if (!condition) {
    return {}
  }

  // Deep clone the condition to avoid mutating the original
  const conditionCopy = CloneDeep(condition)

  // Extract expressions from the condition copy and store them in the expressions object
  extractExpressionsFromQualification(conditionCopy, expressions)

  // Use enhanced transformation that preserves valueOriginType
  return transformWorkflowQualificationForServer(conditionCopy)
}

// Mark isArrayReference=true on operands that use array operators so UI and save remain consistent
function markArrayReferenceInClient(qualification) {
  if (!qualification || !qualification.groups) return
  const arrayOperators = new Set([
    'in',
    'not_in',
    'any_member_or_all_members_exist',
    'all_members_exist',
    'no_members_exist',
    'not_any_members_exist',
  ])

  qualification.groups.forEach((group) => {
    if (!group || !group.operands) return
    group.operands.forEach((operand) => {
      if (!operand) return
      if (arrayOperators.has(operand.operator)) {
        // Only mark when using referencepaths; direct arrays remain arrays
        if (operand.valueOriginType === 'reference') {
          operand.isArrayReference = true
        }
      }
    })
  })
}

/**
 * Transform workflow qualification from server format back to client format
 * This handles the reverse transformation for expressions and valueOriginType
 */
export function transformWorkflowQualificationFromServer(serverQualification, expressions = {}) {
  if (!serverQualification) {
    return { groups: [], operators: [] }
  }

  // Use standard transformation first
  const transformed = transformQualification(serverQualification)

  // Restore expressions and valueOriginType from server format
  if (transformed.groups && expressions) {
    restoreExpressionsInQualification(transformed, expressions)
  }
  // Mark array references on client operands for array operators so re-save is consistent
  // (helper is defined below in file)
  if (typeof markArrayReferenceInClient === 'function') {
    markArrayReferenceInClient(transformed)
  }

  return transformed
}

/**
 * Restore expressions and references from server format back to client format
 */
function restoreExpressionsInQualification(qualification, expressions) {
  if (!qualification || !qualification.groups) {
    return
  }

  qualification.groups.forEach((group) => {
    if (group.operands) {
      group.operands.forEach((operand) => {
        // Handle main value expressions
        if (
          operand.value &&
          typeof operand.value === 'string' &&
          operand.value.startsWith('$.ExpressionValueRest.')
        ) {
          const expressionUuid = operand.value.replace('$.ExpressionValueRest.', '')
          if (expressions[expressionUuid]) {
            const expressionData = expressions[expressionUuid]
            operand.value = {
              expression: expressionData.expression,
              outputType: expressionData.outputType || 'string',
            }

            // Include variable metadata if available
            if (expressionData.variableMetadata) {
              operand.value.variableMetadata = expressionData.variableMetadata
            }

            operand.valueOriginType = 'expression'
          }
        }

        // (helper moved above to satisfy lint no-use-before-define)

        // Handle main value references
        if (
          operand.value &&
          typeof operand.value === 'string' &&
          operand.value.startsWith('$.ReferenceValueRest.')
        ) {
          // Keep the reference value as is, but set valueOriginType
          operand.valueOriginType = 'reference'
        }

        // Handle toValue expressions for range conditions
        if (
          operand.toValue &&
          typeof operand.toValue === 'string' &&
          operand.toValue.startsWith('$.ExpressionValueRest.')
        ) {
          const expressionUuid = operand.toValue.replace('$.ExpressionValueRest.', '')
          if (expressions[expressionUuid]) {
            const expressionData = expressions[expressionUuid]
            operand.toValue = {
              expression: expressionData.expression,
              outputType: expressionData.outputType || 'string',
            }

            // Include variable metadata if available
            if (expressionData.variableMetadata) {
              operand.toValue.variableMetadata = expressionData.variableMetadata
            }

            operand.toValueOriginType = 'expression'
          }
        }

        // Handle toValue references for range conditions
        if (
          operand.toValue &&
          typeof operand.toValue === 'string' &&
          operand.toValue.startsWith('$.ReferenceValueRest.')
        ) {
          // Keep the reference value as is, but set toValueOriginType
          operand.toValueOriginType = 'reference'
        }
      })
    }
  })
}

// Example usage for testing:
// const condition = {
//   groups: [{
//     operands: [{
//       qualification: 'status',
//       operator: 'equals',
//       value: { expression: '#charAt(str1, num2)', outputType: 'string' },
//       valueOriginType: 'expression'
//     }]
//   }]
// }
// const expressions = {}
// const result = transformQualificationWithExpressions(condition, expressions)
//
// Expected result:
// - condition.groups[0].operands[0].value becomes '$.ExpressionValueRest.{uuid}'
// - expressions[uuid] = { expression: '#charAt(str1, num2)', outputType: 'string' }
// - result includes valueOriginType: 'expression' in rightOperand

/** Transform wait-until qualification from server, preserving nodeId and metadata */
export function transformWaitUntilQualificationFromServer(serverQualification, expressions = {}) {
  if (!serverQualification) return { groups: [], operators: [] }

  // Extract nodeInfo list from raw server data before transformation loses it
  const nodeInfoList = []
  const extract = (qual) => {
    if (!qual) return
    if (qual.leftOperand?.nodeId !== undefined) {
      const key = qual.leftOperand.value || qual.leftOperand.key
      if (key)
        nodeInfoList.push({
          key,
          nodeId: qual.leftOperand.nodeId,
          meta: qual.leftOperand.metadata,
        })
    }
    qual.quals?.forEach(extract)
    qual.leftQual && extract(qual.leftQual)
    qual.rightQual && extract(qual.rightQual)
  }
  extract(serverQualification)

  const transformed = transformQualification(serverQualification)
  if (transformed.groups && expressions) restoreExpressionsInQualification(transformed, expressions)

  // Inject nodeId and metadata (consume each match once)
  const used = new Set()
  transformed.groups?.forEach((g) =>
    g.operands?.forEach((op) => {
      const idx = nodeInfoList.findIndex(
        (n, i) =>
          !used.has(i) &&
          (String(n.key) === String(op.qualification) ||
            String(n.key) === op.qualification?.split('.').pop())
      )
      if (idx === -1) return
      used.add(idx)
      const { nodeId, meta } = nodeInfoList[idx]
      op.leftOperandAdditionalParams = {
        ...(op.leftOperandAdditionalParams || {}),
        nodeId,
        metadata: meta,
      }
      // Note: inputType, label, valueType, options are now fetched from
      // supportValueReferenceData in the UI layer (initializeFromSavedConditions)
    })
  )

  if (typeof markArrayReferenceInClient === 'function') markArrayReferenceInClient(transformed)
  return transformed
}

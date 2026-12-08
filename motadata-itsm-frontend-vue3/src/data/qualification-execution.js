import Constants from '@constants'
import Invert from 'lodash/invert'
import Difference from 'lodash/difference'
import Moment from 'moment'
import CloneDeep from 'lodash/cloneDeep'
import { findValuePath } from '@data/recursive'
import IntersectionWith from 'lodash/intersectionWith'
import IsEqual from 'lodash/isEqual'
import { actionOptions, formRulesTabMap } from '@data/form-rules'
import { isIpInRange } from '@utils/ip'
import { clearValueForCustomField } from './value-type'
import { useQualificationExecution } from '@composables/useQualificationExecution'

export const groupNameMap = {
  request_fields: 'request',
  change_fields: 'change',
  asset_fields: 'asset',
  task_fields: 'task',
  problem_fields: 'problem',
  requester_fields: 'user',
  logged_in_user_fields: 'logged_in_user',
  global_fields: 'global',
}

export function getFinalResult(list, operator) {
  if (operator === 'or') {
    let boolean = false
    list.forEach((v) => {
      boolean = boolean || v
    })
    return boolean
  } else if (operator === 'and') {
    let boolean = true
    list.forEach((v) => {
      boolean = boolean && v
    })
    return boolean
  }
  return true
}

export const fieldValueParamName = [
  'ReferencedSystemField.1',
  'ReferencedSystemField.2',
  'ReferencedSystemField.3',
  'ReferencedSystemField.4',
  'ReferencedSystemField.5',
  'ReferencedSystemField.6',
  'ReferencedSystemField.7',
  'ReferencedSystemField.8',
  'ReferencedSystemField.9',
  'ReferencedSystemField.10',
  'ReferencedSystemField.11',
  'ReferencedSystemField.12',
  'ReferencedSystemField.13',
  'ReferencedSystemField.14',
  'ReferencedSystemField.15',
  'ReferencedSystemField.16',
  'ReferencedSystemField.17',
  'ReferencedSystemField.18',
  'ReferencedSystemField.19',
]

export const ReferencedSystemFieldValue = (paramName, resource, requesterDetails) => {
  switch (paramName) {
    case 'ReferencedSystemField.1':
      return requesterDetails.locationId
    case 'ReferencedSystemField.2':
      return requesterDetails.departmentId
    case 'ReferencedSystemField.3':
      return resource.technicianId
    case 'ReferencedSystemField.4':
      return resource.groupId
    case 'ReferencedSystemField.5':
      return resource.locationId
    case 'ReferencedSystemField.6':
      return resource.departmentId
    case 'ReferencedSystemField.7':
      return requesterDetails.managerId
    case 'ReferencedSystemField.8':
      return requesterDetails.id
    case 'ReferencedSystemField.9':
      return resource.changeReviewer
    case 'ReferencedSystemField.10':
      return resource.changeImplementor
    case 'ReferencedSystemField.11':
      return resource.changeManager
    case 'ReferencedSystemField.12':
      return resource.releaseEngineer
    case 'ReferencedSystemField.13':
      return resource.releaseManager
    case 'ReferencedSystemField.14':
      return resource.qaManager
    case 'ReferencedSystemField.15':
      return resource.releaseReviewer
    // following enum value represent asset module only
    // case 'ReferencedSystemField.16':
    //   return resource.managedById
    // case 'ReferencedSystemField.17':
    //   return resource.managedByGroupId
    // case 'ReferencedSystemField.18':
    //   return resource.assignedUserId
    case 'ReferencedSystemField.19':
      return resource.categoryId
    default:
      return undefined
  }
}

// get paramName
export function getParamName(operand) {
  if (operand.operandType !== 'property') {
    return operand.qualification
  }
  const list = operand.qualification.split('.')
  return list[list.length - 1]
}

// get set resource value for none value qualification execution
export function setResourceFieldValueForNoneQualificaionExecution(valueType) {
  switch (valueType) {
    case 'bigString':
    case 'string':
    case 'enum':
      return ''
    case 'boolean':
      return false
    case 'integer':
    case 'double':
      return 0
    case 'listLong':
    case 'listInteger':
      return [0]
    case 'listString':
    case 'listEnum':
      return ['']
    default:
      return undefined
  }
}

// get resourceValue
export function getResourceValue(operand, resource, requesterDetails, storeData = null) {
  // Get store data if not provided
  let departmentOptions,
    locationOptions,
    assetTypeOptions,
    getCategoryOptionsByModule,
    getCurrentUserWithDetails

  if (storeData) {
    // Use provided store data (already unwrapped)
    departmentOptions = storeData.departmentOptions
    locationOptions = storeData.locationOptions
    assetTypeOptions = storeData.assetTypeOptions
    getCategoryOptionsByModule = storeData.getCategoryOptionsByModule
    getCurrentUserWithDetails = storeData.getCurrentUserWithDetails
  } else {
    // Get store data from composable (need to unwrap computed refs)
    const store = useQualificationExecution()
    departmentOptions = store.departmentOptions.value
    locationOptions = store.locationOptions.value
    assetTypeOptions = store.assetTypeOptions.value
    getCategoryOptionsByModule = store.getCategoryOptionsByModule
    getCurrentUserWithDetails = store.getCurrentUserWithDetails
  }

  let resourceDetails = resource
  if (operand.qualContext && groupNameMap[operand.qualContext] === 'user') {
    resourceDetails = requesterDetails
  } else if (operand.qualContext && groupNameMap[operand.qualContext] === 'logged_in_user') {
    resourceDetails = getCurrentUserWithDetails()
  } else if (operand.qualContext && groupNameMap[operand.qualContext] === 'global') {
    resourceDetails = {
      supportPortal: window.location.origin,
    }
  }

  const paramName = getParamName(operand)
  if (operand.operandType === 'variable') {
    // "IP Range" is stored as a variable operand ("ip_range"), not a resource key —
    // read the asset's own IP address, or the condition would match against nothing.
    if (paramName === 'ip_range') {
      return resourceDetails.ipAddress
    }
    if (
      (paramName === 'departmentId' ||
        paramName === `${groupNameMap[operand.qualContext]}.departmentId`) &&
      resourceDetails.departmentId
    ) {
      return (
        findValuePath(departmentOptions, resourceDetails.departmentId) ||
        setResourceFieldValueForNoneQualificaionExecution(operand.valueType)
      )
    }
    if (
      (paramName === 'locationId' ||
        paramName === `${groupNameMap[operand.qualContext]}.locationId`) &&
      resourceDetails.locationId
    ) {
      return (
        findValuePath(locationOptions, resourceDetails.locationId) ||
        setResourceFieldValueForNoneQualificaionExecution(operand.valueType)
      )
    }
    if (
      (paramName === 'categoryId' ||
        paramName === `${groupNameMap[operand.qualContext]}.categoryId`) &&
      resourceDetails.categoryId
    ) {
      const categoryOptions = getCategoryOptionsByModule(groupNameMap[operand.qualContext])
      return (
        findValuePath(categoryOptions, resourceDetails.categoryId) ||
        setResourceFieldValueForNoneQualificaionExecution(operand.valueType)
      )
    }
    if (
      (paramName === 'assetTypeId' ||
        paramName === `${groupNameMap[operand.qualContext]}.assetTypeId`) &&
      resourceDetails.assetTypeId
    ) {
      return (
        findValuePath(assetTypeOptions, resourceDetails.assetTypeId) ||
        setResourceFieldValueForNoneQualificaionExecution(operand.valueType)
      )
    }
  }
  let value =
    resourceDetails[paramName] ||
    setResourceFieldValueForNoneQualificaionExecution(operand.valueType)

  // FORM -> RULE: Normalize knownError to boolean for qualification comparison
  // The form may store 'true'/'false' as strings; rules expect boolean
  if (paramName === 'knownError') {
    if (typeof value === 'string') {
      if (value === 'true') value = true
      else if (value === 'false') value = false
    }
  }
  return value
}

export function getValue(operand, resource, requesterDetails) {
  const paramName = getParamName(operand)
  if (operand.valueType === 'variable') {
    // Get current user from the composable
    const store = useQualificationExecution()
    const currentUser = store.currentUser.value

    if (
      paramName === 'technicianId' ||
      paramName === `${groupNameMap[operand.qualContext]}.technicianId`
    ) {
      if (operand.value === 'current_user') {
        return currentUser ? currentUser.id : operand.value
      }
    }
    if (paramName === 'groupId' || paramName === `${groupNameMap[operand.qualContext]}.groupId`) {
      if (operand.value === 'my_group') {
        return currentUser ? currentUser.groupId : operand.value
      }
    }
  }
  return operand.value
}

// Helper function to get store data efficiently
export function getStoreData() {
  const store = useQualificationExecution()
  return {
    departmentOptions: store.departmentOptions.value,
    locationOptions: store.locationOptions.value,
    assetTypeOptions: store.assetTypeOptions.value,
    getCategoryOptionsByModule: store.getCategoryOptionsByModule,
    getCurrentUserWithDetails: store.getCurrentUserWithDetails,
  }
}

// check operand is applicable
export function executeOperand(operand, resource, requesterDetails, storeData = null) {
  const operator = operand.operator
  const value = getValue(operand, resource, requesterDetails)
  const toValue = operand.toValue
  const paramName = getParamName(operand)
  const resourceValue = getResourceValue(operand, resource, requesterDetails, storeData)
  // curret date qualifire
  if (value === Constants.CURRENT_DATE_VALUE || value === Constants.CURRENT_DATE_TODAY) {
    if (!resourceValue) {
      return false
    }
    const valueMoment = Moment(Moment().valueOf())
    const resourceValueMoment = Moment(resourceValue)
    if (operator === 'equal') {
      return resourceValueMoment.isSame(valueMoment, 'date')
    }
    if (operator === 'greater_than') {
      return resourceValueMoment.isAfter(valueMoment, 'date')
    }
    if (operator === 'less_than') {
      return resourceValueMoment.isBefore(valueMoment, 'date')
    }
  }
  if (value === Constants.CURRENT_DATE_TIME_VALUE || value === Constants.CURRENT_DATE_TIME) {
    if (!resourceValue) {
      return false
    }
    const valueMoment = Moment(Moment().valueOf())
    const resourceValueMoment = Moment(resourceValue)
    if (operator === 'equal') {
      return resourceValueMoment.isSame(valueMoment, 'minute')
    }
    if (operator === 'greater_than') {
      return resourceValueMoment.isAfter(valueMoment)
    }
    if (operator === 'less_than') {
      return resourceValueMoment.isBefore(valueMoment)
    }
  }
  if (operator === 'in') {
    if (Array.isArray(resourceValue)) {
      const isAvailable = IntersectionWith(value, resourceValue, IsEqual)
      return !!isAvailable.length
    }
    return value.indexOf(resourceValue) >= 0
  }
  if (operator === 'not_in') {
    if (Array.isArray(resourceValue)) {
      const isAvailable = IntersectionWith(value, resourceValue, IsEqual)
      return !isAvailable.length
    }
    return value.indexOf(resourceValue) === -1
  }
  if (operator === 'greater_than') {
    return resourceValue > value
  }
  if (operator === 'less_than') {
    return resourceValue < value
  }
  if (operator === 'between') {
    // IPs must compare octet-wise and inclusively: a string compare sorts
    // 192.168.10.1 before 192.168.9.1, and `>`/`<` drop both endpoints.
    if (paramName === 'ip_range') {
      // An asset can carry several IPs; matching on any of them mirrors `in` on lists.
      const ips = Array.isArray(resourceValue) ? resourceValue : [resourceValue]
      // isIpInRange rejects non-IPv4 input, so a malformed range never falls through
      // to the string compare above.
      return ips.some((ip) => isIpInRange(ip, value, toValue))
    }
    return resourceValue > value && resourceValue < toValue
  }
  if (operator === 'equal') {
    if (Array.isArray(value)) {
      return value.indexOf(resourceValue) >= 0
    }
    return value === resourceValue
  }
  if (operator === 'equal_case_insensitive') {
    return (value || '').toLowerCase() === (resourceValue || '').toLowerCase()
  }
  if (operator === 'not_equal') {
    if (Array.isArray(value)) {
      return value.indexOf(resourceValue) === -1
    }
    return value !== resourceValue
  }
  if (operator === 'not_equal_case_insensitive') {
    return (value || '').toLowerCase() !== (resourceValue || '').toLowerCase()
  }
  if (operator === 'start_with') {
    return (resourceValue || '').toLowerCase().startsWith((value || '').toLowerCase())
  }
  if (operator === 'end_with') {
    return (resourceValue || '').toLowerCase().endsWith((value || '').toLowerCase())
  }
  if (operator === 'contains') {
    return (resourceValue || '').indexOf(value) >= 0
  }
  if (operator === 'all_members_exist') {
    if ((resourceValue || []).length) {
      const matchList = []
      value.forEach((v) => {
        if (resourceValue.indexOf(v) >= 0) {
          matchList.push(v)
        }
      })
      if (matchList.length === value.length) {
        return true
      }
      return false
      // return (resourceValue || []).every((i) => value.indexOf(i) >= 0)
    }
    return false
  }
  if (operator === 'any_member_or_all_members_exist') {
    return Difference(resourceValue || [], value).length < (resourceValue || []).length
  }
  if (operator === 'is_blank') {
    return !resourceValue
  }
  if (operator === 'is_not_blank') {
    return resourceValue
  }
  if (operator === 'is_null') {
    return !resourceValue || !(resourceValue || []).filter((e) => e).length
  }
  if (operator === 'is_not_null') {
    return resourceValue && !!(resourceValue || []).filter((e) => e).length
  }
  if (operator === 'is_empty') {
    return !(resourceValue || []).filter((e) => e).length
  }
  if (operator === 'is_not_empty') {
    return !!(resourceValue || []).filter((e) => e).length
  }
  if (operator === 'before') {
    const currentTimestamp = Moment().valueOf()
    const calculatedValue = currentTimestamp - value
    if (resourceValue) {
      return resourceValue < calculatedValue
    }
    return false
  }
  if (operator === 'after') {
    const currentTimestamp = Moment().valueOf()
    const calculatedValue = currentTimestamp + value
    if (resourceValue) {
      return resourceValue > calculatedValue
    }
    return false
  }
  if (operator === 'exactly_next') {
    const valueMomentStartOfDay = Moment().startOf('day').valueOf() + value
    const valueMomentEndOfDay = Moment().endOf('day').valueOf() + value
    if (resourceValue) {
      return resourceValue >= valueMomentStartOfDay && resourceValue <= valueMomentEndOfDay
    }
    return false
  }
  if (operator === 'exactly_last') {
    const valueMomentStartOfDay = Moment().startOf('day').valueOf() - value
    const valueMomentEndOfDay = Moment().endOf('day').valueOf() - value
    if (resourceValue) {
      return resourceValue >= valueMomentStartOfDay && resourceValue <= valueMomentEndOfDay
    }
    return false
  }
  if (operator === 'within_next') {
    const currentTimestamp = Moment().valueOf()
    const calculatedValue = currentTimestamp + value
    if (resourceValue) {
      return resourceValue <= calculatedValue
    }
    return false
  }
  if (operator === 'within_last') {
    const currentTimestamp = Moment().valueOf()
    const calculatedValue = currentTimestamp - value
    if (resourceValue) {
      return resourceValue >= calculatedValue
    }
    return false
  }
  if (operator === 'between_next') {
    const currentTimestamp = Moment().valueOf()
    const v = currentTimestamp + value
    const toV = currentTimestamp + toValue
    return resourceValue > v && resourceValue < toV
  }
  if (operator === 'between_last') {
    const currentTimestamp = Moment().valueOf()
    const v = currentTimestamp - value
    const toV = currentTimestamp - toValue
    return resourceValue < v && resourceValue > toV
  }
  if (operator === 'same_as') {
    const v = /^\d+$/.test(value)
      ? resource[value] /* for custom field */
      : ReferencedSystemFieldValue(value, resource, requesterDetails) /* for system field */
    return v === resourceValue
  }
  if (operator === 'not_same_as') {
    const v = /^\d+$/.test(value)
      ? resource[value] /* for custom field */
      : ReferencedSystemFieldValue(value, resource, requesterDetails) /* for system field */
    return v !== resourceValue
  }
  return false
  // throw new Error(`${operator} Operator not found`)
}

// check group is applicable
export function executeGroup(group, resource, requesterDetails, storeData = null) {
  const operandResultList = []
  group.operands.forEach((operand) => {
    operandResultList.push(executeOperand(operand, resource, requesterDetails, storeData))
  })
  return getFinalResult(operandResultList, group.operator)
}

// check qualification is application
export function executeQualification(qualification, resource, requesterDetails, storeData = null) {
  let qualified = true
  if (!qualification) {
    return qualified
  }
  const groups = qualification.groups || []
  const operators = qualification.operators || []
  if (!groups.length) {
    return qualified
  }
  const groupResultList = []
  groups.forEach((group) => {
    groupResultList.push(executeGroup(group, resource, requesterDetails, storeData))
  })
  return getFinalResult(groupResultList, operators[0])
}

export const systemFieldMap = {
  locationId: 'location',
  subject: 'subject',
  impactId: 'impact',
  tags: 'tags',
  ccEmailSet: 'ccemail',
  categoryId: 'category',
  groupId: 'technician_group',
  statusId: 'status',
  departmentId: 'department',
  urgencyId: 'urgency',
  priorityId: 'priority',
  description: 'description',
  technicianId: 'technician',
  vendorId: 'vendor',
}

export const clearValueMapForSystemField = {
  locationId: 0,
  vendorId: 0,
  tags: [],
  ccEmailSet: [],
  categoryId: 0,
  groupId: 0,
  departmentId: 0,
  technicianId: 0,
}

export function clearValueForField(fieldKey, field) {
  if (/^\d+$/.test(fieldKey)) {
    return clearValueForCustomField(field.inputType)
  }
  if (fieldKey in clearValueMapForSystemField) {
    return clearValueMapForSystemField[fieldKey]
  }
  return null
}

/**
 * Check if an action applies to a field. Supports action.fieldId as single value or array (e.g. clear_value with multiple fields).
 */
function actionMatchesField(action, field) {
  const fieldId = action.fieldId
  if (Array.isArray(fieldId)) {
    return fieldId.indexOf(field.paramName) >= 0 || fieldId.indexOf(`${field.id}`) >= 0
  }
  return fieldId === field.paramName || fieldId === `${field.id}`
}

export function fieldInputTypeConverter(key) {
  if (/^\d+$/.test(key)) {
    return key
  }
  return systemFieldMap[key]
}

export function performActions(
  moduleName,
  rules,
  formFields,
  previousRulesState,
  updatedResource,
  requesterDetails = {},
  loggedInUserDetails = {}
) {
  let currentRulesState = { ...previousRulesState }
  rules.forEach((rule) => {
    const result = performAction(
      moduleName,
      rule,
      formFields,
      currentRulesState,
      updatedResource,
      requesterDetails,
      loggedInUserDetails
    )
    currentRulesState = { ...currentRulesState, ...result }
  })
  return currentRulesState
}

// Resolve a Set Value > From source key to its runtime value. Source keys look
// like `ReferencedSystemField.N` (module system field), `requester.locationId`,
// `logged_in_user.locationId`, `request.statusId`, or a bare custom field id.
// The prefix selects the lookup context; bare keys fall back to the current
// resource. Requester and logged-in-user custom field values are flattened onto
// requesterDetails / loggedInUserDetails by the form-rules provider.
export function resolveFromSourceValue(
  sourceKey,
  resource = {},
  requesterDetails = {},
  loggedInUserDetails = {}
) {
  if (sourceKey === undefined || sourceKey === null || sourceKey === '') return undefined
  const raw = String(sourceKey)
  // System field refs (ReferencedSystemField.N) resolve via the enum resolver,
  // not a paramName lookup — else they fall through to resource['N'] → undefined.
  if (fieldValueParamName.indexOf(raw) >= 0) {
    return ReferencedSystemFieldValue(raw, resource, requesterDetails)
  }
  const parts = raw.split('.')
  const paramName = parts[parts.length - 1]
  const prefix = parts.length > 1 ? parts[0] : ''
  // LUM_001. This MUST stay ahead of the bare-custom-field-id branch below:
  // a logged-in-user custom field key is `logged_in_user.<numericId>`, whose
  // paramName is all digits, so falling through would silently resolve it
  // against the REQUESTER's field values instead.
  if (prefix && groupNameMap[`${prefix}_fields`] === 'logged_in_user') {
    return (loggedInUserDetails || {})[paramName]
  }
  if (prefix && groupNameMap[`${prefix}_fields`] === 'user') {
    return requesterDetails[paramName]
  }
  // `requester.*` is the spec's documented form for UFM mappings.
  if (prefix === 'requester' || prefix === 'user') {
    return requesterDetails[paramName]
  }
  // Bare custom-field id (e.g. "42") — try requester first (the UFM_001 path),
  // then fall back to the resource so the same mechanism keeps working for
  // existing same-module from-mappings.
  if (/^\d+$/.test(paramName) && requesterDetails[paramName] !== undefined) {
    return requesterDetails[paramName]
  }
  return resource[paramName]
}

// prepair action for qualified qualifications
export function performAction(
  moduleName,
  rule,
  formFields,
  previousRulesState,
  updatedResource,
  requesterDetails = {},
  loggedInUserDetails = {}
) {
  const fieldRulesState = CloneDeep({ ...previousRulesState })
  // actionOptions() translates every label; build once instead of per field × action (200+ field forms froze for seconds)
  const actionKeysByType = actionOptions().reduce((acc, o) => {
    ;(acc[o.type] = acc[o.type] || []).push(o.key)
    return acc
  }, {})
  const attributeActionKeys = actionKeysByType.attribute || []
  const valueActionKeys = actionKeysByType.value || []
  const optionActionKeys = actionKeysByType.option || []
  const filterDataActionKeys = actionKeysByType.filter_data || []
  if (rule.isQualified) {
    Object.keys(Invert(formRulesTabMap(moduleName))).forEach((tab) => {
      rule.actions.forEach((action) => {
        const attributeAction =
          attributeActionKeys.indexOf(action.action) >= 0 &&
          action.value.length &&
          action.value.indexOf(tab) >= 0
        if (attributeAction) {
          if (action.action === 'disable') {
            fieldRulesState[tab] = {
              ...fieldRulesState[tab],
              disable: true,
              isDirty: true,
            }
          }
          if (action.action === 'hide') {
            fieldRulesState[tab] = {
              ...fieldRulesState[tab],
              hide: true,
              isDirty: true,
            }
          }
        }
      })
    })

    formFields.forEach((f, fieldIndex) => {
      const fieldKey = f.isSystemField ? f.paramName : f.id
      rule.actions.forEach((action) => {
        const attributeAction =
          attributeActionKeys.indexOf(action.action) >= 0 &&
          action.value.length &&
          (action.value.indexOf(f.paramName) >= 0 || action.value.indexOf(`${f.id}`) >= 0)
        const valueAction =
          valueActionKeys.indexOf(action.action) >= 0 && actionMatchesField(action, f)
        const optionAttributeAction =
          optionActionKeys.indexOf(action.action) >= 0 && actionMatchesField(action, f)
        const filterDataAction =
          filterDataActionKeys.indexOf(action.action) >= 0 && actionMatchesField(action, f)
        if (attributeAction) {
          if (action.action === 'hide') {
            fieldRulesState[fieldKey] = {
              ...fieldRulesState[fieldKey],
              hide: true,
              isDirty: true,
            }
          }
          if (action.action === 'show') {
            fieldRulesState[fieldKey] = {
              ...fieldRulesState[fieldKey],
              hide: false,
              isDirty: true,
            }
          }
          if (action.action === 'disable') {
            fieldRulesState[fieldKey] = {
              ...fieldRulesState[fieldKey],
              disable: true,
              isDirty: true,
            }
          }
          if (action.action === 'enable') {
            fieldRulesState[fieldKey] = {
              ...fieldRulesState[fieldKey],
              disable: false,
              isDirty: true,
              // override hide rule
              hide: false,
            }
          }
          if (action.action === 'mandate') {
            fieldRulesState[fieldKey] = {
              ...fieldRulesState[fieldKey],
              mandatory: true,
              isDirty: true,
            }
          }
          if (action.action === 'non_mendate') {
            fieldRulesState[fieldKey] = {
              ...fieldRulesState[fieldKey],
              mandatory: false,
              isDirty: true,
            }
          }
        }
        if (valueAction) {
          const isDateField =
            f.type === 'datetime' ||
            ['start_date', 'end_date', 'start_time', 'end_time', 'date', 'dateTime'].indexOf(
              f.inputType
            ) >= 0
          // UFM_001 / LUM_001: a Set Value action with setFieldActionType ===
          // 'from' is a mapping — action.fieldValue holds the source paramName
          // (e.g. `requester.locationId`, `logged_in_user.locationId`), not a
          // literal value. Resolve it against the context its prefix names
          // before writing it to the target field.
          const isFromMapping =
            action.action === 'set_value' && action.setFieldActionType === 'from'
          const resolvedFromValue = isFromMapping
            ? resolveFromSourceValue(
                action.fieldValue,
                updatedResource,
                requesterDetails,
                loggedInUserDetails
              )
            : undefined
          fieldRulesState[fieldKey] = {
            ...fieldRulesState[fieldKey],
            ...(action.action === 'set_value'
              ? {
                  // RULE -> FORM: compute set value and coerce knownError boolean to string
                  setValue: isFromMapping
                    ? resolvedFromValue
                    : isDateField &&
                        (action.fieldValue === Constants.CURRENT_DATE_VALUE ||
                          action.fieldValue === Constants.CURRENT_DATE_TIME_VALUE ||
                          action.fieldValue === Constants.CURRENT_DATE_TIME)
                      ? Moment().valueOf()
                      : fieldKey === 'knownError' && typeof action.fieldValue === 'boolean'
                        ? action.fieldValue
                          ? 'true'
                          : 'false'
                        : action.fieldValue,
                }
              : {}),
            ...(action.action === 'clear_value'
              ? {
                  clearValue: clearValueForField(fieldKey, f),
                }
              : {}),
            isDirty: true,
          }
          // Imp 36607: "Append Tags to Existing Tags". When enabled for a Set Value
          // on the Tags system field, union the configured tags with the tags already
          // on the record instead of replacing them. Case-sensitive, insertion-ordered
          // dedupe via Set — mirrors the bulk-update semantics
          // (Sets.newHashSet(existing).addAll(new), TicketBaseServiceImpl.java:2146-2147).
          // Done here (not only in the submit loops) so it also applies on On Form Load
          // and On Field Change, whose live write path is useFormField.js:253 reading
          // this same setValue. Strictly gated on the tags field so other Set Value
          // targets are untouched (AC #6). Non-tags targets ignore the flag.
          if (
            action.action === 'set_value' &&
            fieldKey === 'tags' &&
            action.appendTags === true &&
            Array.isArray(fieldRulesState[fieldKey].setValue)
          ) {
            fieldRulesState[fieldKey].appendTags = true
            const existingTags = Array.isArray(updatedResource[fieldKey])
              ? updatedResource[fieldKey]
              : []
            fieldRulesState[fieldKey].setValue = [
              ...new Set([...existingTags, ...fieldRulesState[fieldKey].setValue]),
            ]
          }
        }
        if (optionAttributeAction) {
          fieldRulesState[fieldKey] = {
            ...fieldRulesState[fieldKey],
            ...(action.action === 'show_options'
              ? {
                  visibleOptionsKeys: action.fieldValue,
                  // clearValue: clearValueForField(fieldKey, f),
                }
              : {}),
            ...(action.action === 'hide_options'
              ? {
                  hiddenOptionsKeys: action.fieldValue,
                  // clearValue: clearValueForField(fieldKey, f),
                }
              : {}),
            isDirty: true,
          }
        }
        if (filterDataAction) {
          fieldRulesState[fieldKey] = {
            ...fieldRulesState[fieldKey],
            filterData: {
              key: action.fieldValue.userField || undefined,
              value: updatedResource[action.fieldValue.requestField] || undefined,
            },
            a: action.fieldValue,
            isDirty: true,
          }
        }
        if (action.action === 'run_custom_script' && fieldIndex === 0) {
          if (
            (action.customScript || {}).content &&
            (fieldRulesState.executableCustomScripts || []).indexOf(
              (action.customScript || {}).content
            ) === -1
          ) {
            fieldRulesState.executableCustomScripts = [
              ...(fieldRulesState.executableCustomScripts || []),
              (action.customScript || {}).content,
            ]
          }
        }
      })
    })
  } else if (rule.reversibleAction) {
    // this is revese rule
    Object.keys(Invert(formRulesTabMap(moduleName))).forEach((tab) => {
      rule.actions.forEach((action) => {
        const attributeAction =
          attributeActionKeys.indexOf(action.action) >= 0 &&
          action.value.length &&
          action.value.indexOf(tab) >= 0
        if (attributeAction) {
          if (action.action === 'disable') {
            fieldRulesState[tab] = {
              ...fieldRulesState[tab],
              disable: false,
              isDirty: true,
            }
          }
          if (action.action === 'hide') {
            fieldRulesState[tab] = {
              ...fieldRulesState[tab],
              hide: false,
              isDirty: true,
            }
          }
        }
      })
    })
    formFields.forEach((f, fieldIndex) => {
      const fieldKey = f.isSystemField ? f.paramName : f.id
      rule.actions.forEach((action) => {
        const attributeAction =
          attributeActionKeys.indexOf(action.action) >= 0 &&
          action.value.length &&
          (action.value.indexOf(f.paramName) >= 0 || action.value.indexOf(`${f.id}`) >= 0)
        const optionAttributeAction =
          optionActionKeys.indexOf(action.action) >= 0 && actionMatchesField(action, f)
        const filterDataAction =
          filterDataActionKeys.indexOf(action.action) >= 0 && actionMatchesField(action, f)
        if (attributeAction) {
          if (action.action === 'hide') {
            fieldRulesState[fieldKey] = {
              ...fieldRulesState[fieldKey],
              hide: false,
              isDirty: true,
            }
          }
          if (action.action === 'show') {
            fieldRulesState[fieldKey] = {
              ...fieldRulesState[fieldKey],
              hide: true,
              isDirty: true,
            }
          }
          if (action.action === 'disable') {
            fieldRulesState[fieldKey] = {
              ...fieldRulesState[fieldKey],
              disable: false,
              isDirty: true,
            }
          }
          if (action.action === 'enable') {
            fieldRulesState[fieldKey] = {
              ...fieldRulesState[fieldKey],
              disable: true,
              isDirty: true,
            }
          }
          if (action.action === 'mandate') {
            fieldRulesState[fieldKey] = {
              ...fieldRulesState[fieldKey],
              mandatory: false,
              isDirty: true,
            }
          }
          if (action.action === 'non_mendate') {
            fieldRulesState[fieldKey] = {
              ...fieldRulesState[fieldKey],
              mandatory: true,
              isDirty: true,
            }
          }
        }
        if (optionAttributeAction) {
          fieldRulesState[fieldKey] = {
            ...fieldRulesState[fieldKey],
            ...(action.action === 'show_options'
              ? {
                  visibleOptionsKeys: [],
                }
              : {}),
            ...(action.action === 'hide_options'
              ? {
                  hiddenOptionsKeys: [],
                }
              : {}),
            isDirty: true,
          }
        }
        if (filterDataAction) {
          delete fieldRulesState[fieldKey].filterData
        }
        if (action.action === 'run_custom_script' && fieldIndex === 0) {
          fieldRulesState.executableCustomScripts = (
            fieldRulesState.executableCustomScripts || []
          ).filter((s) => s !== (action.customScript || {}).content)
        }
      })
    })
  } else {
    formFields.forEach((f, fieldIndex) => {
      const fieldKey = f.isSystemField ? f.paramName : f.id
      rule.actions.forEach((action) => {
        const filterDataAction =
          filterDataActionKeys.indexOf(action.action) >= 0 && actionMatchesField(action, f)
        if (filterDataAction) {
          delete fieldRulesState[fieldKey].filterData
        }
        if (action.action === 'run_custom_script' && fieldIndex === 0) {
          fieldRulesState.executableCustomScripts = (
            fieldRulesState.executableCustomScripts || []
          ).filter((s) => s !== (action.customScript || {}).content)
        }
      })
    })
  }
  return fieldRulesState
}

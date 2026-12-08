import SortBy from 'lodash/sortBy'
import Omit from 'lodash/omit'
import Invert from 'lodash/invert'
import { generateId } from '@utils/id'
import CONSTANTS from '@constants'
import { getAssetCiTypes, isLoggedIn } from '@utils/auth'
import {
  flattenRecursive,
  transformRecursive,
  transformRecursiveForBuildTree,
} from '@data/recursive'
import {
  transformDependentFieldOptions,
  transformDependentFieldOptionsForServer,
} from '@data/dependent-field-options'
import { getRootTranslator, getRootPluaralTranslator } from '../utils/get-module-translator'
import { buildGenericImageUrlFromRefFileName } from '@data/attachment'
import { onlyDaysdurationOperators } from '@data/operator'
import { customFieldAttributesTypePrefix } from '@src/modules/asset/helpers/asset-custom-fields'
import { supportsRegexValidation } from '@data/regex-patterns'
import { customFieldPinKey, activeCustomFieldPinKeys } from '@/composables/useCustomFieldPin'
import { matchesFieldFilter } from '@/composables/useFieldFilter'
import { getChangedProperties } from '@utils/object-difference'

export const useOnPortalEnabledModules = [
  CONSTANTS.REQUEST,
  CONSTANTS.SERVICE_CATALOG,
  CONSTANTS.PROJECT,
  CONSTANTS.TASK,
]

export const fieldTypeMap = {
  dropdown: 'DropDownFieldRest',
  multiSelectDropdown: 'MultiSelectDropDownFieldRest',
  radio: 'DropDownFieldRest',
  checkbox: 'CheckBoxFieldRest',
  date: 'DateFieldRest',
  label: 'DisplayFieldRest',
  spacer: 'DisplayFieldRest',
  number: 'NumberFieldRest',
  datetime: 'DateFieldRest',
  textarea: 'TextAreaFieldRest',
  richtextarea: 'RichTextAreaFieldRest',
  text: 'TextFieldRest',
  section: 'DisplayFieldRest',
  upload: 'AttachmentFieldRest',
  SystemFieldRest: 'SystemFieldRest',
  dependent: 'DependentFieldRest',
  api: 'APIFieldRest',
  rating: 'RatingFieldRest',
  boolean: 'BooleanFieldRest',
  slider: 'SliderFieldRest',
  dynamic: 'DynamicFieldRest',
  // URL and Currency ride on the text/number REST types, told apart by a boolean flag
  // (TextFieldRest.urlField / NumberFieldRest.currencyField) — see restTypeToFieldType.
  url: 'TextFieldRest',
  currency: 'NumberFieldRest',
}

const restTypeToFieldType = Invert(fieldTypeMap)

export const getOperatorMaps = () => {
  const __t = getRootTranslator()
  return {
    equal: [{ name: __t('equal'), value: 'equal', key: 'equal' }],
    contains_only: [{ name: __t('contains'), value: 'contains', key: 'contains' }],
    contains: [
      { name: __t('contains'), value: 'contains', key: 'contains' },
      { name: __t('is_blank'), value: 'is_blank', key: 'is_blank' },
      { name: __t('is_not_blank'), value: 'is_not_blank', key: 'is_not_blank' },
    ],
    text: [
      {
        name: __t('equal_case_insensitive'),
        value: 'equal_case_insensitive',
        key: 'equal_case_insensitive',
      },
      {
        name: __t('not_equal_case_insensitive'),
        value: 'not_equal_case_insensitive',
        key: 'not_equal_case_insensitive',
      },
      { name: __t('start_with'), value: 'start_with', key: 'start_with' },
      { name: __t('end_with'), value: 'end_with', key: 'end_with' },
      { name: __t('contains'), value: 'contains', key: 'contains' },
      { name: __t('is_blank'), value: 'is_blank', key: 'is_blank' },
      { name: __t('is_not_blank'), value: 'is_not_blank', key: 'is_not_blank' },
    ],
    text_without_blank_notblank: [
      {
        name: __t('equal_case_insensitive'),
        value: 'equal_case_insensitive',
        key: 'equal_case_insensitive',
      },
      {
        name: __t('not_equal_case_insensitive'),
        value: 'not_equal_case_insensitive',
        key: 'not_equal_case_insensitive',
      },
      { name: __t('start_with'), value: 'start_with', key: 'start_with' },
      { name: __t('end_with'), value: 'end_with', key: 'end_with' },
      { name: __t('contains'), value: 'contains', key: 'contains' },
    ],
    text_without_not_equal: [
      {
        name: __t('equal_case_insensitive'),
        value: 'equal_case_insensitive',
        key: 'equal_case_insensitive',
      },
      { name: __t('start_with'), value: 'start_with', key: 'start_with' },
      { name: __t('end_with'), value: 'end_with', key: 'end_with' },
      { name: __t('contains'), value: 'contains', key: 'contains' },
      { name: __t('is_blank'), value: 'is_blank', key: 'is_blank' },
      { name: __t('is_not_blank'), value: 'is_not_blank', key: 'is_not_blank' },
    ],
    text_without_unary_operator: [
      {
        name: __t('equal_case_insensitive'),
        value: 'equal_case_insensitive',
        key: 'equal_case_insensitive',
      },
      {
        name: __t('not_equal_case_insensitive'),
        value: 'not_equal_case_insensitive',
        key: 'not_equal_case_insensitive',
      },
      { name: __t('start_with'), value: 'start_with', key: 'start_with' },
      { name: __t('end_with'), value: 'end_with', key: 'end_with' },
      { name: __t('contains'), value: 'contains', key: 'contains' },
    ],
    listWithEqual: [
      { name: __t('in'), value: 'in', key: 'in' },
      { name: __t('not_in'), value: 'not_in', key: 'not_in' },
      { name: __t('equal'), value: 'equal', key: 'equal' },
    ],
    list: [
      { name: __t('in'), value: 'in', key: 'in' },
      { name: __t('not_in'), value: 'not_in', key: 'not_in' },
    ],
    // string-match operators for list-style string fields (version, os version, etc.)
    stringMatch: [
      { name: __t('contains'), value: 'contains', key: 'contains' },
      { name: __t('start_with'), value: 'start_with', key: 'start_with' },
      { name: __t('end_with'), value: 'end_with', key: 'end_with' },
    ],
    listCaseInsensitive: [
      {
        name: __t('in'),
        value: 'in_case_insensitive',
        key: 'in_case_insensitive',
      },
      {
        name: __t('not_in'),
        value: 'not_in_case_insensitive',
        key: 'not_in_case_insensitive',
      },
    ],
    in: [{ name: __t('in'), value: 'in', key: 'in' }],
    tag: [
      {
        name: __t('any_member_or_all_members_exist'),
        value: 'any_member_or_all_members_exist',
        key: 'any_member_or_all_members_exist',
      },
      {
        name: __t('all_members_exist'),
        value: 'all_members_exist',
        key: 'all_members_exist',
      },
    ],
    number: [
      { name: __t('equal'), value: 'equal', key: 'equal' },
      { name: __t('not_equal'), value: 'not_equal', key: 'not_equal' },
      { name: __t('greater_than'), value: 'greater_than', key: 'greater_than' },
      { name: __t('less_than'), value: 'less_than', key: 'less_than' },
      { name: __t('between'), value: 'between', key: 'between' },
    ],
    date: [
      { name: __t('equal'), value: 'equal', key: 'equal' },
      { name: __t('greater_than'), value: 'greater_than', key: 'greater_than' },
      { name: __t('less_than'), value: 'less_than', key: 'less_than' },
      { name: __t('between'), value: 'between', key: 'between' },
      { name: __t('before'), value: 'before', key: 'before' },
      { name: __t('after'), value: 'after', key: 'after' },
      { name: __t('exactly_next'), value: 'exactly_next', key: 'exactly_next' },
      { name: __t('exactly_last'), value: 'exactly_last', key: 'exactly_last' },
      { name: __t('within_next'), value: 'within_next', key: 'within_next' },
      { name: __t('within_last'), value: 'within_last', key: 'within_last' },
      { name: __t('between_next'), value: 'between_next', key: 'between_next' },
      { name: __t('between_last'), value: 'between_last', key: 'between_last' },
      { name: __t('is_blank'), value: 'is_blank', key: 'is_blank' },
      { name: __t('is_not_blank'), value: 'is_not_blank', key: 'is_not_blank' },
    ],
    date_without_greater_than: [
      { name: __t('equal'), value: 'equal', key: 'equal' },
      { name: __t('less_than'), value: 'less_than', key: 'less_than' },
      { name: __t('between'), value: 'between', key: 'between' },
      { name: __t('before'), value: 'before', key: 'before' },
      { name: __t('after'), value: 'after', key: 'after' },
    ],
    boolean: [
      { name: __t('equal'), value: 'equal', key: 'equal' },
      { name: __t('not_equal'), value: 'not_equal', key: 'not_equal' },
    ],
    tag_with_no_member: [
      {
        name: __t('any_member_or_all_members_exist'),
        value: 'any_member_or_all_members_exist',
        key: 'any_member_or_all_members_exist',
      },
      {
        name: __t('all_members_exist'),
        value: 'all_members_exist',
        key: 'all_members_exist',
      },
      {
        name: __t('no_members_exist'),
        value: 'no_members_exist',
        key: 'no_members_exist',
      },
    ],
    members_exist_with_not_any_members_exist: [
      {
        name: __t('any_member_or_all_members_exist'),
        value: 'any_member_or_all_members_exist',
        key: 'any_member_or_all_members_exist',
      },
      {
        name: __t('all_members_exist'),
        value: 'all_members_exist',
        key: 'all_members_exist',
      },
      {
        name: __t('not_any_members_exist'),
        value: 'not_any_members_exist',
        key: 'not_any_members_exist',
      },
    ],
    blank_not_blank: [
      { name: __t('is_blank'), value: 'is_blank', key: 'is_blank' },
      { name: __t('is_not_blank'), value: 'is_not_blank', key: 'is_not_blank' },
    ],
    null_not_null: [
      { name: __t('is_null'), value: 'is_null', key: 'is_null' },
      { name: __t('is_not_null'), value: 'is_not_null', key: 'is_not_null' },
    ],
    empty_not_empty: [
      { name: __t('is_empty'), value: 'is_empty', key: 'is_empty' },
      { name: __t('is_not_empty'), value: 'is_not_empty', key: 'is_not_empty' },
    ],
    same_as_not_same_as: [
      { name: __t('same_as'), value: 'same_as', key: 'same_as' },
      { name: __t('not_same_as'), value: 'not_same_as', key: 'not_same_as' },
    ],
    hertz_value_operators: [
      { name: __t('greater_than'), value: 'greater_than', key: 'greater_than' },
      { name: __t('less_than'), value: 'less_than', key: 'less_than' },
      { name: __t('between'), value: 'between', key: 'between' },
    ],
    start_with_end_with: [
      { name: __t('start_with'), value: 'start_with', key: 'start_with' },
      { name: __t('end_with'), value: 'end_with', key: 'end_with' },
    ],
  }
}

export function transformControl(control) {
  return {
    guid: generateId(),
    type: control.type,
    name: control.type,
    icon: 'question',
    isSystemControl: true,
  }
}

export function transformForm(form) {
  return {
    id: form.id,
    archived: form.archived,
    name: form.name,
    moduleName: form.refModel,
    fields: SortBy(transformFields(form.fieldList || [], form.refModel), 'order'),
    systemFields: (form.fieldList || [])
      .filter((f) => f.type === 'SystemFieldRest')
      .map((f) => f.systemType),
  }
}

export function transformFields(fields, moduleName) {
  const sameNameFieldsMap = {}
  if ([CONSTANTS.ASSET].indexOf(moduleName) >= 0) {
    let flattenFieldList = flattenFields(fields)
    let assetTypes = flattenRecursive(getAssetCiTypes('asset'))
    let ciTypes = flattenRecursive(getAssetCiTypes('cmdb'))

    flattenFieldList.forEach((field) => {
      const model = field.attributes.model
      const typePrefix = customFieldAttributesTypePrefix(model)
      const assetCiTypeId =
        field.attributes[`${typePrefix}TypeId`] && field.attributes[`${typePrefix}TypeId`] !== 'all'
          ? +field.attributes[`${typePrefix}TypeId`]
          : undefined
      const types = model === 'cmdb' ? ciTypes : assetTypes
      const assetCiTypeName = assetCiTypeId
        ? (types.find((t) => t.id === assetCiTypeId) || {}).name
        : ''
      if (sameNameFieldsMap[field.name] && sameNameFieldsMap[field.name].model === model) {
        sameNameFieldsMap[field.name][field.id] = assetCiTypeName
        sameNameFieldsMap[field.name].total = sameNameFieldsMap[field.name].total + 1
      } else {
        sameNameFieldsMap[field.name] = {
          [field.id]: assetCiTypeName,
          model: model,
          total: 1,
        }
      }
    })
  }
  const transformedFields = []
  fields
    .filter((f) => !f.sectionId)
    .forEach((field) => {
      const transformedField = transformField(field, moduleName, sameNameFieldsMap)
      if (field.subType === 'section') {
        transformedField.fields = SortBy(
          fields
            .filter((f) => f.sectionId === transformedField.id)
            .map((i) => transformField(i, moduleName, sameNameFieldsMap)),
          'order'
        )
      }
      transformedFields.push(transformedField)
    })
  return transformedFields
}

export function flattenFields(fields) {
  return fields.reduce((result, field) => {
    const subFields = field.fields || []
    const currentField = Omit(field, 'fields')
    return result.concat(currentField, subFields)
  }, [])
}

export function getFieldIds(fields) {
  return flattenFields(fields).map((f) => f.paramName || f.id)
}

// A section survives whole when its own title matches, otherwise only for its
// matching children. Render-only: callers still submit the unfiltered list.
export function filterFieldsByTitle(fields, query) {
  const term = (query || '').trim().toLowerCase()
  if (!term) return fields
  const matches = (field) => (field.title || '').toLowerCase().includes(term)
  return (fields || []).reduce((acc, field) => {
    if (field.type !== 'section') return matches(field) ? acc.concat(field) : acc
    if (matches(field)) return acc.concat(field)
    const children = (field.fields || []).filter(matches)
    return children.length ? acc.concat({ ...field, fields: children }) : acc
  }, [])
}

// Same shape as filterFieldsByTitle, for an arbitrary leaf predicate: a section
// is kept only for the children that pass, and dropped when none do.
export function filterLeafFields(fields, keep) {
  return (fields || []).reduce((acc, field) => {
    if (field.type !== 'section') return keep(field) ? acc.concat(field) : acc
    const children = (field.fields || []).filter(keep)
    return children.length ? acc.concat({ ...field, fields: children }) : acc
  }, [])
}

// Only value-bearing custom fields can be pinned; sections, labels, spacers and
// system fields carry nothing worth surfacing in the Pinned card.
export function isPinnableCustomField(field) {
  return !field?.isSystemField && !['section', 'label', 'spacer'].includes(field?.type)
}

// Sidebar pin split (useCustomFieldPin): leaves are kept by mode, a section
// survives only through its kept children. Identity with no pin context.
export function applyCustomFieldPin(fields, pin) {
  if (!pin) return fields
  const wanted = pin.mode === 'pinned'
  return filterLeafFields(fields, (field) => pin.isPinned(customFieldPinKey(field)) === wanted)
}

// A custom field's value lives under fieldValueDetails and, on most modules, is
// also spread onto the record by id (see transformTicket/transformContract).
export function customFieldValue(resource, field) {
  return resource?.fieldValueDetails?.[field.id] ?? resource?.[field.id]
}

const isBlankValue = (value) =>
  value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length)

// Whether a form's working copy differs from the saved record on any of `keys`.
// Blanks of every kind count as equal, so an untouched empty field is not a change.
export function hasChangedValues(current, original, keys) {
  const normalize = (obj) =>
    Object.fromEntries((keys || []).map((key) => [key, isBlankValue(obj?.[key]) ? null : obj[key]]))
  return Object.keys(getChangedProperties(normalize(original), normalize(current))).length > 0
}

// A custom-field save: only the changed values, with fieldValueDetails echoed whole
// so the server keeps the fields that did not change.
export function changedCustomFieldPatch(resource, patch) {
  const current = resource?.fieldValueDetails || {}
  return { ...getChangedProperties(current, patch || {}), fieldValueDetails: { ...current } }
}

// The sidebar's empty/filled/required filter over form-builder fields. Render
// filter only, like filterFieldsByTitle. `isFieldRequired` lets a host fold in
// form-rule `mandatory`; the default is the field definition's own asterisk.
export function filterFieldsByValueFilter(
  fields,
  fieldFilter,
  resource,
  isFieldRequired = (field) => !!field.required
) {
  if (!fieldFilter || fieldFilter === 'all') return fields
  return filterLeafFields(fields, (field) =>
    matchesFieldFilter(fieldFilter, {
      value: customFieldValue(resource, field),
      required: isFieldRequired(field),
    })
  )
}

// One search+filter-aware answer for a sidebar's two custom-field homes: which
// pinned keys still match (the Pinned card) and how many unpinned leaves the
// fields' own card would render — zero means that card should not show at all.
export function sidebarCustomFieldSplit(
  fields,
  { searchQuery, pinnedKeys, isPinned, fieldFilter = 'all', resource, isFieldRequired }
) {
  const matching = filterFieldsByValueFilter(
    filterFieldsByTitle(fields, searchQuery),
    fieldFilter,
    resource,
    isFieldRequired
  )
  return {
    pinnedKeys: activeCustomFieldPinKeys(pinnedKeys, matching),
    unpinnedCount: countLeafFields(applyCustomFieldPin(matching, { mode: 'unpinned', isPinned })),
  }
}

export function countLeafFields(fields) {
  return (fields || []).reduce(
    (n, field) => n + (field.type === 'section' ? (field.fields || []).length : 1),
    0
  )
}

export function nestFields(fields) {
  return (fields || [])
    .filter((f) => !f.sectionId)
    .map((f) => ({
      ...f,
      fields: fields.filter((subField) => subField.sectionId === f.id),
    }))
}

// transform dependent field's tree property
export function transformTreePropertyRecursive(tree) {
  return transformRecursive(tree, transformDependentFieldOptions)
}

// transform dependent field's tree property for server
export function transformTreePropertyRecursiveForServer(tree) {
  return transformRecursiveForBuildTree(tree, transformDependentFieldOptionsForServer)
}

// api field converter for client
export function transformApiField(field) {
  return {
    apiFieldType: field.fieldType,
    requestType: field.requestType,
    url: field.url,
    secureApi: field.secureApi,
    userName: field.userName,
    password: field.password,
    pluginIdentifier: field.pluginIdentifier,
    pathvariable: field.pathvariable,
    requestParam: field.requestParam,
    inputMapping: (field.inputMapping || []).map((m) => ({
      ...m,
      guid: generateId(),
    })),
    outputMapping: (field.outputMapping || []).map((m) => ({
      ...m,
      guid: generateId(),
    })),
    requestJson: field.requestJson,
    message: field.message,
    apiActionCredentialType: field.apiActionCredentialType,
    credentialId: field.credentialId,
    headers: (field.headers || []).map((m) => ({
      ...m,
      guid: generateId(),
    })),
    proxyConfigId: field.proxyConfigId,
  }
}

// api field converter for server
export function transformApiFieldForServer(field) {
  return {
    fieldType: field.apiFieldType,
    requestType: field.requestType,
    url: field.url,
    secureApi: field.secureApi,
    userName: field.userName,
    password: field.password,
    pluginIdentifier: field.pluginIdentifier,
    pathvariable: field.pathvariable,
    requestParam: field.requestParam,
    inputMapping: field.inputMapping,
    outputMapping: field.outputMapping,
    requestJson: field.requestJson,
    message: field.message,
    apiActionCredentialType: field.apiActionCredentialType,
    credentialId: field.credentialId,
    headers: field.headers,
    proxyConfigId: field.proxyConfigId,
  }
}

export function transformRatingField(field) {
  return {
    ratingScales: (field.ratingScales || []).map((m, index) => ({
      ...m,
      guid: generateId(),
      scaleNumber: m.scaleNumber,
      emoji: m.emoji,
      description: m.description,
      emojiFileRefName: m.emojiFileRefName,
      emojiFileSrc: m.emojiFileRefName
        ? buildGenericImageUrlFromRefFileName(m.emojiFileRefName)
        : undefined,
    })),
    ratingType: field.rateOption || 'star',
  }
}

export function transformRatingFieldForServer(field) {
  return {
    ratingScales: (field.ratingScales || []).map((m, index) => ({
      scaleNumber: index + 1,
      emoji: m.emoji,
      description: m.description,
      emojiFileRefName: m.emojiFileRefName,
    })),
    rateOption: field.ratingType,
  }
}

export function transformFieldAttributes(attributes, type) {
  return {
    ...attributes,
    ...(attributes.allowOnlyToSelectDependentLeafNode
      ? {
          allowOnlyToSelectDependentLeafNode:
            attributes.allowOnlyToSelectDependentLeafNode !== 'false',
        }
      : {}),
    ...(attributes.displayHierarchyInReport
      ? {
          displayHierarchyInReport: attributes.displayHierarchyInReport !== 'false',
        }
      : {}),
    ...(attributes.allowDecimal ? { allowDecimal: attributes.allowDecimal !== 'false' } : {}),
    ...(attributes.allowTime ? { allowTime: attributes.allowTime !== 'false' } : {}),
    ...(attributes.systemManagedField
      ? { systemManagedField: attributes.systemManagedField !== 'false' }
      : {}),
    ...(attributes.movementType
      ? {
          // WILL CONVERT TO ARRAY FROM STRING
          movementType: (attributes.movementType || '').slice(1, -1).split(', '),
        }
      : {}),
    ...(attributes.inputWidth
      ? { inputWidth: parseInt(attributes.inputWidth, 10) }
      : {
          inputWidth:
            type === 'textarea' || type === 'richtextarea' || type === 'description' ? 100 : 40,
        }),
    ...(attributes.displayOptionVertically
      ? {
          displayOptionVertically: attributes.displayOptionVertically !== 'false',
        }
      : {}),
  }
}

// The regex rule travels as a `validations` entry keyed by type. Older payloads carried it
// as flat regex* keys, so both shapes are accepted on the way in.
function readRegexValidation(field) {
  const validations = Array.isArray(field.validations) ? field.validations : []
  const regex = validations.find((v) => v && v.type === 'regex')
  const enabled = regex ? regex.enabled : field.regexValidationEnabled
  return {
    // Carried through untouched: regex is the only type this panel edits, so the rest have
    // to survive the round trip or the next save would drop them.
    validations,
    regexValidationEnabled: enabled === true || enabled === 'true',
    regexPattern: regex ? regex.value : field.regexPattern,
    regexErrorMessage: regex ? regex.errorMessage : field.regexErrorMessage,
  }
}

// Rebuilds the array around the one entry the UI owns, leaving every other type in place.
function buildValidationsForServer(field) {
  const others = (field.validations || []).filter((v) => v && v.type !== 'regex')
  const enabled = Boolean(field.regexValidationEnabled)
  // `validations` is the array as loaded, so a regex entry in it means the server holds a rule.
  // Turning the toggle off clears the pattern, so that saved entry — not the pattern — is what
  // says a disabled entry must still be sent for the backend to drop the rule. A field that
  // never had one sends no entry at all rather than a permanently empty rule.
  const hadSavedRule = (field.validations || []).some((v) => v && v.type === 'regex')
  if (!enabled && !field.regexPattern && !hadSavedRule) {
    return others
  }
  return [
    ...others,
    {
      type: 'regex',
      // A disabled rule only has to tell the backend to drop it; its old pattern and message
      // must not be saved alongside it.
      value: enabled ? field.regexPattern || null : null,
      enabled,
      errorMessage: enabled ? field.regexErrorMessage || null : null,
    },
  ]
}

export function transformField(field, moduleName, sameNameFieldsMap = {}) {
  let type = restTypeToFieldType[field.type]
  if (!type) {
    throw new Error(`Field with type ${type} is not defined`)
  }
  // These REST types are shared with a flag-distinguished type, and the inversion resolves
  // them to whichever shares it — put the plain type back before the flags below re-apply.
  if (field.type === 'DropDownFieldRest') {
    type = 'dropdown'
  }
  if (field.type === 'TextFieldRest') {
    type = 'text'
  }
  if (field.type === 'NumberFieldRest') {
    type = 'number'
  }
  if (field.type === 'multiSelectDropdown') {
    type = 'multiSelectDropdown'
  }
  if (field.radioButtonField) {
    type = 'radio'
  }
  if (field.urlField) {
    type = 'url'
  }
  if (field.currencyField) {
    type = 'currency'
  }
  if (field.type === 'DisplayFieldRest') {
    type = field.subType
  }
  return {
    id: field.id,
    moduleName,
    type,
    isSystemField: field.type === 'SystemFieldRest',
    ...(field.type === 'SystemFieldRest' ? { paramName: field.paramName } : {}),
    inputType: field.type === 'SystemFieldRest' ? field.systemType : type,
    guid: generateId(),
    title: field.name,
    attributes: field.attributes
      ? transformFieldAttributes(field.attributes, type)
      : {
          widthClass: 'w-full',
          placeholder: field.name,
        },
    defaultValue: field.defaultValue,
    order: field.orderInField,
    question: field.question,
    maxRating: field.maxRating,
    fLabel: field.fLabel,
    tLabel: field.tLabel,
    minLength: field.minLength,
    maxLength: field.maxLength,
    minValue: field.minValue,
    maxValue: field.maxValue,
    required: field.required,
    markAsHidden: field.markAsHidden,
    ...(supportsRegexValidation(type) ? readRegexValidation(field) : {}),
    ...(type === 'url' ? { urlField: true } : {}),
    ...(type === 'currency'
      ? {
          currencyField: true,
          currencyId: field.currencyId,
          minAmount: field.minAmount,
          maxAmount: field.maxAmount,
        }
      : {}),
    scriptEvent: field.event,
    scriptId: field.scriptId,
    useOnPortal: field.systemType === 'template' && !isLoggedIn() ? false : field.requesterViewOnly,
    // access level for requester
    requesterGroups: field.groupIds || [],
    sectionId: field.sectionId,
    canDelete: field.type === 'SystemFieldRest' ? false : field.deleteableOob,
    canUpdate: field.updatebleOob,
    stage: field.stage,
    requesterCanEdit: field.requesterCanEdit,
    aiManagedField: field.aiManagedField,
    description: field.description,
    requesterRequired:
      useOnPortalEnabledModules.indexOf(moduleName) >= 0 ? field.requesterRequired : field.required,
    fields: [],
    ...(['dropdown', 'multiSelectDropdown', 'checkbox', 'radio'].indexOf(type) >= 0
      ? { options: field.options }
      : {}),
    ...(type === 'dependent' && field.tree
      ? {
          tree: transformTreePropertyRecursive(SortBy(field.tree || [], (d) => d.node.objOrder)),
        }
      : {}),
    // for purchase cost fied (price field)
    percentageField: field.percentageField,
    hidden: field.hidden,
    // api field properties for client
    ...(type === 'api' ? { apiFieldDetails: transformApiField(field) } : {}),
    ...(type === 'rating' ? transformRatingField(field) : {}),
    ...(['dropdown', 'multiSelectDropdown', 'dependent'].indexOf(type) >= 0
      ? {
          fieldResolutionType: field.fieldResolutionType,
          fieldReferenceType: field.fieldReferenceType,
        }
      : {}),
    assetCiTypeName:
      ((sameNameFieldsMap || {})[field.name] || {}).total > 1
        ? ((sameNameFieldsMap || {})[field.name] || {})[field.id]
        : undefined,
    pii: (field.fieldPrivacyConfigRest || {}).pii,
  }
}

const isBlankAmount = (value) =>
  value === null || value === undefined || value === '' || Number.isNaN(+value)

export function transformFormFieldForServer(field) {
  const type = fieldTypeMap[field.isSystemField ? 'SystemFieldRest' : field.inputType || field.type]
  if (!type) {
    throw new Error(`field with type ${type} is not defined`)
  }
  const validations = supportsRegexValidation(field.type) ? buildValidationsForServer(field) : []
  return {
    id: field.id,
    type,
    ...(type === 'DisplayFieldRest' ? { subType: field.type } : {}),
    attributes: field.attributes,
    orderInField: field.order,
    question: field.question,
    name: field.question ? field.question : field.title,
    maxRating: field.maxRating,
    fLabel: field.fLabel,
    tLabel: field.tLabel,
    minLength: +field.minLength,
    maxLength: +field.maxLength,
    minValue: field.minValue,
    maxValue: field.maxValue,
    required: field.required,
    markAsHidden: field.markAsHidden,
    sectionId: field.sectionId,
    // `enabled: false` tells the backend to drop the rule rather than store it disabled, so
    // the pattern and message it still carries survive only in the client's own copy — that
    // is what restores the previous configuration when the toggle goes back on (ACF_002 §6).
    ...(validations.length ? { validations } : {}),
    ...(field.type === 'url' ? { urlField: true } : {}),
    ...(field.type === 'currency'
      ? {
          currencyField: true,
          currencyId: field.currencyId || null,
          // Optional bounds (ACF_001 §2.4): an unset limit is null, never 0, or every
          // amount below zero would silently fail a range the admin never configured.
          minAmount: isBlankAmount(field.minAmount) ? null : +field.minAmount,
          maxAmount: isBlankAmount(field.maxAmount) ? null : +field.maxAmount,
        }
      : {}),
    requesterCanEdit: field.requesterCanEdit,
    requesterRequired: field.requesterRequired,
    event: field.scriptEvent,
    scriptId: field.scriptId,
    aiManagedField: field.aiManagedField,
    description: field.description,
    defaultValue:
      field.defaultValue &&
      (!field.attributes.systemManagedField || field.attributes.systemManagedField === 'false')
        ? field.defaultValue
        : null,
    ...('useOnPortal' in field
      ? {
          requesterViewOnly: field.useOnPortal,
          // access level for requester
          ...(field.useOnPortal
            ? {
                groupIds: field.requesterGroups || [],
              }
            : {
                groupIds: [],
              }),
        }
      : {}),
    ...(field.isSystemField ? { systemType: field.type } : {}),
    ...(['dropdown', 'multiSelectDropdown', 'checkbox', 'radio'].indexOf(field.type) >= 0
      ? { options: field.options }
      : {}),
    ...(field.type === 'dependent' && field.tree
      ? { tree: transformTreePropertyRecursiveForServer(field.tree || []) }
      : {}),
    ...(field.type === 'radio' ? { radioButtonField: true } : {}),
    ...('stage' in field ? { stage: field.stage } : {}),
    // for purchase cost field (price field)
    percentageField: field.percentageField,
    hidden: field.hidden,
    ...('costField' in field ? { costField: field.costField } : {}),
    // transform api field property for server
    ...(field.type === 'api' ? transformApiFieldForServer(field.apiFieldDetails) : {}),
    ...(field.type === 'rating' ? transformRatingFieldForServer(field) : {}),
    ...(['dropdown', 'multiSelectDropdown', 'dependent'].indexOf(field.type) >= 0
      ? {
          fieldResolutionType: field.fieldResolutionType,
          fieldReferenceType: field.fieldReferenceType,
        }
      : {}),
    ...('pii' in field
      ? {
          fieldPrivacyConfigRest: {
            pii: field.pii,
          },
        }
      : {}),
  }
}

export function isListField(fieldType) {
  return ['checkbox', 'radio', 'dropdown', 'multiSelectDropdown'].indexOf(fieldType) >= 0
}

export function getAdditionalFieldProps(field) {
  if (isListField(field.type)) {
    return {
      options: field.options.map((o) => ({ key: o, text: o })),
    }
  }
  if (field.type === 'dependent') {
    return {
      options: field.tree,
    }
  }
  if (field.type === 'number' || field.type === 'currency') {
    return {
      allowDecimal: field.attributes.allowDecimal === 'true',
    }
  }
  if (field.type === 'datetime') {
    return {
      allowTime: resolveAllowTime(field),
    }
  }
  return {}
}

// Raw API attributes are strings; transformFieldAttributes normalizes them to booleans.
export function resolveAllowTime(field) {
  const allowTime = field?.attributes?.allowTime
  return allowTime === true || allowTime === 'true'
}

// Time-enabled fields drop exactly_next/exactly_last (whole-day windows).
export function buildDateOperators(allowTime) {
  if (!allowTime) {
    return getOperatorMaps().date
  }
  const excluded = [...onlyDaysdurationOperators]
  return getOperatorMaps().date.filter((o) => excluded.indexOf(o.key) === -1)
}

export function buildInputTypeForField(field) {
  if (isListField(field.type)) {
    if (
      (field.type === 'dropdown' || field.type === 'multiSelectDropdown') &&
      field.fieldResolutionType === 'system_field' &&
      field.fieldReferenceType
    ) {
      return field.fieldReferenceType
    } else if (field.type === 'multiSelectDropdown') {
      return 'multiSelectDropdown'
    }
    return 'dropdown'
  }
  // Rating / Numeric Scale qualifications arrive with primitiveType 'integer', so the number
  // input renders without decimals.
  if (['number', 'currency', 'rating', 'slider'].indexOf(field.type) >= 0) {
    return 'number'
  }
  if (field.type === 'dependent') {
    if (field.fieldResolutionType === 'system_field' && field.fieldReferenceType) {
      return field.fieldReferenceType
    }
    return 'dependent'
  }
  if (field.type === 'datetime') {
    // @TODO add datetime support in future
    // if (field.attributes.allowTime) {
    //   return 'dateTime'
    // }
    return 'date'
  }
  if (field.type === 'boolean') {
    return 'boolean'
  }
  if (field.type === 'richtextarea') {
    return 'richtextarea'
  }
  if (field.type === 'upload') {
    return 'upload'
  }
  return 'text'
}

export function buildOperatorsForField(field) {
  const operatorMaps = getOperatorMaps()
  if (['multiSelectDropdown', 'checkbox'].indexOf(field.type) >= 0) {
    return [...operatorMaps.tag, ...operatorMaps.null_not_null]
  }
  if (field.type === 'dependent') {
    return operatorMaps.list
  }
  if (isListField(field.type)) {
    return [...operatorMaps.list, ...operatorMaps.blank_not_blank]
  }
  if (field.type === 'number' || field.type === 'currency') {
    return operatorMaps.number
  }
  if (field.type === 'datetime') {
    return buildDateOperators(resolveAllowTime(field))
  }
  if (field.type === 'boolean') {
    return operatorMaps.boolean
  }
  if (field.type === 'upload') {
    // An attachment holds files, not a comparable value - presence is the only question.
    return operatorMaps.empty_not_empty
  }
  return operatorMaps.text
}

export function buildValueTypeForField(field) {
  if (field.type === 'datetime') {
    return 'long'
  }
  if (field.type === 'number' || field.type === 'currency') {
    return 'double'
  }
  if (field.type === 'dependent') {
    return 'long'
  }
  if (field.type === 'boolean') {
    return 'boolean'
  }
  if (field.type === 'dropdown' || field.type === 'multiSelectDropdown') {
    if (field.fieldResolutionType === 'system_field') {
      return 'long'
    }
    return 'string'
  }
  return 'string'
}

export const disabledSystemFieldsBehaviour = [
  // refactor requester_email to requester
  'requester',
  'subject',
  'requesterId',
  'displayName',
  'name',
  'timezone',
  'roles',
  'dateTimeFormat',
  'dateFormat',
  'timeFormat',
]

export const bulkActionsSupportedFields = [
  'text',
  'textarea',
  'richtextarea',
  'dropdown',
  'multiSelectDropdown',
  'datetime',
  'number',
  'radio',
  'dependent',
  'url',
  'currency',
]

export const hideRequesterSection = ['company']

export const alwaysEditableSystemFields = ['requester', 'subject', 'displayName']
// mandatory field which are used in form rules specially hide rule (set default value on form load)
// after apply form rule, hidden field value must be default value
// mandatorySystemFields is a list of field which are handle in formconsumer form rule
export const mandatorySystemFields = ['status', 'priority', 'impact', 'urgency']

export const excludeSystemAIFields = {
  paramName: ['templateId', 'transitionModelId'],
  inputType: ['attachment', 'transition_model'],
}

export const excludeFromAiFields = ['upload', 'section', 'label', 'api', 'dynamic']

export const piiMarkSupportedSystemCustomFields = [
  'name',
  'log_on_name',
  'user_email',
  'contact_no',
  'alt_contact_no_1',
  'alt_contact_no_2',
  'profile_pic',
  'text',
  'textarea',
  'dropdown',
  'multiSelectDropdown',
  'datetime',
  'number',
  'checkbox',
  'radio',
  'upload',
  'url',
  'currency',
]

export function transformSystemFieldSupportedData(data) {
  return {
    displayName: data.displayName,
    hideSupported: data.hideSupported,
    paramName: data.paramName,
    type: data.type,
  }
}

export const fieldResolutionTypeOptions = () => {
  const __t = getRootTranslator()
  const __tc = getRootPluaralTranslator()
  return [
    {
      text: __t('custom'),
      key: 'user_defined',
      value: 'user_defined',
    },
    {
      text: `${__t('system_field')}`,
      key: 'system_field',
      value: 'system_field',
    },
  ]
}

export const ratingTypeOptions = () => {
  const __t = getRootTranslator()
  return [
    {
      text: `${__t('star')}`,
      key: 'star',
      value: 'star',
    },
    {
      text: `${__t('emoji')}`,
      key: 'emoji',
      value: 'emoji',
    },
    {
      text: __t('custom'),
      key: 'custom',
      value: 'custom',
    },
  ]
}

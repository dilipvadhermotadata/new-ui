import { generateId } from '@utils/id'
import { buildInputTypeForField, buildValueTypeForField, getAdditionalFieldProps } from '@data/form'
import { getRootTranslator } from '@utils/get-module-translator'
const __rootT = getRootTranslator()

const excludedField = ['section', 'label', 'api']

// Per UFM_001 spec — special / advanced field types cannot participate in
// requester→target mapping. These are excluded on both the source and target
// side of a Set Value > From mapping.
const fromMappingExcludedInputTypes = [
  'section',
  'label',
  'attachment',
  'upload',
  'api',
  'dynamic',
  'dependent',
  'rating',
  'slider',
]

// Distinguishing field types — collapsed by buildInputTypeForField onto a
// shared inputType, so the compatibility check has to compare the ORIGINAL
// field shape to keep them apart:
//   - radio / checkbox / dropdown                            → inputType='dropdown'
//   - multiSelectDropdown                                    → inputType='multiSelectDropdown'
//   - text / textarea                                        → inputType='text'
//   - dropdown / multiSelectDropdown w/ system_field ref     → inputType=referenceType
//     (e.g. technician, requester, manager, technicianGroup) — here the
//     single ('dropdown') and multi ('multiSelectDropdown') variants of the
//     SAME system reference collide on inputType too.
// url and currency are deliberately ABSENT: they collapse onto 'text' / 'number' and are
// meant to stay interchangeable with them, so a plain text field can fill a URL target and
// a plain number field a Currency one. Listing them here would make each reference only its
// own type. textarea stays listed, so it still cannot fill a URL target.
const distinguishingCustomFieldTypes = [
  'radio',
  'checkbox',
  'dropdown',
  'multiSelectDropdown',
  'text',
  'textarea',
]

// Primitive scalar inputTypes used as a hint to back-fill a missing
// customFieldType. Anything not in this list is treated as a reference /
// list inputType and resolved to 'dropdown' (single-select) by default,
// because backend qualifications and system fields don't carry an explicit
// customFieldType — we have to derive one to compare against a custom
// field source that does carry it (e.g. customFieldType='multiSelectDropdown').
const primitiveInputTypes = [
  'text',
  'textarea',
  'richtextarea',
  'number',
  'date',
  'datetime',
  'time',
  'boolean',
]

function resolveDistinguishingType(node) {
  const cft = node.customFieldType
  if (cft && distinguishingCustomFieldTypes.indexOf(cft) >= 0) return cft
  const it = node.inputType
  if (primitiveInputTypes.indexOf(it) >= 0) return it
  // Non-primitive inputType (technician, requester, manager, location, etc.)
  // with no explicit customFieldType → assume single-select reference.
  return 'dropdown'
}

// Group-reference family: 'technicianGroup' (system field), 'technician_group'
// (custom dropdown reference) and 'user_group' (the Technician Group target's
// inputType under the Project Requester license) all name the SAME group entity,
// so the requester-source compatibility check below treats them as one — otherwise
// the strict t !== s test would reject a requester group field for a Technician
// Group target over a mere camelCase/snake_case spelling difference.
const groupReferenceInputTypes = ['user_group', 'technicianGroup', 'technician_group']
const canonicalizeInputType = (it) =>
  groupReferenceInputTypes.indexOf(it) >= 0 ? 'technicianGroup' : it

function isFromSourceCompatibleWithTarget(target, source) {
  const t = canonicalizeInputType(target.inputType)
  const s = canonicalizeInputType(source.inputType)
  if (!t || !s) return false
  if (fromMappingExcludedInputTypes.indexOf(t) >= 0) return false
  if (fromMappingExcludedInputTypes.indexOf(s) >= 0) return false
  // Different inputType → never compatible (text ≠ number, location ≠ text,
  // technician ≠ manager, etc.).
  if (t !== s) return false
  // Same inputType — when either side carries a "distinguishing"
  // customFieldType (radio/checkbox/dropdown/multiSelectDropdown/text/textarea),
  // require strict equality. Back-fill the missing side from inputType so
  // system fields (customFieldType='SystemFieldRest') and qualifications
  // (no customFieldType) can still be compared against a custom field's
  // explicit type — e.g. system Assignee (single) vs custom Multi-Select
  // Dropdown targeting technician must NOT match.
  const tCft = target.customFieldType
  const sCft = source.customFieldType
  const tDistinguishing = tCft && distinguishingCustomFieldTypes.indexOf(tCft) >= 0
  const sDistinguishing = sCft && distinguishingCustomFieldTypes.indexOf(sCft) >= 0
  if (tDistinguishing || sDistinguishing) {
    return resolveDistinguishingType(target) === resolveDistinguishingType(source)
  }
  return true
}

export const showHideOptionsUnSupportedSystemFields = [
  'task_duration',
  'task_completion',
  'tags',
  'attachment',
  'subject',
  'description',
  'date',
  'requesterid',
  'requester',
  'ccemail',
  'text',
  'textarea',
  'number',
  'date',
  'dateTime',
  'time',
  'boolean',
  'barcode',
  'assetType',
  'known_error',
  'fileAttachments',
]

export function getActionFields(
  moduleName,
  resourceFields,
  supportData = [],
  fromSourceOptions = []
) {
  let allFiled = []
  let customFieldSources = []
  if (resourceFields) {
    resourceFields
      .filter((f) => excludedField.indexOf(f.type) === -1)
      .map((field) => {
        customFieldSources.push(
          transformCustomFieldForAction(field, supportData, fromSourceOptions)
        )
      })
  }
  return allFiled.concat(customFieldSources)
}

export function transformCustomFieldForAction(field, supportData = [], fromSourceOptions = []) {
  const transformedFiled = {
    id: field.id,
    key: generateId(),
    name: field.title,
    isSystemField: field.isSystemField,
    paramName: field.isSystemField ? field.paramName : String(field.id),
    inputType: field.isSystemField
      ? ['end_date', 'start_date', 'start_time', 'end_time'].indexOf(field.inputType) >= 0
        ? 'date'
        : field.inputType
      : buildInputTypeForField(field),
    valueType: buildValueTypeForField(field),
    ...getAdditionalFieldProps(field),
    customFieldType: field.type,
  }

  // Location and Department targets exist on both the request side and the
  // requester (user) side. The same-module source (e.g. request.locationId →
  // request.locationId) is a self-reference and useless — only the
  // cross-module pull from the requester profile is meaningful. Drop the
  // same-module sources before they reach the From picker.
  const requesterOnlyParamNames = ['locationId', 'departmentId']
  const restrictToRequesterFields =
    field.isSystemField && requesterOnlyParamNames.indexOf(field.paramName) >= 0

  // Build the "From" source options from two channels. The type-compatibility
  // gate (isFromSourceCompatibleWithTarget) applies to USER-profile sources
  // only — never to request-field references:
  //   (a) fromSourceOptions — the injected user-profile channel. Carries the
  //       Requester Fields section (UFM_001) and the Logged-in User Fields
  //       section (LUM_001); each option names its own section via groupName,
  //       so adding a section needs no change here. Offered for EVERY target
  //       regardless of field meaning, so it MUST be type-filtered (e.g. a text
  //       user field can't map into a number target, nor a multi-select
  //       source into a single-select target).
  //   (b) supportData qualifications — the PRE-UFM cross-field reference channel
  //       (backend qualPropList). request-field references here already worked
  //       before UFM by matching purely on paramName; the backend only emits
  //       valid same-paramName references, so they stay name-only (no type gate —
  //       that gate regressed Technician Group). requester-field references that
  //       arrive through this channel (groupName 'requester_fields') are still
  //       type-filtered, identical to channel (a).
  const resolvedFromSources = []
  const seenKeys = new Set()
  fromSourceOptions.forEach((opt) => {
    if (!opt || !opt.key) return
    if (!isFromSourceCompatibleWithTarget(transformedFiled, opt)) return
    if (seenKeys.has(opt.key)) return
    seenKeys.add(opt.key)
    resolvedFromSources.push({
      ...opt,
      key: opt.key,
      text: opt.text ?? opt.label ?? opt.title,
      groupName: opt.groupName || 'requester_fields',
    })
  })
  // The Requester system field's form paramName is 'requester', but its backend
  // qualification key is 'request.requesterId' (last segment 'requesterId').
  // Treat them as the same field so the backend fieldDetails (Manager + custom
  // requester-reference fields) attach to the Requester target — exactly like
  // Assignee, whose target and qualification both say 'technicianId'.
  const requesterIdentityParamNames = ['requester', 'requesterId']
  const paramNamesMatch = (a, b) => {
    if (a === b) return true
    return (
      requesterIdentityParamNames.indexOf(a) >= 0 && requesterIdentityParamNames.indexOf(b) >= 0
    )
  }

  supportData.forEach((qualification) => {
    if (!qualification || !qualification.value) return
    const parts = String(qualification.value).split('.')
    const supportedDataparamName = parts[parts.length - 1]
    if (!paramNamesMatch(supportedDataparamName, transformedFiled.paramName)) return
    if (
      qualification.groupName === 'requester_fields' &&
      !isFromSourceCompatibleWithTarget(transformedFiled, qualification)
    ) {
      return
    }
    ;(qualification.fieldDetailsOptions || []).forEach((opt) => {
      const optKey = opt.key ?? opt.value ?? opt.referencedField
      if (!optKey || seenKeys.has(optKey)) return
      const resolvedGroupName = opt.groupName || qualification.groupName || null
      if (restrictToRequesterFields && resolvedGroupName !== 'requester_fields') return
      seenKeys.add(optKey)
      resolvedFromSources.push({
        ...opt,
        key: optKey,
        text: opt.text ?? opt.label ?? opt.displayName,
        groupName: resolvedGroupName,
      })
    })
  })

  const setFieldValueDetails = resolvedFromSources.length
    ? {
        fieldDetailsOptions: resolvedFromSources,
        fieldActionTypeOptions: [
          { text: __rootT('to'), key: 'to' },
          { text: __rootT('from'), key: 'from' },
        ],
      }
    : {
        fieldActionTypeOptions: [{ text: __rootT('to'), key: 'to' }],
      }

  return { ...transformedFiled, ...setFieldValueDetails }
}

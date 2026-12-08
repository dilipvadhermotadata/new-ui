<template>
  <slot v-if="showContent" />
</template>

<script setup>
import { computed, provide, ref, watch, onUnmounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import Bus from '@utils/emitter'
import Pick from 'lodash/pick'
import GroupBy from 'lodash/groupBy'
import CloneDeep from 'lodash/cloneDeep'
import IntersectionWith from 'lodash/intersectionWith'
import IsEqual from 'lodash/isEqual'
import Size from 'lodash/size'
import Invert from 'lodash/invert'
import { getFormRulesApi } from '@modules/form-rules/form-rules-api'
import { flattenFields, mandatorySystemFields, getFieldIds } from '@data/form'
import { executeQualification, performActions } from '@data/qualification-execution'
import { useQualificationExecution } from '@/composables/useQualificationExecution'
import { getApi } from '@modules/ticket/ticket-api'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { useFormComputed } from '@state/form/helpers'
import { isLoggedIn } from '@utils/auth'
import { useAuthComputed } from '@state/auth/helpers'
import { eventTypeMap, formRulesSupportedModules, formRulesTabMap } from '@data/form-rules'
import {
  changeExteranSystemField,
  assetExteranSystemField,
  linkAssetIdsField,
  linkCiIdsField,
} from '@modules/service-catalog/utils/requester-field-data'
import { getGlobalUserApi } from '@modules/users/users-api'
import { searchCustomScriptApi } from '@modules/form/custom-script-api'
import Constants from '@constants'

defineOptions({ name: 'FormRulesProvider' })

// Props
const props = defineProps({
  moduleName: { type: String, default: Constants.REQUEST },
  parentResourceId: { type: Number, default: undefined },
  customFields: { type: [Array], default: undefined },
  checkAnyRuleExistOrNot: { type: Boolean, default: false },
})

// Stores / Computed helpers
const preferenceStore = usePreferenceStore()
const formComputed = useFormComputed()
const { isPortalLogin } = useAuthComputed()
// LUM_001 — shared with the condition evaluator (getResourceValue) so a
// Logged-in User field means the same thing in a rule's condition and in its
// Set Value > From action.
const { getCurrentUserWithDetails } = useQualificationExecution()
// Router
const route = useRoute()

// Reactive state
const formRules = ref({
  on_form_load: [],
  on_field_change: [],
  on_form_submit: [],
})
const allAvailableFormRules = ref([])
const isFormRulesLoaded = ref(false)
const fieldRulesState = ref({})
const updatedResource = ref({})
const unTouchedResource = ref({})
const showEditFormModal = ref(false)
const serviceCatalogFormFields = ref([])
const hasTicketFormRules = ref(false)
const hasAssetFormRules = ref(false)
const hasServiceCatalogFormRules = ref(false)
const customScripts = ref({})
const isCustomScriptsLoaded = ref(false)
// In-flight customScripts fetch, awaited by queueScriptsWhenLoaded.
let pendingCustomScripts = null

// Computed
const formFields = computed(() => {
  if (props.customFields) {
    if (props.moduleName === Constants.SERVICE_CATALOG) {
      // In Vue 3 we do not append linkAssetIds/linkCiIds here; if needed add later
      return [...props.customFields, linkAssetIdsField(), linkCiIdsField()]
    }
    return props.customFields
  }
  if (formRulesSupportedModules.indexOf(props.moduleName) === -1) {
    return []
  }
  const fields = formComputed[`${props.moduleName}Fields`]({ exclude: [] })

  return [
    ...fields,
    ...(hasServiceCatalogFormRules.value ? serviceCatalogFormFields.value : []),
    ...(props.moduleName === Constants.CHANGE ? [...changeExteranSystemField()] : []),
    ...(props.moduleName === Constants.ASSET ? [...assetExteranSystemField()] : []),
    ...([Constants.REQUEST, Constants.CHANGE].includes(props.moduleName)
      ? [linkAssetIdsField(), linkCiIdsField()]
      : []),
  ]
})

const flattenFieldsArray = computed(() => flattenFields(formFields.value))
const showContent = computed(() => {
  return isFormRulesLoaded.value && isCustomScriptsLoaded.value
})

// Watchers
watch(
  () => route.name,
  () => setInitState()
)
watch(flattenFieldsArray, (newValue, preValue) => {
  if (Size(newValue) !== Size(preValue)) prepairDefaultRulesState()
})
watch(
  allAvailableFormRules,
  async () => {
    await getCustomScripts()
  },
  { immediate: true }
)

// Methods (ported)
function handleUpdateFieldRulesState(fieldKey, actionKey, actionValue) {
  fieldRulesState.value = {
    ...fieldRulesState.value,
    [fieldKey]: {
      ...fieldRulesState.value[fieldKey],
      [actionKey]: actionValue,
    },
  }
}

function setInitState() {
  updatedResource.value = {}
  unTouchedResource.value = {}
  // Full reset — wipe all state including dirty fields (called on route change or form reinit)
  const def = { hide: false, mandatory: false, disable: false, isDirty: false }
  const newFieldRulesState = {}
  Object.keys(Invert(formRulesTabMap(props.moduleName))).forEach((tab) => {
    newFieldRulesState[tab] = def
  })
  flattenFieldsArray.value.forEach((f) => {
    const fieldKey = f.isSystemField ? f.paramName : f.id
    newFieldRulesState[fieldKey] = def
  })
  fieldRulesState.value = newFieldRulesState
}

function pickResourceFieldValue(resource) {
  const resourceData = Pick(
    {
      ...resource,
      requester: (resource.requesterData || {}).name || resource.requester,
    },
    [
      ...(getFieldIds(formFields.value) || []),
      'id',
      'name',
      'requester',
      'requesterId',
      ...(props.moduleName === Constants.REQUEST ? ['sourceId'] : []),
      ...(props.moduleName === Constants.CHANGE
        ? ['changeReviewer', 'changeManager', 'changeImplementor']
        : ['requestType']),
      ...(props.moduleName === Constants.TASK
        ? ['notifyBeforeHoursTimeUnit', 'estimatedTimeUnit']
        : []),
    ]
  )
  return resourceData
}

async function getCustomScripts() {
  const customScriptIds = []
  ;(allAvailableFormRules.value || []).forEach((rule) => {
    ;(rule.actions || []).forEach((action) => {
      if (
        action.action === 'run_custom_script' &&
        customScriptIds.indexOf(action.fieldValue) === -1
      ) {
        customScriptIds.push(action.fieldValue)
      }
    })
  })
  if (!customScriptIds.length) {
    isCustomScriptsLoaded.value = true
    return
  }
  const request = searchCustomScriptApi({ ids: customScriptIds }).then((data) => {
    const scriptsMap = {}
    const scripts = data.items || []
    scripts.forEach((script) => {
      scriptsMap[script.id] = script
    })
    customScripts.value = scriptsMap
    isCustomScriptsLoaded.value = true
    return scriptsMap
  })
  pendingCustomScripts = request
  const settle = () => {
    if (pendingCustomScripts === request) pendingCustomScripts = null
  }
  request.then(settle, settle)
  return request
}

// Rules can run before script bodies arrive (isCustomScriptsLoaded is already true from the
// watcher's empty first pass), dropping a qualified run_custom_script — queue it on arrival.
function queueScriptsWhenLoaded(scriptIds) {
  // nextTick: lets the allAvailableFormRules watcher start the fetch first.
  return nextTick()
    .then(() => pendingCustomScripts)
    .then(() => {
      const queued = fieldRulesState.value.executableCustomScripts || []
      const contents = scriptIds
        .map((id) => (customScripts.value[id] || {}).content)
        .filter((content) => content && queued.indexOf(content) === -1)
      if (contents.length) {
        fieldRulesState.value = {
          ...fieldRulesState.value,
          executableCustomScripts: [...queued, ...contents],
        }
      }
    })
    .catch(() => {})
}

function setServiceCatalogFormFieldsForDetails(fields) {
  serviceCatalogFormFields.value = fields.filter((f) => !f.isSystemField && f.inputType !== 'api')
}

function fetchServiceCatalogFormRules(serviceCatalogId) {
  return getFormRules(Constants.SERVICE_CATALOG, serviceCatalogId)
}

async function getFormRules(moduleName, parentResourceId) {
  try {
    const module = moduleName || props.moduleName
    const parentId = parentResourceId || props.parentResourceId

    if (formRulesSupportedModules.indexOf(props.moduleName) === -1) {
      isFormRulesLoaded.value = true
      return Promise.resolve()
    }
    const qualification = {}
    return getFormRulesApi(
      {
        moduleName: module,
        ...(parentId ? { parentId } : {}),
        ...qualification,
        name: '',
      },
      undefined,
      undefined,
      !isLoggedIn()
    )
      .then((data) => {
        const rules = (data.items || []).filter((i) => i.enabled)

        if (rules.length) {
          if (moduleName && parentResourceId) {
            hasServiceCatalogFormRules.value = true
            const allRules = [...allAvailableFormRules.value, ...rules]
            const formRulesByEvents = GroupBy(allRules, 'formRuleEvent')
            formRules.value = formRulesByEvents
            allAvailableFormRules.value = allRules
          } else {
            if (module === Constants.ASSET) {
              hasAssetFormRules.value = true
            } else {
              hasTicketFormRules.value = true
            }
            const formRulesByEvents = GroupBy(rules, 'formRuleEvent')
            formRules.value = formRulesByEvents
            allAvailableFormRules.value = rules
          }
        } else {
          if (moduleName && parentResourceId) {
            hasServiceCatalogFormRules.value = false
          } else {
            if (module === Constants.ASSET) {
              hasAssetFormRules.value = false
            } else {
              hasTicketFormRules.value = false
              allAvailableFormRules.value = []
              formRules.value = {
                on_form_load: [],
                on_field_change: [],
                on_form_submit: [],
              }
            }
          }
        }
        return formRules.value
      })
      .catch(() => {
        return Promise.resolve()
      })
      .finally(() => {
        isFormRulesLoaded.value = true
      })
  } catch (e) {
    isFormRulesLoaded.value = true
    return Promise.resolve()
  }
}

// Preserves existing rule-applied (isDirty) state when field list changes.
// The form store API and form rules API load independently — when flattenFieldsArray
// updates after rules have already been applied, we must not wipe those results.
function prepairDefaultRulesState() {
  const def = { hide: false, mandatory: false, disable: false, isDirty: false }
  const existingState = fieldRulesState.value || {}
  const newFieldRulesState = {}
  Object.keys(Invert(formRulesTabMap(props.moduleName))).forEach((tab) => {
    newFieldRulesState[tab] = existingState[tab]?.isDirty ? existingState[tab] : def
  })
  flattenFieldsArray.value.forEach((f) => {
    const fieldKey = f.isSystemField ? f.paramName : f.id
    newFieldRulesState[fieldKey] = existingState[fieldKey]?.isDirty ? existingState[fieldKey] : def
  })
  if (existingState.executableCustomScripts) {
    newFieldRulesState.executableCustomScripts = existingState.executableCustomScripts
  }
  fieldRulesState.value = newFieldRulesState
}

function availableQualifiedRules({ executionTypes, userTypes, eventType, triggerFields, ...rest }) {
  let rules = formRules.value[eventType] || []
  if (eventType === eventTypeMap['change']) {
    rules = filterFormRulesByTriggerFields(rules, triggerFields)
  }
  rules = filterFormRulesByExecutionOn(rules, executionTypes)
  rules = filterFormRulesByApplicableFor(rules, userTypes)
  return rules
}

function handleCheckIsFormRuleQualified({
  executionTypes,
  userTypes,
  eventType,
  triggerFields,
  ...rest
}) {
  const rules = !!(
    availableQualifiedRules({
      executionTypes,
      userTypes,
      eventType,
      triggerFields,
      ...rest,
    }) || []
  ).length
  return rules
}

function filterFormRulesByTriggerFields(rulesList, triggerFields) {
  if (triggerFields.indexOf('requester') >= 0 && props.moduleName === Constants.SERVICE_CATALOG) {
    triggerFields = triggerFields.concat('requesterId')
  }
  const rules = (rulesList || []).filter((rule) => {
    const isAvailable = IntersectionWith(
      triggerFields || [],
      rule.fieldsChangedTrigger || [],
      IsEqual
    )
    return !!isAvailable.length
  })
  return rules || []
}

function filterFormRulesByExecutionOn(rulesList, executionTypes) {
  const rules = (rulesList || []).filter(
    (rule) => (executionTypes || []).indexOf(rule.formRuleExecutionOn) >= 0
  )
  return rules || []
}

function filterFormRulesByApplicableFor(rulesList, usersTypes) {
  const rules = (rulesList || []).filter(
    (rule) => (usersTypes || []).indexOf(rule.formRuleUserType) >= 0
  )
  return rules || []
}

async function handleApplyFormRulesOnFieldChange(resource, options = {}, ruleConfig) {
  const promiseList = []
  if (options.externalApiQual && resource.id) {
    promiseList.push(
      getApi(props.moduleName, resource.id, isPortalLogin.value).then((data) => {
        unTouchedResource.value = data
        return data
      })
    )
  } else {
    promiseList.push(Promise.resolve(resource))
  }
  if (resource.requesterId) {
    promiseList.push(getGlobalUserApi(resource.requesterId, { archived: true }))
  }
  const [ticket, requester] = await Promise.all(promiseList)
  updatedResource.value = pickResourceFieldValue({ ...ticket, ...resource })
  if (!resource.requesterId && ticket.requesterId) {
    const data = await getGlobalUserApi(ticket.requesterId, { archived: true })
    if (!options.viewOnlyMode) showEditFormModal.value = true
    return handleExecuteFormRules(updatedResource.value, {
      ...ruleConfig,
      requesterDetails: data,
    })
  } else {
    if (!options.viewOnlyMode) showEditFormModal.value = true
    return handleExecuteFormRules(updatedResource.value, {
      ...ruleConfig,
      requesterDetails: requester,
    })
  }
}

function handleExecuteFormRules(
  resource,
  { executionTypes, userTypes, eventType, triggerFields, requesterDetails, ...rest } = {}
) {
  return new Promise((resolve) => {
    try {
      updatedResource.value = pickResourceFieldValue(resource)
      const requesterDetailsWithCustomField =
        requesterDetails && requesterDetails.id
          ? {
              ...(requesterDetails || {}),
              ...(requesterDetails.fieldValueDetails
                ? { ...requesterDetails.fieldValueDetails }
                : {}),
            }
          : {}
      const executedResultList = []
      const missingScriptIds = []
      const originalResource = CloneDeep(resource)
      const availableRules =
        availableQualifiedRules({
          executionTypes,
          userTypes,
          eventType,
          triggerFields,
          ...rest,
        }) || []
      availableRules.forEach((rule) => {
        const qualResult = executeQualification(
          rule.qualifications,
          updatedResource.value,
          requesterDetailsWithCustomField
        )
        const actions = (rule.actions || []).map((action) => ({
          ...action,
          ...(action.action === 'run_custom_script'
            ? { customScript: customScripts.value[action.fieldValue] }
            : {}),
        }))
        if (qualResult) {
          actions.forEach((action) => {
            if (action.action === 'run_custom_script' && !action.customScript) {
              missingScriptIds.push(action.fieldValue)
            }
          })
        }
        executedResultList.push({
          isQualified: qualResult,
          reversibleAction: rule.reversibleAction,
          actions,
        })
      })
      if ((executedResultList || []).length) {
        // Clone before mutation to avoid partial state visible to UI
        const currentState = CloneDeep(fieldRulesState.value)
        if ((triggerFields || []).length) {
          triggerFields.forEach((triggerField) => {
            if (currentState[triggerField] && currentState[triggerField].isDirty) {
              currentState[triggerField] = {
                ...currentState[triggerField],
                setValue: updatedResource.value[triggerField],
              }
            }
          })
        }
        const result = performActions(
          props.moduleName,
          executedResultList,
          flattenFieldsArray.value,
          currentState,
          updatedResource.value,
          requesterDetailsWithCustomField,
          getCurrentUserWithDetails() || {}
        )
        fieldRulesState.value = CloneDeep(result)
        if (missingScriptIds.length) queueScriptsWhenLoaded(missingScriptIds)

        const hiddenFieldIds = []
        Object.keys(result).forEach((f) => {
          if (result[f].hide === true) {
            const fieldId = /^\d+$/.test(f) ? +f : f
            hiddenFieldIds.push(fieldId)
          }
        })
        if (hiddenFieldIds.length) {
          const defaultData = {}
          const fields = flattenFieldsArray.value.filter(
            (f) => hiddenFieldIds.indexOf(f.isSystemField ? f.paramName : f.id) >= 0
          )
          flattenFields(fields).forEach((f) => {
            if (f.required) {
              return
            }
            if (f.isSystemField && mandatorySystemFields.indexOf(f.inputType) >= 0) {
              // For system fields with mandatory support, preserve existing value during update
              // Only fall back to 0 for new records where no value exists yet
              defaultData[f.paramName] = originalResource[f.paramName] ?? 0
            } else {
              if (
                'clearValue' in fieldRulesState.value[f.isSystemField ? f.paramName : f.id] &&
                fieldRulesState.value[f.isSystemField ? f.paramName : f.id].isDirty
              ) {
                defaultData[f.isSystemField ? f.paramName : f.id] =
                  fieldRulesState.value[f.isSystemField ? f.paramName : f.id].clearValue
              } else if (
                'setValue' in fieldRulesState.value[f.isSystemField ? f.paramName : f.id] &&
                fieldRulesState.value[f.isSystemField ? f.paramName : f.id].isDirty
              ) {
                defaultData[f.isSystemField ? f.paramName : f.id] =
                  fieldRulesState.value[f.isSystemField ? f.paramName : f.id].setValue
              } else {
                const key = f.isSystemField ? f.paramName : f.id
                defaultData[key] = f.defaultValue
              }
            }
          })
          updatedResource.value = { ...updatedResource.value, ...defaultData }
          resolve(updatedResource.value)
        } else {
          resolve(updatedResource.value)
        }
      } else {
        resolve(updatedResource.value)
      }
    } catch (e) {
      resolve(updatedResource.value)
    }
  })
}

function handleHideEditFormModal() {
  showEditFormModal.value = false
  updatedResource.value = {}
  Bus.emit('app:expand:additional:info')
}

function handleShowEditFormModal(resource = {}) {
  updatedResource.value = pickResourceFieldValue({ ...resource })
  Bus.emit('app:collapse:additional:info')
  setTimeout(() => {
    showEditFormModal.value = true
  }, 200)
}

function handleRemoveExecutedScript(script) {
  fieldRulesState.value = {
    ...fieldRulesState.value,
    executableCustomScripts: (fieldRulesState.value.executableCustomScripts || []).filter(
      (s) => s !== script
    ),
  }
}

function handleRemoveValueProperyFieldRulesState(fieldKey) {
  if (!fieldKey || !fieldRulesState.value[fieldKey]) return
  delete fieldRulesState.value[fieldKey].setValue
  delete fieldRulesState.value[fieldKey].clearValue
}

// Initialization — runs during setup (equivalent to Vue 2 created()).
// Must NOT be in onMounted — onMounted runs AFTER DOM insert, which changes
// the execution order and causes form rules to be skipped on slow networks.
const updateFieldRulesStateHandler = ({ fieldKey, actionKey, actionValue }) => {
  handleUpdateFieldRulesState(fieldKey, actionKey, actionValue)
}
Bus.on('form:helper:hidden:options', updateFieldRulesStateHandler)
Bus.on('form:helper:visible:options', updateFieldRulesStateHandler)

onUnmounted(() => {
  Bus.off('form:helper:hidden:options', updateFieldRulesStateHandler)
  Bus.off('form:helper:visible:options', updateFieldRulesStateHandler)
})

getFormRules().then(() => {
  if (props.moduleName === Constants.SERVICE_CATALOG && !isPortalLogin.value) {
    prepairDefaultRulesState()
  } else {
    getCustomScripts().then(() => {
      prepairDefaultRulesState()
    })
  }
})

// Provide context (same public API as Vue 2)
const context = {
  name: 'formRules',
  applyFormRules: handleApplyFormRulesOnFieldChange,
  handleHideEditFormModal,
  handleShowEditFormModal,
  executeFormRules: handleExecuteFormRules,
  isFormRuleQualified: handleCheckIsFormRuleQualified,
  setInitState: setInitState,
  setServiceCatalogFormFieldsForDetails,
  fetchServiceCatalogFormRules,
  getFormRules,
  handleRemoveExecutedScript,
  handleRemoveValueProperyFieldRulesState,
}
Object.defineProperty(context, 'fieldRulesState', {
  enumerable: true,
  get: () => fieldRulesState.value,
})
Object.defineProperty(context, 'updatedResource', {
  enumerable: true,
  get: () => updatedResource.value,
})
Object.defineProperty(context, 'unTouchedResource', {
  enumerable: true,
  get: () => unTouchedResource.value,
})
Object.defineProperty(context, 'showEditFormModal', {
  enumerable: true,
  get: () => showEditFormModal.value,
})
Object.defineProperty(context, 'hasTicketFormRules', {
  enumerable: true,
  get: () =>
    !!(formRulesSupportedModules.indexOf(props.moduleName) >= 0 && hasTicketFormRules.value),
})
Object.defineProperty(context, 'hasAssetFormRules', {
  enumerable: true,
  get: () => !!(formRulesSupportedModules.indexOf(Constants.ASSET) >= 0 && hasAssetFormRules.value),
})
Object.defineProperty(context, 'hasServiceCatalogFormRules', {
  enumerable: true,
  get: () =>
    !!(
      formRulesSupportedModules.indexOf(props.moduleName) >= 0 && hasServiceCatalogFormRules.value
    ),
})
Object.defineProperty(context, 'serviceCatalogFormFields', {
  enumerable: true,
  get: () => serviceCatalogFormFields.value,
})
Object.defineProperty(context, 'customScripts', {
  enumerable: true,
  get: () => customScripts.value,
})
Object.defineProperty(context, 'formRules', {
  enumerable: true,
  get: () => formRules.value,
})
Object.defineProperty(context, 'allAvailableFormRules', {
  enumerable: true,
  get: () => allAvailableFormRules.value,
})

provide('formRulesContext', context)
</script>

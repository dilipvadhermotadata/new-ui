<template>
  <MRow :gutter="0">
    <MCol :size="12">
      <MRow :gutter="0">
        <MCol :size="6">
          <FlotoFormItem
            id="name-input"
            v-model="formData.name"
            :disabled="disabled"
            :placeholder="t('name')"
            rules="required|short_text"
            :label="t('name')"
          />
        </MCol>
      </MRow>
      <FlotoFormItem
        id="decription-input"
        v-model="formData.description"
        :rows="3"
        rules="description"
        :label="t('description')"
        :placeholder="t('description_instruction')"
        type="textarea"
      />
      <FlotoFormItem :label="tc('tag', 2)">
        <FlotoTagsPicker v-model="formData.tags" />
      </FlotoFormItem>
      <FlotoFormItem
        :model-value="formData.formRuleExecutionOn"
        rules="required"
        :label="tc('rule_execution_on')"
      >
        <MRadioGroup
          v-model="formData.formRuleExecutionOn"
          as-button
          :options="ruleExecutionOptionsComputed"
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="[Constants.CHANGE, Constants.ASSET, Constants.PROBLEM].indexOf(moduleName) === -1"
        :model-value="formData.formRuleUserType"
        :label="tc('rule_applicable_for')"
        rules="required"
      >
        <MRadioGroup
          v-model="formData.formRuleUserType"
          as-button
          :options="ruleApplicableOptionsComputed"
        />
      </FlotoFormItem>
      <FlotoFormItem
        :model-value="formData.formRuleEvent"
        :label="tc('rule_event')"
        rules="required"
      >
        <MRadioGroup
          v-model="formData.formRuleEvent"
          as-button
          :options="ruleEventOptionsComputed"
          @change="handleRuleEventChange"
        />
      </FlotoFormItem>
      <FlotoConfirmModal
        v-model="showRuleEventConfirm"
        @confirm="confirmRuleEventChange"
        @cancel="cancelRuleEventChange"
      >
        <template #icon>
          <MIcon name="exclamation-triangle" class="w-full text-warning" size="2x" />
        </template>
        <template #message>
          <span>{{ t('change_rule_event_warning') }}</span>
        </template>
      </FlotoConfirmModal>
      <MRow :gutter="0">
        <MCol :size="6">
          <FlotoFormItem
            v-if="formData.formRuleEvent === 'on_field_change'"
            :label="tc('field', 2)"
            :model-value="formData.fieldsChangedTrigger"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="formData.fieldsChangedTrigger"
              as-input
              searchable
              multiple
              :options="fieldChangeOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <FlotoFormItem :label="tc('condition', 2)">
        <QualificationList
          ref="qualificationList"
          v-model="formData.qualifications"
          :module-name="moduleName"
          :parent-id="parentResourceId"
          :operators="formData.qualifications.operators"
          :qualification-options="qualificationOptions"
          :operator-size="2"
          :condition-size="4"
        >
          <template v-slot:qualification-picker="{ modelValue, options, change, placeholder }">
            <QualificationInputDropdown
              :options="options"
              :value="modelValue"
              :placeholder="placeholder"
              @change="change"
            />
          </template>
        </QualificationList>
      </FlotoFormItem>
      <MDivider />
      <FlotoFormItem :model-value="formData.actions" :label="tc('action')" rules="required">
        <ActionList
          v-model="formData.actions"
          :rule-data="formData"
          :module-name="moduleName"
          :form-fields="flattenFieldsArray"
          :action-keys="actionKeys"
          :qualification-options="qualificationOptions"
          :tab-keys="tabKeys"
          :selected-action-list="selectedActionList"
          :max-allowed-action="10"
          :from-source-options="fromSourceOptions"
        />
      </FlotoFormItem>
      <MRow v-if="((formData.qualifications || {}).groups || []).length" class="my-3">
        <MCol>
          <MCheckbox v-model:checked="formData.reversibleAction">
            {{ t('reverse_action_instruction') }}
            <MTooltip>
              <template v-slot:trigger>
                <MIcon name="info-circle" class="ml-1 text-primary" size="lg" />
              </template>
              {{ t('reverse_action_instruction_info') }}
            </MTooltip>
          </MCheckbox>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useFormComputed, useFormMethods } from '@/state/form/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import ActionList from './form-rules-action-list.vue'
import QualificationList from '@components/qualification/qualification-list.vue'
import QualificationInputDropdown from './qualification-input-dropdown.vue'
import {
  ruleExecutionOptions,
  ruleApplicableOptions,
  ruleEventOptions,
  actionOptions,
} from '@data/form-rules'
import { flattenFields, buildInputTypeForField } from '@data/form'
import {
  requesterField,
  requestStatusField,
  changeExteranSystemField,
  requesterEmailField,
  assetExteranSystemField,
} from '@modules/service-catalog/utils/requester-field-data'
import { getActionFields } from '../helpers/action-field-utils'

defineOptions({ name: 'FormRulesForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, required: false, default: false },
  supportedData: {
    type: Object,
    default() {
      return {}
    },
  },
  customFields: { type: [Array], default: undefined },
  // The catalog item ID: a saved rule's parentId is the item's form ID, not the item's.
  parentResourceId: { type: Number, default: undefined },
})

const { t, tc } = useI18n()
const formComputed = useFormComputed()
const formMethods = useFormMethods()
const { availableModules, hasProjectRequesterLicense } = useLicenseComputed()
const { enableMsp } = useMspConfigComputed()

// UFM_001 — ensure the User form is loaded so userFields() returns the
// requester custom-field definitions used to build the Set Value > From source
// list. fetchForm is idempotent (no-op if already cached in the form store).
formMethods.fetchForm(Constants.USER)

const ruleExecutionOptionsComputed = ruleExecutionOptions()
const ruleApplicableOptionsComputed = ruleApplicableOptions()
const ruleEventOptionsComputed = ruleEventOptions()

const customFormFields = computed(() => {
  if (props.customFields) {
    return props.customFields
  }
  return formComputed[`${props.moduleName}Fields`]({ exclude: [] })
})

const flattenFieldsArray = computed(() => {
  if (props.moduleName === Constants.SERVICE_CATALOG) {
    return [
      ...flattenFields(customFormFields.value),
      { ...requesterField(), id: 9999 },
      { ...requestStatusField(), id: 9991 },
      { ...requesterEmailField(), id: 9992 },
    ]
  }
  if (props.moduleName === Constants.CHANGE) {
    return [...flattenFields(customFormFields.value), ...changeExteranSystemField()]
  }
  if (props.moduleName === Constants.ASSET) {
    return [...flattenFields(customFormFields.value), ...assetExteranSystemField()]
  }
  // Bug 41479 — Project Tasks (TASK module) treat members as requesters, so
  // remap technicianId/groupId to requester pickers. Scoped to TASK only;
  if (props.moduleName === Constants.TASK && hasProjectRequesterLicense.value) {
    return flattenFields(customFormFields.value).map((f) => {
      if (f.paramName === 'technicianId') {
        return { ...f, inputType: 'requester' }
      }
      if (f.paramName === 'groupId') {
        return { ...f, inputType: 'user_group' }
      }
      return f
    })
  }
  return flattenFields(customFormFields.value)
})

const qualificationOptions = computed(() => {
  return props.supportedData.qualifications || []
})

const actionKeys = computed(() => {
  return (props.supportedData.actions || []).filter((a) => {
    if (a.key === 'linkAssetIds') {
      return availableModules.value.indexOf(Constants.ASSET) >= 0
    }
    if (a.key === 'linkCiIds') {
      return availableModules.value.indexOf(Constants.CMDB) >= 0
    }
    return true
  })
})

const fieldChangeOptions = computed(() => {
  const fields = getActionFields(props.moduleName, flattenFieldsArray.value)
  const o = actionKeys.value.filter((a) => {
    const item = fields.find((f) => f.paramName === a.key)
    if (!item) {
      return false
    }
    if (['upload', 'attachment'].indexOf(item.inputType) >= 0) {
      return false
    }
    return true
  })
  return o
})

const tabKeys = computed(() => {
  return props.supportedData.tabs || []
})

const selectedQualificationParamList = computed(() => {
  let list = []
  if (props.formData.qualifications && props.formData.qualifications.groups) {
    props.formData.qualifications.groups.forEach((g) => {
      if (g.operands) {
        g.operands.forEach((o) => {
          list.push(o.qualification)
        })
      }
    })
  }
  return list
})

const selectedActionList = computed(() => {
  let list = []
  if (props.formData.actions) {
    props.formData.actions.forEach((a) => {
      list.push(a.action)
    })
  }
  return list
})

// UFM_001 / LUM_001 — source options for the Set Value > From picker. Mirrors
// the legacy User Field Mapping drawer's source list (system user-profile
// fields + User-form custom fields). Each option carries `key`, `text`,
// `inputType` (for compatibility filtering) and a `groupName` naming its
// section. The runtime resolver in qualification-execution.js splits the `key`
// on '.' and looks the paramName up against the context the prefix selects.
const userCustomRequesterFields = computed(() => {
  const fn = formComputed.userFields
  const raw = (typeof fn === 'function' ? fn({ exclude: ['system', 'dependent'] }) : []) || []
  return flattenFields(raw)
})

// Both the Requester and the Logged-in User section read the SAME user profile
// shape (a user record + its flattened fieldValueDetails), so they differ only
// in the key prefix that picks the runtime lookup context and the section they
// render under.
const buildUserProfileSources = (keyPrefix, groupName) => {
  const systemSources = [
    { paramName: 'locationId', title: t('location'), inputType: 'location' },
    { paramName: 'departmentId', title: t('department'), inputType: 'department' },
    ...(enableMsp.value
      ? [{ paramName: 'companyId', title: t('company'), inputType: 'company' }]
      : []),
    // Manager is a user reference on the user form (points to another user),
    // so it must live in the same inputType family as the Requester / custom
    // requester-reference targets — otherwise the compatibility check rejects
    // 'manager' against every 'requester'-typed target and the option never
    // shows up in the From picker.
    { paramName: 'managerId', title: t('manager'), inputType: 'requester' },
    { paramName: 'contactNo', title: t('contact_no'), inputType: 'text' },
    { paramName: 'email', title: t('email'), inputType: 'text' },
    { paramName: 'name', title: t('name'), inputType: 'text' },
    { paramName: 'userLogOnName', title: t('logon_name'), inputType: 'text' },
  ]
  const customSources = userCustomRequesterFields.value.map((f) => {
    // Normalize the source inputType the SAME way transformCustomFieldForAction
    // normalizes the target. Without this, radio/checkbox sources stay 'radio'
    // while radio TARGETS get canonicalized to 'dropdown' (via
    // buildInputTypeForField) and the compatibility filter silently drops them.
    const normalized = buildInputTypeForField(f)
    // Dropdowns that reference the `requester` system entity render as a
    // manager picker — preserve the legacy override for non-system-field
    // requester dropdowns where buildInputTypeForField returns 'dropdown'.
    const adjusted =
      f.fieldReferenceType === 'requester' && normalized === 'dropdown' ? 'manager' : normalized
    return {
      paramName: String(f.id),
      title: f.title,
      inputType: adjusted,
      // Preserve the ORIGINAL field type so the compatibility filter can
      // distinguish radio/checkbox/dropdown — which all share inputType
      // 'dropdown' after normalization but must NOT cross-map.
      customFieldType: f.type,
    }
  })
  return [...systemSources, ...customSources].map((o) => ({
    key: `${keyPrefix}.${o.paramName}`,
    text: o.title,
    inputType: o.inputType,
    customFieldType: o.customFieldType,
    groupName,
  }))
}

const requesterSourceOptions = computed(() => {
  // Task and Asset forms have no requester field (form-consumer.vue's
  // setReqeusterDetails reads formValue.requesterId which doesn't exist on
  // these modules), so requesterDetails stays {} at runtime and every
  // Set Value > From > User-X mapping resolves to undefined. Drop the User
  // source list entirely for these modules so the editor doesn't offer a
  // From option that silently no-ops on submit.
  if (props.moduleName === Constants.TASK || props.moduleName === Constants.ASSET) {
    return []
  }
  return buildUserProfileSources('requester', 'requester_fields')
})

// LUM_001 limits Logged-in User mapping to Request, Problem and Change. Unlike
// the requester list this is a positive allowlist: the logged-in user always
// exists at runtime, so there is no shape-derived reason to exclude a module —
// only the spec's scope. Service Catalog is deliberately absent.
const loggedInUserSupportedModules = [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE]

const loggedInUserSourceOptions = computed(() => {
  if (loggedInUserSupportedModules.indexOf(props.moduleName) === -1) {
    return []
  }
  return buildUserProfileSources('logged_in_user', 'logged_in_user_fields')
})

const fromSourceOptions = computed(() => [
  ...requesterSourceOptions.value,
  ...loggedInUserSourceOptions.value,
])

// Per FRE_001: Rule Event change must retain supported actions/fields and
// only strip unsupported ones after user confirmation. on_form_submit is the
// only event with action-type restrictions (value/script only — see
// form-rules-action-input.vue actionOptionsComputed). fieldsChangedTrigger
// stays in formData across event swaps so a user who briefly switches away
// from on_field_change and back doesn't lose their field selection — the
// picker is hidden by v-if for non on_field_change events anyway.
const isActionSupportedByEvent = (action, ruleEvent) => {
  const meta = actionOptions().find((a) => a.key === action.action)
  if (!meta) return true
  if (ruleEvent === 'on_form_submit') {
    return meta.type === 'value' || meta.type === 'script'
  }
  return true
}

const showRuleEventConfirm = ref(false)
const pendingRuleEvent = ref(null)
// committedRuleEvent is the last user-accepted Rule Event — used to revert
// formData.formRuleEvent when the user cancels the confirm modal (v-model has
// already mutated formData by the time @change fires).
const committedRuleEvent = ref(props.formData?.formRuleEvent)

const applyRuleEventChange = (newEvent, actions) => {
  committedRuleEvent.value = newEvent
  props.resetForm({
    ...props.formData,
    formRuleEvent: newEvent,
    actions,
  })
}

const handleRuleEventChange = () => {
  const newEvent = props.formData.formRuleEvent
  if (!newEvent || newEvent === committedRuleEvent.value) return
  const currentActions = props.formData.actions || []
  const unsupported = currentActions.filter(
    (a) => a.action && !isActionSupportedByEvent(a, newEvent)
  )
  if (unsupported.length === 0) {
    applyRuleEventChange(newEvent, currentActions)
    return
  }
  pendingRuleEvent.value = newEvent
  showRuleEventConfirm.value = true
}

const confirmRuleEventChange = () => {
  if (!pendingRuleEvent.value) return
  const supported = (props.formData.actions || []).filter(
    (a) => !a.action || isActionSupportedByEvent(a, pendingRuleEvent.value)
  )
  applyRuleEventChange(pendingRuleEvent.value, supported)
  pendingRuleEvent.value = null
}

const cancelRuleEventChange = () => {
  if (pendingRuleEvent.value) {
    props.resetForm({
      ...props.formData,
      formRuleEvent: committedRuleEvent.value,
    })
  }
  pendingRuleEvent.value = null
}

// Re-sync committed event when a different rule is loaded into the same form
// instance (FlotoCrudContainer reuses the form across rows).
watch(
  () => props.formData?.id,
  () => {
    committedRuleEvent.value = props.formData?.formRuleEvent
    pendingRuleEvent.value = null
    showRuleEventConfirm.value = false
  }
)
</script>

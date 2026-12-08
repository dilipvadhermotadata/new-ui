<template>
  <!-- Detail page: the shared searchable fields popover every sidebar expands
       into. Same form and submit as the drawer below, only the shell differs. -->
  <FieldsFormModal
    v-if="popover"
    :open="open"
    :title="t('edit_title_with_name', { name: resource.name })"
    :search="searchQuery"
    :updating="processing"
    :submit-disabled="dataFetching"
    :visible-count="ticketFormRef?.visibleFieldCount ?? 0"
    :total-count="ticketFormRef?.totalFieldCount ?? 0"
    @update:open="!$event && emit('cancel')"
    @update:search="searchQuery = $event"
    @submit="submitPopover"
  >
    <FlotoForm ref="popoverFormRef" @submit="handleSubmit">
      <FlotoContentLoader v-if="!formConsumerLoaded" :loading="true" skeleton="form" />
      <component
        :is="formComponent"
        v-if="showForm"
        ref="ticketFormRef"
        v-bind="ticketFormProps"
        :search-query="searchQuery"
        v-on="ticketFormListeners"
      />
      <template #submit>
        <span />
      </template>
    </FlotoForm>
  </FieldsFormModal>
  <FlotoDrawerForm v-else :open="open" width="65%" @cancel="$emit('cancel')" @submit="handleSubmit">
    <template v-slot:header>
      <slot name="title"> {{ t('edit') }}: {{ resource.name }} </slot>
    </template>
    <FlotoContentLoader v-if="!formConsumerLoaded" :loading="true" style="position: absolute" />
    <component
      :is="formComponent"
      v-if="showForm"
      v-bind="ticketFormProps"
      v-on="ticketFormListeners"
    />
    <template v-slot:actions="{ hide, submit }">
      <MButton
        id="update-btn"
        variant="primary"
        :loading="processing"
        :disabled="dataFetching"
        @click="submit"
      >
        {{ t('update') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { useAuthStore } from '@/state/auth/authStore'
import { useStatusComputed } from '@/state/status'
import { useFormStore } from '@/state/form/formStore'
import { useSupportPortalConfigComputed } from '@/state/support-portal-config/helpers'
import scriptEvaluator from '@/utils/script-evaluator'
import TicketForm from '@/modules/ticket/components/ticket-form.vue'
import SupportPortalTicketForm from '@/modules/support-portal/components/support-portal-ticket-form.vue'
import FieldsFormModal from '@/components/sidebar-v2/fields-form-modal.vue'
import { executionTypeMap, userTypeMap, eventTypeMap } from '@/data/form-rules'
import { getChangedProperties } from '@/utils/object-difference'
import { fieldValueParamName, ReferencedSystemFieldValue } from '@/data/qualification-execution'
import { applyRequesterSetValueOverride } from '@data/resolve-requester-set-value'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'

defineOptions({
  name: 'TicketFormEdit',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  open: { type: Boolean, default: false },
  submitFn: { type: Function, required: true },
  unTouchedResource: {
    type: Object,
    default: undefined,
  },
  resource: {
    type: Object,
    default() {
      return {}
    },
  },
  moduleName: {
    type: String,
    default: undefined,
  },
  // Render in the shared searchable fields popover instead of the side drawer.
  popover: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['cancel'])

// Inject
const formRulesContext = inject('formRulesContext', {
  isFormRuleQualified: () => {},
  executeFormRules: () => {},
  updatedResource: {},
  fieldRulesState: {},
  hasServiceCatalogFormRules: false,
  serviceCatalogFormFields: [],
  handleRemoveExecutedScript: () => {},
})

const formScriptContext = inject('formScriptContext', {
  form: null,
})

// Stores
const authStore = useAuthStore()
const statusComputed = useStatusComputed()
const formStore = useFormStore()

// Composables
const { t } = useI18n()
const { errorNotification } = useNotifications()

// Data
const width = ref(window.innerWidth - 300)
const formData = ref({ ...props.resource })
const processing = ref(false)
const requesterDetails = ref({})
const formConsumerLoaded = ref(false)
const showForm = ref(false)
const dataFetching = ref(true)
const searchQuery = ref('')
const ticketFormRef = ref(null)
const popoverFormRef = ref(null)

// Computed
const loggedIn = computed(() => authStore.loggedIn)
const isPortalLogin = computed(() => authStore.isPortalLogin)
const { allowRequesterToCreateIncidentBehalfOfOtherRequester } = useSupportPortalConfigComputed()

const moduleName = computed(() => props.moduleName || Constants.REQUEST)

const formRulesUserTypeFilter = computed(() => {
  if (!loggedIn.value) {
    return [userTypeMap['all'], userTypeMap['requester']]
  }
  if (isPortalLogin.value) {
    return [userTypeMap['all'], userTypeMap['requester'], userTypeMap['logged_in_user']]
  }
  return [userTypeMap['all'], userTypeMap['technician'], userTypeMap['logged_in_user']]
})

const additionalCustomFormFields = computed(() => {
  // The popover replaces the sidebar's stage-wise form, so Release needs its
  // current-stage fields there too; the list's drawer keeps Change-only.
  const stagedModules = props.popover ? [Constants.CHANGE, Constants.RELEASE] : [Constants.CHANGE]
  if (stagedModules.includes(moduleName.value) && props.resource && props.resource.statusId) {
    const findStatusFromId = statusComputed[`${moduleName.value}FindStatusFromId`]
    const stage = (findStatusFromId?.value(props.resource.statusId) || {}).stage
    const getFields = formStore[`${moduleName.value}Fields`]
    return getFields({
      exclude: ['system'],
      stages: [stage],
    })
  }
  return formRulesContext.hasServiceCatalogFormRules
    ? formRulesContext.serviceCatalogFormFields
    : []
})

const formComponent = computed(() => (isPortalLogin.value ? SupportPortalTicketForm : TicketForm))

const ticketFormProps = computed(() => ({
  value: formData.value,
  moduleName: moduleName.value,
  processing: processing.value,
  considerPriorityMatrix: false,
  useFormHelpterProvider: false,
  useTemplate: false,
  useTransitionModel: false,
  useLinkAsset: false,
  useLinkCi: false,
  withSubmit: false,
  useRequester: !isPortalLogin.value,
  useApiField: false,
  avoidDefaultValue: Boolean(formData.value.id),
  additionalCustomFormFields: additionalCustomFormFields.value,
}))

const ticketFormListeners = {
  'requester-details': (details) => (requesterDetails.value = details),
  change: (data) => handleChange(data),
  'form-consumer-mounted': () => (formConsumerLoaded.value = true),
  'data-fetching': (fetching) => (dataFetching.value = fetching),
}

// Methods
const handleChange = (data) => {
  formData.value = {
    ...formData.value,
    ...data,
  }
}

const handleRemoveExexutedScript = (script) => {
  formRulesContext.handleRemoveExecutedScript(script)
}

const handleSubmit = async () => {
  processing.value = true
  let updatedData = formData.value
  if (
    formRulesContext.isFormRuleQualified({
      executionTypes: [
        executionTypeMap['create_and_edit'],
        ...(formData.value.id ? [executionTypeMap['edit']] : [executionTypeMap['create']]),
      ],
      userTypes: formRulesUserTypeFilter.value,
      eventType: eventTypeMap['submit'],
      requesterDetails: requesterDetails.value,
    })
  ) {
    formRulesContext.executeFormRules(formData.value, {
      executionTypes: [
        executionTypeMap['create_and_edit'],
        ...(formData.value.id ? [executionTypeMap['edit']] : [executionTypeMap['create']]),
      ],
      userTypes: formRulesUserTypeFilter.value,
      eventType: eventTypeMap['submit'],
      requesterDetails: requesterDetails.value,
    })
    const formDataFromRules = formRulesContext.updatedResource
    const fieldRulesState = formRulesContext.fieldRulesState
    const overridedFieldValue = {}
    Object.keys(fieldRulesState).map((key) => {
      const fieldKey = /^\d+$/.test(key) ? +key : key
      if (fieldRulesState[fieldKey] && 'setValue' in fieldRulesState[fieldKey]) {
        let finalValue = fieldRulesState[fieldKey].setValue
        // check for system field
        if (/^\d+$/.test(key) === false) {
          if (
            typeof fieldRulesState[fieldKey].setValue === 'string' &&
            /^\d+$/.test(fieldRulesState[fieldKey].setValue)
          ) {
            if (Object.keys(formDataFromRules).indexOf(fieldRulesState[fieldKey].setValue) >= 0) {
              finalValue = formDataFromRules[fieldRulesState[fieldKey].setValue]
            } else {
              finalValue = 0
            }
          } else {
            finalValue = fieldRulesState[fieldKey].setValue
          }
        }
        overridedFieldValue[fieldKey] =
          fieldValueParamName.indexOf(fieldRulesState[fieldKey].setValue) >= 0
            ? ReferencedSystemFieldValue(
                fieldRulesState[fieldKey].setValue,
                formDataFromRules,
                requesterDetails.value
              )
            : finalValue
        // Imp 36607: "Append Tags to Existing Tags" — on submit, union the configured
        // tags with the tags currently on the form instead of replacing them. Gated on
        // the tags field (AC #6). Idempotent with the merge in qualification-execution.
        if (
          fieldKey === 'tags' &&
          fieldRulesState[fieldKey].appendTags === true &&
          Array.isArray(overridedFieldValue[fieldKey])
        ) {
          const existingTags = Array.isArray(formDataFromRules[fieldKey])
            ? formDataFromRules[fieldKey]
            : []
          overridedFieldValue[fieldKey] = [
            ...new Set([...existingTags, ...overridedFieldValue[fieldKey]]),
          ]
        }
      }
      if (fieldRulesState[fieldKey] && 'clearValue' in fieldRulesState[fieldKey]) {
        overridedFieldValue[fieldKey] = fieldRulesState[fieldKey].clearValue
      }
    })
    // Set Value → Requester stores an id; REQUEST needs requester NAME + requesterId (Bug 41973).
    // Gated so unrelated submits keep emitting synchronously (no await reached).
    if (fieldRulesState.requester && 'setValue' in fieldRulesState.requester) {
      await applyRequesterSetValueOverride({
        moduleName: moduleName.value,
        fieldRulesState,
        requesterDetails: requesterDetails.value,
        overridedFieldValue,
        isPortalLogin: isPortalLogin.value,
        allowRequesterOnBehalf: allowRequesterToCreateIncidentBehalfOfOtherRequester.value,
      })
    }
    if (fieldRulesState.executableCustomScripts) {
      const runCustomScripts = (fieldRulesState.executableCustomScripts || []).filter((e) => e)
      if (runCustomScripts.length) {
        return Promise.all(
          runCustomScripts.map((script) => {
            handleRemoveExexutedScript(script)
            return scriptEvaluator(script, {
              MS: formScriptContext.form,
              FORMDATA: formData.value,
            })
          })
        ).then(() => {
          if (formScriptContext.form && !formScriptContext.form.canSubmit()) {
            errorNotification({
              duration: 5,
              message: 'Error',
              description: formScriptContext.form.getAbortMessage() || 'Failed to submit form',
            })
            formScriptContext.form.resetAbort()
            processing.value = false
          } else {
            const excludedKeys = formScriptContext.form?.getExcludedPayloadKeys?.() || []
            updatedData = { ...formDataFromRules, ...formData.value, ...overridedFieldValue }
            excludedKeys.forEach((key) => delete updatedData[key])
            const updatedDataDiff = props.unTouchedResource
              ? getChangedProperties(props.unTouchedResource, updatedData)
              : updatedData
            props.submitFn(updatedDataDiff).finally((s) => {
              processing.value = false
            })
          }
        })
      }
    }
    updatedData = { ...formDataFromRules, ...formData.value, ...overridedFieldValue }
  }
  const updatedDataDiff = props.unTouchedResource
    ? getChangedProperties(props.unTouchedResource, updatedData)
    : updatedData
  props.submitFn(updatedDataDiff).finally((s) => {
    processing.value = false
  })
}

// The search survives Update: hidden fields stay mounted, so they still validate.
const submitPopover = () => popoverFormRef.value?.submit()

// Lifecycle
onMounted(() => {
  if (props.open) {
    setTimeout(() => {
      showForm.value = true
    }, 300)
  }
})
</script>

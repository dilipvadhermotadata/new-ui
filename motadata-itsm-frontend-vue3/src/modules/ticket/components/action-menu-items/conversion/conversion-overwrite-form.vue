<template>
  <div class="flex flex-1 flex-col">
    <template v-if="serviceCatalogFormFields.length">
      <h6 class="mt-2">
        {{ tc('service_request_field', 2) }}
      </h6>
      <MDivider class="mt-0" />
      <FormRulesProvider
        :key="serviceCatalogId"
        :module-name="constants.SERVICE_CATALOG"
        :parent-resource-id="serviceCatalogId"
        :custom-fields="serviceCatalogFormFields"
      >
        <FormConsumer
          ref="scFormRef"
          :key="`sc-${overwriteExistingData}`"
          v-model="formValue"
          :with-submit="false"
          avoid-default-value
          :form-fields="serviceCatalogFormFields"
          :external-data="{
            requestType: 'service_request',
            serviceCatalogId: serviceCatalogId,
          }"
          :module-name="constants.SERVICE_CATALOG"
          apply-form-rules
          allow-field-mapping
          :service-catalog-field-mapping="serviceCatalogFieldMapping"
          :service-catalog-id="serviceCatalogId"
          @requesterSelected="onRequesterSelected"
          @requesterIdSelected="onRequesterSelected"
        >
          <template #submit>
            <span />
          </template>
          <template #reset>
            <span />
          </template>
        </FormConsumer>
      </FormRulesProvider>
    </template>
    <template
      v-if="
        incidentFormFields.length &&
        (overwriteExistingData || conversionType === 'sr_to_inc') &&
        conversionType !== 'sr_to_sr'
      "
    >
      <h6 class="mt-2">
        {{ tc('incident_field', 2) }}
      </h6>
      <MDivider class="mt-0" />
      <FormRulesProvider :module-name="constants.REQUEST">
        <FormConsumer
          ref="incidentFormRef"
          :key="`incident-${overwriteExistingData}`"
          v-model="formValue"
          :with-submit="false"
          avoid-default-value
          :form-fields="incidentFormFields"
          :module-name="moduleName"
          apply-form-rules
          allow-field-mapping
          @requesterSelected="onIncidentRequesterSelected"
          @requesterIdSelected="onIncidentRequesterSelected"
        >
          <template #submit>
            <span />
          </template>
          <template #reset>
            <span />
          </template>
        </FormConsumer>
      </FormRulesProvider>
    </template>
    <template v-if="showAssetLinkButton || showCiLinkButton">
      <MDivider class="mt-0" />
      <LinkAssetDrawer
        v-if="showAssetLinkButton && !linkAssetRules.hide"
        :module-name="constants.ASSET"
        :default-selected-assets="selectedAssets"
        :service-catalog-id="serviceCatalogId"
        :is-disabled="linkAssetRules.disable"
        class="mb-3"
        @change="(items) => (selectedAssets = items)"
      />
      <LinkAssetDrawer
        v-if="showCiLinkButton && !linkCiRules.hide"
        :module-name="constants.CMDB"
        :default-selected-assets="selectedCi"
        :service-catalog-id="serviceCatalogId"
        :is-disabled="linkCiRules.disable"
        class="mb-3"
        @change="(items) => (selectedCi = items)"
      />
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useFieldMappingMethods } from '@/state/field-mapping/helpers'
import { useFormComputed } from '@/state/form'
import { getFormApi } from '@/modules/form/form-api'
import { getFieldMappingApi } from '@/state/field-mapping/api'
import { flattenFields } from '@/data/form'
import constants from '@/constants'
import { errorNotification } from '@ui'
import FormConsumer from '@/components/form-consumer.vue'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import LinkAssetDrawer from '@/modules/ticket/components/link-asset-drawer.vue'
import { useLinkAssetCi } from './use-link-asset-ci'

defineOptions({ name: 'ConversionOverwriteForm' })

const { t, tc } = useI18n()

// Props
const props = defineProps({
  value: {
    type: Object,
    default: () => ({}),
  },
  conversionType: {
    type: String,
    required: true,
  },
  resource: {
    type: Object,
    default: () => ({}),
  },
  serviceCatalogId: {
    type: Number,
    default: undefined,
  },
  overwriteExistingData: {
    type: Boolean,
    default: false,
  },
})

// Emits
const emit = defineEmits(['update:value'])

// Data
const incidentFormFields = ref([])
const serviceCatalogFormFields = ref([])
const serviceCatalogFieldMapping = ref({})
const fieldMappingApplied = ref(false)
const incidentFieldMappingApplied = ref(false)
const scFormRef = ref(null)
const incidentFormRef = ref(null)

// Computed
const formValue = computed({
  get: () => props.value,
  set: (value) => emit('update:value', value),
})

// Link Asset / Link CI buttons are gated on the TARGET service request's config.
// Only relevant when the conversion target is a service request (inc_to_sr);
// for sr_to_inc there is no serviceCatalogId, so both buttons stay hidden.
const {
  selectedAssets,
  selectedCi,
  showAssetLinkButton,
  showCiLinkButton,
  assetLinkIds,
  ciLinkIds,
} = useLinkAssetCi(() => props.serviceCatalogId)

// Honor form-rule hide / disable on the Link Asset / Link CI fields, read from the
// target-service FormConsumer's live fieldRulesState — the same source as the mandatory check.
const linkAssetRules = computed(() => (scFormRef.value?.fieldRulesState || {}).linkAssetIds || {})
const linkCiRules = computed(() => (scFormRef.value?.fieldRulesState || {}).linkCiIds || {})

// Keep the conversion payload in sync with the current link selection, re-running
// when props.value is reset upstream so selected links are never silently dropped.
watch(
  [assetLinkIds, ciLinkIds, () => props.value],
  () => {
    if (!showAssetLinkButton.value && !showCiLinkButton.value) return
    const current = props.value || {}
    const patch = {}
    if (showAssetLinkButton.value) patch.linkAssetIds = assetLinkIds.value
    if (showCiLinkButton.value) patch.linkCiIds = ciLinkIds.value
    const changed = Object.keys(patch).some(
      (key) => JSON.stringify(current[key] || []) !== JSON.stringify(patch[key])
    )
    if (changed) formValue.value = { ...current, ...patch }
  },
  { deep: true }
)

const moduleName = computed(() => {
  return props.conversionType === 'inc_to_sr' || props.conversionType === 'sr_to_sr'
    ? constants.SERVICE_CATALOG
    : constants.REQUEST
})

const { requestForm } = useFormComputed()
const { requestFieldMappingFetch } = useFieldMappingMethods()

// Methods
const getFormFields = () => {
  if (props.conversionType === 'inc_to_sr') {
    // Collect paramNames of system fields already shown in the SC form section.
    // Filtering these out prevents the same field (e.g. description, name) from
    // rendering twice — once in SC section, once in incident section — which caused
    // the SC description rich-text editor to auto-focus and block subject interaction.
    const scSystemParamNames = (serviceCatalogFormFields.value || [])
      .filter((f) => f.isSystemField)
      .map((f) => f.paramName)

    incidentFormFields.value = ((requestForm.value || {}).fields || []).filter(
      (s) =>
        ['status', 'template', 'transition_model', 'requester', 'requesterId'].indexOf(
          s.inputType
        ) === -1 && !(s.isSystemField && scSystemParamNames.includes(s.paramName))
    )
  } else {
    incidentFormFields.value = ((requestForm.value || {}).fields || []).filter(
      (s) => ['status', 'requester', 'requesterId', 'transition_model'].indexOf(s.inputType) === -1
    )
  }
}

// Guards against a stale response overwriting newer state when serviceCatalogId
// changes again before the previous getForm() call's two sequential awaits settle
// (e.g. the technician quickly switches the target service in the picker).
let getFormRequestId = 0

// Carries the source ticket's requester onto formValue. FormConsumer's
// avoid-default-value + setReqeusterDetails() picks up requesterId on mount,
// resolves it, and emits requesterSelected — which onRequesterSelected/
// onIncidentRequesterSelected then route through handleRequesterSelected to
// apply the configured user -> field mapping. Mirrors change-service-split-view's
// prefillCommonFields(), and must run only once the relevant mapping is loaded
// so the mount-time requesterSelected emit doesn't race an empty mapping.
const prefillRequester = () => {
  if (props.resource.requesterId === undefined || props.resource.requesterId === null) return
  const requesterName = (props.resource.requesterData || {}).name || props.resource.requester
  const current = props.value || {}
  if (current.requesterId === props.resource.requesterId) return
  formValue.value = {
    ...current,
    requesterId: props.resource.requesterId,
    requester: requesterName,
  }
}

const getForm = async () => {
  const requestId = ++getFormRequestId
  if (props.serviceCatalogId) {
    const data = await getFormApi(
      constants.SERVICE_CATALOG,
      props.serviceCatalogId,
      undefined,
      false
    )
    if (requestId !== getFormRequestId) return
    serviceCatalogFormFields.value = data.fields
    const mapping = await getFieldMappingApi(constants.SERVICE_CATALOG, {
      destinationFormId: data.id,
    })
    if (requestId !== getFormRequestId) return
    serviceCatalogFieldMapping.value = mapping || {}
    prefillRequester()
  } else {
    serviceCatalogFieldMapping.value = {}
  }
}

// Applies the configured user -> field mapping once per requester resolution.
// Guarded so FormConsumer's own requesterSelected/requesterIdSelected re-emits
// (e.g. after handleFormLoad) don't re-apply the mapping repeatedly.
const onRequesterSelected = (data) => {
  if (fieldMappingApplied.value) return
  if (!data || !data.id) return
  fieldMappingApplied.value = true
  scFormRef.value?.handleRequesterSelected?.(data)
}

const onIncidentRequesterSelected = (data) => {
  if (incidentFieldMappingApplied.value) return
  if (!data || !data.id) return
  incidentFieldMappingApplied.value = true
  incidentFormRef.value?.handleRequesterSelected?.(data)
}

// Watch
watch(
  () => props.serviceCatalogId,
  () => {
    fieldMappingApplied.value = false
    getForm()
  },
  { immediate: true }
)

if (props.conversionType === 'sr_to_inc') {
  // The incident-fields FormConsumer reads REQUEST-module mapping from the
  // fieldMapping store (see form-consumer.vue's handleApplyFieldMapping), which
  // stays empty unless fetched — populate it, then prefill the requester (there's
  // no serviceCatalogId-driven async chain to gate on for this direction).
  requestFieldMappingFetch().then(() => prefillRequester())
}

watch(
  () => requestForm.value,
  (newValue) => {
    if (newValue && newValue.fields) {
      getFormFields()
    }
  },
  { immediate: true, deep: true }
)

watch(serviceCatalogFormFields, () => {
  if (requestForm.value?.fields) {
    getFormFields()
  }
})

// Rebuilds the template default values for the currently-displayed target module,
// mirroring FormConsumer's own buildDefaultData() (which never runs here since both
// FormConsumer instances use avoid-default-value). Called by the parent conversion.vue
// when "Overwrite existing data" is unchecked, so fields revert to the target's
// template defaults instead of being left with the source module's values.
const buildTemplateDefaults = () => {
  const targetFields =
    props.conversionType === 'sr_to_inc' ? incidentFormFields.value : serviceCatalogFormFields.value
  const defaults = {}
  flattenFields(targetFields || []).forEach((f) => {
    if (f.defaultValue !== undefined) {
      defaults[f.isSystemField ? f.paramName : f.id] = f.defaultValue
    }
  })
  return defaults
}

// Validate mandatory Link Asset / Link CI before the conversion is saved.
// The target service's FormConsumer runs form rules (FormRulesProvider, apply-form-rules
// on), so the mandatory flag is the same live rule-engine outcome used by the direct
// create flow — read it off the exposed fieldRulesState.
const validateLinkAssetCi = () => {
  // A rule-hidden picker isn't rendered, so its mandatory flag can't be satisfied — skip it.
  if (
    showAssetLinkButton.value &&
    linkAssetRules.value.mandatory &&
    !linkAssetRules.value.hide &&
    selectedAssets.value.length === 0
  ) {
    errorNotification({
      duration: 5,
      message: 'Error',
      description: t('veevalidaion_messages.required', { field: t('link_assets') }),
    })
    return false
  }
  if (
    showCiLinkButton.value &&
    linkCiRules.value.mandatory &&
    !linkCiRules.value.hide &&
    selectedCi.value.length === 0
  ) {
    errorNotification({
      duration: 5,
      message: 'Error',
      description: t('veevalidaion_messages.required', { field: t('link_cis') }),
    })
    return false
  }
  return true
}

defineExpose({ validateLinkAssetCi, buildTemplateDefaults })
</script>

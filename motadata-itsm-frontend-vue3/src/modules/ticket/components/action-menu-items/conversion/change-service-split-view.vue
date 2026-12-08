<template>
  <div class="mt-3 border border-neutral-lighter rounded overflow-hidden">
    <!-- Header -->
    <div class="flex bg-neutral-lightest border-b border-neutral-lighter">
      <div class="flex-1 flex items-center justify-between py-2 px-4">
        <h6 class="m-0 font-semibold text-sm">
          {{ props.originalServiceName || tc('original_service') }}
        </h6>
        <MTag color="default" :closable="false" class="text-xs">{{ t('read_only') }}</MTag>
      </div>
      <div class="w-px bg-neutral-lighter" />
      <div class="flex-1 flex items-center py-2 px-4">
        <h6 class="m-0 font-semibold text-sm">
          {{ props.newServiceName || tc('new_service') }}
        </h6>
      </div>
    </div>
    <!-- Content -->
    <div class="flex">
      <!-- Left Pane: Original Service (Read-Only) -->
      <div class="flex-1 min-w-0 flex flex-col bg-gradient">
        <FlotoScrollView ref="leftScrollRef" class="flex-1 max-h-[calc(100vh-380px)]">
          <div class="px-4 pb-4 copyable-form" @click="onCopyClick">
            <template v-if="originalFormFields.length">
              <h6 class="mt-4 mb-1 text-sm font-semibold">
                {{ tc('service_request_field', 2) }}
              </h6>
              <MDivider class="mt-0 mb-2" />
              <FormConsumer
                :model-value="originalFormValue"
                disabled
                :with-submit="false"
                :form-fields="readOnlyServiceFields"
                :module-name="constants.SERVICE_CATALOG"
                :apply-form-rules="false"
                :allow-field-mapping="false"
              >
                <template #submit><span /></template>
                <template #reset><span /></template>
              </FormConsumer>
            </template>
            <template v-if="originalIncidentFields.length && overwriteExistingData">
              <h6 class="mt-3 mb-1 text-sm font-semibold">
                {{ tc('incident_field', 2) }}
              </h6>
              <MDivider class="mt-0 mb-2" />
              <FormConsumer
                :model-value="originalFormValue"
                disabled
                :with-submit="false"
                :form-fields="readOnlyIncidentFields"
                :module-name="constants.REQUEST"
                :apply-form-rules="false"
                :allow-field-mapping="false"
              >
                <template #submit><span /></template>
                <template #reset><span /></template>
              </FormConsumer>
            </template>
          </div>
        </FlotoScrollView>
      </div>

      <div class="w-px border border-neutral-lighter bg-neutral-lighter" />

      <!-- Right Pane: New Service (Editable) -->
      <div class="flex-1 min-w-0 flex flex-col">
        <FlotoScrollView ref="rightScrollRef" class="flex-1 max-h-[calc(100vh-380px)]">
          <div class="px-4 pb-4">
            <template v-if="newServiceFormFields.length">
              <h6 class="mt-4 mb-1 text-sm font-semibold">
                {{ tc('service_request_field', 2) }}
              </h6>
              <MDivider class="mt-0 mb-2" />
              <FormRulesProvider
                :key="serviceCatalogId"
                :module-name="constants.SERVICE_CATALOG"
                :parent-resource-id="serviceCatalogId"
                :custom-fields="newServiceFormFields"
              >
                <FormConsumer
                  ref="formRef"
                  v-model="formValue"
                  :with-submit="false"
                  avoid-default-value
                  :form-fields="newServiceFormFields"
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
                  <template #submit><span /></template>
                  <template #reset><span /></template>
                </FormConsumer>
              </FormRulesProvider>
            </template>
            <template v-if="newIncidentFields.length && overwriteExistingData">
              <h6 class="mt-3 mb-1 text-sm font-semibold">
                {{ tc('incident_field', 2) }}
              </h6>
              <MDivider class="mt-0 mb-2" />
              <FormRulesProvider :module-name="constants.REQUEST">
                <FormConsumer
                  ref="incidentFormRef"
                  v-model="formValue"
                  :with-submit="false"
                  avoid-default-value
                  :form-fields="newIncidentFields"
                  :module-name="constants.REQUEST"
                  apply-form-rules
                  allow-field-mapping
                  @requesterSelected="onIncidentRequesterSelected"
                  @requesterIdSelected="onIncidentRequesterSelected"
                >
                  <template #submit><span /></template>
                  <template #reset><span /></template>
                </FormConsumer>
              </FormRulesProvider>
            </template>
            <template v-if="showAssetLinkButton || showCiLinkButton">
              <MDivider class="mt-3 mb-2" />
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
        </FlotoScrollView>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import FormConsumer from '@/components/form-consumer.vue'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import LinkAssetDrawer from '@/modules/ticket/components/link-asset-drawer.vue'
import { getFormApi } from '@/modules/form/form-api'
import { getFieldMappingApi } from '@/state/field-mapping/api'
import { flattenFields } from '@/data/form'
import constants from '@/constants'
import { errorNotification } from '@ui'
import { useI18n } from '@/composables/useI18n'
import { useFormComputed } from '@/state/form'
import { useLinkAssetCi } from './use-link-asset-ci'

defineOptions({ name: 'ChangeServiceSplitView' })

const { t, tc } = useI18n()

const props = defineProps({
  value: {
    type: Object,
    default: () => ({}),
  },
  resource: {
    type: Object,
    required: true,
  },
  serviceCatalogId: {
    type: Number,
    default: undefined,
  },
  currentServiceCatalogId: {
    type: Number,
    default: undefined,
  },
  overwriteExistingData: {
    type: Boolean,
    default: false,
  },
  originalServiceName: {
    type: String,
    default: '',
  },
  newServiceName: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['update:value'])

const originalFormFields = ref([])
const newServiceFormFields = ref([])
const originalIncidentFields = ref([])
const newIncidentFields = ref([])
const serviceCatalogFieldMapping = ref({})
const fieldMappingApplied = ref(false)
const incidentFieldMappingApplied = ref(false)
const formRef = ref(null)
const incidentFormRef = ref(null)
const leftScrollRef = ref(null)
const rightScrollRef = ref(null)

const { requestForm } = useFormComputed()

const formValue = computed({
  get: () => props.value,
  // Merge with current props.value before emitting so that a partial SC-field-only
  // updatedResource from FormConsumer's handleFormLoad() never wipes the REQUEST
  // system/custom fields that conversion.vue pre-filled via overwriteExistingData.
  set: (value) => emit('update:value', { ...(props.value || {}), ...value }),
})

// Link Asset / Link CI buttons are gated on the TARGET service request's config,
// mirroring the direct create form (request-service.vue).
const {
  selectedAssets,
  selectedCi,
  showAssetLinkButton,
  showCiLinkButton,
  assetLinkIds,
  ciLinkIds,
} = useLinkAssetCi(() => props.serviceCatalogId)

// Honor form-rule hide / disable on the Link Asset / Link CI fields, read from the
// new-service FormConsumer's live fieldRulesState — the same source as the mandatory check.
const linkAssetRules = computed(() => (formRef.value?.fieldRulesState || {}).linkAssetIds || {})
const linkCiRules = computed(() => (formRef.value?.fieldRulesState || {}).linkCiIds || {})

// Keep the conversion payload (requestRest) in sync with the current link
// selection. Re-runs when props.value is reset by conversion.vue (e.g. toggling
// "Overwrite existing data"), so the selected links are never silently dropped.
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

// eslint-disable-next-line
const stripRules = (fields) =>
  (fields || []).map((f) => {
    const cleaned = { ...f, rules: '', required: false }
    if (f.children) cleaned.children = stripRules(f.children)
    return cleaned
  })
const readOnlyServiceFields = computed(() => stripRules(originalFormFields.value))
const readOnlyIncidentFields = computed(() => stripRules(originalIncidentFields.value))

// Build original form value from resource data (service catalog + incident fields)
const originalFormValue = computed(() => {
  const result = {}
  const allFields = [
    ...flattenFields(originalFormFields.value),
    ...flattenFields(originalIncidentFields.value),
  ]
  allFields.forEach((f) => {
    const key = f.isSystemField ? f.paramName : f.id
    if (key && props.resource[key] !== undefined) {
      result[key] = props.resource[key]
    }
  })
  return result
})

// Common system fields to auto-transfer
const COMMON_FIELD_KEYS = [
  'subject',
  'description',
  'priority',
  'urgency',
  'impact',
  'statusId',
  'groupId',
  'technicianId',
  'requesterId',
  'departmentId',
  'locationId',
  'categoryId',
  'subcategoryId',
  'tags',
]

const prefillCommonFields = () => {
  const prefilled = {}
  // Always carry the original SR's requester onto the new service form. FormConsumer's
  // setReqeusterDetails picks this up, fetches the user, and emits requesterSelected —
  // which onRequesterSelected then routes through handleRequesterSelected to apply the
  // configured user → field mapping on the new service.
  if (props.resource.requesterId !== undefined && props.resource.requesterId !== null) {
    prefilled.requesterId = props.resource.requesterId
    const requesterName = (props.resource.requesterData || {}).name || props.resource.requester
    if (requesterName) prefilled.requester = requesterName
  }
  if (props.overwriteExistingData) {
    COMMON_FIELD_KEYS.forEach((key) => {
      if (props.resource[key] !== undefined && props.resource[key] !== null) {
        prefilled[key] = props.resource[key]
      }
    })
  }
  if (Object.keys(prefilled).length) {
    formValue.value = { ...formValue.value, ...prefilled }
  }
}

const onRequesterSelected = (data) => {
  if (fieldMappingApplied.value) return
  if (!data || !data.id) return
  fieldMappingApplied.value = true
  formRef.value?.handleRequesterSelected?.(data)
}

const onIncidentRequesterSelected = (data) => {
  if (incidentFieldMappingApplied.value) return
  if (!data || !data.id) return
  incidentFieldMappingApplied.value = true
  incidentFormRef.value?.handleRequesterSelected?.(data)
}

const loadOriginalForm = async () => {
  if (props.currentServiceCatalogId) {
    const data = await getFormApi(
      constants.SERVICE_CATALOG,
      props.currentServiceCatalogId,
      undefined,
      false
    )
    originalFormFields.value = data.fields
  }
}

const loadNewServiceForm = async () => {
  if (props.serviceCatalogId) {
    const data = await getFormApi(
      constants.SERVICE_CATALOG,
      props.serviceCatalogId,
      undefined,
      false
    )
    newServiceFormFields.value = data.fields
    const mapping = await getFieldMappingApi(constants.SERVICE_CATALOG, {
      destinationFormId: data.id,
    })
    serviceCatalogFieldMapping.value = mapping || {}
    prefillCommonFields()
  } else {
    newServiceFormFields.value = []
    serviceCatalogFieldMapping.value = {}
  }
}

// Load incident/request form fields (same filtering as conversion-overwrite-form)
const loadIncidentFields = () => {
  const fields = ((requestForm.value || {}).fields || []).filter(
    (s) => ['status', 'requester', 'requesterId', 'transition_model'].indexOf(s.inputType) === -1
  )
  originalIncidentFields.value = fields
  newIncidentFields.value = fields
}

watch(
  () => requestForm.value,
  (newValue) => {
    if (newValue && newValue.fields) {
      loadIncidentFields()
    }
  },
  { immediate: true, deep: true }
)

watch(
  () => props.serviceCatalogId,
  () => {
    fieldMappingApplied.value = false
    incidentFieldMappingApplied.value = false
    loadNewServiceForm()
  },
  { immediate: true }
)
watch(() => props.currentServiceCatalogId, loadOriginalForm, { immediate: true })
watch(
  () => props.overwriteExistingData,
  () => {
    incidentFieldMappingApplied.value = false
    prefillCommonFields()
    const resetScroll = (ref) => ref?.value?.$el?.scrollTo?.(0, 0)
    resetScroll(leftScrollRef)
    resetScroll(rightScrollRef)
  }
)

// Validate mandatory Link Asset / Link CI before the conversion is saved.
// Mandatory is the live form-rule outcome computed by the new-service FormConsumer
// (wrapped in FormRulesProvider, apply-form-rules on) — read it straight off the
// exposed fieldRulesState so behavior matches the direct create flows exactly.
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

defineExpose({ validateLinkAssetCi })

const copiedEl = ref(null)
const onCopyClick = (e) => {
  const item = e.target.closest('.ant-form-item')
  if (!item) return
  const el = item.querySelector('.ant-form-item-control-input-content')
  const text = (el?.innerText || el?.textContent || '').trim()
  if (!text) return
  navigator.clipboard.writeText(text)
  if (copiedEl.value) copiedEl.value.classList.remove('is-copied')
  item.classList.add('is-copied')
  copiedEl.value = item
  setTimeout(() => item.classList.remove('is-copied'), 1500)
}
</script>

<style lang="less">
.copyable-form .ant-form-item {
  cursor: pointer;
}
.copyable-form .ant-form-item-label::after {
  content: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2'%3E%3Crect x='9' y='9' width='13' height='13' rx='2'/%3E%3Cpath d='M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'/%3E%3C/svg%3E");
  opacity: 0;
  transition: opacity 0.15s;
  margin-left: 4px;
  margin-top: 4px;
  display: inline-block;
  vertical-align: text-bottom;
}
.copyable-form .ant-form-item:hover .ant-form-item-label::after {
  opacity: 0.6;
}
.copyable-form .ant-form-item.is-copied .ant-form-item-label::after {
  content: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2352c41a' stroke-width='3'%3E%3Cpolyline points='20 6 9 17 4 12'/%3E%3C/svg%3E");
  opacity: 1;
}
</style>

<template>
  <div>
    <FlotoDrawerForm
      :open="show"
      ref="drawerRef"
      :width="isChangeService ? '80%' : '60%'"
      @cancel="cancelAction"
      @submit="handleSubmit"
      @show="onDrawerShow"
    >
      <template #header>
        <template v-if="isChangeService">
          {{ tc('change_service') }}
        </template>
        <template v-else>
          {{
            conversionType === 'inc_to_sr'
              ? tc('convert_to_service_request')
              : tc('convert_to_incident')
          }}
        </template>
      </template>

      <ConversionConfig
        :value="formData"
        :conversion-type="conversionType"
        :current-service-catalog-id="isChangeService ? resource.serviceCatalogId : undefined"
        @update:value="handleConfigUpdate"
      />
      <ChangeServiceSplitView
        v-if="conversionType === 'sr_to_sr' && formData.serviceCatalogId"
        ref="splitViewRef"
        v-model:value="formData.requestRest"
        :resource="resource"
        :service-catalog-id="formData.serviceCatalogId"
        :current-service-catalog-id="resource.serviceCatalogId"
        :overwrite-existing-data="formData.overwriteExistingData"
        :original-service-name="formData.originalServiceCatalogName || ''"
        :new-service-name="formData.serviceCatalogName || ''"
        class="mt-2"
      />
      <ConversionOverwriteForm
        v-else-if="
          formData.overwriteExistingData ||
          conversionType === 'inc_to_sr' ||
          conversionType === 'sr_to_inc'
        "
        ref="overwriteFormRef"
        :value="formData.requestRest"
        :conversion-type="conversionType"
        :resource="resource"
        :service-catalog-id="formData.serviceCatalogId"
        :overwrite-existing-data="formData.overwriteExistingData"
        @update:value="handleOverwriteFormUpdate"
      />

      <template #actions="{ submit, hide }">
        <MButton id="save-btn" :loading="processing" @click="submit">
          {{ isChangeService ? t('save') : t('convert') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>

    <ConfirmSubmitModal
      v-if="showConfirmModal"
      :module-name="constants.REQUEST"
      @confirm="update"
      @hide="showConfirmModal = false"
    >
      <template #icon>
        <MIcon name="exclamation-triangle" />
      </template>
      <template #message>
        <template v-if="isChangeService">
          {{ t('change_service_warning') }}
        </template>
        <template v-else>
          {{
            conversionType === 'inc_to_sr'
              ? t('converting_warning_incident_to_service_request')
              : t('converting_warning_service_request_to_incident')
          }}
        </template>
      </template>
    </ConfirmSubmitModal>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import Pick from 'lodash/pick'
import { useI18n } from '@/composables/useI18n'
import { useFormComputed } from '@/state/form'
import { conversionApi } from '../../../ticket-api.js'
import { flattenFields, getFieldIds } from '@/data/form'
import constants from '@/constants'
import ConfirmSubmitModal from '@/modules/user-survey-response/views/confirm-submit-modal.vue'
import ConversionConfig from './conversion-config.vue'
import ConversionOverwriteForm from './conversion-overwrite-form.vue'
import ChangeServiceSplitView from './change-service-split-view.vue'

defineOptions({ name: 'ConversionDrawer' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  show: { type: Boolean, required: true },
  isChangeService: { type: Boolean, default: false },
})

const emit = defineEmits(['update:show', 'refresh'])

const formData = ref({})
const showConfirmModal = ref(false)
const processing = ref(false)
const drawerRef = ref(null)
const splitViewRef = ref(null)
const overwriteFormRef = ref(null)

const { requestForm } = useFormComputed()
const { t, tc } = useI18n()

const incidentFlattenFields = computed(() => {
  return flattenFields(
    ((requestForm.value || {}).fields || []).filter((s) => s.inputType !== 'status')
  )
})

const defaultData = computed(() => {
  const resourceData = Pick(
    {
      ...props.resource,
      requester: (props.resource.requesterData || {}).name || props.resource.requester,
    },
    [
      ...(getFieldIds(incidentFlattenFields.value) || []),
      'id',
      'name',
      'requester',
      'requesterId',
      'serviceCatalogId',
    ]
  )
  return {
    requestRest: {
      ...resourceData,
    },
  }
})

const conversionType = computed(() => {
  if (props.isChangeService) {
    return 'sr_to_sr'
  }
  return props.resource.serviceCatalogId ? 'sr_to_inc' : 'inc_to_sr'
})

const handleConfigUpdate = (newValue) => {
  const overwriteChanged = newValue.overwriteExistingData !== formData.value.overwriteExistingData
  if (!overwriteChanged) {
    formData.value = newValue
    return
  }
  // Set requestRest in the same assignment as overwriteExistingData to avoid a
  // stale-mount race with the keyed FormConsumer below (Bug 46195).
  formData.value = {
    ...newValue,
    requestRest: newValue.overwriteExistingData
      ? defaultData.value.requestRest
      : overwriteFormRef.value?.buildTemplateDefaults?.() || {},
  }
}

const handleOverwriteFormUpdate = (newValue) => {
  // Merge, don't replace — the child re-emits partial updates as its form-rules
  // load cycle progresses, and a full replace would drop already-set fields (Bug 46195).
  formData.value.requestRest = { ...formData.value.requestRest, ...newValue }
}

const onDrawerShow = () => {
  formData.value = { ...CloneDeep(defaultData.value), requestRest: {} }
}

const cancelAction = () => {
  emit('update:show', false)
  showConfirmModal.value = false
}

const handleSubmit = () => {
  // Block the conversion when the target service marks Link Asset / Link CI mandatory
  // (live form-rule outcome read from the active conversion form), mirroring the
  // direct create flows. Only one of the two child forms is rendered at a time.
  const activeForm = splitViewRef.value || overwriteFormRef.value
  if (activeForm?.validateLinkAssetCi && !activeForm.validateLinkAssetCi()) {
    return
  }
  showConfirmModal.value = true
}

const update = () => {
  processing.value = true

  let source, target
  if (conversionType.value === 'sr_to_sr') {
    source = 'service_request'
    target = 'service_request'
  } else if (conversionType.value === 'inc_to_sr') {
    source = 'incident'
    target = 'service_request'
  } else {
    source = 'service_request'
    target = 'incident'
  }

  return conversionApi(
    constants.REQUEST,
    props.resource.id,
    {
      ...formData.value,
      conversionType: conversionType.value,
    },
    source,
    target
  )
    .then(() => {
      emit('update:show', false)
      showConfirmModal.value = false
      emit('refresh')
    })
    .finally(() => {
      processing.value = false
    })
}
</script>

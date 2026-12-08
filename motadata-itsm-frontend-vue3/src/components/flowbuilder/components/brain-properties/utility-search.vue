<template>
  <UtilityPropertyForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :chat-flow-data="chatFlowData"
    v-bind="attrs"
    @submit="handleSubmit"
    @cancel="emit('cancel')"
  >
    <template v-slot="{ availableKeywords }">
      <MCol :size="6">
        <MRow :gutter="0">
          <MCol class="mx-2">
            <FlotoFormItem :model-value="modelValue.model" :label="tc('module')" rules="required">
              <FlotoDropdownPicker
                v-model="modelValue.model"
                :options="moduleNameSearchOptionsList"
                as-input
                search
                :disabled="disabledModel"
                @change="handleModuleChange"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </MCol>
      <MCol v-if="modelValue.model === Constants.SERVICE_CATALOG" :size="6">
        <MRow :gutter="0">
          <MCol class="mx-2">
            <FlotoFormItem
              id="serviceCatalogId-input"
              :model-value="modelValue.serviceCatalogId"
              :label="tc('service_catalog')"
              rules="required"
            >
              <ServiceCatalogPicker
                v-model="modelValue.serviceCatalogId"
                as-input
                :disabled="disabledModel"
                status="published"
                :label="tc('service_catalog')"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </MCol>
      <template v-if="modelValue.model">
        <MCol :size="12">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem :label="tc('condition')">
                <QualificationList
                  v-model="modelValue.qualifications"
                  :operators="modelValue.qualifications?.operators"
                  :module-name="modelValue.model"
                  :parent-id="modelValue.serviceCatalogId"
                  :qualification-options="qualificationOptions"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol :size="12">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="mappingField-input"
                :label="t('mapping_field')"
                :placeholder="t('mapping_field')"
              >
                <UtilityActionMapping
                  v-model="mappingField"
                  :mapping-key-options="keyOptions"
                  :mapping-value-options="valueOptions"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol :size="12">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="outputField-input"
                :model-value="modelValue.outputField"
                rules="required"
                :label="t('output_field')"
                :placeholder="t('output_field')"
              >
                <UtilityActionMapping
                  v-model="modelValue.outputField"
                  :tack-value="false"
                  :mapping-key-options="mappingKeyOptions"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol :size="12">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <PlaceholderInput
                id="data-message-input"
                v-model="modelValue.noDataMessage"
                :label="tc('no_data_msg')"
                :available-keywords="availableKeywords"
                :rules="{ required: true, description: true }"
              />
            </MCol>
          </MRow>
        </MCol>
      </template>
    </template>
  </UtilityPropertyForm>
</template>

<script setup>
import { ref, computed, watch, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import {
  getUtilityActionSupportedActionDataApi,
  getSupportedSearchQualApi,
  getUtilityActionSupportedValueDataApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'
import QualificationList from '@/components/qualification/qualification-list.vue'
import ServiceCatalogPicker from '@/components/data-picker/service-catalog-picker.vue'
import UtilityPropertyForm from './forms/utility-properties-form.vue'
import UtilityActionMapping from './utility-action-mapping.vue'
import PlaceholderInput from './placehoder-input.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../mixins/base-brain-properties.js'
import { moduleNameSearchOptions } from '../../helpers/option-map'

defineOptions({ name: 'UtilitySearchBrainProperties' })

const attrs = useAttrs()
const { t, tc } = useI18n()

const props = defineProps({
  ...baseBrainProps,
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])
const { handleSubmit } = useBaseBrainProperties(emit)

const moduleNameSearchOptionsList = moduleNameSearchOptions()
const qualificationOptions = ref([])
const mappingKeyOptions = ref([])
const mappingValueOptions = ref([])

const mappingField = computed({
  get() {
    return props.modelValue.mappingField || []
  },
  set(mapping) {
    emit('update:modelValue', {
      ...props.modelValue,
      mappingField: mapping || [],
    })
  },
})

const disabledModel = computed(() => typeof props.modelValue.id !== 'string')

const keyOptions = computed(() => {
  const mappingFieldKey = (props.modelValue.mappingField || []).map((f) => f.objKey)
  return mappingKeyOptions.value.map((opt) => ({
    ...opt,
    disabled: mappingFieldKey.indexOf(opt.key) >= 0,
  }))
})

const valueOptions = computed(() => {
  const mappingFieldValue = (props.modelValue.mappingField || []).map((f) => f.objValue)
  return mappingValueOptions.value.map((opt) => ({
    ...opt,
    disabled: mappingFieldValue.indexOf(opt.key) >= 0,
  }))
})

function handleModuleChange(moduleName) {
  getSupportedDecisionQual(moduleName)
}

function getSupportedDecisionQual(moduleName) {
  if (props.modelValue.model) {
    const params =
      props.modelValue.model === Constants.SERVICE_CATALOG && props.modelValue.serviceCatalogId
        ? { serviceCatalogId: props.modelValue.serviceCatalogId }
        : {}
    getSupportedSearchQualApi(moduleName, params).then((data) => {
      qualificationOptions.value = data.qualifications
    })
  }
}

function getSupportedData() {
  if (props.modelValue.model) {
    const params =
      props.modelValue.model === Constants.SERVICE_CATALOG && props.modelValue.serviceCatalogId
        ? { serviceCatalogId: props.modelValue.serviceCatalogId }
        : {}
    getUtilityActionSupportedActionDataApi(props.modelValue.model, params).then((data) => {
      mappingKeyOptions.value = Object.keys(data.mappingField).map((key) => ({
        key,
        text: data.mappingField[key],
      }))
    })
    getSupportedDecisionQual(props.modelValue.model)
  }
}

function getSupportedValue() {
  const id = +props.chatFlowData?.id
  if (!id) return
  getUtilityActionSupportedValueDataApi(id).then((data) => {
    mappingValueOptions.value = data
  })
}

watch(() => props.modelValue.model, getSupportedData, { immediate: true })
watch(() => props.modelValue.serviceCatalogId, getSupportedData, {
  immediate: true,
})
watch(() => props.chatFlowData?.id, getSupportedValue, { immediate: true })

watch(mappingValueOptions, (newValue) => {
  if (typeof props.modelValue.id !== 'string') {
    const keys = newValue.map((i) => i.key)
    mappingField.value = mappingField.value.map((m) => ({
      ...m,
      objValue: keys.indexOf(m.objValue) >= 0 ? m.objValue : null,
    }))
  }
})
</script>

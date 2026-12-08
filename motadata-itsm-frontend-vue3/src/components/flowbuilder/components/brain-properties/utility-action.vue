<template>
  <UtilityPropertyForm
    :model-value="modelValue"
    :in-progress="inProgress"
    v-bind="attrs"
    :chat-flow-data="chatFlowData"
    @submit="handleSubmit"
    @cancel="emit('cancel')"
  >
    <MCol :size="6">
      <MRow :gutter="0">
        <MCol class="mx-2">
          <FlotoFormItem
            id="model-picker"
            :model-value="modelValue.model"
            :label="tc('module')"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="modelValue.model"
              as-input
              :disabled="disabledModel"
              :options="moduleNameOptionsList"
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
    <MCol v-if="modelValue.model" :size="6">
      <MRow :gutter="0">
        <MCol class="mx-2">
          <FlotoFormItem
            id="actionType-input"
            :model-value="modelValue.actionType"
            :label="tc('action_type')"
            :placeholder="tc('action_type')"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="modelValue.actionType"
              as-input
              :options="actionTypeOptions"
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
            :label="tc('mapping_field')"
            :placeholder="tc('mapping_field')"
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
            :label="tc('output_field')"
            :placeholder="tc('output_field')"
          >
            <UtilityActionMapping
              v-model="modelValue.outputField"
              :tack-value="false"
              :mapping-key-options="mappingKeyOptions"
              :mapping-value-options="mappingValueOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </UtilityPropertyForm>
</template>

<script setup>
import { ref, computed, watch, useAttrs } from 'vue'
import {
  getUtilityActionSupportedActionDataApi,
  getUtilityActionSupportedValueDataApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'
import ServiceCatalogPicker from '@/components/data-picker/service-catalog-picker.vue'
import UtilityPropertyForm from './forms/utility-properties-form.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../mixins/base-brain-properties.js'
import { moduleNameOptions } from '../../helpers/option-map'
import UtilityActionMapping from './utility-action-mapping.vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'

defineOptions({ name: 'UtilityActionBrainProperties' })

const attrs = useAttrs()
const { tc } = useI18n()

const props = defineProps({
  ...baseBrainProps,
  chatFlowData: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { handleSubmit } = useBaseBrainProperties(emit)

const moduleNameOptionsList = moduleNameOptions()
const actionTypeOptions = ref([])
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

const disabledModel = computed(() => {
  return typeof props.modelValue.id !== 'string'
})

const keyOptions = computed(() => {
  const mappingFieldKey = (props.modelValue.mappingField || []).map((field) => {
    return field.objKey
  })
  const options = mappingKeyOptions.value.map((option) => {
    return {
      ...option,
      disabled: mappingFieldKey.indexOf(option.key) >= 0,
    }
  })
  return options
})

const valueOptions = computed(() => {
  const mappingFieldValue = (props.modelValue.mappingField || []).map((field) => {
    return field.objValue
  })
  const options = mappingValueOptions.value.map((option) => {
    return {
      ...option,
      disabled: mappingFieldValue.indexOf(option.key) >= 0,
    }
  })
  return options
})

watch(
  () => props.modelValue.model,
  () => {
    getSupportedAction()
  },
  { immediate: true }
)

watch(
  () => props.modelValue.serviceCatalogId,
  () => {
    getSupportedAction()
  },
  { immediate: true }
)

watch(
  () => props.chatFlowData.id,
  () => {
    getSupportedValue()
  },
  { immediate: true }
)

watch(mappingValueOptions, (newValue) => {
  if (typeof props.modelValue.id !== 'string') {
    const keys = newValue.map((i) => i.key)
    mappingField.value = mappingField.value.map((m) => {
      return {
        ...m,
        objValue: keys.indexOf(m.objValue) >= 0 ? m.objValue : null,
      }
    })
  }
})

function getSupportedAction() {
  if (props.modelValue.model) {
    const params =
      props.modelValue.model === Constants.SERVICE_CATALOG && props.modelValue.serviceCatalogId
        ? { serviceCatalogId: props.modelValue.serviceCatalogId }
        : {}
    getUtilityActionSupportedActionDataApi(props.modelValue.model, params).then((data) => {
      actionTypeOptions.value = data.actionTypes.map((a) => ({
        key: a,
        text: a,
      }))
      mappingKeyOptions.value = Object.keys(data.mappingField).map((key) => ({
        key,
        text: data.mappingField[key],
      }))
    })
  }
}

function getSupportedValue() {
  const id = +props.chatFlowData.id
  getUtilityActionSupportedValueDataApi(id).then((data) => {
    mappingValueOptions.value = data
  })
}
</script>

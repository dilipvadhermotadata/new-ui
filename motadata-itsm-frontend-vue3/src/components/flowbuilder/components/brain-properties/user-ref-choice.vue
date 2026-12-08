<template>
  <UserPropertiesForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :chat-flow-data="chatFlowData"
    v-bind="attrs"
    @submit="handleSubmit"
    @cancel="emit('cancel')"
  >
    <MCol :size="6">
      <MRow :gutter="0">
        <MCol class="mx-2">
          <FlotoFormItem
            id="refChoiceType-input"
            :model-value="modelValue.refChoiceType"
            rules="required"
            :label="tc('reference_choice_type')"
            :placeholder="tc('reference_choice_type')"
          >
            <FlotoDropdownPicker
              v-model="modelValue.refChoiceType"
              searchable
              as-input
              :options="refChoiceTypeOptionsList"
              @change="handleChangeRefChoice"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
    <template v-if="modelValue.refChoiceType === 'customfield'">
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
              rules="required|nonzero"
            >
              <ServiceCatalogPicker
                v-model="modelValue.serviceCatalogId"
                as-input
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
              id="customfield-picker"
              :model-value="modelValue.customFieldId"
              :label="tc('custom_field')"
              rules="required"
            >
              <FlotoDropdownPicker
                v-model="modelValue.customFieldId"
                as-input
                :options="customFieldOptions"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </MCol>
    </template>
    <MCol :size="12">
      <MRow :gutter="0">
        <MCol class="mx-2">
          <FlotoFormItem class="switch-form-item" :label="tc('show_in_context')">
            <MSwitch
              id="show_in_context"
              :checked="modelValue.showInContext"
              size="small"
              @change="(val) => (modelValue.showInContext = val)"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </UserPropertiesForm>
</template>

<script setup>
import { ref, computed, watch, useAttrs } from 'vue'
import ServiceCatalogPicker from '@/components/data-picker/service-catalog-picker.vue'
import { getSupportedCustomFieldsApi } from '@/modules/it-infrastructure/api/ai-bot-api'
import UserPropertiesForm from './forms/user-properties-form.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../mixins/base-brain-properties.js'
import { refChoiceTypeOptions, moduleNameOptions } from '../../helpers/option-map'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'

defineOptions({ name: 'UserRefChoiceBrainProperties' })

const attrs = useAttrs()
const { tc } = useI18n()

const props = defineProps({
  ...baseBrainProps,
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { handleSubmit } = useBaseBrainProperties(emit)

const { enableMsp } = useMspConfigComputed()

const moduleNameOptionsList = moduleNameOptions()
const customFieldOptions = ref([])

const refChoiceTypeOptionsList = computed(() => {
  return refChoiceTypeOptions(enableMsp.value)
})

watch(
  () => props.modelValue.model,
  () => {
    getSupportedCustomFields()
  },
  { immediate: true }
)

watch(
  () => props.modelValue.serviceCatalogId,
  () => {
    getSupportedCustomFields()
  },
  { immediate: true }
)

function getSupportedCustomFields() {
  if (!props.modelValue.model) {
    return
  }
  const params = props.modelValue.serviceCatalogId
    ? { serviceCatalogId: props.modelValue.serviceCatalogId }
    : {}
  getSupportedCustomFieldsApi(props.modelValue.model, params).then((data) => {
    customFieldOptions.value = data
  })
}

function handleChangeRefChoice() {
  emit('update:modelValue', {
    ...props.modelValue,
    model: undefined,
    customFieldId: undefined,
    serviceCatalogId: undefined,
  })
}
</script>

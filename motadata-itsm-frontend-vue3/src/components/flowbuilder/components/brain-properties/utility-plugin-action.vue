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
            <FlotoFormItem
              id="plugin-picker"
              :model-value="modelValue.pluginIdentifier"
              :label="tc('plugin')"
              rules="required|nonzero"
            >
              <ReportPluginPicker
                v-model="modelValue.pluginIdentifier"
                as-input
                :fetch-fn="fetchPlugins"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </MCol>
      <template v-if="modelValue.pluginIdentifier">
        <MCol :size="12">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="mappingField-input"
                :label="t('mapping_field')"
                :placeholder="t('mapping_field')"
              >
                <UtilityActionMapping
                  v-model="modelValue.mappingField"
                  :mapping-key-options="mappingKeyOptions"
                  :mapping-value-options="mappingValueOptions"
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
                :label="t('output_field')"
                :placeholder="t('output_field')"
              >
                <UtilityActionMapping
                  v-model="modelValue.outputField"
                  plugin-output-action
                  :mapping-key-options="mappingKeyOptions"
                  :mapping-value-options="mappingOutPutValueOptions"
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
import { ref, watch, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getUtilityPluginActionSupportedDataApi,
  getUtilityActionSupportedValueDataApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'
import ReportPluginPicker from '@/components/data-picker/report-plugin-picker.vue'
import { getChatPluginListApi } from '@/modules/integration/chat-plugin-api'
import UtilityPropertyForm from './forms/utility-properties-form.vue'
import UtilityActionMapping from './utility-action-mapping.vue'
import PlaceholderInput from './placehoder-input.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../mixins/base-brain-properties.js'

defineOptions({ name: 'UtilityPluginActionBrainProperties' })

const attrs = useAttrs()
const { t, tc } = useI18n()

const props = defineProps({
  ...baseBrainProps,
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])
const { handleSubmit } = useBaseBrainProperties(emit)

const mappingKeyOptions = ref([])
const mappingValueOptions = ref([])
const mappingOutPutValueOptions = ref([])

function fetchPlugins() {
  return getChatPluginListApi()
}

function getSupportedAction() {
  if (props.modelValue.pluginIdentifier) {
    getUtilityPluginActionSupportedDataApi(props.modelValue.pluginIdentifier).then((data) => {
      mappingKeyOptions.value = Object.keys(data.mappingField).map((key) => ({
        key,
        text: data.mappingField[key],
      }))
      mappingOutPutValueOptions.value = Object.keys(data.outputMappingField).map((key) => ({
        key,
        text: data.outputMappingField[key],
      }))
    })
  }
}

function getSupportedValue() {
  const id = +props.chatFlowData?.id
  if (!id) return
  getUtilityActionSupportedValueDataApi(id).then((data) => {
    mappingValueOptions.value = data
  })
}

watch(() => props.modelValue.pluginIdentifier, getSupportedAction, { immediate: true })
watch(() => props.chatFlowData?.id, getSupportedValue, { immediate: true })
</script>

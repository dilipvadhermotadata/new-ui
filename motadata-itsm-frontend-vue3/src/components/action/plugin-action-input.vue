<template>
  <div class="flex flex-col">
    <FlotoFormItem
      id="plugin-picker"
      v-model="pluginIdentifier"
      :label="tc('plugin')"
      rules="required|nonzero"
      :vid="`${guid}-plugin`"
    >
      <PluginPicker v-model="pluginIdentifier" as-input />
    </FlotoFormItem>
    <InputMapping
      v-if="pluginIdentifier"
      v-model="inputMapping"
      :module-name="moduleName"
      :sub-module-name="subModuleName"
      :input-mapping-options="inputMappingOptions"
      :available-keywords="availableKeywords"
      :allowed-keyword="allowedKeyword"
    />
    <OutputMapping
      v-if="pluginIdentifier"
      v-model="outputMapping"
      :module-name="moduleName"
      :sub-module-name="subModuleName"
      :output-mapping-options="outputMappingOptions"
      :output-mapping-value-options="outputMappingValueOptions"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'
import { getPluginConfigurationApi } from '@/modules/plugin-server/plugin-server-api'
import PluginPicker from '@/modules/plugin-server/components/plugin-picker.vue'
import InputMapping from './plugin-mapping/input-mapping.vue'
import OutputMapping from './plugin-mapping/output-mapping.vue'

defineOptions({ name: 'PluginActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  actionOptions: { type: Array, required: true },
  availableKeywords: { type: Object, default: undefined },
  allowedKeyword: { type: Boolean, required: false },
  outputMappingKeyOptions: {
    type: Array,
    default: undefined,
  },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const guid = generateId()
const pluginConfig = ref({})

const pluginIdentifier = computed({
  get() {
    return (props.modelValue || {}).pluginIdentifier
  },
  set(pluginIdentifier) {
    emit('update:modelValue', { ...(props.modelValue || {}), pluginIdentifier })
  },
})

const inputMapping = computed({
  get() {
    return (props.modelValue || {}).inputMapping || []
  },
  set(inputMapping) {
    emit('update:modelValue', { ...(props.modelValue || {}), inputMapping })
  },
})

const outputMapping = computed({
  get() {
    return (props.modelValue || {}).outputMapping || []
  },
  set(outputMapping) {
    emit('update:modelValue', { ...(props.modelValue || {}), outputMapping })
  },
})

const inputMappingOptions = computed(() => {
  return (pluginConfig.value.inputMappings || []).map((i) => ({
    text: i,
    key: i,
  }))
})

const outputMappingOptions = computed(() => {
  if (props.outputMappingKeyOptions) {
    return props.outputMappingKeyOptions
  }
  return (props.actionOptions || [])
    .filter((o) => o.type === 'setValue' && o.isCustomField)
    .map((i) => ({
      text: i.label,
      key: i.value,
    }))
})

const outputMappingValueOptions = computed(() => {
  return (pluginConfig.value.outputMappings || []).map((i) => ({
    text: i,
    key: i,
  }))
})

watch(
  pluginIdentifier,
  (newValue) => {
    if (newValue) {
      getPluginConfigurationApi(newValue).then((data) => {
        pluginConfig.value = data
      })
    }
  },
  { immediate: true }
)
</script>

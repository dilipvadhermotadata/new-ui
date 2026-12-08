<template>
  <div class="flex flex-col">
    <FlotoFormItem
      id="plugin-picker"
      :label="tc('plugin')"
      rules="required|nonzero"
      :vid="`${guid}-plugin`"
      :model-value="pluginIdentifier"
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
    <!-- <OutputMapping
      v-if="pluginIdentifier"
      v-model="outputMapping"
      :module-name="moduleName"
      :sub-module-name="subModuleName"
      :output-mapping-options="outputMappingOptions"
      :output-mapping-value-options="outputMappingValueOptions"
    /> -->
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useModelField } from '../../../composables/useModelField'
import { useSupportedData } from '../../../composables/useSupportedData'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import { getPluginConfigurationApi } from '@modules/plugin-server/plugin-server-api'
import PluginPicker from '@modules/plugin-server/components/plugin-picker.vue'
import InputMapping from './plugin-mapping/input-mapping.vue'

defineOptions({ name: 'PluginActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  actionOptions: { type: Array, required: true },
  availableKeywords: { type: Object, default: undefined },
  allowedKeyword: { type: Boolean, required: false },
  outputMappingKeyOptions: { type: Array, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'output-change'])

const { tc } = useI18n()

const guid = generateId()

const pluginIdentifier = useModelField(props, emit, 'pluginIdentifier')

const { data: pluginConfig } = useSupportedData(pluginIdentifier, getPluginConfigurationApi, {
  initial: () => ({}),
})

const inputMapping = computed({
  get() {
    return (props.modelValue || {}).inputMapping || []
  },
  set(inputMapping) {
    emit('update:modelValue', { ...(props.modelValue || {}), inputMapping })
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

// Republish this node's output shape whenever the plugin's config resolves.
watch(pluginConfig, (config) => {
  emit('output-change', {
    model: 'plugin',
    type: 'json',
    fields: (config.outputMappings || []).map((i) => ({
      columnName: i,
      dbKey: i,
      premitiveType: 'string',
    })),
  })
})
</script>

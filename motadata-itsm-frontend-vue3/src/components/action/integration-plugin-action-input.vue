<template>
  <div class="flex flex-col">
    <FlotoFormItem
      id="app-picker"
      v-model="appId"
      :label="tc('application')"
      rules="required|nonzero"
      :vid="`${guid}-application`"
    >
      <FlotoDropdownPicker v-model="appId" searchable as-input :options="applicationOptions" />
    </FlotoFormItem>
    <template v-if="appId">
      <FlotoFormItem
        id="app-instance-picker"
        v-model="appInstanceId"
        :label="tc('app_instance')"
        rules="required|nonzero"
        :vid="`${guid}-app-instance`"
      >
        <FlotoDropdownPicker
          v-model="appInstanceId"
          searchable
          as-input
          :options="appInstanceOptions"
        />
      </FlotoFormItem>
      <InputMapping
        v-model="inputMapping"
        :module-name="moduleName"
        :sub-module-name="subModuleName"
        :input-mapping-options="inputMappingOptions"
        :available-keywords="availableKeywords"
        :allowed-keyword="allowedKeyword"
      />
      <OutputMapping
        v-model="outputMapping"
        :module-name="moduleName"
        :sub-module-name="subModuleName"
        :output-mapping-options="outputMappingOptions"
        :output-mapping-value-options="outputMappingValueOptions"
      />
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeMount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'
import InputMapping from './integration-plugin-mapping/input-mapping.vue'
import OutputMapping from './integration-plugin-mapping/output-mapping.vue'
import { getAppConfigurationSearchByQualApi } from '@/modules/integration/app-configuration-api'
import { getAppInstancesApi } from '@/modules/integration/app-instance-api'

defineOptions({ name: 'IntegrationPluginActionInput' })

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

const { tc } = useI18n()

const guid = generateId()
const pluginConfig = ref({})
const applicationOptions = ref([])
const appInstanceOptions = ref([])

const appId = computed({
  get() {
    return (props.modelValue || {}).appId
  },
  set(appId) {
    emit('update:modelValue', { ...(props.modelValue || {}), appId })
  },
})

const appInstanceId = computed({
  get() {
    return (props.modelValue || {}).appInstanceId
  },
  set(appInstanceId) {
    emit('update:modelValue', { ...(props.modelValue || {}), appInstanceId })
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
  return (pluginConfig.value.mappingProperties || [])
    .filter((i) => i.fieldType === 'input_mapping')
    .map((o) => ({ ...o, key: o.name, text: o.displayName }))
})

const outputMappingOptions = computed(() => {
  return (props.actionOptions || [])
    .filter((o) => o.type === 'setValue' && o.isCustomField)
    .map((i) => ({
      text: i.label,
      key: i.value,
    }))
})

const outputMappingValueOptions = computed(() => {
  return (pluginConfig.value.mappingProperties || [])
    .filter((i) => i.fieldType === 'output_mapping')
    .map((o) => ({ ...o, key: o.name, text: o.displayName }))
})

watch(
  appId,
  (newValue) => {
    if (newValue) {
      getAppInstances(newValue)
      pluginConfig.value = applicationOptions.value.find((o) => o.id === newValue) || {}
    }
  },
  { immediate: true }
)

watch(applicationOptions, () => {
  pluginConfig.value = applicationOptions.value.find((o) => o.id === appId.value) || {}
})

onBeforeMount(() => {
  getApplications()
})

function getApplications() {
  return getAppConfigurationSearchByQualApi().then(({ items }) => {
    applicationOptions.value = items.map((i) => ({
      ...i,
      text: i.name,
      key: i.id,
    }))
  })
}

function getAppInstances(id) {
  return getAppInstancesApi({}, id).then(({ items }) => {
    appInstanceOptions.value = items.map((i) => ({
      ...i,
      text: i.name,
      key: i.id,
    }))
  })
}
</script>

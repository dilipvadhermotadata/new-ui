<template>
  <div class="flex flex-col">
    <FlotoFormItem
      id="app-picker"
      :label="tc('application')"
      rules="required|nonzero"
      :vid="`${guid}-application`"
      :model-value="appId"
    >
      <FlotoDropdownPicker v-model="appId" searchable as-input :options="applicationOptions" />
    </FlotoFormItem>
    <template v-if="appId">
      <FlotoFormItem
        id="app-instance-picker"
        :label="tc('app_instance')"
        rules="required|nonzero"
        :vid="`${guid}-app-instance`"
        :model-value="appInstanceId"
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
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import InputMapping from '@components/workflow/nodes/action/plugin-action/plugin-mapping/input-mapping.vue'
import { getAppConfigurationSearchByQualApi } from '@modules/integration/app-configuration-api'
import { getAppInstancesApi } from '@modules/integration/app-instance-api'

defineOptions({ name: 'IntegrationPluginActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  actionOptions: { type: Array, required: true },
  availableKeywords: { type: Object, default: undefined },
  allowedKeyword: { type: Boolean, required: false },
  outputMappingKeyOptions: { type: Array, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { tc } = useI18n()

const guid = generateId()
const pluginConfig = ref({})
const applicationOptions = ref([])
const appInstanceOptions = ref([])
const formData = reactive({
  appId: (props.modelValue || {}).appId || '',
  appInstanceId: (props.modelValue || {}).appInstanceId || '',
  inputMapping: (props.modelValue || {}).inputMapping || [],
  outputMapping: (props.modelValue || {}).outputMapping || [],
  ...(props.modelValue || {}),
})

const appId = computed({
  get() {
    return formData.appId
  },
  set(value) {
    formData.appId = value
    emitChange()
  },
})

const appInstanceId = computed({
  get() {
    return formData.appInstanceId
  },
  set(value) {
    formData.appInstanceId = value
    emitChange()
  },
})

const inputMapping = computed({
  get() {
    return formData.inputMapping
  },
  set(value) {
    formData.inputMapping = value
    emitChange()
  },
})

const outputMapping = computed({
  get() {
    return formData.outputMapping
  },
  set(value) {
    formData.outputMapping = value
    emitChange()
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
  () => props.modelValue,
  (newValue) => {
    formData.appId = (newValue || {}).appId || ''
    formData.appInstanceId = (newValue || {}).appInstanceId || ''
    formData.inputMapping = (newValue || {}).inputMapping || []
    formData.outputMapping = (newValue || {}).outputMapping || []
    Object.assign(formData, newValue || {})
  },
  { deep: true }
)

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

// created() logic
getApplications()

function emitChange() {
  emit('update:modelValue', { ...formData })
}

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

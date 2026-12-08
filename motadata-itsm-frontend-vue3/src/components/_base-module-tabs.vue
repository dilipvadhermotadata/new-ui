<template>
  <div
    :class="[usePadding ? 'px-4' : '', wrapperClass]"
    :style="noClick ? { pointerEvents: 'none' } : {}"
    @change="affixed = $event"
  >
    <MTab
      :value="modelValue"
      v-bind="$attrs"
      :class="{
        'affixed-tab': affixed,
        'flex-tab h-100': $attrs['position'] === 'left',
      }"
      @change="handleTabChange"
    >
      <MTabPane v-for="m in modules" :key="m.moduleName" :tab="m.text" />
    </MTab>
  </div>
</template>

<script setup>
import { ref, computed, watch, useAttrs } from 'vue'
import Constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'

defineOptions({
  name: 'FlotoModuleTabs',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: { type: [String, Number], required: true },
  availableModules: {
    type: Array,
    default: undefined,
  },
  excludedModules: {
    type: Array,
    default: () => [Constants.USER, Constants.USER_LEAVE, Constants.TASK],
  },
  additionalModules: { type: Array, default: undefined },
  noClick: { type: Boolean, default: false },
  showAssetUpdateModule: { type: Boolean, default: false },
  moduleConfigMap: {
    type: Object,
    default: () => ({}),
  },
  usePadding: { type: Boolean, default: false },
  wrapperClass: { type: [String, Array, Object], default: '' },
})

const emit = defineEmits(['update:modelValue', 'change'])

const { t, tc } = useI18n()
const { availableModules: availableModulesInLicense } = useLicenseComputed()

const affixed = ref(false)

// Build default modules list
const hasServiceCatalog = computed(
  () => (props.availableModules || []).indexOf(Constants.SERVICE_CATALOG) >= 0
)

const defaultModules = computed(() => {
  const requestModules = hasServiceCatalog.value
    ? [
        {
          moduleName: Constants.REQUEST,
          text: tc('incident'),
          isModuleAvailable: (allAvailableModule) =>
            allAvailableModule.indexOf(Constants.REQUEST) >= 0,
        },
        {
          moduleName: Constants.SERVICE_CATALOG,
          text: tc('service_request'),
          isModuleAvailable: (allAvailableModule) =>
            allAvailableModule.indexOf(Constants.SERVICE_CATALOG) >= 0,
        },
      ]
    : [
        {
          moduleName: Constants.REQUEST,
          text: tc('request'),
          isModuleAvailable: (allAvailableModule) =>
            allAvailableModule.indexOf(Constants.REQUEST) >= 0,
        },
      ]

  return [
    ...requestModules,
    {
      moduleName: Constants.PROBLEM,
      text: tc('problem'),
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.PROBLEM) >= 0,
    },
    {
      moduleName: Constants.CHANGE,
      text: tc('change'),
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.CHANGE) >= 0,
    },
    {
      moduleName: Constants.RELEASE,
      text: tc('release'),
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.RELEASE) >= 0,
    },
    {
      moduleName: Constants.ASSET,
      text: ((props.moduleConfigMap || {})[Constants.ASSET] || {}).displayName || tc('asset'),
      isModuleAvailable: (allAvailableModule) => {
        if (((props.moduleConfigMap || {})[Constants.ASSET] || {}).isModuleAvailable) {
          return ((props.moduleConfigMap || {})[Constants.ASSET] || {}).isModuleAvailable()
        }
        return allAvailableModule.indexOf(Constants.ASSET) >= 0
      },
    },
    ...(props.showAssetUpdateModule
      ? [
          {
            moduleName: Constants.ASSET_UPDATE,
            text: tc('asset_update'),
            isModuleAvailable: (allAvailableModule) =>
              allAvailableModule.indexOf(Constants.ASSET) >= 0,
          },
        ]
      : []),
    {
      moduleName: Constants.CMDB,
      text: ((props.moduleConfigMap || {})[Constants.CMDB] || {}).displayName || tc('cmdb'),
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.CMDB) >= 0,
    },
    {
      moduleName: Constants.ASSET_MOVEMENT,
      text: `${tc('asset_movement')}`,
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
    },
    {
      moduleName: Constants.ASSET_FIELD_TRANSITION_HISTORY,
      text: tc('asset_assignment'),
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.ASSET) >= 0,
    },
    {
      moduleName: Constants.CI_FIELD_TRANSITION_HISTORY,
      text: tc('ci_assignment'),
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.CMDB) >= 0,
    },
    {
      moduleName: Constants.KNOWLEDGE,
      text: tc('knowledge'),
    },
    {
      moduleName: Constants.CONTRACT,
      text: tc('contract'),
      isModuleAvailable: (allAvailableModule) =>
        allAvailableModule.indexOf(Constants.CONTRACT) >= 0,
    },
    {
      moduleName: Constants.PURCHASE,
      text: tc('purchase'),
      isModuleAvailable: (allAvailableModule) =>
        allAvailableModule.indexOf(Constants.PURCHASE) >= 0,
    },
    {
      moduleName: Constants.PROJECT,
      text: tc('project'),
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.PROJECT) >= 0,
    },
    { moduleName: Constants.USER, text: tc('user') },
    { moduleName: Constants.USER_LEAVE, text: tc('user_leave') },
    {
      moduleName: Constants.TASK,
      text: tc('task'),
      isModuleAvailable: (allAvailableModule) => allAvailableModule.indexOf(Constants.TASK) >= 0,
    },
    {
      moduleName: Constants.USER_SURVEY,
      text: tc('user_survey'),
    },
    {
      moduleName: Constants.AUTO_TICKET_CREATE,
      text: tc('incident_scheduler'),
    },
    {
      moduleName: Constants.AUTO_TASK_CREATE,
      text: tc('task_schedule'),
    },
    {
      moduleName: Constants.ADMIN,
      text: tc('admin'),
    },
  ]
})

const handleTabChange = (tab) => {
  emit('update:modelValue', tab)
  emit('change', tab)
}

const modules = computed(() => {
  const licenseModules = availableModulesInLicense.value || []

  // Filter by license availability
  let filteredModules = defaultModules.value.filter((m) => {
    if (m.isModuleAvailable) {
      return m.isModuleAvailable(licenseModules)
    }
    return true
  })

  // Filter by availableModules prop
  if (props.availableModules) {
    filteredModules = filteredModules.filter(
      (m) => props.availableModules.indexOf(m.moduleName) >= 0
    )
  }

  // Filter out excludedModules
  if (props.excludedModules) {
    filteredModules = filteredModules.filter(
      (m) => props.excludedModules.indexOf(m.moduleName) === -1
    )
  }

  // Add additionalModules
  if (props.additionalModules) {
    filteredModules = filteredModules.concat(props.additionalModules)
  }

  return filteredModules
})

// Auto-select first module if current value is not in available modules
watch(
  () => props.modelValue,
  (newValue, prevValue) => {
    if (
      newValue !== prevValue &&
      props.modelValue &&
      !((modules.value || []).filter((m) => m.moduleName === props.modelValue) || []).length
    ) {
      const firstModule = ((modules.value || [])[0] || {}).moduleName
      emit('update:modelValue', firstModule)
      emit('change', firstModule)
    }
  },
  { immediate: true }
)
</script>

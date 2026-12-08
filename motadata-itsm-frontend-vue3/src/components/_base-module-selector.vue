<template>
  <span>
    <MRadioGroup
      v-if="!asDropdown"
      v-model="currentModule"
      as-button
      :options="moduleOptions"
      :disabled="disabled"
      @change="confirmChangeModule"
    />
    <FlotoDropdownPicker
      v-else
      v-model="currentModule"
      as-input
      searchable
      :options="moduleOptions"
      :allow-clear="false"
      :disabled="disabled"
      v-bind="$attrs"
      @update:model-value="confirmChangeModule"
    >
      <template #trigger="d">
        <slot name="trigger" :selected-item="selectedModule" v-bind="d" />
      </template>
    </FlotoDropdownPicker>
    <FlotoConfirmModal
      :open="showConfirmModuleChangeModal"
      no-icon-shadow
      @cancel="cancelChangeModule"
      @confirm="changeModule"
    >
      <template #icon>
        <MIcon name="exclamation-circle" class="w-full text-secondary-orange" size="3x" />
      </template>
      <template #message>
        {{ t('confirm_reset_form') }}
      </template>
    </FlotoConfirmModal>
  </span>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import Constants from '@constants'

defineOptions({
  name: 'FlotoModuleSelector',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  modelValue: { type: [String, Array], required: true },
  confirm: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  asDropdown: { type: Boolean, default: false },
  showAllOption: { type: Boolean, default: false },
  availableModules: { type: Array, default: undefined },
  options: { type: Array, default: undefined },
  additionalModules: { type: Array, default: undefined },
  showAssetUpdateModule: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['change', 'update:model-value'])

// i18n
const { t } = useI18n()

// Store computed
const { availableModules: licensedModules } = useLicenseComputed()

// Reactive data
const currentModule = ref(props.modelValue)
const showConfirmModuleChangeModal = ref(false)

// Computed properties
const moduleOptions = computed(() => {
  if (props.options) {
    return props.options
  }

  const options = [
    ...(props.showAllOption ? [{ text: t('all'), key: 'all', value: 'all' }] : []),
    ...((!props.availableModules || props.availableModules.indexOf(Constants.REQUEST) >= 0) &&
    licensedModules.value.indexOf(Constants.REQUEST) >= 0
      ? [
          {
            text: t('request'),
            value: Constants.REQUEST,
            key: Constants.REQUEST,
          },
        ]
      : []),
    ...((!props.availableModules ||
      props.availableModules.indexOf(Constants.SERVICE_CATALOG) >= 0) &&
    licensedModules.value.indexOf(Constants.SERVICE_CATALOG) >= 0
      ? [
          {
            text: t('service_catalog'),
            value: Constants.SERVICE_CATALOG,
            key: Constants.SERVICE_CATALOG,
          },
        ]
      : []),
    ...((!props.availableModules || props.availableModules.indexOf(Constants.PROBLEM) >= 0) &&
    licensedModules.value.indexOf(Constants.PROBLEM) >= 0
      ? [
          {
            text: t('problem'),
            value: Constants.PROBLEM,
            key: Constants.PROBLEM,
          },
        ]
      : []),
    ...((!props.availableModules || props.availableModules.indexOf(Constants.CHANGE) >= 0) &&
    licensedModules.value.indexOf(Constants.CHANGE) >= 0
      ? [
          {
            text: t('change'),
            value: Constants.CHANGE,
            key: Constants.CHANGE,
          },
        ]
      : []),
    ...((!props.availableModules || props.availableModules.indexOf(Constants.RELEASE) >= 0) &&
    licensedModules.value.indexOf(Constants.RELEASE) >= 0
      ? [
          {
            text: t('release'),
            value: Constants.RELEASE,
            key: Constants.RELEASE,
          },
        ]
      : []),
    ...((!props.availableModules || props.availableModules.indexOf(Constants.ASSET) >= 0) &&
    licensedModules.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: t('asset'),
            value: Constants.ASSET,
            key: Constants.ASSET,
          },
          ...(props.showAssetUpdateModule
            ? [
                {
                  text: t('asset_update'),
                  value: Constants.ASSET_UPDATE,
                  key: Constants.ASSET_UPDATE,
                },
              ]
            : []),
        ]
      : []),
    ...((!props.availableModules ||
      props.availableModules.indexOf(Constants.ASSET_HARDWARE) >= 0) &&
    licensedModules.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: t('asset_hardware'),
            value: Constants.ASSET_HARDWARE,
            key: Constants.ASSET_HARDWARE,
          },
        ]
      : []),
    ...((!props.availableModules ||
      props.availableModules.indexOf(Constants.ASSET_SOFTWARE) >= 0) &&
    licensedModules.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: t('asset_software'),
            value: Constants.ASSET_SOFTWARE,
            key: Constants.ASSET_SOFTWARE,
          },
        ]
      : []),
    ...((!props.availableModules || props.availableModules.indexOf(Constants.ASSET_NON_IT) >= 0) &&
    licensedModules.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: t('asset_non_it'),
            value: Constants.ASSET_NON_IT,
            key: Constants.ASSET_NON_IT,
          },
        ]
      : []),
    ...((!props.availableModules ||
      props.availableModules.indexOf(Constants.ASSET_CONSUMABLE) >= 0) &&
    licensedModules.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: t('asset_consumable'),
            value: Constants.ASSET_CONSUMABLE,
            key: Constants.ASSET_CONSUMABLE,
          },
        ]
      : []),
    ...((!props.availableModules || props.availableModules.indexOf(Constants.CMDB) >= 0) &&
    licensedModules.value.indexOf(Constants.CMDB) >= 0
      ? [
          {
            text: t('cmdb'),
            value: Constants.CMDB,
            key: Constants.CMDB,
          },
        ]
      : []),
    ...((!props.availableModules ||
      props.availableModules.indexOf(Constants.ASSET_MOVEMENT) >= 0) &&
    licensedModules.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: `${t('asset_movement')}`,
            value: Constants.ASSET_MOVEMENT,
            key: Constants.ASSET_MOVEMENT,
          },
        ]
      : []),
    ...((!props.availableModules || props.availableModules.indexOf(Constants.CONTRACT) >= 0) &&
    licensedModules.value.indexOf(Constants.CONTRACT) >= 0
      ? [
          {
            text: t('contract'),
            value: Constants.CONTRACT,
            key: Constants.CONTRACT,
          },
        ]
      : []),
    ...((!props.availableModules || props.availableModules.indexOf(Constants.PURCHASE) >= 0) &&
    licensedModules.value.indexOf(Constants.PURCHASE) >= 0
      ? [
          {
            text: t('purchase'),
            value: Constants.PURCHASE,
            key: Constants.PURCHASE,
          },
        ]
      : []),
    ...((!props.availableModules || props.availableModules.indexOf(Constants.PATCH) >= 0) &&
    licensedModules.value.indexOf(Constants.PATCH) >= 0
      ? [
          {
            text: t('patch'),
            value: Constants.PATCH,
            key: Constants.PATCH,
          },
        ]
      : []),
    ...((!props.availableModules || props.availableModules.indexOf(Constants.DEPLOYMENT) >= 0) &&
    licensedModules.value.indexOf(Constants.DEPLOYMENT) >= 0
      ? [
          {
            text: t('deployment'),
            value: Constants.REMOTE_DEPLOYMENT,
            key: Constants.REMOTE_DEPLOYMENT,
          },
        ]
      : []),
    ...(!props.availableModules ||
    (props.availableModules.indexOf(Constants.VULN) >= 0 &&
      licensedModules.value.indexOf(Constants.VULN) >= 0)
      ? [
          {
            text: t('vuln'),
            value: Constants.VULN,
            key: Constants.VULN,
          },
        ]
      : []),
    ...(!props.availableModules ||
    (props.availableModules.indexOf(Constants.OS_DEPLOYMENT) >= 0 &&
      licensedModules.value.indexOf(Constants.OS_DEPLOYMENT) >= 0)
      ? [
          {
            text: t('os_deployment'),
            value: Constants.OS_DEPLOYMENT,
            key: Constants.OS_DEPLOYMENT,
          },
        ]
      : []),
    ...(!props.availableModules || props.availableModules.indexOf(Constants.KNOWLEDGE) >= 0
      ? [
          {
            text: t('knowledge'),
            value: Constants.KNOWLEDGE,
            key: Constants.KNOWLEDGE,
          },
        ]
      : []),
    ...((!props.availableModules || props.availableModules.indexOf(Constants.TASK) >= 0) &&
    licensedModules.value.indexOf(Constants.TASK) >= 0
      ? [
          {
            text: t('task'),
            value: Constants.TASK,
            key: Constants.TASK,
          },
        ]
      : []),
    ...((!props.availableModules ||
      props.availableModules.indexOf(Constants.SOFTWARE_LICENSE) >= 0) &&
    licensedModules.value.indexOf(Constants.ASSET) >= 0
      ? [
          {
            text: t('software_license'),
            value: Constants.SOFTWARE_LICENSE,
            key: Constants.SOFTWARE_LICENSE,
          },
        ]
      : []),
    ...((!props.availableModules || props.availableModules.indexOf(Constants.AGENT) >= 0) &&
    (licensedModules.value.indexOf(Constants.ASSET) >= 0 ||
      licensedModules.value.indexOf(Constants.CMDB) >= 0 ||
      licensedModules.value.indexOf(Constants.DEPLOYMENT) >= 0 ||
      licensedModules.value.indexOf(Constants.PATCH) >= 0)
      ? [
          {
            text: t('agent'),
            value: Constants.AGENT,
            key: Constants.AGENT,
          },
        ]
      : []),
    ...(!props.availableModules || props.availableModules.indexOf(Constants.USER) >= 0
      ? [
          {
            text: t('user'),
            value: Constants.USER,
            key: Constants.USER,
          },
        ]
      : []),
    ...(props.availableModules?.indexOf(Constants.USER_LEAVE) >= 0
      ? [
          {
            text: t('user_leave'),
            value: Constants.USER_LEAVE,
            key: Constants.USER_LEAVE,
          },
        ]
      : []),
    ...(!props.availableModules ||
    (props.availableModules.indexOf(Constants.PROJECT) >= 0 &&
      licensedModules.value.indexOf(Constants.PROJECT) >= 0)
      ? [
          {
            text: t('project'),
            value: Constants.PROJECT,
            key: Constants.PROJECT,
          },
        ]
      : []),
    ...(!props.availableModules || props.availableModules.indexOf(Constants.ADMIN) >= 0
      ? [
          {
            text: t('admin'),
            value: Constants.ADMIN,
            key: Constants.ADMIN,
          },
        ]
      : []),
    ...(props.additionalModules?.length > 0 ? props.additionalModules : []),
  ]

  return options
})

const selectedModule = computed(() => {
  const options = moduleOptions.value || []
  return options.find((x) => x.key === currentModule.value)
})

// Watch for value changes
watch(
  () => props.modelValue,
  (newValue) => {
    currentModule.value = newValue
  },
  { immediate: true }
)

// watch(() => currentModule.value, (newValue, oldValue) => {
//   // Emit update:value when currentModule changes to sync with parent v-model
//   if (newValue !== oldValue && newValue !== props.value) {
//     emit('update:model-value', newValue);
//   }
// });

// Methods
const confirmChangeModule = (newModule) => {
  if (props.confirm) {
    showConfirmModuleChangeModal.value = true
  } else {
    changeModule(newModule)
  }
}

const cancelChangeModule = () => {
  currentModule.value = props.modelValue
  showConfirmModuleChangeModal.value = false
}

const changeModule = (newModule) => {
  const moduleValue = newModule || currentModule.value
  emit('update:model-value', moduleValue)
  showConfirmModuleChangeModal.value = false
}
</script>

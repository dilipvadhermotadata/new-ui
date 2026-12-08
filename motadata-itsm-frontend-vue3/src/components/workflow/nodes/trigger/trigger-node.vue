<template>
  <div>
    <!-- Workflow Module Configuration (lives in this drawer per Figma):
         Type [Event|Periodic] → info banner → Module. The Workflow NAME now lives
         in the separate "Flow Details" drawer, not here. -->
    <FlotoFormItem
      v-if="
        workflowContext.periodicSupported && workflowContext.workflow.moduleName !== constants.ADMIN
      "
      :label="__t('select_workflow_type')"
      :model-value="workflowType"
      class="mb-2"
    >
      <MRadioGroup
        v-model="workflowType"
        as-button
        class="wf-segment"
        :disabled="Boolean(workflowContext.workflow.id)"
        :options="[
          { text: t('workflowModule.event'), value: 'event' },
          { text: t('workflowModule.periodic'), value: 'periodic' },
        ]"
        @change="workflowContext.setWorkflowType"
      />
    </FlotoFormItem>

    <div class="wf-trigger-banner mb-4">
      <MIcon name="info-circle" size="md" class="wf-trigger-banner__icon" />
      <span>{{
        workflowType === 'periodic' ? __t('periodic_workflow_hint') : __t('event_workflow_hint')
      }}</span>
    </div>

    <FlotoFormItem
      v-if="workflowContext.showModuleSelection"
      :label="__t('select_module')"
      rules="required"
      :model-value="workflowContext.workflow.moduleName"
      class="!mb-3"
    >
      <FlotoModuleSelector
        :model-value="workflowContext.workflow.moduleName"
        as-dropdown
        confirm
        :disabled="Boolean(workflowContext.workflow.id)"
        :available-modules="workflowContext.workflowAvailableModules"
        @update:model-value="workflowContext.setModule($event)"
      />
    </FlotoFormItem>

    <div v-if="isAssetModule" class="mb-4">
      <FlotoFormItem :label="tc('asset_model')" rules="required" :model-value="assetModel">
        <FlotoModuleSelector
          v-model="assetModel"
          :disabled="Boolean(workflowContext.workflow.id)"
          :options="[
            {
              text: tc('hardware'),
              value: constants.ASSET_HARDWARE,
              key: constants.ASSET_HARDWARE,
            },
            {
              text: tc('software'),
              value: constants.ASSET_SOFTWARE,
              key: constants.ASSET_SOFTWARE,
            },
            {
              text: tc('non_it'),
              value: constants.ASSET_NON_IT,
              key: constants.ASSET_NON_IT,
            },
          ]"
          @update:model-value="handleAssetModelChange"
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-if="assetModel"
        :label="t('asset_type')"
        rules="required"
        :model-value="assetTypeId"
      >
        <FlotoAssetTypePicker
          v-model="assetTypeId"
          :available-asset-type="availableAssetType"
          :system-name="availableAssetType"
          mandatory
          as-input
        />
      </FlotoFormItem>
    </div>
    <FlotoFormItem
      v-if="isCmdbModule"
      :label="t('ci_type')"
      rules="required"
      :model-value="ciTypeId"
    >
      <FlotoCITypePicker v-model="ciTypeId" mandatory as-input />
    </FlotoFormItem>
    <TriggerList
      v-if="workflowContext.workflow.type === 'event'"
      ref="triggerListRef"
      :model-value="modelValue.triggers || []"
      :show-labels="true"
      :trigger-options="triggerOptions"
      :asset-type-module-name="assetModel"
      :module-name="workflowContext.workflow.moduleName"
      :available-asset-type="workflowContext.workflow.availableAssetType"
      @update:model-value="handleTriggersUpdate"
      @description-change="handleDescriptionChange"
    />
    <!-- New scheduler UI (Schedule Type → Frequency → fields). -->
    <WfSchedulerSelector v-else v-model="timeTypeConfiguration" />
  </div>
</template>

<script setup>
import { ref, computed, watch, inject, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import TriggerList from './trigger-list.vue'
import WfSchedulerSelector from '@components/workflow/new-ui/WfSchedulerSelector.vue'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import { getSupportedTriggresDataApi } from '@modules/advanced-workflow/advanced-workflow-api'
import { generateId } from '@utils/id'

defineOptions({ name: 'TriggerNode' })

const { t, tc, __t } = useI18n()

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits([
  'update:modelValue',
  'fetch-asset-type-support-data',
  'description-change',
])

// ─── Local state ──────────────────────────────────────────────────────────────
const assetTriggers = ref([])
const ciTriggers = ref([])
const triggerListRef = ref(null)

// ─── Computed ─────────────────────────────────────────────────────────────────

// Workflow-level config lives in this drawer; two-way bound to the shared
// workflowContext.workflow so the page + Save stay in sync. (Name moved to the
// Flow Details drawer.)
const workflowType = computed({
  get: () => workflowContext.workflow.type,
  set: (value) => {
    workflowContext.workflow.type = value
  },
})

const isAssetModule = computed(() => workflowContext.workflow.moduleName === constants.ASSET)

const isCmdbModule = computed(() => workflowContext.workflow.moduleName === constants.CMDB)

const triggerOptions = computed(() => {
  if (isAssetModule.value) {
    return assetTriggers.value
  }

  if (isCmdbModule.value) {
    return ciTriggers.value
  }
  return canvasContext?.supportData?.triggers || []
})

const node = computed(() => canvasContext.selectedNode)

const configuration = computed(() => node.value?.configuration || {})

const timeTypeConfiguration = computed({
  get() {
    return (props.modelValue.triggers && props.modelValue.triggers[0]) || {}
  },
  set(value) {
    emit('update:modelValue', {
      ...props.modelValue,
      triggers: [value],
    })
  },
})

const assetModel = computed({
  get() {
    return isAssetModule.value ? props.modelValue.assetModel || constants.ASSET_HARDWARE : undefined
  },
  set(value) {
    // Guard against RadioChangeEvent object from MRadioGroup via FlotoModuleSelector
    const rawValue = value?.target?.value ?? value
    emit('update:modelValue', {
      ...props.modelValue,
      assetModel: rawValue,
    })
  },
})

const assetTypeId = computed({
  get() {
    return isAssetModule.value ? props.modelValue.assetTypeId : undefined
  },
  set(value) {
    emit('update:modelValue', {
      ...props.modelValue,
      assetTypeId: value,
    })
  },
})

const ciTypeId = computed({
  get() {
    return isCmdbModule.value ? props.modelValue.ciTypeId : undefined
  },
  set(value) {
    emit('update:modelValue', {
      ...props.modelValue,
      ciTypeId: value,
    })
  },
})

const availableAssetType = computed(() => {
  return getAssetTypeSystemName[assetModel.value]
})

// ─── On-demand picker data loading ───────────────────────────────────────────
onMounted(() => {
  if (canvasContext?.ensurePickerData) {
    if (isAssetModule.value) {
      canvasContext.ensurePickerData(['assetType'])
    }
    if (isCmdbModule.value) {
      canvasContext.ensurePickerData(['ciType'])
    }
  }
})

// ─── Watchers ─────────────────────────────────────────────────────────────────

watch(assetModel, (newVal) => {
  if (isAssetModule.value && newVal) {
    assetTypeId.value = undefined
    emit('update:modelValue', {
      ...props.modelValue,
      assetModel: newVal,
      assetTypeId: undefined,
    })
  }
})

watch(
  assetTypeId,
  (newVal, oldVal) => {
    const isRealChange = oldVal !== undefined && newVal !== oldVal
    const triggerReset = isRealChange ? { triggers: [{ guid: generateId() }] } : {}
    if (isRealChange) markTriggerUnconfigured()
    if (isAssetModule.value && newVal) {
      getSupportedTriggresDataApi(assetModel.value, null, newVal)
        .then((data) => {
          assetTriggers.value = data
          emit('update:modelValue', {
            ...props.modelValue,
            assetModel: assetModel.value,
            assetTypeId: newVal,
            ...triggerReset,
          })
        })
        .catch(() => {
          assetTriggers.value = []
          emit('update:modelValue', {
            ...props.modelValue,
            assetModel: assetModel.value,
            assetTypeId: newVal,
            ...triggerReset,
          })
        })
    } else {
      emit('update:modelValue', {
        ...props.modelValue,
        assetTypeId: newVal,
        ...triggerReset,
      })
    }
  },
  { immediate: true }
)

watch(
  ciTypeId,
  (newVal, oldVal) => {
    const isRealChange = oldVal !== undefined && newVal !== oldVal
    const triggerReset = isRealChange ? { triggers: [{ guid: generateId() }] } : {}
    if (isRealChange) markTriggerUnconfigured()
    if (isCmdbModule.value && newVal) {
      getSupportedTriggresDataApi(constants.CMDB, null, newVal)
        .then((data) => {
          ciTriggers.value = data
          emit('update:modelValue', {
            ...props.modelValue,
            ciTypeId: newVal,
            ...triggerReset,
          })
        })
        .catch(() => {
          ciTriggers.value = []
          emit('update:modelValue', {
            ...props.modelValue,
            ciTypeId: newVal,
            ...triggerReset,
          })
        })
    } else {
      emit('update:modelValue', {
        ...props.modelValue,
        ciTypeId: newVal,
        ...triggerReset,
      })
    }
  },
  { immediate: true }
)

watch(
  () => props.modelValue,
  (val) => {
    if (val.assetModel && val.assetModel !== assetModel.value) {
      assetModel.value = val.assetModel
    }
    if (val.assetTypeId && val.assetTypeId !== assetTypeId.value) {
      assetTypeId.value = val.assetTypeId
    }
    if (val.ciTypeId && val.ciTypeId !== ciTypeId.value) {
      ciTypeId.value = val.ciTypeId
    }
  },
  { deep: true }
)

// ─── Methods ──────────────────────────────────────────────────────────────────

function handleAssetModelChange(newVal) {
  const rawValue =
    newVal && typeof newVal === 'object' && 'target' in newVal ? newVal.target.value : newVal

  emit('update:modelValue', {
    ...props.modelValue,
    assetModel: rawValue,
    triggers: [{ guid: generateId() }],
  })
  markTriggerUnconfigured()
  emit('fetch-asset-type-support-data', rawValue)
}

function markTriggerUnconfigured() {
  const id = node.value?.id
  if (id) canvasContext?.updateNodeById?.(id, { isConfigured: false })
}

function handleTriggersUpdate(newTriggers) {
  emit('update:modelValue', {
    ...props.modelValue,
    triggers: newTriggers,
  })
}

function handleDescriptionChange(description) {
  emit('description-change', description)
}
</script>

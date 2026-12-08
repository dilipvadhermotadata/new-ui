<template>
  <div class="flex flex-col">
    <MRow :gutter="0">
      <MCol :size="6" class="pr-2">
        <FlotoFormItem
          id="cross-module-picker"
          v-model="crossModuleActionType"
          :label="tc('module')"
          rules="required|nonzero"
        >
          <FlotoDropdownPicker
            v-model="crossModuleActionType"
            as-input
            searchable
            :options="action.crossModuleActionTypesOptions"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow v-if="crossModuleActionType" :gutter="0">
      <MCol :size="12" class="rounded border border-solid border-neutral-lighter p-1 my-1">
        <FlotoFormItem
          :model-value="(modelValue || {}).actions || []"
          :validation-label="t('workflowModule.action')"
          rules="required"
        >
          <ActionList
            ref="actionList"
            :model-value="(modelValue || {}).actions || []"
            @update:modelValue="handleActionsChange"
            :cross-module-action-type="selectedCrossModuleActionType"
            :action-options="actionOptions"
            :show-labels="true"
            :use-description="true"
            :available-asset-type="availableAssetType"
            :module-name="moduleName"
            :sub-module-name="subModuleName"
            :parent-id="parentId"
            :value-size="6"
            :action-size="6"
            v-bind="$attrs"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, computed, watch, defineAsyncComponent } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getCrossModuleSupportActionsApi } from '@/modules/workflow/workflow-api'

const ActionList = defineAsyncComponent(() => import('@/components/action/action-list.vue'))

defineOptions({ name: 'CrossModuleActionInput' })

const props = defineProps({
  action: {
    type: Object,
    default: () => ({}),
  },
  modelValue: { type: Object, default: undefined },
  moduleName: { type: String, required: true },
  subModuleName: { type: String, default: undefined },
  availableAssetType: { type: [String, Array], default: undefined },
  parentId: { type: [String, Number], default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const actionList = ref(null)
const childActions = ref([])

const crossModuleActionType = computed({
  get() {
    return (props.modelValue || {}).crossModuleActionType
  },
  set(crossModuleActionType) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      crossModuleActionType,
    })
  },
})

const actionOptions = computed(() => {
  return childActions.value
})

const selectedCrossModuleActionType = computed(() => {
  return props.action.crossModuleActionTypesOptions?.find(
    (i) => i.key === crossModuleActionType.value
  )
})

watch(
  crossModuleActionType,
  (newValue) => {
    getCrossModuleSupportedData(newValue)
  },
  { immediate: true }
)

function handleActionsChange(actions) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    actions,
  })
}

function getCrossModuleSupportedData(crossModuleActionType) {
  if (crossModuleActionType) {
    getCrossModuleSupportActionsApi(props.moduleName, props.parentId, crossModuleActionType).then(
      (data) => {
        childActions.value = data.actions
      }
    )
  }
}
</script>

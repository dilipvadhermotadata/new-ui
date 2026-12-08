<template>
  <div>
    <FlotoFormItem
      :validation-label="t('workflowModule.action')"
      :model-value="actions"
      rules="required"
    >
      <UpdateActionList
        ref="actionListRef"
        v-bind="$attrs"
        v-model="actions"
        :action-options="actionOptions"
        :show-labels="true"
        :use-description="true"
        :module-name="node?.attributes?.nodeActionCategory?.key"
        :sub-module-name="workflowContext?.subModuleName"
        :value-size="6"
        :action-size="6"
        @description-change="handleDescriptionChange"
      />
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { ref, computed, watch, inject, onMounted } from 'vue'
import { formatSetDescriptions } from '../set-description'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { isAssetModuleName, isCmdbModuleName } from '../../../helpers/module-rules'
import UpdateActionList from './update-action-list.vue'
import { getSupportedActionsDataApi } from '@modules/advanced-workflow/advanced-workflow-api'
import { generateId } from '@utils/id'

defineOptions({ name: 'UpdateActionNode', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: Object, required: true },
  showLabels: { type: Boolean, default: false },
  selectedExecutionReferenceOutput: { type: Object, default: () => ({}) },
})

// Vue 2: model: { event: 'change' }
const emit = defineEmits(['update:modelValue', 'output-change', 'description-change'])

const { t } = useI18n()
const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const actionListRef = ref(null)

// Vue 2 equivalent: computed actions with getter/setter
const actions = computed({
  get() {
    return props.modelValue.actions || []
  },
  set(value) {
    emit('update:modelValue', {
      ...props.modelValue,
      actions: value,
      actionType: 'updateRecordAction',
    })
  },
})

const node = computed(() => canvasContext?.selectedNode)

// Update fields depend on the record's TYPE. When updating an asset/CMDB record whose
// reference is NOT a create-node (e.g. Get Record, Trigger), the type-specific fields aren't
// in the global support data — so fetch them by the referenced record's type id, exactly like
// the Create node does, instead of assuming a create-node already supplied them.
const categoryKey = computed(() => node.value?.attributes?.nodeActionCategory?.key)
// Mirror the Create node's module detection (via moduleName).
const isAssetModule = computed(() => isAssetModuleName(node.value?.moduleName))

const isCmdbModule = computed(() => isCmdbModuleName(node.value?.moduleName))

const referenceAssetTypeId = computed(() => props.selectedExecutionReferenceOutput?.assetTypeId)
const referenceCiTypeId = computed(() => props.selectedExecutionReferenceOutput?.ciTypeId)

const assetActionOptions = ref([])
const ciActionOptions = ref([])

function filterUpdateActions(list) {
  const isUpdate = (a) =>
    a.supportedGroupTypes?.includes('update_entry') || a.propKey === 'update_entry'
  if (workflowContext?.workflow?.type === 'periodic') {
    return (list || []).filter(
      (a) => ['approval', 'priority_matrix'].indexOf(a.type) === -1 && isUpdate(a)
    )
  }
  return (list || []).filter(isUpdate)
}

const actionOptions = computed(() => {
  // Asset / CMDB: use the type-specific fields fetched by the referenced record's type id.
  if (isAssetModule.value && referenceAssetTypeId.value) {
    return filterUpdateActions(assetActionOptions.value)
  }
  if (isCmdbModule.value && referenceCiTypeId.value) {
    return filterUpdateActions(ciActionOptions.value)
  }
  const actions =
    canvasContext?.actionNodeSupportedActions?.[
      props.selectedExecutionReferenceOutput?.serviceCatalogId
        ? constants.SERVICE_CATALOG
        : categoryKey.value
    ] || []
  return filterUpdateActions(actions)
})

// Fetch the type-specific update fields for the referenced record's asset/CI type. A genuine
// type change invalidates the picked fields, so reset to a single blank action row (matching
// how the list seeds/adds a row) instead of an empty list.
function fetchTypeFields(model, typeId, oldValue, target) {
  getSupportedActionsDataApi(model, null, typeId)
    .then((fetched) => {
      if (oldValue && oldValue !== typeId) {
        emit('update:modelValue', { ...props.modelValue, actions: [{ guid: generateId() }] })
      }
      target.value = fetched
    })
    .catch(() => {
      target.value = []
    })
}

watch(
  referenceAssetTypeId,
  (newVal, oldValue) => {
    if (isAssetModule.value && newVal) {
      fetchTypeFields(categoryKey.value, newVal, oldValue, assetActionOptions)
    }
  },
  { immediate: true }
)

watch(
  referenceCiTypeId,
  (newVal, oldValue) => {
    if (isCmdbModule.value && newVal) {
      fetchTypeFields(constants.CMDB, newVal, oldValue, ciActionOptions)
    }
  },
  { immediate: true }
)

watch(
  () => props.selectedExecutionReferenceOutput,
  () => {
    updateOutputFromReference()
  },
  { deep: true }
)

onMounted(() => {
  emit('output-change', {
    model: node.value?.moduleName,
    type: 'record',
  })
  updateOutputFromReference()
})

function updateOutputFromReference() {
  if (
    props.selectedExecutionReferenceOutput &&
    props.selectedExecutionReferenceOutput.assetTypeId
  ) {
    emit('output-change', {
      model: node.value?.moduleName,
      assetTypeId: props.selectedExecutionReferenceOutput.assetTypeId,
      type: 'record',
    })
  }

  if (props.selectedExecutionReferenceOutput?.serviceCatalogId) {
    emit('output-change', {
      model: node.value?.moduleName,
      serviceCatalogId: props.selectedExecutionReferenceOutput.serviceCatalogId,
      type: 'record',
    })
  }
}

function handleDescriptionChange(descriptions) {
  emit('description-change', formatSetDescriptions(descriptions))
}
</script>

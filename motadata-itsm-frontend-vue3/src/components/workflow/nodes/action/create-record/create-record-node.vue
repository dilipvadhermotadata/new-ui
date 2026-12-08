<template>
  <div>
    <AssetCiTypePickers
      v-model:asset-type-id="assetTypeId"
      v-model:ci-type-id="ciTypeId"
      :is-asset-module="isAssetModule"
      :is-cmdb-module="isCmdbModule"
      :available-asset-type="availableAssetType"
    />
    <FlotoFormItem
      :validation-label="t('workflowModule.action')"
      rules="required"
      :model-value="actions"
    >
      <UpdateActionList
        ref="actionListRef"
        v-bind="$attrs"
        v-model="actions"
        :action-options="actionOptions"
        :show-labels="true"
        :use-description="true"
        :module-name="node?.attributes?.nodeActionCategory?.key"
        :sub-module-name="workflowContext.subModuleName"
        :value-size="6"
        :action-size="6"
        @description-change="handleDescriptionChange"
      />
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { ref, computed, watch, inject, onMounted } from 'vue'
import AssetCiTypePickers from '../asset-ci-type-pickers.vue'
import { formatSetDescriptions } from '../set-description'
import { useModelFields } from '../../../composables/useModelField'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { isAssetModuleName, isCmdbModuleName } from '../../../helpers/module-rules'
import { getSupportedActionsDataApi } from '@modules/advanced-workflow/advanced-workflow-api'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import UpdateActionList from '../update-action/update-action-list.vue'

defineOptions({ name: 'CreateRecordNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  showLabels: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'output-change', 'description-change'])

const { t, tc } = useI18n()
const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const assetActionOptions = ref([])
const ciActionOptions = ref([])

const node = computed(() => canvasContext?.selectedNode)

const actions = computed({
  get() {
    return (props.modelValue || {}).actions
  },
  set(value) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      actions: value,
      actionType: 'createRecordAction',
    })
  },
})

const { assetTypeId, ciTypeId } = useModelFields(props, emit, ['assetTypeId', 'ciTypeId'])

const isAssetModule = computed(() => isAssetModuleName(canvasContext?.selectedNode?.moduleName))

const isCmdbModule = computed(() => isCmdbModuleName(canvasContext?.selectedNode?.moduleName))

const recordOptions = computed(() => canvasContext?.recordOptions)

const availableAssetType = computed(() => {
  return getAssetTypeSystemName[canvasContext?.selectedNode?.moduleName]
})

const isParentEntityAssociated = computed(() =>
  ((props.modelValue || {}).actions || []).some(
    (a) => a.action === 'associateParentEntity' && a.value === true
  )
)

const createEntryOptions = computed(() => {
  if (isAssetModule.value && assetTypeId.value) {
    return (
      assetActionOptions.value.filter(
        (a) => a.supportedGroupTypes?.includes('create_entry') || a.propKey === 'create_entry'
      ) || []
    )
  }
  if (isCmdbModule.value && ciTypeId.value) {
    return (
      ciActionOptions.value.filter(
        (a) => a.supportedGroupTypes?.includes('create_entry') || a.propKey === 'create_entry'
      ) || []
    )
  }
  let actionsArr =
    (canvasContext?.actionNodeSupportedActions || {})[
      node.value?.attributes?.nodeActionCategory?.key
    ] || []

  if (node.value?.moduleName === 'task') {
    const assignee = actionsArr.find((a) => a.value === 'technicianId')
    actionsArr = [
      ...actionsArr.filter((a) => a.value !== 'technicianId'),
      {
        value: 'associateParentEntity',
        label: tc('associate_parent_entity'),
        mandatory: true,
        isCustomField: false,
        type: 'setValue',
        propKey: 'create_entry',
        supportedGroupTypes: ['create_entry'],
        collectionField: false,
        inputType: 'boolean',
        valueType: 'boolean',
        fieldActionTypeOptions: [
          {
            displayName: 'To',
            setFieldActionType: 'to',
            text: 'To',
            key: 'to',
          },
        ],
        fieldDetailsOptions: [],
        fieldActionTypeMap: {},
        fieldDetailsMap: {},
        appActionDetails: [],
        associatedFromDetailsOptions: [],
        crossModuleAction: false,
      },
      ...(assignee ? [{ ...assignee, mandatory: !isParentEntityAssociated.value }] : []),
    ]
  }

  if (workflowContext?.workflow?.type === 'periodic') {
    return (
      actionsArr.filter(
        (a) =>
          ['approval', 'priority_matrix'].indexOf(a.type) === -1 &&
          (a.supportedGroupTypes?.includes('create_entry') || a.propKey === 'create_entry')
      ) || []
    )
  }
  return (
    actionsArr.filter(
      (a) => a.supportedGroupTypes?.includes('create_entry') || a.propKey === 'create_entry'
    ) || []
  )
})

const actionOptions = computed(() => {
  const typeField = isAssetModule.value ? 'assetTypeId' : isCmdbModule.value ? 'ciTypeId' : null
  if (!typeField) return createEntryOptions.value
  return createEntryOptions.value.map((a) => (a.value === typeField ? { ...a, disabled: true } : a))
})

watch(
  assetTypeId,
  (newVal, oldValue) => {
    if (isAssetModule.value && newVal) {
      getSupportedActionsDataApi(node.value?.attributes?.nodeActionCategory?.key, null, newVal)
        .then((actions) => {
          if (oldValue && oldValue !== newVal) {
            emit('update:modelValue', { ...props.modelValue, actions: [] })
          }
          assetActionOptions.value = actions
        })
        .catch(() => {
          assetActionOptions.value = []
        })
    }
    outputChange()
  },
  { immediate: true }
)

watch(
  ciTypeId,
  (newVal, oldValue) => {
    if (isCmdbModule.value && newVal) {
      getSupportedActionsDataApi(constants.CMDB, null, newVal)
        .then((actions) => {
          if (oldValue && oldValue !== newVal) {
            emit('update:modelValue', { ...props.modelValue, actions: [] })
          }
          ciActionOptions.value = actions
        })
        .catch(() => {
          ciActionOptions.value = []
        })
    }
    outputChange()
  },
  { immediate: true }
)

onMounted(() => {
  // On-demand: load picker data needed by this form
  if (canvasContext?.ensurePickerData) {
    if (isAssetModule.value) {
      canvasContext.ensurePickerData(['assetType'])
    }
    if (isCmdbModule.value) {
      canvasContext.ensurePickerData(['ciType'])
    }
  }
  outputChange()
})

function outputChange() {
  emit('output-change', {
    model: node.value?.moduleName,
    ...(assetTypeId.value && { assetTypeId: assetTypeId.value }),
    ...(ciTypeId.value && { ciTypeId: ciTypeId.value }),
    type: 'record',
  })
}

function handleDescriptionChange(descriptions) {
  emit('description-change', formatSetDescriptions(descriptions))
}
</script>

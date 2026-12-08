<template>
  <div class="relative w-full wf-ref-selector" :class="{ 'has-ref-value': !!selectedLabel }">
    <MPopover
      :open="drawerOpen"
      trigger=""
      :placement="placement"
      overlay-class-name="wf-ref-popover-overlay"
      :get-popup-container="getPopupContainer"
      @open-change="handlePopoverOpenChange"
    >
      <template v-slot:trigger>
        <MInput
          :placeholder="archivedLabel || placeholder || t('select_attribute')"
          :model-value="archivedLabel ? '' : selectedLabel"
          class="!border-none"
          readonly
          @click="openDrawer"
        />
      </template>

      <template v-slot:content>
        <div class="wf-ref-popover flex flex-col">
          <!-- Header: title (step 1) or back button (step 2+) + close button -->
          <div class="wf-ref-popover-head shrink-0 flex items-center justify-between gap-2">
            <div
              v-if="selectedNodeId"
              class="flex items-center gap-1.5 cursor-pointer wf-text-primary min-w-0"
              @click="goBackOneStep"
            >
              <MIcon name="chevron-left" size="sm" />
              <span class="text-sm font-medium truncate">{{ headerLabel }}</span>
            </div>
            <span v-else class="text-base font-medium wf-text-primary truncate">
              {{ drawerTitle || t('select_attribute') }}
            </span>
            <MButton
              variant="transparent"
              class="wf-ref-close shrink-0 flex items-center justify-center w-6 h-6 rounded-md cursor-pointer wf-text-primary wf-hover-surface"
              :aria-label="t('close')"
              @click="drawerOpen = false"
            >
              <MIcon name="times" size="sm" />
            </MButton>
          </div>

          <!-- Search (every step has a search) -->
          <div class="px-3 pt-2 pb-2 shrink-0">
            <MInput v-if="!selectedNodeId" v-model="nodeSearch" :placeholder="t('search')" />
            <MInput v-else v-model="fieldSearch" :placeholder="t('search')" />
          </div>

          <!-- Body -->
          <div class="wf-ref-popover-body flex-1 overflow-y-auto">
            <!-- Step 1: select source node -->
            <template v-if="!selectedNodeId">
              <div
                v-for="node in displayNodes"
                :key="node.nodeIdentifier"
                :class="['node-item', { 'node-selected': node.nodeIdentifier === selectedNodeId }]"
                @click="setSelectedNode(node)"
              >
                <div class="node-icon mx-1">
                  <MIcon :name="NODE_TYPE_ICON_MAP[node.type]" size="lg" />
                </div>
                <div class="node-content mx-1">
                  <div class="node-label">{{ node.title }}</div>
                </div>
                <div class="node-chevron mx-1">
                  <MIcon name="chevron-right" size="lg" />
                </div>
              </div>
            </template>

            <!-- Step 2+: attributes of the chosen node -->
            <template v-else>
              <div v-if="loadingData" class="text-center py-4">
                <FlotoContentLoader :loading="true" />
              </div>
              <template v-else-if="displayFields.length">
                <div
                  v-for="field in displayFields"
                  :key="field.dbKey || field.value"
                  class="action-item"
                  @click="handleSelectField(field)"
                >
                  <div class="flex items-center justify-between">
                    <span class="truncate mx-1">{{ field.label || field.columnName }}</span>
                    <MIcon
                      v-if="field.referenceTo || field.hasChildren"
                      name="chevron-right"
                      class="action-chevron"
                    />
                  </div>
                </div>
              </template>
              <div v-else class="text-center py-4">
                {{ __t('no_attributes_found_for_this_node') }}
              </div>
            </template>
          </div>

          <!-- Footer: breadcrumb once drilled into a reference -->
          <div v-if="selectedNodeId && referencePath.length" class="wf-ref-popover-foot shrink-0">
            <div class="breadcrumb">
              <div
                v-for="(item, index) in breadcrumb"
                :key="index"
                class="breadcrumb-item"
                :class="{ active: index === breadcrumb.length - 1 }"
                :title="item.label"
                @click="handleBreadcrumbClick(index)"
              >
                <span class="breadcrumb-label">{{ item.label }}</span>
                <span v-if="index !== breadcrumb.length - 1" class="breadcrumb-chevron">
                  <MIcon name="chevron-right" class="text-neutral-light mx-1" size="sm" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </template>
    </MPopover>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { NODE_TYPE_ICON_MAP } from '../../helpers/option-map'
import { getFilteredReferenceNodes } from '../node-filter-utils'

defineOptions({ name: 'LeftSideReferenceSelector' })

const { t, __t } = useI18n()

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const APPROVAL_ACTION_TYPE = 'ManualApprovalAction'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  drawerTitle: { type: String, default: '' },
  placement: { type: String, default: 'bottomLeft' },
  // Shown in place of the reference path when the referenced field was deleted.
  archivedLabel: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'field-selected'])

const drawerOpen = ref(false)
const selectedNodeId = ref(null)
const referencePath = ref([])
const loadingData = ref(false)
const dynamicModels = ref({})
const currentRequest = ref(null)
const nodeSearch = ref('')
const fieldSearch = ref('')

const nodes = computed(() =>
  getFilteredReferenceNodes({
    allNodes: canvasContext?.allNodes || [],
    selectedNode: canvasContext?.selectedNode,
    allConnections: canvasContext?.allConnections || [],
    workflowType: workflowContext?.workflow?.type,
    requireOutputModel: true,
  })
)

const selectedNode = computed(() =>
  nodes.value.find((n) => n.nodeIdentifier === selectedNodeId.value)
)

const isApprovalNode = computed(() => {
  if (!selectedNode.value) return false
  return selectedNode.value.configuration?.actionType === APPROVAL_ACTION_TYPE
})

const approvalStages = computed(() => {
  if (!isApprovalNode.value) return []
  const config = selectedNode.value.configuration || {}
  return config.actions?.[0]?.stages || []
})

const approvalNavigationLevel = computed(() => {
  if (!isApprovalNode.value) return -1
  return referencePath.value.length
})

const currentModelKey = computed(() => {
  if (!selectedNode.value || !selectedNode.value.output?.model) return null
  if (referencePath.value.length > 0) {
    return referencePath.value[referencePath.value.length - 1].model
  }
  return selectedNode.value.output?.assetModel || selectedNode.value.output?.model
})

const dynamicParams = computed(() => {
  if (!currentModelKey.value || !selectedNode.value?.output) return {}
  const output = selectedNode.value.output

  // Define parameter mappings for different models
  const paramMappings = {}

  if (output.serviceCatalogId) {
    paramMappings[constants.REQUEST] = {
      paramName: 'serviceCatalogId',
      id: output.serviceCatalogId,
      targetModel: constants.REQUEST,
    }
    paramMappings[constants.SERVICE_CATALOG] = {
      paramName: 'serviceCatalogId',
      id: output.serviceCatalogId,
      targetModel: constants.REQUEST,
    }
  }

  const assetTypeId = output.assetTypeId || output.softwareTypeId || output.typeId
  if (assetTypeId) {
    paramMappings[currentModelKey.value] = {
      paramName: 'assetCiTypeId',
      id: assetTypeId,
      targetModel: output.assetModel || output.model,
    }
  }
  if (output.ciTypeId) {
    paramMappings[currentModelKey.value] = {
      paramName: 'assetCiTypeId',
      id: output.ciTypeId,
      targetModel: output.assetModel || output.model,
    }
  }

  return paramMappings[currentModelKey.value] || {}
})

const currentFields = computed(() => {
  if (isApprovalNode.value) return getApprovalFields()
  if (!currentModelKey.value) return []

  const isDynamic = ['serviceCatalogId', 'assetTypeId', 'ciTypeId'].some(
    (k) => k in (selectedNode.value?.output || {})
  )

  let model = null
  if (isDynamic) {
    model =
      dynamicModels.value[currentModelKey.value] ||
      canvasContext?.supportValueReferenceData?.models?.[currentModelKey.value]
  } else if (['plugin', 'loop_output'].includes(currentModelKey.value)) {
    model = selectedNode.value.output
  } else {
    model = canvasContext?.supportValueReferenceData?.models?.[currentModelKey.value]
  }

  if (referencePath.value.length === 0) {
    if (
      currentModelKey.value === 'loop_output' &&
      model?.fields?.length === 1 &&
      model.fields[0].referenceTo
    ) {
      const referencedModelKey = model.fields[0].referenceTo
      const referencedModel = canvasContext?.supportValueReferenceData?.models?.[referencedModelKey]
      if (referencedModel) return referencedModel.qualifications || []
    }
    return model?.qualifications || []
  } else {
    return model?.fields || []
  }
})

const breadcrumb = computed(() => {
  const node = selectedNode.value
  if (!node) return []
  const crumbs = [
    { label: node.title || node.nodeIdentifier, model: node.output?.model, field: null },
  ]
  for (const ref of referencePath.value) {
    crumbs.push({ label: ref.fieldLabel || ref.field, model: ref.model, field: ref.field })
  }
  return crumbs
})

// Step-1 node list filtered by the search box.
const displayNodes = computed(() => {
  const q = nodeSearch.value.trim().toLowerCase()
  if (!q) return nodes.value
  return nodes.value.filter((n) =>
    `${n.title || ''} ${n.nodeIdentifier || ''}`.toLowerCase().includes(q)
  )
})

// Step-2 attribute list filtered by the search box.
const displayFields = computed(() => {
  const q = fieldSearch.value.trim().toLowerCase()
  const list = currentFields.value || []
  if (!q) return list
  return list.filter((f) => `${f.label || f.columnName || ''}`.toLowerCase().includes(q))
})

// Back-button label: the deepest drilled-in reference, else the chosen node.
const headerLabel = computed(() => {
  if (referencePath.value.length) {
    return referencePath.value[referencePath.value.length - 1].fieldLabel || ''
  }
  return selectedNode.value?.title || selectedNode.value?.nodeIdentifier || ''
})

// Back chevron: pop one reference level, or return to the node list at the top.
function goBackOneStep() {
  fieldSearch.value = ''
  if (referencePath.value.length) {
    referencePath.value = referencePath.value.slice(0, -1)
  } else {
    selectedNodeId.value = null
  }
}

// Render the popover inside the workflow side-pane so it scrolls/anchors with it.
function getPopupContainer() {
  return document.querySelector('.wf-side-pane') || document.body
}

function handlePopoverOpenChange(open) {
  if (!open) drawerOpen.value = false
}

const selectedLabel = computed(() => {
  if (!props.modelValue) return ''
  const match = props.modelValue.match(/^\$\.ReferenceValueRest\.\{\{(.+)\}\}$/)
  const raw = match ? match[1] : props.modelValue
  const nodeIdentifier = raw.split('.')[0]
  const fieldPath = raw.substring(nodeIdentifier.length + 1)
  if (!fieldPath) return ''

  const node = nodes.value.find((n) => n.nodeIdentifier === nodeIdentifier)
  const nodeTitle = node?.title || nodeIdentifier

  const stageMatch = fieldPath.match(/^approvalStage\.\[(\d+)\]\.(.+)$/)
  if (stageMatch) {
    const stageIndex = parseInt(stageMatch[1], 10)
    const stageField = stageMatch[2]
    let stageName = t('stage_number', { number: stageIndex })
    const config = node?.configuration || {}
    const stages = config.actions?.[0]?.stages || []
    if (stages[stageIndex - 1]?.subject) stageName = stages[stageIndex - 1].subject
    let fieldName = stageField
    const approvalStageModel = canvasContext?.supportValueReferenceData?.models?.approvalStage
    if (approvalStageModel?.qualifications) {
      const qual = approvalStageModel.qualifications.find(
        (q) => q.key === stageField || q.value === stageField
      )
      if (qual) fieldName = qual.displayName || qual.label || stageField
    }
    return `${nodeTitle} > ${stageName} > ${fieldName}`
  }

  let fieldName = fieldPath
  if (node?.output?.model) {
    const modelName = node.output.model
    const model =
      dynamicModels.value?.[modelName] ||
      canvasContext?.supportValueReferenceData?.models?.[modelName]
    if (model) {
      if (model.qualifications) {
        const actualFieldKey = fieldPath.includes('.') ? fieldPath.split('.').pop() : fieldPath
        const qual = model.qualifications.find(
          (q) => String(q.value) === fieldPath || String(q.value) === actualFieldKey
        )
        if (qual?.label) fieldName = qual.label
      }
      if (fieldName === fieldPath && model.fields) {
        const actualFieldKey = fieldPath.includes('.') ? fieldPath.split('.').pop() : fieldPath
        const field = model.fields.find(
          (f) => String(f.dbKey) === actualFieldKey || String(f.value) === actualFieldKey
        )
        if (field) fieldName = field.label || field.columnName || fieldPath
      }
    }
  }
  return `${nodeTitle} > ${fieldName}`
})

function getApprovalFields() {
  const level = approvalNavigationLevel.value

  if (level === 0) {
    const model = canvasContext?.supportValueReferenceData?.models?.[currentModelKey.value]
    const serverFields = model?.qualifications || []
    return serverFields.map((field) => {
      if (field.referenceTo) {
        return {
          ...field,
          isReferenceField: true,
          hasChildren: approvalStages.value.length > 0,
        }
      }
      return field
    })
  }

  if (level === 1 && referencePath.value[0]?.isReferenceField) {
    return approvalStages.value.map((stage, index) => {
      const stageLabel = stage.subject || t('stage_number', { number: index + 1 })
      return {
        dbKey: `stage_${index}`,
        value: `approvalStage.[${index + 1}]`,
        label: stageLabel,
        columnName: stageLabel,
        stageIndex: index + 1,
        stageGuid: stage.guid,
        isApprovalStage: true,
        hasChildren: true,
        referenceTo: referencePath.value[0].referenceTo,
      }
    })
  }

  if (level === 2 && referencePath.value[0]?.isReferenceField) {
    const refModel =
      canvasContext?.supportValueReferenceData?.models?.[referencePath.value[0].referenceTo]
    return (refModel?.qualifications || []).map((field) => ({ ...field, isStageField: true }))
  }

  return []
}

function openDrawer() {
  drawerOpen.value = true
  referencePath.value = []
  nodeSearch.value = ''
  fieldSearch.value = ''
  // Always open on the node-selection screen — don't auto-jump into a node.
  selectedNodeId.value = null
  // Lazy-load reference data for the current module when drawer opens.
  // Skip for asset/service_catalog workflows — those need type-specific fetches
  // (handled by checkAndFetchDynamicData), not a generic base module fetch.
  const moduleName = workflowContext?.workflow?.moduleName
  const isAssetModule =
    moduleName &&
    [
      constants.ASSET,
      constants.ASSET_HARDWARE,
      constants.ASSET_SOFTWARE,
      constants.ASSET_NON_IT,
      constants.CMDB,
    ].includes(moduleName)
  const isServiceCatalogModule = moduleName === constants.SERVICE_CATALOG
  if (
    moduleName &&
    !isAssetModule &&
    !isServiceCatalogModule &&
    canvasContext?.fetchReferenceData
  ) {
    canvasContext.fetchReferenceData(moduleName)
  }
}

function setSelectedNode(node) {
  selectedNodeId.value = node.nodeIdentifier
}

function handleSelectField(qual) {
  if (!selectedNode.value) return

  if (isApprovalNode.value) {
    // Stage items also carry `referenceTo`, so they must be matched before it.
    if (qual.isApprovalStage) {
      let stageIndex = qual.stageIndex
      if (stageIndex === undefined && qual.value) {
        const match = String(qual.value).match(/\[(\d+)\]/)
        if (match) stageIndex = parseInt(match[1], 10)
      }
      referencePath.value.push({
        field: qual.value,
        fieldLabel: qual.label,
        model: 'approval_stage',
        stageIndex: stageIndex ?? 0,
        stageGuid: qual.stageGuid,
        referenceTo: qual.referenceTo,
      })
      return
    }

    if (qual.isReferenceField || qual.referenceTo) {
      referencePath.value.push({
        field: qual.key || qual.value,
        fieldLabel: qual.columnName || qual.label || qual.displayName,
        model: 'approval_stages',
        isReferenceField: true,
        referenceTo: qual.referenceTo,
      })
      return
    }

    if (qual.isStageField) {
      const stageRef = referencePath.value[1]
      const stageIndex = stageRef?.stageIndex ?? 0
      const fieldKey = `approvalStage.[${stageIndex}].${qual.key || qual.value}`
      const key = qual.key || qual.value
      const refVal = `$.ReferenceValueRest.{{${selectedNodeId.value}.${fieldKey}}}`

      emit('update:modelValue', refVal)

      const output = selectedNode.value?.output || {}
      const stageName = stageRef?.fieldLabel || t('stage_number', { number: stageIndex })

      emit('field-selected', {
        referenceValue: refVal,
        fieldName: `${stageName} > ${qual.displayName || qual.label}`,
        fieldKey: key,
        inputType: qual.inputType,
        valueType: qual.valueType || qual.primitiveType,
        operandType: qual.operandType,
        operators: qual.operators || [],
        options: qual.options || [],
        nodeOutput: output,
        nodeModuleName: 'approval',
        qualification: qual,
      })
      drawerOpen.value = false
      return
    }
  }

  const nodeMod =
    selectedNode.value?.output?.model || selectedNode.value?.moduleName || currentModelKey.value
  const output = selectedNode.value?.output || {}

  // qual.value carries the model prefix ('request.statusId'); bare custom-field ids don't.
  let operandValue = String(qual.value || '')
  if (!operandValue.includes('.') && !operandValue.includes('[')) {
    operandValue = `${nodeMod}.${operandValue}`
  }

  const refVal = `$.ReferenceValueRest.{{${selectedNodeId.value}.${operandValue}}}`
  emit('update:modelValue', refVal)

  emit('field-selected', {
    referenceValue: refVal,
    fieldName: qual.label,
    fieldKey: operandValue,
    inputType: qual.inputType,
    valueType: qual.valueType,
    operandType: qual.operandType,
    operators: qual.operators || [],
    options: qual.options || [],
    nodeOutput: output,
    nodeModuleName: nodeMod,
    qualification: qual,
  })
  drawerOpen.value = false
}

function handleBreadcrumbClick(idx) {
  referencePath.value = referencePath.value.slice(0, idx)
}

async function checkAndFetchDynamicData() {
  if (!currentModelKey.value || !selectedNode.value?.output) return

  if (
    ['serviceCatalogId', 'assetTypeId', 'softwareTypeId', 'typeId', 'ciTypeId'].some(
      (key) => key in selectedNode.value.output
    )
  ) {
    const params = dynamicParams.value
    if (params.paramName && params.id) {
      const token = `${params.paramName}:${params.id}`
      if (selectedNode.value.specificModel && selectedNode.value.specificModelToken === token) {
        dynamicModels.value = {
          ...dynamicModels.value,
          [currentModelKey.value]: selectedNode.value.specificModel,
        }
        return
      }

      const requestKey = `${currentModelKey.value}_${params.id}`
      if (currentRequest.value === requestKey) return

      currentRequest.value = requestKey
      await fetchDynamicData(params)
      currentRequest.value = null
    }
  } else {
    // No typeId — fetch base module data (e.g. problem, request without SC)
    const modelKey = currentModelKey.value
    if (modelKey && !canvasContext?.customFieldsFetchedFor?.[modelKey]) {
      if (currentRequest.value === modelKey) return
      currentRequest.value = modelKey
      try {
        loadingData.value = true
        await canvasContext.fetchReferenceData(modelKey)
      } catch (e) {
        // silent
      } finally {
        loadingData.value = false
        currentRequest.value = null
      }
    }
  }
}

async function fetchDynamicData(params) {
  if (!currentModelKey.value || !params.paramName || !params.id) return

  loadingData.value = true

  try {
    // Use centralized cache via canvasContext
    const response = await canvasContext.fetchReferenceData(
      params.targetModel,
      params.id,
      params.paramName
    )

    let modelData = null
    if (response?.models?.[params.targetModel]) {
      modelData = response.models[params.targetModel]
    } else if (response?.qualifications || response?.fields) {
      modelData = response
    }

    if (modelData) {
      dynamicModels.value = {
        ...dynamicModels.value,
        [currentModelKey.value]: modelData,
      }

      // Optimization: Attach to node for shared reuse
      if (selectedNode.value) {
        selectedNode.value.specificModel = modelData
        selectedNode.value.specificModelToken = `${params.paramName}:${params.id}`
      }
    }
  } catch (error) {
    console.error(`Failed to fetch dynamic data for ${params.targetModel}=${params.id}`, error)
  } finally {
    loadingData.value = false
    currentRequest.value = null
  }
}

watch(
  () => props.modelValue,
  (newVal) => {
    if (!newVal) return
    const match = newVal.match(/^\$\.ReferenceValueRest\.\{\{(.+)\}\}$/)
    const raw = match ? match[1] : newVal
    const parts = raw.split('.')
    if (parts.length > 0) {
      selectedNodeId.value = parts[0]
    }
  },
  { immediate: true }
)

watch(selectedNodeId, () => {
  referencePath.value = []
  currentRequest.value = null
  checkAndFetchDynamicData()
})

watch(currentModelKey, () => {
  checkAndFetchDynamicData()
})

onMounted(() => {
  nextTick(() => {
    if (selectedNodeId.value && currentModelKey.value) {
      checkAndFetchDynamicData()
    }
  })
})
</script>

<!-- Reuse the canonical reference-field-selector styling so this left-side selector
     looks identical: the scoped sheet styles the (non-teleported) trigger input, and
     the overlay sheet (global, rooted under .wf-ref-popover-overlay) styles the
     MPopover content, which Ant teleports to <body>. -->
<style lang="less" scoped src="../reference-field-selector.less"></style>
<style lang="less" src="../referenceFieldSelectorOverlay.less"></style>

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
          v-if="!hideInput"
          :placeholder="placeholder || __t('select_reference_attribute')"
          :model-value="selectedLabel"
          readonly
          @click="openDrawer"
        />
        <span v-else class="wf-ref-anchor" />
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
            <div v-else class="flex items-center gap-2 min-w-0">
              <span class="text-base font-medium wf-text-primary truncate">
                {{
                  expressionMode
                    ? t('select_variable_for_expression')
                    : drawerTitle || __t('select_reference_attribute')
                }}
              </span>
              <a
                v-if="!expressionMode"
                class="text-[var(--page-link-color)] text-sm inline-flex items-center gap-1 shrink-0 no-underline hover:underline"
                :href="DOC_LINKS.reference"
                target="_blank"
                rel="noopener"
              >
                {{ t('doc') }} <MIcon name="external-link" size="xs" />
              </a>
            </div>
            <!-- Close button — the only way to dismiss (esc / outside-click are off). -->
            <MButton
              variant="transparent"
              class="wf-ref-close shrink-0 flex items-center justify-center w-6 h-6 rounded-md cursor-pointer wf-text-primary wf-hover-surface"
              :aria-label="t('close')"
              @click="drawerOpen = false"
            >
              <MIcon name="times" size="sm" />
            </MButton>
          </div>

          <!-- API input mode (special) -->
          <div
            v-if="
              selectedNodeId &&
              (currentModelKey === 'api' || currentModelKey === 'integration_plugin')
            "
            class="p-3 flex items-center shrink-0"
          >
            <MInput v-model="referenceInput" :placeholder="t('enter_value')" class="flex-1" />
            <MButton type="primary" class="ml-2" :disabled="!referenceInput" @click="saveApiValue">
              {{ t('save') }}
            </MButton>
          </div>

          <template v-else>
            <!-- Search (Figma: every step has a search) -->
            <div class="px-3 pt-2 pb-2 shrink-0">
              <MInput v-if="!selectedNodeId" v-model="nodeSearch" :placeholder="t('search')" />
              <MInput v-else v-model="fieldSearch" :placeholder="t('search')" />
            </div>

            <!-- Body -->
            <div ref="bodyScrollRef" class="wf-ref-popover-body flex-1 overflow-y-auto">
              <!-- Step 1: select source node -->
              <template v-if="!selectedNodeId">
                <div
                  v-for="node in displayNodes"
                  :key="node.nodeIdentifier"
                  :class="[
                    'node-item',
                    {
                      'node-selected': node.nodeIdentifier === selectedNodeId,
                      'disabled-node': isDisabledNode(node),
                      'child-node': isChildNode(node),
                      'grandchild-node': isGrandchildNode(node),
                    },
                  ]"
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
                <div v-if="loadingDynamicData" class="text-center py-4">
                  <FlotoContentLoader :loading="true" />
                </div>
                <template v-else-if="displayFields.length">
                  <div
                    v-for="attr in displayFields"
                    :key="attr.columnName"
                    class="action-item"
                    :class="{ 'disabled-action': attr.moduleBlocked || attr.depthBlocked }"
                    @click="handleSelectAttribute(attr)"
                  >
                    <div class="flex items-center justify-between">
                      <span class="truncate mx-1">{{ attr.columnName }}</span>
                      <MIcon v-if="attr.referenceTo" name="chevron-right" class="action-chevron" />
                    </div>
                  </div>
                </template>
                <div v-else class="text-center py-4">
                  {{ __t('no_attributes_found_for_this_node') }}
                </div>
              </template>
            </div>

            <!-- Footer: Note (step 1) or breadcrumb (step 2, once drilled in) -->
            <div v-if="!selectedNodeId" class="wf-ref-popover-foot shrink-0">
              <span class="wf-ref-note">
                <span class="font-semibold">{{ t('note') }} : </span>
                {{ __t('reference_field_picker_note') }}
              </span>
            </div>
            <div v-else-if="referencePath.length" class="wf-ref-popover-foot shrink-0">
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
          </template>
        </div>
      </template>
    </MPopover>
  </div>
</template>

<script setup>
import { ref, computed, watch, inject, nextTick, onMounted } from 'vue'
import { NODE_TYPE_ICON_MAP } from '../helpers/option-map'
import { removeArrayIndexingForDisplay } from './helpers/description-format'
import { getFilteredReferenceNodes } from './node-filter-utils'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { DOC_LINKS } from '@/components/workflow/helpers/doc-links'

defineOptions({ name: 'ReferenceFieldSelector' })

const MAX_REFERENCE_DEPTH = 5

const { t, __t } = useI18n()

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

// Field search — Figma shows a search box on every drill-down panel. Filters the
// current attribute list client-side. (References currentFields, defined below;
// the closure runs at render time when it exists.)
const fieldSearch = ref('')
const nodeSearch = ref('')
const bodyScrollRef = ref(null)
const filterByQuery = (list, q, keyFn) => {
  const s = (q || '').trim().toLowerCase()
  return s ? list.filter((i) => keyFn(i).toLowerCase().includes(s)) : list
}
// Greyed out rather than hidden — an empty panel reads as "this module has no status",
// which is the wrong story.
const displayFields = computed(() => {
  const list = filterByQuery(
    currentFields.value || [],
    fieldSearch.value,
    (f) => f.columnName || ''
  )
  // Self-referencing chains (Manager -> Manager -> …) can be drilled forever. At the
  // depth limit a drill-in field can no longer be entered, and picking it would emit a
  // reference to the RECORD rather than a value — which resolves to nothing at runtime.
  const atMaxDepth = referencePath.value.length >= MAX_REFERENCE_DEPTH
  return list.map((f) => {
    if (atMaxDepth && f.referenceTo) return { ...f, depthBlocked: true }
    return isModuleCompatible(f) ? f : { ...f, moduleBlocked: true }
  })
})
const displayNodes = computed(() =>
  filterByQuery(
    nodes.value || [],
    nodeSearch.value,
    (n) => `${n.title || ''} ${n.nodeIdentifier || ''}`
  )
)

const props = defineProps({
  modelValue: { type: [String, Number, Array], default: '' },
  placeholder: { type: String, default: '' },
  drawerWidth: { type: [String, Number], default: '40vw' },
  inputType: { type: [String, Array], default: undefined },
  valueType: { type: String, default: undefined },
  drawerTitle: { type: String, default: '' },
  expressionMode: { type: Boolean, default: false },
  hideInput: { type: Boolean, default: false },
  placement: { type: String, default: 'bottomLeft' },
  filterCollectionFields: { type: Boolean, default: false },
  isArray: { type: Boolean, default: false },
  paramName: { type: String, default: null },
  field: { type: Object, default: null },
  isRelatedField: { type: Boolean, default: false },
  appendArrayIndex: { type: Boolean, default: null },
  isCondition: { type: Boolean, default: false },

  //when left side attribute field is array, but in reference we want to add reference of both array and non-fields
  skipArrayTypeCheck: { type: Boolean, default: false },
})

const emit = defineEmits([
  'update:modelValue',
  'change',
  'description',
  'loop-metadata',
  'add-array-reference',
  'attachment-reference',
  'flag-reference',
])

const drawerOpen = ref(false)
const selectedNodeId = ref(null)
const referencePath = ref([])
const referenceInput = ref('')
const rawValue = ref('')
const dynamicModels = ref({})
const loadingDynamicData = ref(false)
const currentRequest = ref(null)

const nodes = computed(() => {
  return getFilteredReferenceNodes({
    allNodes: canvasContext?.allNodes || [],
    selectedNode: canvasContext?.selectedNode,
    allConnections: canvasContext?.allConnections || [],
    workflowType: workflowContext?.workflow?.type,
    requireOutputModel: false,
  })
})

const selectedNode = computed(() => {
  return nodes.value.find((n) => n.nodeIdentifier === selectedNodeId.value)
})

const currentModelKey = computed(() => {
  if (!selectedNode.value || !selectedNode.value.output?.model) return null
  if (!referencePath.value.length)
    return selectedNode.value.output?.assetModel
      ? selectedNode.value.output?.assetModel
      : selectedNode.value.output?.model
  return referencePath.value[referencePath.value.length - 1].model
})

const resolvedModel = computed(() => {
  if (!currentModelKey.value) return null

  // For nodes with a typeId (service catalog, asset type, CMDB CI type)
  const params = dynamicParams.value
  if (params && params.targetModel && params.id) {
    const cacheKey = `${params.targetModel}:${params.id}`
    if (canvasContext?.customFieldsFetchedFor?.[cacheKey]) {
      // Cache stores the primary model object directly (slim format)
      const cached = canvasContext?.referenceDataCache?.[cacheKey]?.data
      if (cached) return cached
    }
    // Fall back to local dynamicModels (populated by checkAndFetchDynamicData)
    if (dynamicModels.value[currentModelKey.value]) {
      return dynamicModels.value[currentModelKey.value]
    }
  } else {
    // Base module fetch — cache key is just the moduleName
    const moduleName = workflowContext?.workflow?.moduleName
    if (moduleName && currentModelKey.value === moduleName) {
      const cacheKey = moduleName
      if (canvasContext?.customFieldsFetchedFor?.[cacheKey]) {
        // Cache stores the primary model object directly (slim format)
        const cached = canvasContext?.referenceDataCache?.[cacheKey]?.data
        if (cached) return cached
      }
    }
  }

  // Final fallback: static supportValueReferenceData (no custom fields)
  return canvasContext?.supportValueReferenceData?.models?.[currentModelKey.value] || null
})

function getReferenceModelByKey(modelKey) {
  if (!modelKey) return null
  return (
    dynamicModels.value?.[modelKey] ||
    canvasContext?.supportValueReferenceData?.models?.[modelKey] ||
    null
  )
}

// Build display segments for a reference path (e.g. ["reqNode", "365", "locationId"]).
// Walks the path segment by segment, mapping numeric custom-field dbKeys to their
// columnName and advancing into the model each field references — so custom fields
// at ANY depth resolve to a name instead of showing the raw id.
function resolveReferenceDisplayParts(parts) {
  const displayParts = [...parts]
  if (!parts.length) return displayParts

  const node = nodes.value.find((n) => n.nodeIdentifier === parts[0])
  if (!node) return displayParts
  if (node.title) displayParts[0] = node.title
  if (parts.length === 1) return displayParts

  const baseModelKey = node.output?.assetModel || node.output?.model
  let model =
    baseModelKey === 'plugin' || baseModelKey === 'loop_output'
      ? node.output
      : getReferenceModelByKey(baseModelKey)

  for (let i = 1; i < parts.length; i++) {
    const arrayIndex = parts[i].match(/(\[\d+\])$/)
    const fieldKey = parts[i].replace(/\[\d+\]$/, '')
    const field = (model?.fields || []).find((f) => String(f.dbKey) === fieldKey)

    // Show the field's display name (columnName) for every segment found in the model —
    // standard fields (e.g. "locationId" -> "Location") as well as numeric custom-field
    // ids. The raw key is kept only as a fallback when the field isn't found.
    if (field && field.columnName) {
      displayParts[i] = field.columnName + (arrayIndex ? arrayIndex[1] : '')
    }

    // Advance to the model this field points to so deeper segments resolve
    // against the correct (referenced) model rather than the base model.
    model = field?.referenceTo ? getReferenceModelByKey(field.referenceTo) : null
  }

  return displayParts
}

const isApprovalNode = computed(() => {
  if (!selectedNode.value) return false
  const config = selectedNode.value.configuration || {}
  return config.actionType === 'ManualApprovalAction'
})

const approvalStages = computed(() => {
  if (!isApprovalNode.value) return []
  const config = selectedNode.value.configuration || {}
  const actionData = config.actions?.[0] || {}
  return actionData.stages || []
})

const approvalNavigationLevel = computed(() => {
  if (!isApprovalNode.value) return -1
  return referencePath.value.filter((r) => r.isApprovalStage || r.isApprovalStageField).length
})

const shouldAppendArrayIndex = computed(() => {
  if (props.isArray) {
    return false
  }
  if (props.appendArrayIndex !== null) {
    return props.appendArrayIndex
  }
  const selectedReferenceNode = nodes.value.find((n) => n.nodeIdentifier === selectedNodeId.value)
  if (!selectedReferenceNode) return true
  return true
})

const selectedLabel = computed(() => {
  if (!rawValue.value) return ''

  const cleanValue = removeArrayIndexingForDisplay(rawValue.value)

  const parts = cleanValue.split('.')
  if (parts.length === 0) return ''

  return resolveReferenceDisplayParts(parts).join(' > ')
})

const loopNodeIndex = computed(() => {
  return nodes.value.findIndex((n) => n.type === 'loop')
})

const isChildNode = (node) => {
  const nodeIdx = nodes.value.findIndex((n) => n.id === node.id)
  if (nodeIdx === -1) return false
  const loopNodesBefore = nodes.value.slice(0, nodeIdx).filter((n) => n.type === 'loop')
  return loopNodesBefore.length >= 1
}

const isGrandchildNode = (node) => {
  const nodeIdx = nodes.value.findIndex((n) => n.id === node.id)
  if (nodeIdx === -1) return false
  const loopNodesBefore = nodes.value.slice(0, nodeIdx).filter((n) => n.type === 'loop')
  return loopNodesBefore.length >= 2
}

const dynamicParams = computed(() => {
  if (!currentModelKey.value || !selectedNode.value?.output) return {}

  const output = selectedNode.value.output

  const paramMappings = {
    request: {
      paramName: 'serviceCatalogId',
      id: output.serviceCatalogId,
      targetModel: 'request',
    },
    service_catalog: {
      paramName: 'serviceCatalogId',
      id: output.serviceCatalogId,
      targetModel: 'request',
    },
    [constants.ASSET_HARDWARE]: {
      paramName: 'assetCiTypeId',
      id: output.assetTypeId || output.softwareTypeId || output.typeId || output.ciTypeId,
      targetModel: output.assetModel || output.model,
    },
    [constants.ASSET_SOFTWARE]: {
      paramName: 'assetCiTypeId',
      id: output.assetTypeId || output.softwareTypeId || output.typeId || output.ciTypeId,
      targetModel: output.assetModel || output.model,
    },
    [constants.ASSET_NON_IT]: {
      paramName: 'assetCiTypeId',
      id: output.assetTypeId || output.softwareTypeId || output.typeId || output.ciTypeId,
      targetModel: output.assetModel || output.model,
    },
    [constants.CMDB]: {
      paramName: 'assetCiTypeId',
      id: output.ciTypeId,
      targetModel: output.assetModel || output.model,
    },
  }

  return paramMappings[currentModelKey.value] || {}
})

const breadcrumb = computed(() => {
  const node = selectedNode.value
  if (!node) return []
  const crumbs = [
    // Root crumb representing the node-selection step — clicking it returns to
    // the list of nodes.
    {
      label: t('node'),
      isNodeRoot: true,
    },
    {
      label: node.title || node.nodeIdentifier,
      model: node.output?.model,
      field: null,
    },
  ]
  for (const ref of referencePath.value) {
    let displayLabel = ref.fieldLabel
    if (!isNaN(ref.field) && ref.columnName) {
      displayLabel = ref.columnName
    }
    crumbs.push({
      label: displayLabel,
      model: ref.model,
      field: ref.inputVal,
    })
  }
  return crumbs
})

// The field of the deepest drilled level (null at the node's root attributes).
// Derived from referencePath, not breadcrumb[last], so the decorative "node"
// root crumb the redesign prepends can never skew field matching.
const currentLevelField = computed(() =>
  referencePath.value.length ? referencePath.value[referencePath.value.length - 1].inputVal : null
)

// Label shown next to the back chevron — the level you're currently viewing.
const headerLabel = computed(() => {
  if (referencePath.value.length) {
    const last = referencePath.value[referencePath.value.length - 1]
    return last.fieldLabel || last.columnName || ''
  }
  return selectedNode.value?.title || ''
})

function normalize(str) {
  if (!str) return ''
  return str.toLowerCase().replace(/_/g, '')
}

const customCollectionField = [
  'drop_down',
  'dropdown',
  'dependent',
  'multiSelectDropdown',
  'checkbox',
  'radio',
]

const EMAIL_INPUT_TYPES = ['emails', 'requesteremail', 'emailastext', 'email']

function isEmailInputType(type) {
  if (Array.isArray(type)) return type.some(isEmailInputType)
  return typeof type === 'string' && EMAIL_INPUT_TYPES.includes(type.toLowerCase())
}

function isEmailPairable(type) {
  if (!type) return true
  if (Array.isArray(type)) return type.some(isEmailPairable)
  return isEmailInputType(type) || (typeof type === 'string' && type.toLowerCase() === 'text')
}

function isEmailCompatible(targetType, fieldType) {
  return (
    (isEmailInputType(targetType) || isEmailInputType(fieldType)) &&
    isEmailPairable(targetType) &&
    isEmailPairable(fieldType)
  )
}

function isSameInputType(
  fieldInputType,
  targetInputType,
  isCondition = false,
  valueType = null,
  fieldPrimitiveType = null
) {
  // An attribute can declare MULTIPLE input types (array). Match if ANY of the
  // field's own types matches — this also keeps the string-only normalizers below
  // from ever receiving a non-string (array) and throwing `toLowerCase is not a function`.
  if (Array.isArray(fieldInputType)) {
    return fieldInputType.some((type) =>
      isSameInputType(type, targetInputType, isCondition, valueType, fieldPrimitiveType)
    )
  }
  if (Array.isArray(targetInputType)) {
    return targetInputType.some((type) =>
      isSameInputType(fieldInputType, type, isCondition, valueType, fieldPrimitiveType)
    )
  }

  if (isCondition) {
    const normalizeForCondition = (type) => {
      if (!type || typeof type !== 'string') return ''
      const normalized = type.toLowerCase()
      if (normalized === 'requester' || normalized === 'technician') return 'user'
      if (['technician_group', 'technicianGroup', 'techniciangroup'].includes(normalized))
        return 'technicianGroup'
      if (['radio', 'checkbox'].includes(normalized)) return 'dropdown'
      // url/currency collapse onto text/number, so they stay interchangeable with them —
      // the same normalization radio gets onto 'dropdown' (ACF_001).
      if (normalized === 'url') return 'text'
      if (normalized === 'currency') return 'number'
      if (['rich_text', 'richtextarea'].indexOf(normalized) >= 0) return 'richtextarea'
      if (EMAIL_INPUT_TYPES.includes(normalized)) return 'email'
      return normalized
    }
    return normalizeForCondition(fieldInputType) === normalizeForCondition(targetInputType)
  }

  const normalizeForAction = (type) => {
    if (!type || typeof type !== 'string') return ''
    const normalized = type.toLowerCase()
    if (['radio', 'checkbox'].includes(normalized)) return 'dropdown'
    if (normalized === 'url') return 'text'
    if (normalized === 'currency') return 'number'
    if (['rich_text', 'richtextarea'].indexOf(normalized) >= 0) return 'richtextarea'
    if (EMAIL_INPUT_TYPES.includes(normalized)) return 'email'
    return normalized
  }

  return (
    normalizeForAction(fieldInputType) === normalizeForAction(targetInputType) ||
    (targetInputType === 'text' &&
      valueType === 'string' &&
      fieldPrimitiveType === 'string' &&
      (!fieldInputType || customCollectionField.indexOf(fieldInputType) === -1))
  )
}

function isSameField(field, paramName = null) {
  if (!paramName) return false
  const leftSideField = isNaN(paramName) ? paramName : Number(paramName)
  const rightSideField = isNaN(field) ? field : Number(field)
  return leftSideField === rightSideField
}

function isPureCustomField(field) {
  if (Array.isArray(field)) {
    return field.some((f) => customCollectionField.indexOf(f) >= 0)
  }
  return customCollectionField.indexOf(field) >= 0
}

function isSameTypeField(
  field,
  inputType = null,
  isArray = false,
  isCondition = false,
  refPath = [],
  skipArrayTypeCheck = false
) {
  if (skipArrayTypeCheck) return true
  if (isCondition && isArray) return true
  if (isCondition) {
    return Boolean(field.collectionType) === Boolean(isArray)
  }

  // email-to-email allows cardinality mismatch — single refs get wrapped in
  // [value] for array targets and collection refs get [0] for single targets.
  if (isEmailCompatible(inputType, field.inputType)) return true

  const referenceField = () => {
    if (Array.isArray(inputType)) {
      return refPath.find((ref) =>
        inputType.some((type) => normalize(ref.inputVal) === normalize(type))
      )
    }
    return refPath.find((ref) => normalize(ref.inputVal) === normalize(inputType))
  }

  return (
    !inputType ||
    Boolean(field.collectionType) === Boolean(isArray) ||
    (referenceField() && Boolean(referenceField()?.collectionType) === Boolean(isArray))
  )
}

function NormalizeValueType(vtype) {
  if (['big_string'].includes(vtype)) return 'string'
  if (['integer'].includes(vtype)) return 'double'
  return vtype
}

// All asset types share one status/value set, and a service catalog node is a request —
// same collapse FlotoValueInput uses when resolving a field's option list.
function normalizeModule(moduleName) {
  if (!moduleName) return ''
  if (
    [
      constants.ASSET,
      constants.ASSET_HARDWARE,
      constants.ASSET_SOFTWARE,
      constants.ASSET_NON_IT,
      constants.ASSET_CONSUMABLE,
    ].includes(moduleName)
  ) {
    return constants.ASSET
  }
  if (moduleName === constants.SERVICE_CATALOG) return constants.REQUEST
  return moduleName
}
// Lookups whose records belong to one CONCRETE module — a hardware type is not a software
// type — so they opt out of the normalizeModule family collapse. Add an inputType here when
// its option list is partitioned per exact module rather than per module family.
const EXACT_MODULE_INPUT_TYPES = ['assetType']

const rawTargetModule = computed(
  () => canvasContext?.selectedNode?.moduleName || workflowContext?.workflow?.moduleName
)
const targetModule = computed(() => normalizeModule(rawTargetModule.value))

function wantsLookup(inputType, modelKey) {
  if (Array.isArray(inputType)) return inputType.some((t) => normalize(t) === normalize(modelKey))
  return Boolean(inputType) && normalize(inputType) === normalize(modelKey)
}

function isModuleCompatible(field) {
  if (!field.referenceTo || !targetModule.value) return true
  if (!getReferenceModelByKey(field.referenceTo)?.moduleScoped) return true
  // Only gate when the target wants THIS lookup. Scoping binds the record id, not the text
  // hanging off it, so a string attribute may still walk `<any module> > status > name`.
  if (!wantsLookup(props.inputType, field.referenceTo)) return true
  return EXACT_MODULE_INPUT_TYPES.includes(field.inputType)
    ? currentModelKey.value === rawTargetModule.value
    : normalizeModule(currentModelKey.value) === targetModule.value
}

const currentFields = computed(() => {
  if (!currentModelKey.value) return []

  if (isApprovalNode.value) {
    return getApprovalFields()
  }

  let model = null

  const { isCustomField = false } = props.field || {}

  if (
    ['serviceCatalogId', 'assetTypeId', 'ciTypeId'].some(
      (key) => key in (selectedNode.value?.output || {})
    )
  ) {
    // Use resolvedModel which prefers cached custom-field data
    model = resolvedModel.value
  } else if (currentModelKey.value === 'plugin') {
    model = selectedNode.value?.output
  } else if (currentModelKey.value === 'loop_output') {
    // For loop nodes, use the output fields directly (like plugin)
    model = selectedNode.value?.output
  } else {
    // Use resolvedModel which prefers cached custom-field data over static data
    model = resolvedModel.value
  }

  return ((model && model.fields) || []).filter((f) => {
    if (props.filterCollectionFields) {
      return f.collectionType && f.collectionType.trim() !== ''
    }

    if (props.expressionMode) return true

    if (currentModelKey.value === 'plugin' || currentModelKey.value === 'loop_output') {
      return true
    }

    if (
      f.referenceTo &&
      (!f.customField ||
        isSameTypeField(
          f,
          props.inputType,
          props.isArray,
          props.isCondition,
          referencePath.value,
          props.skipArrayTypeCheck
        ))
    ) {
      return true
    }

    if (
      !f.referenceTo &&
      // Root attributes level (no drill-down). Gate on referencePath, not
      // breadcrumb.length — the redesign prepends a decorative "node" root crumb,
      // so breadcrumb.length is 2 here, not 1.
      referencePath.value.length === 0 &&
      (!props.inputType ||
        (currentLevelField.value === null &&
          (isEmailCompatible(props.inputType, f.inputType) ||
            (props.isRelatedField && !f.inputType) ||
            (f.dbKey === 'id' &&
              !f.inputType &&
              wantsLookup(props.inputType, currentModelKey.value)) ||
            (f.inputType &&
              isSameInputType(
                f.inputType,
                props.inputType,
                props.isCondition,
                props.valueType,
                f.primitiveType
              ))))) &&
      (!f.primitiveType || NormalizeValueType(props.valueType) === f.primitiveType) &&
      (!isCustomField ||
        (!isPureCustomField(props.inputType)
          ? props.isRelatedField ||
            (isSameInputType(
              f.inputType,
              props.inputType,
              props.isCondition,
              props.valueType,
              f.primitiveType
            ) &&
              isSameTypeField(
                f,
                props.inputType,
                props.isArray,
                false,
                referencePath.value,
                props.skipArrayTypeCheck
              ))
          : true)) &&
      (props.isCondition
        ? isSameTypeField(
            f,
            props.inputType,
            props.isArray,
            props.isCondition,
            referencePath.value,
            props.skipArrayTypeCheck
          )
        : true) &&
      (!isCustomField ||
        (isPureCustomField(props.inputType)
          ? isSameField(f.dbKey, props.paramName) &&
            isSameTypeField(
              f,
              props.inputType,
              props.isArray,
              props.isCondition,
              referencePath.value,
              props.skipArrayTypeCheck
            )
          : true))
    ) {
      return true
    }

    if (
      !f.referenceTo &&
      // Drilled at least one level in. See note above: use referencePath depth,
      // not breadcrumb.length (which the extra "node" root crumb shifts by 1).
      referencePath.value.length > 0 &&
      (!props.inputType ||
        isEmailCompatible(props.inputType, f.inputType) ||
        (props.isCondition
          ? isSameInputType(
              props.inputType,
              currentLevelField.value,
              props.isCondition,
              props.valueType,
              f.primitiveType
            )
          : Array.isArray(props.inputType)
            ? props.inputType.some((type) => normalize(type) === normalize(currentLevelField.value))
            : normalize(props.inputType) === normalize(currentLevelField.value))) &&
      (!f.primitiveType || NormalizeValueType(props.valueType) === f.primitiveType) &&
      isSameTypeField(
        f,
        props.inputType,
        props.isArray,
        props.isCondition,
        referencePath.value,
        props.skipArrayTypeCheck
      )
    ) {
      return true
    }

    return false
  })
})

function matchesInputType(field) {
  if (!props.inputType) return true
  if (props.inputType === 'reference') return true // wildcard — show all fields
  return isSameInputType(
    field.inputType,
    props.inputType,
    props.isCondition,
    props.valueType,
    field.primitiveType
  )
}

function getApprovalFields() {
  const level = approvalNavigationLevel.value

  if (level === 0) {
    const model = canvasContext?.supportValueReferenceData?.models?.[currentModelKey.value]
    const serverFields = model?.fields || []
    return serverFields
      .filter((field) => {
        // Always keep navigation fields (stages drill-down) so user can navigate into stages
        if (field.referenceTo && field.inputType === 'approvalStage') return true
        // Filter direct leaf fields by inputType
        return matchesInputType(field)
      })
      .map((field) => {
        if (field.referenceTo && field.inputType === 'approvalStage') {
          return {
            ...field,
            isApprovalStageField: true,
            hasChildren: approvalStages.value.length > 0,
          }
        }
        return field
      })
  }

  if (level === 1 && referencePath.value.some((r) => r.isApprovalStageField)) {
    return approvalStages.value.map((stage, index) => ({
      dbKey: `stage_${index + 1}`,
      columnName: stage.subject || t('stage_number', { number: index + 1 }),
      inputType: 'approvalStage',
      stageIndex: index + 1,
      stageGuid: stage.guid,
      isApprovalStage: true,
      hasChildren: true,
      referenceTo: 'approvalStage',
    }))
  }

  if (level === 2) {
    const refModel = canvasContext?.supportValueReferenceData?.models?.approvalStage
    return (refModel?.fields || [])
      .filter((field) => matchesInputType(field))
      .map((field) => ({
        ...field,
        isStageField: true,
      }))
  }

  return []
}

function isDisabledNode(node) {
  if (node.output && node.output.model) return false
  return true
}

function openDrawer() {
  // Always open on the node-selection screen — don't auto-jump into a node.
  selectedNodeId.value = null
  drawerOpen.value = true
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
  if (node && node.nodeIdentifier) {
    selectedNodeId.value = node.nodeIdentifier
    if (currentModelKey.value === 'api' || currentModelKey.value === 'integration_plugin') {
      referenceInput.value = ''
    }
  }
}

// Append the popover to <body> so it floats above the node-edit drawer
// without being clipped by its overflow.
function getPopupContainer() {
  return document.body
}

// Only the explicit close button (or picking a value) dismisses the popover —
// ignore Ant's outside-click / esc close so the picker stays put while browsing.
function handlePopoverOpenChange(open) {
  if (open) drawerOpen.value = true
}

// Step back from a node's attributes to the node list (single-panel drill-down).
function backToNodes() {
  selectedNodeId.value = null
  referencePath.value = []
  referenceInput.value = ''
  fieldSearch.value = ''
  nodeSearch.value = ''
}

// Header back button: go up exactly ONE level — pop the last drilled reference,
// or return to the node list only when already at the node's root attributes.
function goBackOneStep() {
  if (referencePath.value.length > 0) {
    referencePath.value = referencePath.value.slice(0, -1)
  } else {
    backToNodes()
  }
}

function saveApiValue() {
  if (selectedNodeId.value && referenceInput.value) {
    const originalValue = `${selectedNodeId.value}.${referenceInput.value}`
    const wrappedValue = `$.ReferenceValueRest.{{${originalValue}}}`
    const finalValue = wrapReferenceForArrayOperator(wrappedValue, null)
    emit('update:modelValue', finalValue)
    emit('change', finalValue)
    drawerOpen.value = false
  }
}

// A reference resolves to an array only when the selected field (or any item
// in the traversed path) is a collection — i.e. has a non-empty `collectionType`.
function isReferenceValueSingle(attr) {
  const pathHasCollection = referencePath.value.some(
    (ref) => ref.collectionType && String(ref.collectionType).trim() !== ''
  )
  const attrHasCollection = !!(
    attr &&
    attr.collectionType &&
    String(attr.collectionType).trim() !== ''
  )
  return !(pathHasCollection || attrHasCollection)
}

// When the left-side operator expects an array (`props.isArray`, e.g. in/not_in)
// but the chosen reference points to a single value, wrap the reference token in
// an array so the backend always receives a list. Collection references are sent
// as-is since they already resolve to an array.
function wrapReferenceForArrayOperator(wrappedValue, attr) {
  if (props.isArray && isReferenceValueSingle(attr)) {
    return [wrappedValue]
  }
  return wrappedValue
}

function handleSelectAttribute(attr) {
  if (!selectedNode.value || attr.moduleBlocked || attr.depthBlocked) return

  if (props.filterCollectionFields) {
    // Fall through to selection
  } else if (attr.isApprovalStageField) {
    referencePath.value.push({
      model: 'approval_stages',
      field: attr.dbKey,
      inputVal: attr.inputType,
      isApprovalStageField: true,
      referenceTo: attr.referenceTo,
      fieldLabel: attr.columnName,
    })
    return
  } else if (attr.isApprovalStage) {
    referencePath.value.push({
      model: 'approval_stage',
      field: `approvalStage.[${attr.stageIndex}]`,
      dbKey: `approvalStage.[${attr.stageIndex}]`,
      inputVal: attr.inputType,
      stageIndex: attr.stageIndex,
      stageGuid: attr.stageGuid,
      isApprovalStage: true,
      referenceTo: attr.referenceTo,
      fieldLabel: attr.columnName,
    })
    return
  } else if (attr.isStageField) {
    const stageRef = referencePath.value.find((r) => r.isApprovalStage)
    const stageIndex = stageRef?.stageIndex ?? 1
    const nodeIdentifier = selectedNode.value.nodeIdentifier
    const fieldPath = `approvalStage.${stageIndex}.${attr.dbKey}`
    const originalValue = `${nodeIdentifier}.${fieldPath}`
    const wrappedValue = `$.ReferenceValueRest.{{${originalValue}}}`

    const stageName = stageRef?.fieldLabel || t('stage_number', { number: stageIndex })
    emit(
      'description',
      `${selectedNode.value.title || nodeIdentifier} > ${stageName} > ${attr.columnName}`
    )

    const finalValue = wrapReferenceForArrayOperator(wrappedValue, attr)
    emit('update:modelValue', finalValue)
    emit('change', finalValue)
    drawerOpen.value = false
    return
  } else if (attr.referenceTo) {
    // Never fall through to leaf selection for a drill-in field: emitting it would
    // reference the record itself, which the resolver cannot turn into a value.
    if (referencePath.value.length >= MAX_REFERENCE_DEPTH) return
    referencePath.value.push({
      model: attr.referenceTo,
      field: attr.dbKey || attr.columnName,
      inputVal: attr.inputType,
      dbKey: attr.dbKey,
      collectionType: attr.collectionType,
      fieldLabel: attr.columnName,
    })
    return
  }

  const nodeIdentifier = selectedNode.value.nodeIdentifier
  const path = [nodeIdentifier]

  for (const ref of referencePath.value) {
    path.push(ref.dbKey)
    if (shouldAppendArrayIndex.value && ref.collectionType && ref.collectionType.trim() !== '') {
      const lastIdx = path.length - 1
      path[lastIdx] = `${path[lastIdx]}[0]`
    }
  }

  path.push(attr.dbKey || attr.columnName)
  if (shouldAppendArrayIndex.value && attr.collectionType && attr.collectionType.trim() !== '') {
    const lastIdx = path.length - 1
    path[lastIdx] = `${path[lastIdx]}[0]`
  }

  const originalValue = path.join('.')
  const wrappedValue = `$.ReferenceValueRest.{{${originalValue}}}`

  if (props.filterCollectionFields) {
    const metadata = extractLoopMetadata(attr)
    emit('loop-metadata', metadata)
  }

  emitCustomDescription(originalValue)

  if (props.expressionMode) {
    const expressionData = {
      value: wrappedValue,
      type: attr.primitiveType || 'string',
      ...attr,
    }
    emit('update:modelValue', expressionData)
  } else {
    if (props.isArray) {
      emit('add-array-reference', true)
    }
    // When the picked field's lazyReference declares an attachment output (e.g. solution ->
    // solutionFileAttachments), emit that sibling attachment reference FIRST so the consumer can set it
    // together with the value below.
    const outputs = attr.lazyReference?.outputs || []
    const attachmentOutput = outputs.find((out) => out.type === 'attachment')
    if (attachmentOutput?.key) {
      emit(
        'attachment-reference',
        `$.ReferenceValueRest.{{${nodeIdentifier}.${attachmentOutput.key}}}`
      )
    }
    // Same for a boolean output (e.g. latest note -> its mark-as-first-response flag).
    const flagOutput = outputs.find((out) => out.type === 'boolean')
    if (flagOutput?.key) {
      emit('flag-reference', `$.ReferenceValueRest.{{${nodeIdentifier}.${flagOutput.key}}}`)
    }
    const finalValue = wrapReferenceForArrayOperator(wrappedValue, attr)
    emit('update:modelValue', finalValue)
    emit('change', finalValue)
  }

  drawerOpen.value = false
}

function emitCustomDescription(originalValue) {
  if (!originalValue) return

  const parts = originalValue.split('.')
  if (parts.length === 0) return

  const node = nodes.value.find((n) => n.nodeIdentifier === parts[0])
  if (!node) return

  emit('description', resolveReferenceDisplayParts(parts).join(' > '))
}

function extractLoopMetadata(finalAttr) {
  let collectionModel = null
  let referenceTo = null
  let valueType = finalAttr.primitiveType || finalAttr.inputType || 'string'

  if (finalAttr.collectionType && finalAttr.collectionType.trim() !== '') {
    collectionModel = finalAttr.referenceTo || currentModelKey.value
    referenceTo = finalAttr.referenceTo
  }

  return {
    model: collectionModel,
    referenceTo: referenceTo,
    valueType: valueType,
    originalField: {
      columnName: finalAttr.columnName,
      dbKey: finalAttr.dbKey || finalAttr.columnName,
      inputType: finalAttr.inputType,
      primitiveType: finalAttr.primitiveType,
    },
  }
}

function handleBreadcrumbClick(idx) {
  // idx 0 = the "node" root crumb → back to the node list.
  // idx 1 = the node's own attributes (referencePath emptied).
  // idx N = drilled N-1 levels deep.
  if (idx === 0) {
    backToNodes()
    return
  }
  referencePath.value = referencePath.value.slice(0, idx - 1)
}

async function checkAndFetchDynamicData() {
  if (!selectedNode.value?.output) return

  if (
    ['serviceCatalogId', 'assetTypeId', 'softwareTypeId', 'typeId', 'ciTypeId'].some(
      (key) => key in selectedNode.value.output
    )
  ) {
    const params = dynamicParams.value
    if (params.paramName && params.id) {
      if (currentRequest.value === params.id) return
      currentRequest.value = params.id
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
        loadingDynamicData.value = true
        await canvasContext.fetchReferenceData(modelKey)
      } catch (e) {
        // silent
      } finally {
        loadingDynamicData.value = false
        currentRequest.value = null
      }
    }
  }
}

// Fetch dynamic data via centralized cache
async function fetchDynamicData(params) {
  if (!currentModelKey.value || !params.targetModel || !params.id) return

  loadingDynamicData.value = true

  try {
    // Use centralized cache via canvasContext
    const response = await canvasContext.fetchReferenceData(
      params.targetModel,
      params.id,
      params.paramName
    )

    // Extract the specific target model data from the response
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
        selectedNode.value.specificModelToken = `${params.targetModel}:${params.id}`
      }
    }
  } catch (error) {
    console.error(`Failed to fetch dynamic data for ${params.targetModel}=${params.id}`, error)
  } finally {
    loadingDynamicData.value = false
  }
}

// Watchers
watch(
  () => props.modelValue,
  (newVal) => {
    // Only a REFERENCE-origin value (the wrapped `$.ReferenceValueRest.{{…}}` token) is
    // shown here. A plain Direct value or an Expression object belongs to a different
    // origin, so it's ignored (empty) rather than displayed as a bogus reference path.
    let raw = ''
    if (typeof newVal === 'string') {
      const match = newVal.match(/^\$\.ReferenceValueRest\.\{\{(.+)\}\}$/)
      raw = match ? match[1] : ''
    } else if (Array.isArray(newVal) && newVal.length > 0) {
      const firstElement = newVal[0]
      if (typeof firstElement === 'string') {
        const match = firstElement.match(/^\$\.ReferenceValueRest\.\{\{(.+)\}\}$/)
        raw = match ? match[1] : ''
      }
    }
    rawValue.value = raw

    if (raw && raw.includes('.')) {
      const [nodeId, ...rest] = raw.split('.')
      selectedNodeId.value = nodeId

      if (currentModelKey.value === 'api' || currentModelKey.value === 'integration_plugin') {
        referenceInput.value = rest.join('.')
      }
    }
  },
  { immediate: true }
)

watch(selectedNodeId, () => {
  referencePath.value = []
  currentRequest.value = null
  checkAndFetchDynamicData()
})

watch(drawerOpen, (val) => {
  if (val && nodes.value && nodes.value.length > 0) {
    if (
      val &&
      (currentModelKey.value === 'api' || currentModelKey.value === 'integration_plugin') &&
      typeof rawValue.value === 'string' &&
      rawValue.value.includes('.')
    ) {
      const parts = rawValue.value.split('.')
      referenceInput.value = parts.slice(1).join('.')
    }
  }
})

watch(currentModelKey, () => {
  checkAndFetchDynamicData()
})

// Clear the per-step field search whenever the selected node or drill depth
// changes — otherwise a search used to FIND a field (e.g. "assignee") persists
// after drilling into it and filters out all of its nested attributes
// (id/name/…), so the next level shows "No attributes found". Also reset the
// list scroll so each new level starts at the top.
watch([selectedNodeId, () => referencePath.value.length], () => {
  fieldSearch.value = ''
  nextTick(() => {
    if (bodyScrollRef.value) bodyScrollRef.value.scrollTop = 0
  })
})

onMounted(() => {
  nextTick(() => {
    if (selectedNodeId.value && currentModelKey.value) {
      checkAndFetchDynamicData()
    }
  })
})

defineExpose({ openDrawer })
</script>

<style lang="less" scoped src="./reference-field-selector.less"></style>

<!-- Non-scoped: the MPopover content is teleported to <body> (get-popup-container),
     so its rules live here rooted under the .wf-ref-popover-overlay class. -->
<style lang="less" src="./referenceFieldSelectorOverlay.less"></style>

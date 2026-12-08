<template>
  <div>
    <!-- Wait Type Selector -->
    <FlotoFormItem id="wait-type-input" :label="t('wait_type')" :model-value="waitType">
      <FlotoDropdownPicker v-model="waitType" as-input :options="waitTypeOptions">
        <template #menu-item="{ item, selectItem }">
          <MPopover
            trigger="hover"
            placement="left"
            overlay-class-name="wf-info-overlay"
            :get-popup-container="bodyContainer"
          >
            <template #trigger>
              <span class="mx-1 block flex-1 text-ellipsis" @click.stop="selectItem(item)">
                {{ item.label || item.name }}
              </span>
            </template>
            <template #content>
              <WfNodeInfoPopover
                :title="item.name || item.label"
                :description="item.description"
                :how-to-use="item.howToUse"
                :output="item.output"
                tail="none"
              />
            </template>
          </MPopover>
        </template>
      </FlotoDropdownPicker>
    </FlotoFormItem>

    <!-- Time-based waiting (original functionality) -->
    <template v-if="waitType === 'time'">
      <FlotoFormItem id="value-input" :label="__t('timeField')" :model-value="timeField">
        <SelectorCombo
          v-model="timeField"
          :value-origin-type="durationValueOriginType"
          class="w-full"
          @update:value-origin-type="durationValueOriginType = $event"
        >
          <template v-slot:direct>
            <div class="flex-grow">
              <FlotoDatePicker class="date-picker" v-model="timeField" placement="leftBottom" />
            </div>
          </template>
          <template v-slot:reference>
            <ReferenceFieldSelector
              v-model="timeField"
              :placeholder="tc('select')"
              input-type="date"
              value-type="long"
              :drawer-title="t('select_attribute')"
            />
          </template>
          <template v-slot:expression>
            <ExpressionBuilder v-model="timeField" :placeholder="tc('value')" />
          </template>
        </SelectorCombo>
      </FlotoFormItem>
    </template>

    <!-- Condition-based waiting using IfElseList -->
    <template v-else-if="waitType === 'wait_until_condition_met'">
      <FlotoContentLoader v-if="isInitializing" />
      <FlotoFormItem
        v-else
        v-model="conditionGroups"
        vid="wait-until-condition"
        rules="required_list_with_none"
        :validation-label="tc('condition')"
      >
        <IfElseList
          ref="ifElseListRef"
          qual-type="batchQual"
          :model-value="conditionGroups"
          :operators="conditionOperators"
          :module-name="workflowContext?.workflow?.moduleName"
          :sub-module-name="workflowContext?.subModuleName"
          :qualification-options="qualificationOptions"
          :use-description="true"
          show-labels
          :condition-size="4"
          :operator-size="3"
          :value-size="5"
          :max-allowed-groups="0"
          hide-execution-reference
          :excluded-status="['not_requested']"
          @update:model-value="handleConditionChange"
          @description-change="handleConditionDescriptionChange"
        >
          <!-- Left-side: Reference only (no direct option) -->
          <template v-slot:qualification-picker="{ value: operand, change, archivedLabel }">
            <LeftSideReferenceSelector
              :model-value="operand.qualification"
              :archived-label="archivedLabel"
              :placeholder="tc('select')"
              :drawer-title="t('select_attribute')"
              @field-selected="(meta) => handleFieldSelected(operand, change, meta)"
            />
          </template>
        </IfElseList>
      </FlotoFormItem>

      <!-- Max Wait Time Section (Optional) -->
      <FlotoFormItem
        :rules="
          maxWaitTimeValueOriginType === 'direct'
            ? {
                max_value:
                  maxWaitTimeUnit === 'days' ? 365 : maxWaitTimeUnit === 'minutes' ? 60 : 24,
              }
            : {}
        "
        :label="__t('max_wait_time')"
        :model-value="maxWaitTime"
      >
        <div class="flex items-center w-full">
          <div class="flex-grow pr-2">
            <SelectorCombo
              v-model="maxWaitTime"
              :value-origin-type="maxWaitTimeValueOriginType"
              class="w-full"
              @update:value-origin-type="maxWaitTimeValueOriginType = $event"
            >
              <template v-slot:direct>
                <div class="flex-grow">
                  <FlotoEstimatedTimePicker
                    v-model="maxWaitTime"
                    :time-unit="maxWaitTimeUnit"
                    as-input
                    :allowed-units="['hours', 'days', 'minutes']"
                    @update:time-unit="maxWaitTimeUnit = $event"
                  />
                </div>
              </template>
              <template v-slot:reference>
                <ReferenceFieldSelector
                  v-model="maxWaitTime"
                  :placeholder="tc('select')"
                  input-type="number"
                  value-type="double"
                  :drawer-title="t('select_attribute')"
                />
              </template>
              <template v-slot:expression>
                <ExpressionBuilder v-model="maxWaitTime" :placeholder="tc('value')" />
              </template>
            </SelectorCombo>
          </div>
          <!-- Unit selector for non-direct modes -->
          <div v-if="maxWaitTimeValueOriginType !== 'direct'" class="w-24">
            <FlotoDropdownPicker
              v-model="maxWaitTimeUnit"
              as-input
              class="w-full"
              :options="maxWaitTimeUnitOptions"
              :placeholder="tc('select')"
            />
          </div>
        </div>
      </FlotoFormItem>

      <!-- Execute On (Based on) - only shown when maxWaitTime is set -->
      <template v-if="hasMaxWaitTime">
        <FlotoFormItem :label="__t('executeOn')" :model-value="executeOn">
          <MRadioGroup
            v-model="executeOn"
            as-button
            class="wf-segment"
            :options="executeOnOptions"
          />
        </FlotoFormItem>

        <!-- Business Hours Options -->
        <template v-if="executeOn === 'business_hours'">
          <!-- Business Hours Type selection (only for request/service catalog modules) -->
          <template v-if="showBusinessHoursType">
            <FlotoFormItem :label="__t('business_hours_type')" :model-value="businessHoursType">
              <MRadioGroup v-model="businessHoursType" :options="businessHoursTypeOptions" />
            </FlotoFormItem>

            <!-- Business Hours Dropdown (when select_business_hours is chosen) -->
            <FlotoFormItem
              v-if="businessHoursType === 'select_business_hours'"
              :label="__t('business_hours')"
              :model-value="businessHours"
            >
              <FlotoBusinessHourPicker v-model="businessHours" />
            </FlotoFormItem>
          </template>

          <!-- For other modules: Just show business hours picker (no type selection) -->
          <template v-else>
            <FlotoFormItem :label="__t('business_hours')" :model-value="businessHours">
              <FlotoBusinessHourPicker v-model="businessHours" />
            </FlotoFormItem>
          </template>
        </template>
      </template>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick, inject, defineAsyncComponent } from 'vue'
import { useModelFields } from '../../composables/useModelField'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import ReferenceFieldSelector from '../reference-field-selector.vue'
import SelectorCombo from '../selector-combo.vue'
import IfElseList from '../if_else/if-else-list.vue'
import WfNodeInfoPopover from '../../new-ui/WfNodeInfoPopover.vue'
import LeftSideReferenceSelector from './left-side-reference-selector.vue'
import {
  formatReferenceForDescription,
  convertExpressionToDisplay,
} from '../helpers/description-format'
import { formatDateTime } from '@utils/date'

const ExpressionBuilder = defineAsyncComponent(
  () => import('../expression-builder/expressionBuilder.vue')
)

defineOptions({ name: 'WaitForUntilInput' })

const { t, tc, __t } = useI18n()

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['update:modelValue', 'description-change'])

const isInitializing = ref(true)
const dynamicQualificationOptions = ref([])
const nodeSpecificModels = ref({})
const ifElseListRef = ref(null)

const bodyContainer = () => document.body

const waitTypeOptions = computed(() => [
  {
    value: 'time',
    label: t('wait_for_time'),
    name: t('wait_for_time'),
    description: t('wait_for_time_description'),
    howToUse: t('wait_for_time_how_to_use'),
    output: t('wait_for_time_output'),
  },
  {
    value: 'wait_until_condition_met',
    label: t('wait_for_condition'),
    name: t('wait_for_condition'),
    description: t('wait_for_condition_description'),
    howToUse: t('wait_for_condition_how_to_use'),
    output: t('wait_for_condition_output'),
  },
])

const executeOnOptions = computed(() => [
  { value: 'calendar_hours', label: t('calendar_hours') },
  { value: 'business_hours', label: t('business_hours') },
])

const businessHoursTypeOptions = computed(() => [
  { value: 'select_business_hours', label: t('select_business_hours') },
  { value: 'auto_technician_group', label: t('auto_select_based_on_technician_group') },
])

const maxWaitTimeUnitOptions = computed(() => [
  { value: 'minutes', label: tc('minute', 2) },
  { value: 'hours', label: tc('hour', 2) },
  { value: 'days', label: tc('day', 2) },
])

const waitType = computed({
  get() {
    return (props.modelValue || {}).waitType || 'time'
  },
  set(newWaitType) {
    const currentValue = props.modelValue || {}
    const oldWaitType = currentValue.waitType

    if (oldWaitType !== newWaitType) {
      let clearedData = { ...currentValue, waitType: newWaitType }

      if (newWaitType === 'wait_until_condition_met') {
        clearedData = {
          ...clearedData,
          timeField: undefined,
          durationValueOriginType: undefined,
        }
      } else {
        clearedData = {
          ...clearedData,
          condition: undefined,
          maxWaitTime: undefined,
          maxWaitTimeUnit: undefined,
          maxWaitTimeValueOriginType: undefined,
        }
        dynamicQualificationOptions.value = []
      }

      emit('update:modelValue', clearedData)
    } else {
      emit('update:modelValue', { ...currentValue, waitType: newWaitType })
    }
  },
})

const {
  timeField,
  durationValueOriginType,
  maxWaitTimeUnit,
  maxWaitTimeValueOriginType,
  businessHoursType,
} = useModelFields(props, emit, [
  ['timeField', { fallback: '' }],
  ['durationValueOriginType', { fallback: '' }],
  ['maxWaitTimeUnit', { fallback: 'hours' }],
  ['maxWaitTimeValueOriginType', { fallback: 'direct' }],
  'businessHoursType',
])

const conditionGroups = computed(() => (props.modelValue || {}).condition?.groups || [])
const conditionOperators = computed(() => (props.modelValue || {}).condition?.operators || [])

const qualificationOptions = computed(() => dynamicQualificationOptions.value)

const node = computed(() => canvasContext?.selectedNode)

const showBusinessHoursType = computed(() => {
  const moduleName = workflowContext?.workflow?.moduleName || ''
  return (
    [
      constants.REQUEST,
      constants.SERVICE_CATALOG,
      constants.PROBLEM,
      constants.CHANGE,
      constants.RELEASE,
    ].indexOf(moduleName) >= 0 && workflowContext?.workflow?.type !== 'periodic'
  )
})

const maxWaitTime = computed({
  get() {
    return (props.modelValue || {}).maxWaitTime || 0
  },
  set(maxWaitTime) {
    const payload = { ...(props.modelValue || {}), maxWaitTime }
    if (maxWaitTime > 0) {
      if (!payload.maxWaitTimeUnit) {
        payload.maxWaitTimeUnit = 'hours'
      }
      if (!payload.executeOn) {
        payload.executeOn = 'calendar_hours'
      }
    }
    emit('update:modelValue', payload)
  },
})

const executeOn = computed({
  get() {
    return (props.modelValue || {}).executeOn
  },
  set(newExecuteOn) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      executeOn: newExecuteOn,
      ...(newExecuteOn === 'business_hours' && !(props.modelValue || {}).businessHoursType
        ? { businessHoursType: 'select_business_hours' }
        : {}),
    })
  },
})

const businessHours = computed({
  get() {
    return (props.modelValue || {}).businessHours || null
  },
  set(businessHours) {
    emit('update:modelValue', { ...(props.modelValue || {}), businessHours })
  },
})

const hasMaxWaitTime = computed(() => {
  const val = maxWaitTime.value
  if (val === null || val === undefined || val === '') return false
  if (typeof val === 'number') return val > 0
  if (typeof val === 'string') return val.length > 0
  if (typeof val === 'object') return true
  return false
})

watch(
  () => props.modelValue,
  () => {
    if (isInitializing.value) return
    emitDescription()
  },
  { deep: true }
)

onMounted(() => {
  nextTick(() => {
    fetchAllRequiredData()
      .then(() => {
        initializeFromSavedConditions()
      })
      .finally(() => {
        isInitializing.value = false
      })
  })
})

async function fetchAllRequiredData() {
  const groups = conditionGroups.value || []
  if (!groups.length) return Promise.resolve()

  const uniqueRequests = new Map()

  for (const group of groups) {
    for (const op of group.operands || []) {
      if (!op.qualification || op.qualificationOriginType !== 'reference') continue

      const match = op.qualification.match(/^\$\.ReferenceValueRest\.\{\{([^.]+)\.(.+)\}\}$/)
      if (!match) continue

      const nodeId = match[1]
      const nodeObj = (canvasContext?.allNodes || []).find((n) => n.nodeIdentifier === nodeId)

      if (!nodeObj || !nodeObj.output) continue

      if (!nodeObj || !nodeObj.output) continue

      if (nodeSpecificModels.value[nodeId]) continue

      const output = nodeObj.output
      const modelKey = output.assetModel || output.model

      let params = null
      const typeId = output.assetTypeId || output.softwareTypeId || output.typeId
      if (typeId && modelKey) {
        params = {
          paramName: 'assetCiTypeId',
          id: typeId,
          targetModel: modelKey,
        }
      } else if (output.ciTypeId && modelKey) {
        params = {
          paramName: 'assetCiTypeId',
          id: output.ciTypeId,
          targetModel: output.assetModel || output.model,
        }
      } else if (
        output.serviceCatalogId &&
        (nodeObj.moduleName === constants.SERVICE_CATALOG ||
          workflowContext?.workflow?.moduleName === constants.SERVICE_CATALOG ||
          output.model === constants.REQUEST ||
          output.model === constants.SERVICE_CATALOG)
      ) {
        params = {
          paramName: 'serviceCatalogId',
          id: output.serviceCatalogId,
          // Catalog custom fields live in the request model (same as left-side-reference-selector).
          targetModel:
            output.model === constants.SERVICE_CATALOG ? constants.REQUEST : output.model,
        }
      }

      if (params) {
        // Optimization: Check if data is already attached to the node (Shared Cache)
        if (
          nodeObj.specificModel &&
          nodeObj.specificModelToken === `${params.paramName}:${params.id}`
        ) {
          nodeSpecificModels.value[nodeId] = nodeObj.specificModel
          continue // Skip adding request
        }

        const key = `${params.targetModel}:${params.id}`
        if (!uniqueRequests.has(key)) {
          uniqueRequests.set(key, { params, nodeIds: new Set() })
        }
        uniqueRequests.get(key).nodeIds.add(nodeId)
      } else if (modelKey) {
        // No typeId — fetch base module data (e.g. problem, request without SC)
        // Only fetch if not already cached with custom fields
        if (!canvasContext?.customFieldsFetchedFor?.[modelKey]) {
          const baseKey = modelKey
          if (!uniqueRequests.has(baseKey)) {
            uniqueRequests.set(baseKey, {
              params: { targetModel: modelKey, id: null },
              nodeIds: new Set(),
            })
          }
          uniqueRequests.get(baseKey).nodeIds.add(nodeId)
        }
      }
    }
  }

  if (uniqueRequests.size === 0) return Promise.resolve()

  const promises = []

  uniqueRequests.forEach((requestData) => {
    const { params, nodeIds } = requestData

    const p = (async () => {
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
          nodeIds.forEach((nid) => {
            nodeSpecificModels.value[nid] = modelData

            const nodeObj = (canvasContext?.allNodes || []).find((n) => n.nodeIdentifier === nid)
            if (nodeObj) {
              nodeObj.specificModel = modelData
              nodeObj.specificModelToken = `${params.paramName}:${params.id}`
            }
          })
        }
      } catch (error) {
        console.error(`Failed to fetch specific data for ${params.targetModel}:${params.id}`, error)
      }
    })()

    promises.push(p)
  })

  await Promise.all(promises)
}

// Only a loaded field list that includes custom fields can prove a field was deleted.
function findArchivedField(nodeObj, nodeId, fieldPath) {
  if (!nodeObj?.output || !fieldPath || fieldPath.includes('[')) return null
  const fieldId = fieldPath.split('.').pop()
  if (!/^\d+$/.test(fieldId)) return null

  const { output } = nodeObj
  const modelKey = output.assetModel || output.model
  const needsTypeId = [
    'serviceCatalogId',
    'assetTypeId',
    'softwareTypeId',
    'typeId',
    'ciTypeId',
  ].some((key) => output[key])
  let fields = nodeSpecificModels.value[nodeId]?.qualifications
  if (!fields && !needsTypeId && canvasContext?.customFieldsFetchedFor?.[modelKey]) {
    fields = canvasContext.supportValueReferenceData?.models?.[modelKey]?.qualifications
  }
  if (!fields?.length || fields.some((q) => String(q.value).split('.').pop() === fieldId)) {
    return null
  }
  return { fieldId, catalogItemId: output.serviceCatalogId }
}

function initializeFromSavedConditions() {
  const groups = conditionGroups.value || []
  if (!groups.length) return

  const assetTypes = [
    constants.ASSET_HARDWARE,
    constants.ASSET_SOFTWARE,
    constants.ASSET_NON_IT,
    constants.ASSET_CONSUMABLE,
  ]

  for (const group of groups) {
    for (const op of group.operands || []) {
      if (!op.qualification || op.qualificationOriginType !== 'reference') continue
      if (dynamicQualificationOptions.value.some((o) => o.value === op.qualification)) continue

      const match = op.qualification.match(/^\$\.ReferenceValueRest\.\{\{([^.]+)\.(.+)\}\}$/)
      const nodeId = match?.[1]
      const fieldPath = match?.[2]
      const nodeObj =
        nodeId && (canvasContext?.allNodes || []).find((n) => n.nodeIdentifier === nodeId)
      const mod =
        nodeObj?.output?.model || nodeObj?.moduleName || workflowContext?.workflow?.moduleName
      const nodeMod = assetTypes.includes(mod) ? constants.ASSET : mod

      let operators = []
      let options = []
      let inputType = op.inputType
      let valueType = op.valueType
      let label = op.leftOperandLabel || op.qualification

      const archivedField = findArchivedField(nodeObj, nodeId, fieldPath)
      if (archivedField) {
        dynamicQualificationOptions.value.push({
          value: op.qualification,
          isArchivedField: true,
          ...archivedField,
          lookupModule: archivedField.catalogItemId ? constants.SERVICE_CATALOG : nodeMod,
        })
        continue
      }

      if (mod && fieldPath) {
        if (nodeId && nodeSpecificModels.value[nodeId]) {
          const model = {
            qualifications: nodeSpecificModels.value[nodeId].qualifications || [],
          }

          const actualFieldKey = fieldPath.includes('.') ? fieldPath.split('.').pop() : fieldPath

          const candidates = new Set([fieldPath, actualFieldKey])

          if (fieldPath.includes('.')) {
            candidates.add(`${fieldPath.split('.')[0]}.${actualFieldKey}`)
          }

          const qual = model.qualifications.find((q) => candidates.has(String(q.value)))

          if (qual) {
            operators = qual.operators || []
            options = qual.options || []
            inputType = qual.inputType || inputType
            valueType = qual.valueType || valueType
            label = qual.label || label
          }
        }

        if (!operators.length) {
          const modelsToTry = new Set([mod])
          if (nodeMod) modelsToTry.add(nodeMod)

          if (nodeMod === constants.ASSET) {
            const prefix = fieldPath.includes('.') ? fieldPath.split('.')[0] : ''
            if (prefix === constants.ASSET) {
              assetTypes.forEach((t) => modelsToTry.add(t))
            } else if (assetTypes.includes(prefix)) {
              modelsToTry.add(prefix)
            }
          }

          let qual = null
          for (const modelKey of modelsToTry) {
            const model = canvasContext?.supportValueReferenceData?.models?.[modelKey]
            if (!model?.qualifications) continue

            const actualFieldKey = fieldPath.includes('.') ? fieldPath.split('.').pop() : fieldPath

            const candidates = new Set([fieldPath, actualFieldKey, `${modelKey}.${actualFieldKey}`])

            if (mod && mod !== modelKey) {
              candidates.add(`${mod}.${actualFieldKey}`)
            }

            if (fieldPath.includes('.')) {
              candidates.add(`${fieldPath.split('.')[0]}.${actualFieldKey}`)
            }

            qual = model.qualifications.find((q) => candidates.has(String(q.value)))
            if (qual) break
          }

          if (qual) {
            operators = qual.operators || []
            options = qual.options || []
            inputType = qual.inputType || inputType
            valueType = qual.valueType || valueType
            label = qual.label || label
          }
        }
      }

      if (!operators.length) {
        operators = getDefaultOperators(inputType)
      }

      dynamicQualificationOptions.value.push({
        value: op.qualification,
        label,
        text: label,
        inputType,
        valueType,
        operators,
        options,
        nodeModuleName: nodeMod,
        nodeSubModuleName: nodeObj?.output?.assetModel || nodeMod,
      })
    }
  }
  dynamicQualificationOptions.value = [...dynamicQualificationOptions.value]
}

function handleConditionChange(conditionData) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    condition: conditionData,
  })
}

function handleConditionDescriptionChange(description) {
  if (typeof description === 'string' && description.trim().length === 0) {
    return
  }
  const fullDescription = t('wait_until_description', { description })
  emit('description-change', fullDescription)
}

function handleFieldSelected(operand, change, fieldMeta) {
  const qualValue = fieldMeta.referenceValue

  const existingIdx = dynamicQualificationOptions.value.findIndex((o) => o.value === qualValue)
  const assetTypes = [
    constants.ASSET_HARDWARE,
    constants.ASSET_SOFTWARE,
    constants.ASSET_NON_IT,
    constants.ASSET_CONSUMABLE,
  ]
  const mod =
    fieldMeta.nodeModuleName || fieldMeta.nodeOutput?.model || fieldMeta.nodeOutput?.moduleName
  const nodeMod = assetTypes.includes(mod) ? constants.ASSET : mod

  const qualOption = {
    value: qualValue,
    label: fieldMeta.fieldName,
    text: fieldMeta.fieldName,
    inputType: fieldMeta.inputType,
    valueType: fieldMeta.valueType,
    operandType: fieldMeta.operandType,
    operators: fieldMeta.operators || getDefaultOperators(fieldMeta.inputType),
    options: fieldMeta.options || [],
    nodeIdentifier: fieldMeta.nodeOutput?.nodeIdentifier,
    nodeModuleName: nodeMod,
    nodeSubModuleName: fieldMeta.nodeOutput?.assetModel || fieldMeta.nodeOutput?.model,
  }

  if (existingIdx === -1) dynamicQualificationOptions.value.push(qualOption)
  else dynamicQualificationOptions.value.splice(existingIdx, 1, qualOption)
  dynamicQualificationOptions.value = [...dynamicQualificationOptions.value]

  nextTick(() => {
    change({
      ...operand,
      qualification: qualValue,
      qualificationOriginType: 'reference',
      operandType: fieldMeta.operandType || 'variable',
      inputType: fieldMeta.inputType,
      valueType: fieldMeta.valueType,
      leftOperandLabel: fieldMeta.fieldName,
      fieldOptions: fieldMeta.options || [],
      operator: '',
      value: '',
    })
  })
}

function getDefaultOperators(inputType) {
  const typeStr = (inputType || '').toLowerCase()
  const eq = [
    { key: 'equal', label: t('equal') },
    { key: 'not_equal', label: t('not_equal') },
  ]
  const nl = [
    { key: 'is_null', label: t('is_null') },
    { key: 'is_not_null', label: t('is_not_null') },
  ]
  const inOps = [
    { key: 'in', label: t('in') },
    { key: 'not_in', label: t('not_in') },
  ]
  return ['dropdown', 'status', 'priority', 'urgency', 'select'].includes(typeStr)
    ? [...eq, ...inOps, ...nl]
    : [...eq, ...nl]
}

function emitDescription() {
  const wType = props.modelValue?.waitType || 'time'
  let description = t('wait_until')

  if (wType === 'time') {
    const tField = props.modelValue?.timeField
    const durationOriginType = props.modelValue?.durationValueOriginType || 'direct'

    if (tField) {
      if (durationOriginType === 'reference' && typeof tField === 'string') {
        const label = formatReferenceForDescription(tField, {
          allNodes: canvasContext?.allNodes || [],
          label: tc('reference'),
        })
        description += ` ${label}`
      } else if (durationOriginType === 'expression' && typeof tField === 'string') {
        const expr = convertExpressionToDisplay(tField, {
          allNodes: canvasContext?.allNodes || [],
        })
        description += ` ${t('expression_with_value', { value: expr })}`
      } else {
        description += ` ${formatDateTime(tField)}`
      }
    }
  }

  emit('description-change', description)
}
</script>

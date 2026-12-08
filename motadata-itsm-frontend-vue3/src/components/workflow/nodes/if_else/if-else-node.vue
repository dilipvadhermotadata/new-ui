<template>
  <div class="flex flex-col">
    <!-- Condition type selector — default MTab (Condition builder vs Expression). -->
    <MTab v-model:activeKey="conditionType" class="!mt-1">
      <!-- Condition Builder. Hidden for API-model sources, which only allow Expression. -->
      <MTabPane v-if="!isApiModel" key="qualification" :tab="tc('condition')">
        <FlotoFormItem
          v-if="conditionType === 'qualification'"
          :model-value="conditionGroups"
          vid="if-else-condition"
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
            :available-asset-type="availableAssetType"
            :use-description="true"
            :show-labels="false"
            :condition-size="4"
            :operator-size="3"
            :value-size="5"
            :max-days="365"
            v-bind="$attrs"
            @update:model-value="handleChange"
            @description-change="handleDescriptionChange"
          >
            <template v-for="(_, name) in $slots" :key="name" v-slot:[name]="slotData">
              <slot :name="name" v-bind="slotData" />
            </template>
          </IfElseList>
        </FlotoFormItem>
      </MTabPane>

      <!-- Expression Input -->
      <MTabPane key="expression" :tab="tc('expression')">
        <div class="expression-input-container">
          <FlotoFormItem
            v-if="conditionType === 'expression'"
            :model-value="expressionValue"
            rules="required"
            :label="t('expression')"
          >
            <ExpressionBuilder
              v-model="expressionValue"
              :hide-output-type="true"
              @update:model-value="handleExpressionChange"
            />
          </FlotoFormItem>
        </div>
      </MTabPane>
    </MTab>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, inject, defineAsyncComponent } from 'vue'
import { useI18n } from '@/composables/useI18n'
import IfElseList from './if-else-list.vue'

const ExpressionBuilder = defineAsyncComponent(
  () => import('../expression-builder/expressionBuilder.vue')
)

defineOptions({ name: 'IfElseNode', inheritAttrs: false })

const { t, tc } = useI18n()
const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const props = defineProps({
  qualType: { type: String, default: 'batchQual' },
  supportedQualificationData: { type: Array, default: () => [] },
  availableAssetType: { type: String, default: '' },
  modelValue: { type: Object, default: () => ({}) },
  sourceNodeModel: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'description-change'])

const ifElseListRef = ref(null)
const expressionValue = ref('')

const isApiModel = computed(() => props.sourceNodeModel === 'api')

const node = computed(() => canvasContext?.selectedNode)

const conditionType = computed({
  get() {
    if (isApiModel.value) {
      return 'expression'
    }
    return (
      props.modelValue?.conditionType || node.value?.configuration?.conditionType || 'qualification'
    )
  },
  set(value) {
    handleConditionTypeChange(value)
  },
})

const qualificationOptions = computed(() => {
  const qualifications = (props.supportedQualificationData || []).length
    ? props.supportedQualificationData
    : canvasContext?.supportData?.qualifications

  return (qualifications || []).filter(
    (q) =>
      ![
        'request_related_to',
        'request_merged_to',
        'request.id',
        'problem.id',
        'change.id',
        'release.id',
      ].includes(q.value)
  )
})

const conditionGroups = computed(() => {
  return props.modelValue?.condition?.groups || node.value?.configuration?.condition?.groups || []
})

const conditionOperators = computed(() => {
  return (
    props.modelValue?.condition?.operators || node.value?.configuration?.condition?.operators || []
  )
})

onMounted(() => {
  expressionValue.value =
    props.modelValue?.expression || node.value?.configuration?.expression || ''
})

function collectQualifications() {
  if (conditionType.value === 'qualification' && ifElseListRef.value) {
    return ifElseListRef.value.collectQualifications()
  }
  return []
}

function handleChange(value) {
  emit('update:modelValue', {
    condition: value,
    conditionType: conditionType.value,
    expression: conditionType.value === 'expression' ? expressionValue.value : undefined,
  })

  if (conditionType.value === 'qualification') {
    nextTick(() => {
      if (ifElseListRef.value && ifElseListRef.value.emitDescriptionChange) {
        ifElseListRef.value.emitDescriptionChange()
      }
    })
  }
}

function handleDescriptionChange(description) {
  if (typeof description === 'string' && description.trim().length === 0) {
    return
  }
  emit('description-change', description)
}

function handleConditionTypeChange(newType) {
  const emitData = { conditionType: newType }

  if (newType === 'qualification') {
    emitData.condition = { groups: [], operators: [] }
    emitData.expression = undefined
    expressionValue.value = null
  } else if (newType === 'expression') {
    emitData.condition = undefined
    emitData.expression = expressionValue.value
  }

  emit('update:modelValue', emitData)

  if (newType === 'expression') {
    const backendExpression = expressionValue.value?.expression || ''
    const displayExpression = convertToDisplayFormat(backendExpression)
    const desc = displayExpression ? `Expression (${displayExpression})` : ''
    emit('description-change', desc)
  } else {
    nextTick(() => {
      if (ifElseListRef.value && ifElseListRef.value.emitDescriptionChange) {
        ifElseListRef.value.emitDescriptionChange()
      }
    })
  }
}

function handleExpressionChange(expression) {
  expressionValue.value = expression

  emit('update:modelValue', {
    conditionType: 'expression',
    expression: expressionValue.value,
    condition: undefined,
  })

  const backendExpression = expression?.expression || ''
  const displayExpression = convertToDisplayFormat(backendExpression)
  const desc = displayExpression ? `Expression (${displayExpression})` : ''
  emit('description-change', desc)
}

function convertToDisplayFormat(expression) {
  if (!expression) return ''

  let cleanExpression = expression.replace(/\\"/g, '"')

  return cleanExpression.replace(
    /#\{\{\$\.ReferenceValueRest\.\{\{([^}]+)\}\}\}\}/g,
    (_, content) => {
      const parts = content.split('.')
      if (parts.length >= 2) {
        const nodeIdentifier = parts[0]
        const fieldParts = parts.slice(1)
        const moduleName = getModuleNameFromNode(nodeIdentifier)
        return `${moduleName} > ${fieldParts.join(' > ')}`
      }
      return content
    }
  )
}

function getModuleNameFromNode(nodeIdentifier) {
  const foundNode = canvasContext?.findNodeByIdentifier?.(nodeIdentifier)

  if (foundNode) {
    if (foundNode.nodeType === 'trigger') {
      return foundNode.moduleName || 'trigger'
    } else if (foundNode.nodeType === 'action') {
      return foundNode.moduleName || 'action'
    } else if (foundNode.nodeType === 'condition') {
      return 'condition'
    }
  }

  if (nodeIdentifier.includes('trigger')) {
    return 'request'
  } else if (nodeIdentifier.includes('action')) {
    return 'record'
  }

  return 'reference'
}

defineExpose({ collectQualifications })
</script>

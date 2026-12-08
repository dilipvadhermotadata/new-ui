<template>
  <FlotoContentLoader :loading="loading">
    <slot />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, provide, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { createProblemDescriber, PROBLEM_CODE, REFERENCE_RE } from './expression-problem-text'
import {
  getExpressionFunctionsApi,
  testExpressionApi,
  validateExpressionApi,
} from '@modules/advanced-workflow/advanced-workflow-api'

defineOptions({ name: 'ExpressionProvider' })

const { t, tc, __t, __tc } = useI18n()

const canvasContext = inject('canvasContext')

const describeProblem = createProblemDescriber({ t, tc, __t, __tc })

const props = defineProps({
  modelValue: { type: [String, Number, Object], default: '' },
  hideOutputType: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

// State
const displayExpression = ref('')
const backendExpression = ref('')
const displayToOriginalVariableMap = ref(new Map())
const loading = ref(false)
const functionsAndOperators = ref([])
const outputTypes = ref([])
const selectedOutputType = ref('string')
const apiData = ref(null)
const isUpdatingOutputType = ref(false)
const testVariables = reactive({})
const variableTypes = reactive({})
const variableMetadata = reactive({})
const isTestingExpression = ref(false)
const testResult = ref(null)
const clientProblems = ref([])
const serverProblem = ref(null)
// A count, not a flag: Test and Save can both be waiting on a check.
const pendingChecks = ref(0)
const isValidating = computed(() => pendingChecks.value > 0)
// A half-typed expression never parses, so problems show only after Test or Save; any edit
// hides them again.
const problemsChecked = ref(false)
const problems = computed(() =>
  problemsChecked.value
    ? [...clientProblems.value, ...(serverProblem.value ? [serverProblem.value] : [])]
    : []
)

const dynamicModels = computed(() => {
  return canvasContext?.dynamicModels || {}
})

const extractedVariables = computed(() => {
  if (!displayExpression.value && !backendExpression.value) return []

  const bExpr = backendExpression.value
  if (!bExpr || !bExpr.includes('#{{$.ReferenceValueRest')) return []

  const variableRegex = /#\{\{\$\.ReferenceValueRest\.\{\{([^}]+)\}\}\}\}/g
  const variables = []
  let match

  while ((match = variableRegex.exec(bExpr)) !== null) {
    const originalVariable = `{{${match[1]}}}`
    const displayVariable = convertVariableToDisplayFormat(originalVariable)

    if (!variables.includes(displayVariable)) {
      variables.push(displayVariable)
      displayToOriginalVariableMap.value.set(displayVariable, originalVariable)
    }
  }

  return variables
})

// Watchers
watch(
  () => props.modelValue,
  (newVal) => {
    if (isUpdatingOutputType.value) {
      return
    }

    if (typeof newVal === 'object' && newVal !== null) {
      setExpression(newVal.expression || '', { fromStore: true })
      selectedOutputType.value = newVal.outputType || 'string'

      if (newVal.variableMetadata) {
        Object.assign(variableMetadata, newVal.variableMetadata)
        Object.keys(newVal.variableMetadata).forEach((variable) => {
          const metadata = newVal.variableMetadata[variable]
          if (metadata.valueType) {
            variableTypes[variable] = metadata.valueType
          }
        })
      }

      if (newVal.testVariables) {
        restoreTestVariables(newVal.testVariables)
      }
    } else {
      setExpression(newVal || '', { fromStore: true })
      selectedOutputType.value = 'string'
    }
  },
  { immediate: true }
)

watch(
  extractedVariables,
  (newVariables, oldVariables) => {
    if (oldVariables && oldVariables.length > 0 && newVariables.length === 0) {
      return
    }

    if (oldVariables && JSON.stringify(newVariables) === JSON.stringify(oldVariables)) {
      return
    }

    const newTestVariables = { ...testVariables }

    newVariables.forEach((variable) => {
      if (!(variable in newTestVariables)) {
        newTestVariables[variable] = ''
      }
    })

    if (newVariables.length > 0) {
      Object.keys(newTestVariables).forEach((variable) => {
        if (!newVariables.includes(variable)) {
          delete newTestVariables[variable]
        }
      })
    }

    Object.assign(testVariables, newTestVariables)
    // Remove keys that shouldn't be there
    Object.keys(testVariables).forEach((k) => {
      if (!(k in newTestVariables)) {
        delete testVariables[k]
      }
    })

    testResult.value = null
  },
  { immediate: true }
)

onMounted(async () => {
  await fetchFunctionsAndOperators()
})

async function fetchFunctionsAndOperators() {
  loading.value = true
  try {
    const response = await getExpressionFunctionsApi()
    apiData.value = response
    convertApiDataToUIFormat()
  } catch (error) {
    setFallbackData()
  } finally {
    loading.value = false
  }
}

function convertApiDataToUIFormat() {
  if (!apiData.value) {
    setFallbackData()
    return
  }

  if (!apiData.value.functions || !apiData.value.operators) {
    setFallbackData()
    return
  }

  const convertedFunctions = Object.keys(apiData.value.functions).map((category) => ({
    key: category.toLowerCase(),
    label: category.charAt(0).toUpperCase() + category.slice(1),
    tabs: apiData.value.functions[category].map((func) => ({
      key: func.key || func.name,
      name: func.label || func.name,
      displayName: func.displayName || func.label || func.name,
      description: func.description,
      examples: func.examples || generateExample(func),
      parameters: func.parameters,
      returnType: func.returnType,
      // Human-readable output type ("Text (Date)") shown in the detail panel; falls back
      // to the machine returnType ("string") when the API doesn't send a friendly label.
      returns: func.returns || func.returnType,
    })),
  }))

  const convertedOperators = Object.keys(apiData.value.operators).map((category) => ({
    key: category.toLowerCase(),
    label: category.charAt(0).toUpperCase() + category.slice(1),
    tabs: apiData.value.operators[category].map((operator) => {
      if (typeof operator === 'string') {
        return {
          key: operator,
          name: operator,
          description: '',
          examples: operator,
          parameters: [],
          returnType: '',
        }
      } else {
        return {
          key: operator.key || operator.symbol || operator.name,
          name: operator.label || operator.symbol || operator.name,
          displayName: operator.displayName || operator.label || operator.name,
          description: operator.description || '',
          examples: operator.examples || operator.example || generateExample(operator),
          parameters: operator.parameters || [],
          returnType: operator.returnType || '',
          returns: operator.returns || operator.returnType || '',
        }
      }
    }),
  }))

  outputTypes.value = apiData.value.outputTypes || []

  functionsAndOperators.value = [
    {
      key: 'function',
      label: __t('functions'),
      tabs: convertedFunctions,
    },
    {
      key: 'operator',
      label: __t('operators'),
      tabs: convertedOperators,
    },
  ]
}

function setFallbackData() {
  functionsAndOperators.value = [
    {
      key: 'function',
      label: __t('functions'),
      tabs: [],
    },
    {
      key: 'operator',
      label: __t('operators'),
      tabs: [],
    },
  ]
}

// Unescape only on load from the saved payload: on live edits it would eat a typed `\"`
// and drop the caret at the end of the line.
function setExpression(expr, { fromStore = false } = {}) {
  const exprString = expr !== null && typeof expr === 'object' ? expr.expression || '' : expr || ''
  let cleanExpression = fromStore ? exprString.replace(/\\"/g, '"') : exprString

  if (cleanExpression.includes('#{{$.ReferenceValueRest')) {
    backendExpression.value = cleanExpression
    rebuildVariableMappings(cleanExpression)
    displayExpression.value = convertToDisplayFormat(cleanExpression)
  } else {
    // Matching display labels here would turn hand-typed text ("Ticket > Subject") back
    // into a reference.
    displayExpression.value = cleanExpression
    backendExpression.value = cleanExpression
    rebuildVariableMappings('')
  }

  cleanupUnusedVariableMetadata()
}

function rebuildVariableMappings(bExpr) {
  displayToOriginalVariableMap.value.clear()

  const backendVariableRegex = /#\{\{\$\.ReferenceValueRest\.\{\{([^}]+)\}\}\}\}/g
  let match

  while ((match = backendVariableRegex.exec(bExpr)) !== null) {
    const originalVariable = `{{${match[1]}}}`
    const displayValue = convertVariableToDisplayFormat(originalVariable)
    displayToOriginalVariableMap.value.set(displayValue, originalVariable)
  }
}

function convertToDisplayFormat(expr) {
  let cleanExpression = expr.replace(/\\"/g, '"')

  return cleanExpression.replace(
    /#\{\{\$\.ReferenceValueRest\.\{\{([^}]+)\}\}\}\}/g,
    (_, content) => {
      const parts = content.split('.')
      if (parts.length >= 2) {
        const nodeIdentifier = parts[0]
        const fieldParts = parts.slice(1)
        const moduleName = getModuleNameFromNode(nodeIdentifier)
        const displayFieldParts = convertFieldPartsToDisplayNames(nodeIdentifier, fieldParts)
        return `${moduleName} > ${displayFieldParts.join(' > ')}`
      }
      return content
    }
  )
}

function setProblems(list) {
  clientProblems.value = list || []
}

// Resolves to `{ problem }`, `{ unchecked: true }` when the server could not answer, or `{}`.
async function validateExpression() {
  problemsChecked.value = true
  if (clientProblems.value.length) return { problem: clientProblems.value[0] }

  const expression = backendExpression.value
  if (!expression.trim()) {
    return {
      problem: { code: PROBLEM_CODE.required, message: describeProblem(PROBLEM_CODE.required) },
    }
  }

  const outputType = props.hideOutputType ? undefined : selectedOutputType.value
  let result
  pendingChecks.value++
  try {
    result = await validateExpressionApi(expression, outputType)
  } catch {
    return { unchecked: true }
  } finally {
    pendingChecks.value--
  }
  // Edited while in flight: the answer is about text that no longer exists, so check again.
  const currentOutputType = props.hideOutputType ? undefined : selectedOutputType.value
  if (expression !== backendExpression.value || outputType !== currentOutputType) {
    return validateExpression()
  }

  // Blocked is decided by `valid` alone; the wording can never let a rejection through.
  serverProblem.value =
    result?.valid === false
      ? { code: result.code, message: describeProblem(result.code, result.params || {}) }
      : null
  return serverProblem.value ? { problem: serverProblem.value } : {}
}

// Sync: an edit and the check after it can land in one tick, and a queued reset would wipe
// the new result instead of the old one.
watch(
  [backendExpression, selectedOutputType],
  () => {
    serverProblem.value = null
    problemsChecked.value = false
  },
  { flush: 'sync' }
)

// A reference to a deleted node would silently evaluate to nothing at runtime.
function isReferenceResolvable(backendReference) {
  const match = backendReference.match(new RegExp(REFERENCE_RE.source))
  if (!match) return true
  const nodeIdentifier = match[1].split('.')[0]
  const nodes = canvasContext?.allNodes
  if (!nodes?.length) return true
  return nodes.some((n) => n.nodeIdentifier === nodeIdentifier)
}

function getModuleNameFromNode(nodeIdentifier) {
  if (canvasContext?.findNodeByIdentifier) {
    const foundNode = canvasContext.findNodeByIdentifier(nodeIdentifier)
    if (foundNode?.title) {
      return foundNode.title
    }
    if (foundNode?.output?.model) {
      return foundNode.output.model
    }
  }
  return t('module')
}

function convertFieldPartsToDisplayNames(nodeIdentifier, fieldParts) {
  if (!fieldParts || fieldParts.length === 0) return fieldParts

  const selectedNode = canvasContext?.findNodeByIdentifier?.(nodeIdentifier)
  if (!selectedNode) return fieldParts

  const displayParts = [...fieldParts]
  const modelKey = selectedNode.output?.assetModel || selectedNode.output?.model
  let currentModel = null

  if (modelKey === 'plugin' || modelKey === 'loop_output') {
    currentModel = selectedNode.output
  } else if (modelKey) {
    currentModel =
      dynamicModels.value?.[modelKey] ||
      canvasContext?.supportValueReferenceData?.models?.[modelKey]
  }

  if (currentModel && currentModel.fields) {
    for (let i = 0; i < fieldParts.length; i++) {
      const fieldKey = fieldParts[i].replace(/\[\d+\]$/, '')
      if (!isNaN(fieldKey)) {
        const field = currentModel.fields.find((f) => f.dbKey === fieldKey)
        if (field && field.columnName) {
          const arrayIndex = fieldParts[i].match(/(\[\d+\])$/)
          displayParts[i] = field.columnName + (arrayIndex ? arrayIndex[1] : '')
        }
      }
    }
  }

  return displayParts
}

function convertVariableToDisplayFormat(variable) {
  const match = variable.match(/\{\{(.+)\}\}/)
  if (match) {
    const content = match[1]
    const parts = content.split('.')

    if (parts.length >= 2) {
      const nodeIdentifier = parts[0]
      const fieldParts = parts.slice(1)
      const moduleName = getModuleNameFromNode(nodeIdentifier)
      const displayFieldParts = convertFieldPartsToDisplayNames(nodeIdentifier, fieldParts)
      return `{{${moduleName} > ${displayFieldParts.join(' > ')}}}`
    }
  }
  return variable
}

// The token input (ExpressionTokenInput) registers an imperative API here so the
// functions/operators panel and reference selector can drive the rich token box
// instead of the legacy textarea.
let tokenApi = null
function registerTokenApi(api) {
  tokenApi = api
}

// Register a reference's display↔backend mapping + metadata WITHOUT inserting into
// a textarea (the token input inserts the pill itself). Returns the display string.
function registerReference(value, metadata = 'string') {
  const backendValue = `#{{${value}}}`
  const displayValue = handleVariableSelect(value)
  displayToOriginalVariableMap.value.set(displayValue, value)

  if (typeof metadata === 'object' && metadata !== null) {
    const correctValueType = getValueTypeFromField(metadata)
    variableMetadata[displayValue] = {
      ...metadata,
      valueType: correctValueType,
      inputType: correctValueType,
    }
    variableTypes[displayValue] = correctValueType
  } else if (metadata) {
    variableTypes[displayValue] = metadata
  }

  return { display: displayValue, backend: backendValue }
}

function insertFunction(func, kind = 'function') {
  tokenApi?.insertFunction(func, kind)
}

function generateExample(func) {
  if (!func.parameters || !func.parameters.length) {
    return `${func.label || func.name}()`
  }

  const paramExamples = func.parameters.map((param, index) => {
    switch (param.type) {
      case 'string':
        return `"value${index + 1}"`
      case 'integer':
        return `${index + 1}`
      case 'boolean':
        return 'true'
      default:
        return `#param${index + 1}`
    }
  })

  return `${func.label || func.name}(${paramExamples.join(', ')})`
}

function handleVariableSelect(value) {
  const match = value.match(/\{\{(.+)\}\}/)
  if (match) {
    const content = match[1]
    const parts = content.split('.')

    if (parts.length >= 2) {
      const nodeIdentifier = parts[0]
      const fieldParts = parts.slice(1)
      const moduleName = getModuleNameFromNode(nodeIdentifier)
      const displayFieldParts = convertFieldPartsToDisplayNames(nodeIdentifier, fieldParts)
      return `${moduleName} > ${displayFieldParts.join(' > ')}`
    }
  }
  return value
}

function getVariableType(variable) {
  const cleanVariable = variable.replace(/[{}]/g, '')
  return variableTypes[cleanVariable] || 'string'
}

function getVariableMetadata(variable) {
  const cleanVariable = variable.replace(/[{}]/g, '')
  return variableMetadata[cleanVariable] || null
}

function getValueTypeFromField(field) {
  const validDataTypes = [
    'dateTime',
    'date',
    'time',
    'string',
    'boolean',
    'long',
    'integer',
    'decimal',
    'double',
  ]

  if (field.inputType && validDataTypes.includes(field.inputType)) {
    return field.inputType
  }

  return field.primitiveType || 'string'
}

function getInputTypeFromValueType(vType) {
  const typeMapping = {
    string: 'text',
    long: 'number',
    integer: 'number',
    decimal: 'number',
    double: 'number',
    boolean: 'boolean',
    date: 'date',
    dateTime: 'dateTime',
    datetime: 'dateTime',
    time: 'time',
  }
  return typeMapping[vType] || 'text'
}

function getCleanedVariableMetadata() {
  const currentVariables = extractedVariables.value
  const cleanedMetadata = {}

  currentVariables.forEach((variable) => {
    const cleanVariable = variable.replace(/[{}]/g, '')
    if (variableMetadata[cleanVariable]) {
      cleanedMetadata[cleanVariable] = variableMetadata[cleanVariable]
    }
  })

  return cleanedMetadata
}

function getCleanedTestVariables() {
  const currentVariables = extractedVariables.value
  const cleanedTestVariables = {}

  currentVariables.forEach((variable) => {
    const value = testVariables[variable]

    if (value !== null && value !== undefined && value !== '') {
      if (typeof value === 'string' && value.trim() === '') {
        return
      }
      const cleanVariable = variable.replace(/[{}]/g, '')
      cleanedTestVariables[cleanVariable] = value
    }
  })

  return cleanedTestVariables
}

function restoreTestVariables(savedTestVariables) {
  const restoredTestVariables = {}

  Object.keys(savedTestVariables).forEach((cleanVariable) => {
    const matchingDisplayVariable = extractedVariables.value.find((variable) => {
      const cleanVar = variable.replace(/[{}]/g, '')
      return cleanVar === cleanVariable
    })

    if (matchingDisplayVariable) {
      restoredTestVariables[matchingDisplayVariable] = savedTestVariables[cleanVariable]
    } else {
      const displayVariable = `{{${cleanVariable}}}`
      restoredTestVariables[displayVariable] = savedTestVariables[cleanVariable]
    }
  })

  Object.assign(testVariables, { ...testVariables, ...restoredTestVariables })
}

function cleanupUnusedVariableMetadata() {
  const currentVariables = extractedVariables.value

  if (currentVariables.length === 0 && Object.keys(variableMetadata).length > 0) {
    return
  }

  const currentVariableKeys = currentVariables.map((variable) => variable.replace(/[{}]/g, ''))

  const cleanedMeta = {}
  const cleanedTypes = {}

  currentVariableKeys.forEach((key) => {
    if (variableMetadata[key]) {
      cleanedMeta[key] = variableMetadata[key]
    }
    if (variableTypes[key]) {
      cleanedTypes[key] = variableTypes[key]
    }
  })

  // Clear and reassign
  Object.keys(variableMetadata).forEach((k) => delete variableMetadata[k])
  Object.assign(variableMetadata, cleanedMeta)
  Object.keys(variableTypes).forEach((k) => delete variableTypes[k])
  Object.assign(variableTypes, cleanedTypes)
}

function setOutputType(oType) {
  isUpdatingOutputType.value = true
  selectedOutputType.value = oType
  emitChange()
  Promise.resolve().then(() => {
    isUpdatingOutputType.value = false
  })
}

function emitChange() {
  const changeData = {
    expression: backendExpression.value,
  }

  if (!props.hideOutputType) {
    changeData.outputType = selectedOutputType.value
  }

  const cleanedMetadata = getCleanedVariableMetadata()
  if (Object.keys(cleanedMetadata).length > 0) {
    changeData.variableMetadata = cleanedMetadata
  }

  const cleanedTestVariables = getCleanedTestVariables()
  if (Object.keys(cleanedTestVariables).length > 0) {
    changeData.testVariables = cleanedTestVariables
  }

  emit('update:modelValue', changeData)
}

async function testExpression() {
  if (!displayExpression.value) {
    return
  }

  // The box only turns red, so the result is where the reason is read.
  const { problem, unchecked } = await validateExpression()
  if (problem || unchecked) {
    testResult.value = {
      success: false,
      error: problem?.message || tc('unable_to_connect_server'),
    }
    return
  }

  isTestingExpression.value = true
  testResult.value = null

  try {
    const bExpr = backendExpression.value

    const originalVariables = {}
    Object.keys(testVariables).forEach((displayVar) => {
      const originalVar = convertDisplayVariableToOriginal(displayVar)
      originalVariables[originalVar] = testVariables[displayVar]
    })

    const result = await testExpressionApi(bExpr, originalVariables)

    if (result.error) {
      testResult.value = {
        success: false,
        error: result.error,
      }
    } else {
      testResult.value = {
        success: true,
        result: result.result ?? result.value ?? 'success',
      }
    }
  } catch (error) {
    testResult.value = {
      success: false,
      error: error.message || 'failed',
    }
  } finally {
    isTestingExpression.value = false
  }
}

function convertDisplayVariableToOriginal(displayVariable) {
  const originalVariable = displayToOriginalVariableMap.value.get(displayVariable)

  if (originalVariable) {
    const match = originalVariable.match(/\{\{(.+)\}\}/)
    if (match) {
      return `{{$.ReferenceValueRest.${originalVariable}}}`
    }
  }

  if (backendExpression.value) {
    const backendVariableRegex = /#\{\{\$\.ReferenceValueRest\.\{\{([^}]+)\}\}\}\}/g
    let match
    while ((match = backendVariableRegex.exec(backendExpression.value)) !== null) {
      const backendOriginal = `{{${match[1]}}}`
      const backendDisplay = convertVariableToDisplayFormat(backendOriginal)

      if (backendDisplay === displayVariable) {
        return `{{$.ReferenceValueRest.${backendOriginal}}}`
      }
    }
  }

  return displayVariable
}

// Provide expressionContext to child components
provide('expressionContext', {
  // State (reactive refs)
  get backendExpression() {
    return backendExpression.value
  },
  get functionsAndOperators() {
    return functionsAndOperators.value
  },
  get isTestingExpression() {
    return isTestingExpression.value
  },
  get testResult() {
    return testResult.value
  },
  get testVariables() {
    return testVariables
  },
  get extractedVariables() {
    return extractedVariables.value
  },
  get problems() {
    return problems.value
  },
  get isValidating() {
    return isValidating.value
  },
  // Methods
  setExpression,
  setProblems,
  validateExpression,
  isReferenceResolvable,
  convertToDisplayFormat,
  insertFunction,
  registerTokenApi,
  registerReference,
  getVariableType,
  getVariableMetadata,
  getInputTypeFromValueType,
  setOutputType,
  emitChange,
  testExpression,
})

// Expose for parent refs
defineExpose({
  displayExpression: computed(() => displayExpression.value),
  validateExpression,
  outputTypes: computed(() => outputTypes.value),
  selectedOutputType: computed(() => selectedOutputType.value),
  setOutputType,
  setExpression,
  emitChange,
})
</script>

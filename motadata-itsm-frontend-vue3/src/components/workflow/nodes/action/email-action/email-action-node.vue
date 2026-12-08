<template>
  <EmailActionInput
    :key="`${moduleName}-${node?.moduleName === constants.ASSET ? subModuleName : undefined}`"
    ref="emailActionInputRef"
    v-model="formData"
    :show-labels="showLabels"
    :available-keywords="supportedDataForKeywords.keywords"
    :allowed-keyword="allowedKeyword"
    :module-name="moduleName"
    :sub-module-name="node?.moduleName === constants.ASSET ? subModuleName : undefined"
    keyword-placement="bottomLeft"
    :use-email-content="useEmailContent"
    :take-emails="selectedAction.value === 'send_an_email'"
    :take-technician-group="selectedAction.value === 'send_an_email'"
    :parent-id="workflowContext?.parentId"
    :field-action-type-map="fieldActionTypeMap"
    :field-details-map="fieldDetailsMap"
    :use-cc-email="useCcEmail"
  />
</template>

<script setup>
import { ref, computed, watch, inject, onMounted, nextTick } from 'vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import EmailActionInput from './email-action-input.vue'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'
import { formatReferenceForDescription } from '../../helpers/description-format'

defineOptions({ name: 'EmailActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  // eslint-disable-next-line
  showLabels: { type: Boolean, default: true },
  // eslint-disable-next-line
  useEmailContent: { type: Boolean, default: true },
  useCcEmail: { type: Boolean, default: false },
  selectedExecutionReferenceOutput: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue', 'output-change', 'description-change'])

const { t, tc, __t } = useI18n()
const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const node = computed(() => canvasContext?.selectedNode)

const emailActionInputRef = ref(null)
const supportedDataForKeywords = ref({})
const renderCount = ref(1)
const isInitializing = ref(true)

const subModuleName = computed(() => workflowContext?.subModuleName)

const moduleName = computed(() => {
  return props.selectedExecutionReferenceOutput
    ? props.selectedExecutionReferenceOutput.assetModel
      ? props.selectedExecutionReferenceOutput.assetModel
      : props.selectedExecutionReferenceOutput.model
    : undefined
})

const formData = useActionFormData(props, emit, {
  actionType: 'email',
  serverActionType: 'EmailAction',
  action: () => node.value?.attributes?.nodeActionPropKey,
})

const selectedAction = computed(() => {
  return (
    (
      (canvasContext?.actionNodeSupportedActions || {})[
        node.value?.attributes?.nodeActionCategory?.key
      ] || []
    ).find((a) => a.supportedGroupTypes?.includes(node.value?.attributes?.nodeActionPropKey)) || {}
  )
})

const fieldActionTypeMap = computed(() => {
  if (selectedAction.value) {
    return selectedAction.value.fieldActionTypeMap || {}
  }
  return {}
})

const fieldDetailsMap = computed(() => {
  if (selectedAction.value) {
    return selectedAction.value.fieldDetailsMap || {}
  }
  return {}
})

const allowedKeyword = computed(() => {
  return workflowContext?.workflow?.moduleName !== constants.ADMIN
})

watch(
  () => props.selectedExecutionReferenceOutput,
  (newVal, oldVal) => {
    if (newVal !== oldVal) {
      nextTick(() => {
        renderCount.value++
      })
    }
  },
  { deep: true }
)

watch(moduleName, (val) => {
  if (!val) {
    supportedDataForKeywords.value = {}
  }
})

watch(
  formData,
  () => {
    if (isInitializing.value) return
    emitDescription()
  },
  { deep: true }
)

// created lifecycle
if (
  workflowContext?.workflow?.moduleName === constants.SERVICE_CATALOG &&
  workflowContext?.parentId
) {
  getServiceCatalogKeywordsApi(workflowContext.parentId).then((data) => {
    supportedDataForKeywords.value = data
  })
}

onMounted(() => {
  emit('output-change', {
    noOutput: true,
  })
  nextTick(() => {
    isInitializing.value = false
  })
})

function getReferenceLabel(referenceValue) {
  try {
    return formatReferenceForDescription(referenceValue, {
      allNodes: canvasContext?.allNodes || [],
      label: tc('reference'),
    })
  } catch (e) {
    return tc('reference')
  }
}

function joinList(list) {
  const items = (list || []).filter(Boolean)
  return items.join(', ')
}

// rows: [{ guid, value, valueOriginType }] — legacy flat string arrays also handled
function emailRowLabels(rows) {
  return (rows || [])
    .map((row) => {
      if (typeof row === 'string') {
        return row
      }
      if (row.valueOriginType === 'reference') {
        // is-array reference values come back wrapped in an array
        const value = Array.isArray(row.value) ? row.value[0] : row.value
        return value ? getReferenceLabel(value) : ''
      }
      return joinList(row.value)
    })
    .filter(Boolean)
    .join(', ')
}

function buildToDescription() {
  const base = __t(node.value?.attributes?.nodeActionPropKey)
  const users = emailRowLabels(formData.value.emails)
  return users ? t('send_email_list', { base, users }) : base
}

function buildCcDescription() {
  const users = emailRowLabels(formData.value.ccEmails)
  return users ? ` ${t('and_cc_email_to', { users })}` : ''
}

function emitDescription() {
  const toPart = buildToDescription()
  const ccPart = buildCcDescription()
  const desc = `${toPart}${ccPart}`
  if (desc && desc.trim()) {
    emit('description-change', desc)
  }
}
</script>

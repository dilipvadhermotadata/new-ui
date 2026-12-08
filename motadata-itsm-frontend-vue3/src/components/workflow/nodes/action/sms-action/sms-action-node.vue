<template>
  <SmsActionInput
    v-model="formData"
    :available-keywords="supportedDataForKeywords.keywords"
    :module-name="node?.moduleName"
    :sub-module-name="
      node?.moduleName === constants.ASSET ? workflowContext?.subModuleName : undefined
    "
    keyword-placement="bottomLeft"
    :use-sms-content="useSmsContent"
    :take-sms="selectedAction.value === 'send_a_sms'"
    :take-technician-group="selectedAction.value === 'send_a_sms'"
  />
</template>

<script setup>
import { ref, computed, watch, inject, onMounted, nextTick } from 'vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import SmsActionInput from './sms-action-input.vue'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'
import { formatReferenceForDescription } from '../../helpers/description-format'

defineOptions({ name: 'SmsActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  // eslint-disable-next-line
  showLabels: { type: Boolean, default: true },
  // eslint-disable-next-line
  useSmsContent: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'output-change', 'description-change'])

const { t, tc, __t } = useI18n()
const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const node = computed(() => canvasContext?.selectedNode)

const supportedDataForKeywords = ref({})
const isInitializing = ref(true)

const formData = useActionFormData(props, emit, {
  actionType: 'sms',
  serverActionType: 'SmsAction',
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

const allowedKeyword = computed(() => {
  return workflowContext?.workflow?.moduleName !== constants.ADMIN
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

function joinList(list) {
  const items = (list || []).filter(Boolean)
  return items.join(', ')
}

// A reference token renders as "Reference (Trigger > Requester > Contact No)",
// a plain number renders as-is.
function displayValue(value) {
  if (typeof value === 'string' && value.includes('$.ReferenceValueRest')) {
    try {
      return formatReferenceForDescription(value, {
        allNodes: canvasContext?.allNodes || [],
        label: tc('reference'),
      })
    } catch (e) {
      return tc('reference')
    }
  }
  return value
}

// rows: [{ guid, value, valueOriginType }] — legacy flat string arrays also handled
function contactNumberLabels(rows) {
  return (Array.isArray(rows) ? rows : rows ? [rows] : [])
    .map((row) => {
      if (typeof row === 'string') {
        return displayValue(row)
      }
      if (row.valueOriginType === 'reference') {
        const value = Array.isArray(row.value) ? row.value[0] : row.value
        return value ? displayValue(value) : ''
      }
      return joinList((row.value || []).map(displayValue))
    })
    .filter(Boolean)
    .join(', ')
}

function buildToDescription() {
  const base = __t(node.value?.attributes?.nodeActionPropKey)
  const users = contactNumberLabels(formData.value.contactNumber)
  return users ? t('send_email_list', { base, users }) : base
}

function emitDescription() {
  const desc = buildToDescription()
  if (desc && desc.trim()) {
    emit('description-change', desc)
  }
}
</script>

<template>
  <MCol>
    <MRow :gutter="0">
      <MCol :size="6" class="mx-1">
        <FlotoFormItem
          id="configure-keyword-selector"
          rules="required"
          v-model="item.keyword"
          :label="tc('placeholder')"
        >
          <FlotoDropdownPicker
            v-model="item.keyword"
            searchable
            :options="keywordOptions"
            :placeholder="tc('select')"
            class="w-full flex-1"
            :allow-clear="false"
            as-input
            :get-popup-container="popupContainer"
          />
        </FlotoFormItem>
      </MCol>
      <MCol class="mx-1 justify-end flex">
        <FlotoAnchorLink :aria-label="tc('delete')" @click="remove">
          <MTooltip>
            <template #trigger>
              <MIcon id="item-delete-btn" name="trash-alt" class="text-secondary-red" />
            </template>
            {{ tc('delete') }}
          </MTooltip>
        </FlotoAnchorLink>
      </MCol>
    </MRow>
    <MRow :gutter="0">
      <MCol :size="12" class="mx-1">
        <FlotoFormItem
          v-if="item.keyword"
          rules="required"
          v-model="item.fields"
          :validation-label="tc('column', 2)"
        >
          <KeywordConfigureSelector v-model="item.fields" :selected-keyword="item.keyword" />
        </FlotoFormItem>
      </MCol>
    </MRow>
  </MCol>
</template>

<script setup>
import { useAttrs, watch, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'
import { useAuthComputed } from '@/state/auth/helpers'
import KeywordConfigureSelector from './keyword-configure-selector.vue'

defineOptions({ name: 'ConfigurableKeywordItem' })

// Per-keyword default column selection. Applied when the user picks a keyword
const KEYWORD_DEFAULT_FIELDS = {
  '{#linkedAssetDetails#}': ['asset.id', 'asset.name', 'asset.assetType'],
  '{#linkedCiDetails#}': ['ci.id', 'ci.name', 'ci.ciTypeId'],
  '{#taskDetails#}': ['task.id', 'task.subject', 'task.owner', 'task.status'],
  '{#mergeRequests#}': ['id', 'subject', 'technicianId', 'mergeType', 'request.url'],
  '{#assetDetails#}': ['asset.id', 'asset.name', 'asset.assetType', 'asset.barcode'],
  '{#approvalDetails#}': [
    'approval.ownername',
    'approvalDetails.createdDate',
    'approvalDetails.approvalType',
    'approval.approver',
    'approvalDetails.approverStatus',
    'approvalDetails.actionDate',
    'approvalDetails.status',
    'approval.description',
    'approval.comment',
  ],
}

const props = defineProps({
  item: {
    type: Object,
    default() {
      return {}
    },
  },
  keywordOptions: {
    type: Array,
    default() {
      return []
    },
  },
  remove: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
})

const { tc } = useI18n()
const guid = generateId()
const { isRtl } = useAuthComputed()
const attrs = useAttrs()
const initialFocusedElement = ref()

// Reset fields to per-keyword defaults whenever the user picks a different keyword.
watch(
  () => props.item.keyword,
  (newVal, oldVal) => {
    if (newVal === oldVal) return
    const explicit = KEYWORD_DEFAULT_FIELDS[newVal]
    props.item.fields = explicit ? [...explicit] : []
  }
)

const popupContainer = () => {
  // Use provided container if available
  if (attrs['get-popup-container']) {
    return attrs['get-popup-container']()
  }

  const baseEl = initialFocusedElement.value || document.activeElement
  return (
    baseEl?.closest?.('.ant-form-item-control-input-content') ||
    baseEl?.closest?.('.__panel') ||
    document.body
  )
}
</script>

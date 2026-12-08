<template>
  <DetailMetaRow :entries="metaEntries" />
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  patchCategoryOptions,
  patchSeverityOptions,
  patchSeverityColor,
  patchApprovalStatusOptions,
  patchApprovalStatusColor,
} from '@/modules/patch/helpers/options-map'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'

defineOptions({ name: 'PatchPrimaryRowV2' })

const { t, tc } = useI18n()

const props = defineProps({
  resource: { type: Object, required: true },
})

const CATEGORY_LABEL = Object.fromEntries(patchCategoryOptions().map((o) => [o.key, o.text]))
const SEVERITY_LABEL = Object.fromEntries(patchSeverityOptions().map((o) => [o.key, o.text]))
const APPROVAL_LABEL = Object.fromEntries(patchApprovalStatusOptions().map((o) => [o.key, o.text]))

// The picker's own hex values are for pickers/badges elsewhere on this page;
// the meta row's dot uses the same semantic --secondary-* tokens every other
// module's meta strip does (see ticket/primary-row-v2.vue), not raw hex —
// shared with usePatchFields.js's sidebar dots so both can't drift apart.
const SEVERITY_COLOR = patchSeverityColor()
const APPROVAL_COLOR = patchApprovalStatusColor()

function formatDate(ts) {
  const d = new Date(ts)
  return d.toLocaleDateString(undefined, { month: 'short', day: '2-digit', year: 'numeric' })
}

const metaEntries = computed(() => {
  const r = props.resource
  const entries = []
  if (r.category) {
    entries.push({
      key: 'category',
      label: t('patch_category'),
      value: CATEGORY_LABEL[r.category] || r.category,
    })
  }
  if (r.severity) {
    entries.push({
      key: 'severity',
      label: t('severity'),
      color: SEVERITY_COLOR[r.severity],
      value: SEVERITY_LABEL[r.severity] || r.severity,
    })
  }
  if (r.approvalStatus) {
    entries.push({
      key: 'approvalStatus',
      label: t('approval_status'),
      color: APPROVAL_COLOR[r.approvalStatus],
      value: APPROVAL_LABEL[r.approvalStatus] || r.approvalStatus,
    })
  }
  entries.push({
    key: 'releaseDate',
    label: tc('release_date'),
    value: r.releaseDate ? formatDate(r.releaseDate) : '---',
  })
  if (r.platform === 'windows') {
    entries.push({ key: 'kbNumber', label: tc('kb_number'), value: r.kbId || '---' })
  }
  return entries
})
</script>

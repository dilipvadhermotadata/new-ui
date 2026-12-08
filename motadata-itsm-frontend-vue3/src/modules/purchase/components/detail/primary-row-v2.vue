<template>
  <DetailMetaRow :entries="metaEntries" />
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useStatusMethods } from '@/state/status/helpers'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import datetime from '@/filters/datetime'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'
import { purchaseSignatureStatusColor } from '@/modules/purchase/helpers/options-map'

defineOptions({ name: 'PurchasePrimaryRowV2' })

const { t, tc } = useI18n()
const { findStatusFromId } = useStatusMethods()
const { technicianOptions } = useTechnicianComputed()
const { formatCurrency } = useCurrencyFormatter()

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  /** Drives the "Approvals N Pending" entry; the parent owns the fetch. */
  pendingApprovalCount: { type: Number, default: 0 },
  /** Resolved from their ids in detail.vue, which the Overview card shares. */
  costCenterName: { type: String, default: '' },
  vendorName: { type: String, default: '' },
})

const SIGNATURE_COLOR = purchaseSignatureStatusColor()

const ownerName = computed(() => {
  const id = props.resource.technicianId
  if (!id) return t('unassigned')
  return (technicianOptions.value.find((o) => o.id === id) || {}).name || t('unassigned')
})

const metaEntries = computed(() => {
  const r = props.resource
  const status = findStatusFromId(props.moduleName, r.statusId) || {}
  const entries = [
    {
      key: 'createdAt',
      label: t('created'),
      value: r.createdAt ? datetime(r.createdAt) : '---',
    },
    { key: 'status', label: tc('status'), value: status.text || '---', color: status.color },
    {
      key: 'totalCost',
      label: t('total_cost'),
      value:
        r.totalCost || r.totalCost === 0
          ? formatCurrency(r.totalCost, r.currencyId, 'code')
          : '---',
    },
    { key: 'costCenter', label: tc('cost_center'), value: props.costCenterName || '---' },
    { key: 'vendor', label: tc('vendor'), value: props.vendorName || '---' },
    { key: 'owner', label: tc('owner'), value: ownerName.value },
  ]
  // Only what still needs a decision — a settled approval says nothing the
  // Approvals tab doesn't, so the meta bar carries the outstanding count instead.
  if (props.pendingApprovalCount > 0) {
    entries.push({
      key: 'approvals',
      label: tc('approval', 2),
      color: 'var(--secondary-orange)',
      value: t('count_pending', { count: props.pendingApprovalCount }),
    })
  }
  if (r.digitalSignatureApprovalStatus) {
    entries.push({
      key: 'digitalSignatureApprovalStatus',
      label: tc('signature'),
      value: t(r.digitalSignatureApprovalStatus),
      color: SIGNATURE_COLOR[r.digitalSignatureApprovalStatus],
    })
  }
  return entries
})
</script>

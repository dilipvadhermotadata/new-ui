<template>
  <DetailMetaRow :entries="metaEntries" />
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import datetime from '@/filters/datetime'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'
import {
  contractStatusColor,
  contractSignatureStatusColor,
} from '@/modules/contracts/helpers/options-map'

defineOptions({ name: 'ContractPrimaryRowV2' })

const { t, tc } = useI18n()
const { technicianOptions } = useTechnicianComputed()
const { formatCurrency } = useCurrencyFormatter()

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  /** Resolved from their ids in detail.vue, which the Overview cards share. */
  vendorName: { type: String, default: '' },
  contractTypeName: { type: String, default: '' },
})

const STATUS_COLOR = contractStatusColor()
const SIGNATURE_COLOR = contractSignatureStatusColor()

const ownerName = computed(() => {
  const id = props.resource.technicianId
  if (!id) return t('unassigned')
  return (technicianOptions.value.find((o) => o.id === id) || {}).name || t('unassigned')
})

const metaEntries = computed(() => {
  const r = props.resource
  const entries = [
    {
      key: 'createdAt',
      label: t('created'),
      value: r.createdAt ? datetime(r.createdAt) : '---',
    },
    {
      key: 'status',
      label: tc('status'),
      value: r.contractStatus ? tc(r.contractStatus) : '---',
      color: STATUS_COLOR[r.contractStatus],
    },
    { key: 'vendor', label: tc('vendor'), value: props.vendorName || '---' },
    {
      key: 'maintainceCost',
      label: tc('cost'),
      value: r.maintainceCost ? formatCurrency(r.maintainceCost, r.currencyId, 'code') : '---',
    },
    { key: 'contractType', label: t('contract_type'), value: props.contractTypeName || '---' },
    { key: 'owner', label: tc('owner'), value: ownerName.value },
  ]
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

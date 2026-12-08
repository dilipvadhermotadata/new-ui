<template>
  <DetailMetaRow :entries="metaEntries">
    <!-- Same hook asset uses for its managed-by avatar: the entry carries no
         text value and the drawer renders the name itself. -->
    <template #entry-icon="{ entry }">
      <FlotoUserDrawer
        v-if="entry.key === 'createdBy' && resource.createdBy"
        show-avatar
        :size="16"
        :user-id="resource.createdBy"
        :disabled="true"
      />
      <FlotoDot v-else-if="entry.color" :size="8" :bg="entry.color" />
    </template>
  </DetailMetaRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'
import {
  getLicenseUtilization,
  getLicenseExpiry,
} from '@/modules/software-license/helpers/options-map'

defineOptions({ name: 'SoftwareLicensePrimaryRowV2' })

const { t, tc } = useI18n()

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  /** Resolved from their ids in detail.vue — the record carries only ids. */
  productName: { type: String, default: '' },
  licenseTypeName: { type: String, default: '' },
})

const metaEntries = computed(() => {
  const r = props.resource
  const utilization = getLicenseUtilization(r)
  const expiry = getLicenseExpiry(r)
  const expiryLabel = { expired: () => t('expired'), today: () => t('today') }
  return [
    {
      key: 'createdBy',
      label: tc('created_by'),
      // The avatar + name come from the icon slot; the date trails it.
      suffix: r.createdAt ? datetime(r.createdAt) : undefined,
      value: r.createdBy ? undefined : '---',
    },
    { key: 'product', label: tc('product'), value: props.productName || '---' },
    { key: 'licenseType', label: t('license_type'), value: props.licenseTypeName || '---' },
    {
      key: 'utilization',
      label: t('utilization'),
      value: utilization ? `${utilization.percent}%` : '---',
      valueStyle: utilization ? { color: utilization.color } : undefined,
    },
    // Only once expiry is near or past, as the prototype does; a healthy
    // license keeps the strip short.
    ...(expiry
      ? [
          {
            key: 'licenseExpiry',
            label: t('license_expiry'),
            value:
              expiryLabel[expiry.state]?.() ??
              tc('count_days', expiry.days, { count: expiry.days }),
            color: expiry.color,
            valueStyle: { color: expiry.color },
          },
        ]
      : []),
  ]
})
</script>

<template>
  <DetailMetaRow :entries="metaEntries" />
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAssetTypeComputed, useAssetTypeMethods } from '@/state/asset-type/helpers'
import { findValueObject } from '@data/recursive'
import datetime from '@/filters/datetime'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'
import { baselineStatusOption } from '@/modules/asset-management/composables/useBaselineFields'

defineOptions({ name: 'BaselinePrimaryRowV2' })

const props = defineProps({
  resource: { type: Object, required: true },
})

const { t, tc } = useI18n()
const { assetTypes } = useAssetTypeComputed()
const { initAssetTypes } = useAssetTypeMethods()

// Nothing loads asset types on this admin page, so a cold load would show "---".
initAssetTypes()

const assetTypeName = computed(
  () => findValueObject(assetTypes.value || [], props.resource.assetTypeId)?.name
)

// The legacy primary row's fields; Notify To lives in the sidebar, where its tags have room.
const metaEntries = computed(() => {
  const r = props.resource
  const status = baselineStatusOption(r.status)
  return [
    { key: 'status', label: tc('status'), value: status.text || '---', color: status.color },
    { key: 'assetTypeId', label: tc('asset_type'), value: assetTypeName.value || '---' },
    {
      key: 'publishedDate',
      label: t('published_on'),
      value: r.publishedDate ? datetime(r.publishedDate) : '---',
    },
    {
      key: 'updatedAt',
      label: t('updated_on'),
      value: r.updatedAt ? datetime(r.updatedAt) : '---',
    },
    {
      key: 'totalAssociatedAssetCount',
      label: tc('total_asset', 2),
      value: String(r.totalAssociatedAssetCount || 0),
    },
  ]
})
</script>

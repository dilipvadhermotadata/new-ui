<template>
  <DetailMetaRow :entries="metaEntries" :tags="systemTags" />
</template>

<script setup>
import { computed, toRef } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'
import { useAssetConfigurationDisplay } from '@/modules/asset-management/composables/useAssetConfigurationDisplay'

defineOptions({ name: 'AssetConfigurationPrimaryRowV2' })

const props = defineProps({
  resource: { type: Object, required: true },
})

const { t, tc } = useI18n()
const { stageLabel, stageColor, originLabel, deploymentPolicyLabel, configurationTypeLabel } =
  useAssetConfigurationDisplay(toRef(props, 'resource'))

// The legacy primary row's five fields, in its order.
const metaEntries = computed(() => {
  const r = props.resource
  return [
    {
      key: 'remoteDeployStage',
      label: tc('status'),
      value: stageLabel.value,
      color: stageColor.value,
    },
    { key: 'origin', label: tc('task_type'), value: originLabel.value },
    {
      key: 'deploymentPolicyId',
      label: tc('deployment_policy'),
      value: deploymentPolicyLabel.value,
    },
    {
      key: 'installAfterTime',
      label: t('install_after'),
      value: r.installAfterTime ? datetime(r.installAfterTime) : '---',
    },
    {
      key: 'expireTime',
      label: t('expiry_date'),
      value: r.expireTime ? datetime(r.expireTime) : '---',
    },
  ]
})

// The legacy header's orange configuration-type tag closes the row.
const systemTags = computed(() =>
  configurationTypeLabel.value
    ? [{ key: 'assetConfiguration', label: configurationTypeLabel.value, tone: 'warning' }]
    : []
)
</script>

<template>
  <DetailMetaRow :entries="metaEntries" :tags="systemTags" />
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import {
  remoteDeployStageOptions,
  remoteDeployStageColor,
  originOptions,
} from '@/modules/remote-deployment/helpers/options-map'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'

defineOptions({ name: 'RemoteDeploymentPrimaryRowV2' })

const props = defineProps({
  resource: { type: Object, required: true },
})

const { t, tc } = useI18n()

const STAGE_LABEL = Object.fromEntries(remoteDeployStageOptions().map((o) => [o.key, o.text]))
const ORIGIN_LABEL = Object.fromEntries(originOptions().map((o) => [o.key, o.text]))

// Shared with useRemoteDeploymentFields.js so the strip and the sidebar dot
// can't render the same stage in two different colors.
const STAGE_COLOR = remoteDeployStageColor()

// Deployment policy stays in the sidebar's Key Information card only;
// configuration type closes the row as a tag, as on the legacy detail page.
const metaEntries = computed(() => {
  const r = props.resource
  const entries = []
  if (r.remoteDeployStage) {
    entries.push({
      key: 'remoteDeployStage',
      label: tc('status'),
      color: STAGE_COLOR[r.remoteDeployStage],
      value: STAGE_LABEL[r.remoteDeployStage] || r.remoteDeployStage,
    })
  }
  if (r.origin) {
    entries.push({
      key: 'origin',
      label: tc('task_type'),
      value: ORIGIN_LABEL[r.origin] || r.origin,
    })
  }
  // No dedicated deployment-date field exists on the record — `createdAt` is
  // when the deployment was raised, which is what the strip's "Deployment Date"
  // reads as. The sidebar keeps the same value under "Created Date".
  entries.push({
    key: 'deploymentDate',
    label: tc('deployment_date'),
    value: r.createdAt ? datetime(r.createdAt) : '---',
  })
  entries.push({
    key: 'installAfterTime',
    label: tc('install_after'),
    value: r.installAfterTime ? datetime(r.installAfterTime) : '---',
  })
  entries.push({
    key: 'expireTime',
    label: tc('expiry_date'),
    value: r.expireTime ? datetime(r.expireTime) : '---',
  })
  return entries
})

const systemTags = computed(() =>
  props.resource.action
    ? [
        {
          key: 'action',
          label: t('configuration_type_value', { type: tc(props.resource.action) }),
          tone: 'warning',
        },
      ]
    : []
)
</script>

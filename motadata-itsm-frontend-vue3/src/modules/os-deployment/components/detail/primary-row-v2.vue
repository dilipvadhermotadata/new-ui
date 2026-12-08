<template>
  <DetailMetaRow :entries="metaEntries">
    <!-- The creator entry carries no text value; the drawer renders the name. -->
    <template #entry-icon="{ entry }">
      <FlotoUserDrawer
        v-if="entry.key === 'createdById'"
        show-avatar
        :size="16"
        :user-id="resource.createdById"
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
import timeago from '@/filters/timeago'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'
import {
  deploymentTypeText,
  appliesToText,
} from '@/modules/os-deployment/composables/useOsDeploymentFields'

defineOptions({ name: 'OsDeploymentPrimaryRowV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  /** The deployment's OS image, fetched by the host. */
  image: { type: Object, default: () => ({}) },
})

const { t, tc } = useI18n()

// The legacy primary row, then the creator line the legacy header carried.
const metaEntries = computed(() => {
  const r = props.resource
  const img = props.image || {}
  return [
    { key: 'imageId', label: t('image_id'), value: img.name || '---' },
    { key: 'imageName', label: t('image_name'), value: img.displayName || '---' },
    {
      key: 'deploymentType',
      label: t('deployment_type'),
      value: deploymentTypeText(t, r.deploymentType),
    },
    { key: 'appliesTo', label: t('deployment_applies_to'), value: appliesToText(t, r.appliesTo) },
    { key: 'createdById', label: tc('created_by') },
    {
      key: 'createdTime',
      label: t('created'),
      value: r.createdTime ? datetime(r.createdTime) : '---',
      suffix: r.createdTime ? `(${timeago(r.createdTime)})` : undefined,
    },
  ]
})
</script>

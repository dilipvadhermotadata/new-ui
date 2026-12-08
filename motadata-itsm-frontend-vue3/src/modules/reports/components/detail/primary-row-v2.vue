<template>
  <DetailMetaRow :entries="metaEntries">
    <template #entry-icon="{ entry }">
      <FlotoUserDrawer
        v-if="entry.key === 'owner' && resource.owner"
        show-avatar
        :user-id="resource.owner"
        :size="18"
        :disabled="true"
      />
      <MIcon v-else-if="entry.key === 'module'" name="folder" size="sm" class="detail-text-muted" />
    </template>
  </DetailMetaRow>
</template>

<script setup>
import { computed } from 'vue'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'

defineOptions({ name: 'ReportPrimaryRowV2' })

const { tc } = useI18n()

const props = defineProps({
  resource: { type: Object, required: true },
})

// Module keys double as i18n keys except this one (see list.vue's allModules).
const MODULE_LABEL_KEY = { [Constants.REMOTE_DEPLOYMENT]: 'deployment' }

const metaEntries = computed(() => {
  const r = props.resource
  const entries = []
  // FlotoUserDrawer renders the name in #entry-icon, so the value stays empty.
  if (r.owner) {
    entries.push({ key: 'owner', label: tc('created_by') })
  }
  if (r.createdAt) {
    entries.push({
      key: 'createdAt',
      value: datetime(r.createdAt),
      valueStyle: { fontWeight: 400 },
      suffix: `(${timeago(r.createdAt)})`,
    })
  }
  const reportedModule = r.moduleName
  if (reportedModule) {
    entries.push({
      key: 'module',
      label: tc('module'),
      value: tc(MODULE_LABEL_KEY[reportedModule] || reportedModule),
    })
  }
  if (r.reportType) {
    entries.push({
      key: 'reportType',
      label: tc('type'),
      value: tc(`reportModule.type.${r.reportType}`),
    })
  }
  return entries
})
</script>

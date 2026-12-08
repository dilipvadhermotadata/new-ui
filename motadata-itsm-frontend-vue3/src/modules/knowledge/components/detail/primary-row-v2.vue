<template>
  <DetailMetaRow :entries="metaEntries">
    <!-- FlotoUserDrawer renders the name itself, so the author entry's value
         stays empty — the pattern ticket's assignee entry uses. -->
    <template #entry-icon="{ entry }">
      <FlotoUserDrawer
        v-if="entry.key === 'createdBy' && resource.owner"
        show-avatar
        :size="18"
        :user-id="resource.owner"
        :disabled="true"
      />
      <MIcon v-else-if="entry.key === 'folder'" name="folder" size="sm" class="detail-text-muted" />
      <MIcon
        v-else-if="entry.key === 'totalRead'"
        name="lucide-book-open"
        size="sm"
        class="detail-text-muted"
      />
    </template>
  </DetailMetaRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'

defineOptions({ name: 'KnowledgePrimaryRowV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  isPortal: { type: Boolean, default: false },
})

const { t, tc } = useI18n()

// Status and approval live in the sidebar's Key Information card, not here.
// read.vue gated this whole line on !isPortalLogin, so the portal sees none.
const metaEntries = computed(() => {
  if (props.isPortal) return []
  const r = props.resource
  return [
    { key: 'createdBy', label: tc('created_by'), value: r.owner ? '' : '---' },
    {
      key: 'createdDate',
      label: '',
      value: r.createdAt ? datetime(r.createdAt) : '---',
      suffix: r.createdAt ? `(${timeago(r.createdAt)})` : '',
      valueStyle: { fontWeight: 400 },
    },
    { key: 'folder', label: tc('folder'), value: r.folderName || '---' },
    { key: 'totalRead', label: t('total_read'), value: String(r.totalRead ?? 0) },
  ]
})
</script>

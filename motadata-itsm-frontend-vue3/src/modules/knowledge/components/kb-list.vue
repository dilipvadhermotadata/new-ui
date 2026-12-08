<template>
  <FlotoCrudContainer
    ref="kbListRef"
    :fetch-fn="fetchKb"
    :scrollable="true"
    as-table
    :columns="columns"
  >
    <template #name="{ item }">
      <td>
        <ResourceListTitle
          :name="item.name"
          :requester-name="folder && folder.id ? undefined : item.folderName"
          :subject="item.subject"
          :link="getReadRoute(item.id)"
        />
      </td>
    </template>
    <template #created_by="{ item }">
      <td>
        <FlotoTechnicianPicker show-load-indicator :model-value="item.owner" disabled />
      </td>
    </template>
    <template #status="{ item }">
      <td>
        <FlotoDropdownPicker :model-value="item.status" disabled :options="statusOptions" />
      </td>
    </template>
    <template #approvalStatus="{ item }">
      <td>
        <span v-if="item.approvalStatus">{{ tc(item.approvalStatus) }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #thumbs="{ item }">
      <td>
        <FeedbackCount
          :positive-feedback="item.positiveFeedback"
          :negative-feedback="item.negativeFeedback"
        />
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, nextTick, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@state/auth/helpers'
import { KnowledgeStatusOptions } from '@utils/status'
import { searchKnowledgeApi } from '../knowledge-api'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import FeedbackCount from './feedback-count.vue'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({ name: 'KBList' })

const props = defineProps({
  folder: { type: Object, default: undefined },
  searchCriteria: { type: [Array, Object], required: true },
  hiddenColumns: {
    type: Array,
    default() {
      return []
    },
  },
})

const { t, tc } = useI18n()
const { isPortalLogin } = useAuthComputed()

const kbListRef = ref(null)
// Align UI with Analytics "Most Read" table
const statusOptions = KnowledgeStatusOptions()
const modulesStore = useModulesStore()

const columns = computed(() => {
  const approvalLabel = typeof tc === 'function' ? tc('approval_status') : t('approval_status')
  const base = [
    { name: t('name'), key: 'name', minWidth: '100px' },
    { name: t('author'), key: 'created_by' },
    { name: t('status'), key: 'status' },
  ]
  const approval =
    props.hiddenColumns.indexOf('approvalStatus') < 0
      ? [{ name: approvalLabel, key: 'approvalStatus' }]
      : []
  const thumbs = [{ name: '', key: 'thumbs', width: '150px', resizable: false }]
  return [...base, ...approval, ...thumbs]
})

watch(
  () => props.folder,
  () => {
    nextTick(() => kbListRef.value?.refresh())
  }
)

watch(
  () => props.searchCriteria,
  () => {
    nextTick(() => kbListRef.value?.refresh())
  }
)

const fetchKb = (limit, offset) => {
  const folderId = (props.folder || {}).id
  const effectiveFolderId = folderId === 0 ? undefined : folderId
  return searchKnowledgeApi(
    {
      folderId: effectiveFolderId,
      public: isPortalLogin.value,
    },
    props.searchCriteria || [],
    limit,
    offset
  )
}

// Helpers
function getReadRoute(id) {
  try {
    const route = modulesStore?.getRoute?.('read', { params: { id } })
    if (route) return route
  } catch (e) {
    
  }
}
</script>
